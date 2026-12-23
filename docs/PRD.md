# PRD — Product Requirements Document

## 1. Latar Belakang & Tujuan
Aplikasi **`smpn29-vpn-mgmt`** (SMP Negeri 29 Jakarta) dibangun **khusus untuk mengelola pemberian akses VPN siswa** agar perangkat siswa dapat terhubung ke server VPN sekolah (`vpn.smpn29jkt.sch.id`) dan hanya mengakses domain ujian (`ujian.smpn29jkt.sch.id`).

Seluruh kredensial VPN siswa disimpan dan dikelola langsung dari database PostgreSQL **`vpn_db`**, kemudian dibaca secara real-time oleh FreeRADIUS (`rlm_sql_postgresql`) melalui view `v_radcheck` tanpa perlu restart container.

## 2. Model Pengguna (Sederhana)
| Entitas | Tabel | Identifier Login | Peran |
| :--- | :--- | :--- | :--- |
| **Admin Pengelola** | `users` | **`username`** (Argon2id) | Satu-satunya pengguna yang login ke dashboard web untuk mengelola akses VPN siswa |
| **Siswa (Pengguna VPN)** | `vpn_accounts` | **`username` = NIS** (`NT-Password`) | Tidak login ke dashboard web; hanya terhubung ke VPN IKEv2 (`eap-mschapv2`) |

> Tidak ada alur registrasi publik, `verify-email`, `forgot-password`, `reset-password` publik, ataupun pembagian multi-role kompleks (`PROKTOR_UJIAN`/`PENGAWAS`).

## 3. Kebutuhan Fungsional Inti
| ID | Fitur | Deskripsi |
| :--- | :--- | :--- |
| `FR-01` | Login Admin | Login dashboard memakai `username` + password (Argon2id), cookie sesi `HttpOnly`, rotasi refresh token, logout, dan proteksi CSRF. |
| `FR-02` | Kelola Akun VPN Siswa | Tambah, daftar (pencarian & filter), detail, ubah (`PATCH` + optimistic lock `version`), aktivasi/nonaktifkan, soft-delete, dan restore. |
| `FR-03` | Reset Password Siswa (`NT-Password`) | Generate/reset password VPN siswa yang otomatis di-hash ke MD4 UTF-16LE hex uppercase (32 karakter) via `js-md4`, tanpa menyimpan plaintext. |
| `FR-04` | Jadwal Akses VPN | Pengaturan `exam_start_at` dan `exam_end_at` langsung pada `vpn_accounts` (termasuk perpanjang sesi di halaman detail & *bulk update* dari tabel siswa) sehingga login VPN siswa otomatis aktif dan berhenti via view `v_radcheck`. |
| `FR-05` | Grup VPN | Manajemen `vpn_groups` beserta batas sesi simultan default (`default_max_sessions`, 1–5). |
| `FR-06` | Monitoring Sesi Aktif | Memantau sesi koneksi VPN siswa yang sedang aktif dari `radacct` (`acctstoptime IS NULL`) dan menutup sesi macet (*force close*). |
| `FR-07` | Log Autentikasi RADIUS | Melihat riwayat `Access-Accept` dan `Access-Reject` dari `radpostauth`. |
| `FR-08` | Audit Trail Dasar | Mencatat mutasi penting admin (aktivasi, nonaktifkan, reset password, force close) ke `audit_logs` tanpa secret. |

## 4. Kebutuhan Non-Fungsional
- **Keamanan**: Validasi Zod, Argon2id untuk admin, `NT-Password` untuk VPN siswa, cookie `HttpOnly` + `SameSite=Lax`, CSRF untuk mutasi, CSP ketat, dan pemisahan role PostgreSQL (`vpn_mgmt` vs `vpn_radius`).
- **Ketersediaan**: Redeploy web dashboard tidak memutus autentikasi VPN selama `smpn29-postgres` dan `smpn29-vpn-radius` tetap berjalan.
- **Kinerja**: Mendukung ~1.000 akun siswa dan pool IKEv2 `10.10.0.0/22` (~1.022 IP bersamaan).

## 5. Di Luar Lingkup (*Deprecated / Out of Scope*)
- Alur `register`, `verify-email`, `forgot-password`, dan `reset-password` publik.
- Modul/tabel `classrooms`, `exam_schedules`, dan CRUD web `dns_whitelist` (dihapus dari aplikasi; jadwal dikelola langsung di `vpn_accounts`).
- Multi-role kompleks (`PROKTOR_UJIAN`, `PENGAWAS`) dan scoping kelas per pengawas.
- Portal publik kompleks, manajemen dokumen umum, atau konfigurasi router/Mikrotik otomatis.
