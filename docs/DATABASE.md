# DATABASE.md — Desain PostgreSQL `vpn_db` & Integrasi FreeRADIUS

## 1. Strategi Database & Role Least-Privilege
Database **`vpn_db`** berjalan di container `smpn29-postgres` (PostgreSQL 16) dan dipisahkan dari database aplikasi ujian CBT. Dua role dibuat dengan hak akses minimal:

| Role | Dipakai Oleh | Koneksi | Hak Akses |
| :--- | :--- | :--- | :--- |
| `vpn_mgmt` | `smpn29-vpn-mgmt` (Next.js) | `smpn29-postgres:5432` (atau `smpn29-pgbouncer:6432`) | Pemilik skema `vpn_db`; CRUD tabel aplikasi, baca `radacct` & `radpostauth`, update kolom stop untuk *force close* sesi macet |
| `vpn_radius` | `smpn29-vpn-radius` (FreeRADIUS) | **Langsung** ke `smpn29-postgres:5432` (pool 2–10) | `SELECT` pada `v_radcheck`, `radreply`, `radgroupcheck`, `radgroupreply`, `radusergroup`; `SELECT, INSERT, UPDATE` pada `radacct`, `radpostauth`; `USAGE, SELECT` pada sequences |

## 2. Tabel Domain Aplikasi Management
| Tabel | Fungsi | Kolom & Indeks Penting |
| :--- | :--- | :--- |
| `classrooms` | Master rombel/kelas (mis. `7A`–`9I`) | `id`, `code` (unique), `name`, `gradeLevel` |
| `users` | Akun admin, proktor, dan pengawas | `id`, `email` (unique), `passwordHash` (Argon2id), `role` (`UserRole`), `classroomId` (FK nullable), `isActive` |
| `refresh_tokens` | Rotasi & pencabutan refresh token | `id`, `tokenHash` (SHA-256, unique), `userId`, `expiresAt`, `revokedAt` |
| `vpn_groups` | Grup akses VPN / RADIUS | `id`, `name` (unique), `description`, `defaultMaxSessions` |
| `exam_schedules` | Jadwal sesi ujian | `id`, `code` (unique), `title`, `examStartAt`, `examEndAt`, `isActive` |
| `vpn_accounts` | Master akun login VPN siswa/guru | `id` (BIGSERIAL), `username` (unique, VarChar 64), `fullName`, `nt_password` (CHAR 32), `group_name`, `group_id`, `classroom_id`, `schedule_id`, `is_active`, `max_sessions`, `exam_start_at`, `exam_end_at`, `version` (optimistic lock), `deleted_at` (soft-delete) |
| `dns_whitelist_entries` | Daftar domain whitelist `dnsmasq` | `id`, `domain` (unique), `targetIp`, `isEnabled`, `notes` |
| `documents` | Metadata berkas privat (CSV/berita acara) | `id`, `fileName`, `mimeType`, `sizeBytes`, `storagePath`, `uploadedBy` |
| `audit_logs` | Jejak audit imutabel | `id`, `actorId`, `action`, `resource`, `resourceId`, `ipAddress`, `metadata` (JSON), `createdAt` |

## 3. Tabel Standar FreeRADIUS
Tabel berikut diimpor dari **`schema.sql` resmi paket `freeradius-postgresql`** agar nama kolom dan indeks cocok dengan `queries.conf` FreeRADIUS:
- `radacct` — Accounting sesi aktif dan riwayat koneksi (`acctstarttime`, `acctstoptime`, `framedipaddress`, `acctinputoctets`, `acctoutputoctets`, `acctterminatecause`).
- `radpostauth` — Riwayat setiap upaya autentikasi (`username`, `reply`, `authdate`).
- `radreply`, `radgroupcheck`, `radgroupreply`, `radusergroup` — Ekstensi atribut balasan atau grup bila diperlukan.

## 4. View `v_radcheck` (Jembatan Real-Time)
View ini dibaca oleh FreeRADIUS (`authcheck_table = "v_radcheck"`) setiap kali ada permintaan autentikasi IKEv2 `eap-mschapv2`:

```sql
CREATE OR REPLACE VIEW v_radcheck AS
SELECT
    (id * 10 + 1) AS id,
    username,
    'NT-Password'::varchar(64) AS attribute,
    ':='::char(2) AS op,
    UPPER(nt_password)::varchar(253) AS value
FROM vpn_accounts
WHERE is_active = TRUE
  AND deleted_at IS NULL
  AND (exam_start_at IS NULL OR exam_start_at <= NOW())
  AND (exam_end_at IS NULL OR exam_end_at >= NOW())
UNION ALL
SELECT
    (id * 10 + 2) AS id,
    username,
    'Simultaneous-Use'::varchar(64) AS attribute,
    ':='::char(2) AS op,
    max_sessions::varchar(253) AS value
FROM vpn_accounts
WHERE is_active = TRUE
  AND deleted_at IS NULL
  AND (exam_start_at IS NULL OR exam_start_at <= NOW())
  AND (exam_end_at IS NULL OR exam_end_at >= NOW());
```

Dampak desain ini:
- Mengubah `is_active = FALSE` atau mengisi `deleted_at` langsung menolak login baru **tanpa restart container**.
- Mengisi `exam_start_at` dan `exam_end_at` otomatis membatasi jendela akses ujian.
- `Simultaneous-Use` mencegah satu akun dipakai bersamaan melebihi `max_sessions`.

## 5. Penyimpanan Password (`nt_password`)
- Dashboard admin (`users.passwordHash`) menggunakan **Argon2id**.
- Akun VPN (`vpn_accounts.nt_password`) menyimpan **NT-Hash** (MD4 dari string UTF-16LE, 32 karakter hex uppercase) karena protokol challenge-response MS-CHAPv2 tidak mendukung bcrypt/Argon2id.
- Password mentah tidak pernah disimpan di database.

## 6. Backup & Retensi
Database `vpn_db` tercakup oleh container `smpn29-db-backup` (`POSTGRES_CLUSTER="TRUE"`) ke `~/infra-smpn29/db-backups` dengan retensi 7 hari harian, 4 minggu mingguan, dan 6 bulan bulanan. Uji pemulihan (*restore drill*) disarankan dilakukan sebelum pelaksanaan ujian semester.
