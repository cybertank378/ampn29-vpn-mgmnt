# DATABASE.md — Desain PostgreSQL `vpn_db` & Integrasi FreeRADIUS

## 1. Strategi Database & Role Least-Privilege
Database **`vpn_db`** berjalan di container `smpn29-postgres` (PostgreSQL 16):

| Role | Dipakai Oleh | Koneksi | Hak Akses |
| :--- | :--- | :--- | :--- |
| `vpn_mgmt` | `smpn29-vpn-mgmt` (Next.js) | `smpn29-postgres:5432` | CRUD tabel aplikasi, baca `radacct` & `radpostauth`, update kolom stop untuk *force close* sesi macet |
| `vpn_radius` | `smpn29-vpn-radius` (FreeRADIUS) | Langsung ke `smpn29-postgres:5432` (pool 2–10) | `SELECT` pada `v_radcheck` (+ tabel atribut opsional); `SELECT, INSERT, UPDATE` pada `radacct`, `radpostauth`; `USAGE, SELECT` sequences |

## 2. Tabel Domain Aplikasi
| Tabel | Fungsi | Kolom & Catatan Penting |
| :--- | :--- | :--- |
| `users` | Akun **admin pengelola** dashboard (1 jenis user) | `id`, `username` (unique, login admin), `full_name`, `password_hash` (Argon2id), `is_active` |
| `refresh_tokens` | Rotasi & pencabutan refresh token admin | `id`, `token_hash` (SHA-256, unique), `user_id`, `expires_at`, `revoked_at` |
| `vpn_groups` | Grup akses VPN siswa | `id`, `name` (unique), `description`, `default_max_sessions` (1–5) |
| `vpn_accounts` | Master akun VPN **khusus siswa** | `id` (BIGSERIAL), `username` (unique, **NIS siswa**), `full_name`, `nt_password` (CHAR 32 uppercase), `group_name`, `group_id`, `is_active`, `max_sessions`, `exam_start_at`, `exam_end_at`, `version` (optimistic lock), `deleted_at` (soft-delete) |
| `audit_logs` | Jejak audit mutasi admin | `id`, `actor_id`, `action`, `resource`, `resource_id`, `ip_address`, `metadata` (JSON tanpa secret), `created_at` |

> **Catatan *Out of Scope / Deprecated*:** Tabel/modul `classrooms`, `exam_schedules`, dan CRUD web `dns_whitelist` **sudah dihapus** dari `prisma/schema.prisma` dan aplikasi web (pengaturan jadwal disimpan langsung pada kolom `exam_start_at`/`exam_end_at` di `vpn_accounts`, dan whitelist DNS dikelola statis di `smpn29-vpn-dns`).

## 3. Tabel Standar FreeRADIUS
Diimpor dari `schema.sql` resmi paket `freeradius-postgresql`:
- `radacct` — sesi VPN siswa aktif dan riwayat koneksi.
- `radpostauth` — riwayat `Access-Accept` / `Access-Reject`.
- `radreply`, `radgroupcheck`, `radgroupreply`, `radusergroup` — tabel standar FreeRADIUS.

## 4. View `v_radcheck` (Jembatan Real-Time)
Dibaca langsung oleh FreeRADIUS (`authcheck_table = "v_radcheck"`) setiap autentikasi IKEv2 `eap-mschapv2`:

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

Dampak desain:
- Mengubah `is_active = FALSE` atau mengisi `deleted_at` langsung menolak login VPN siswa **tanpa restart container**.
- Mengisi `exam_start_at` dan `exam_end_at` otomatis membatasi jendela akses VPN siswa.
- `Simultaneous-Use` mencegah satu NIS dipakai bersamaan melebihi `max_sessions`.

## 5. Penyimpanan Password
- **Admin (`users.password_hash`)**: **Argon2id** (`@node-rs/argon2`).
- **Siswa (`vpn_accounts.nt_password`)**: **NT-Password** (MD4 UTF-16LE, 32 karakter hex uppercase via `js-md4`).
- Password mentah tidak pernah disimpan di database maupun log.
