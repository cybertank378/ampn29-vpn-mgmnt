# PRD — Product Requirements Document

## 1. Latar Belakang & Masalah
Pada pelaksanaan ujian berbasis komputer di **SMP Negeri 29 Jakarta**, perangkat peserta wajib terhubung ke server VPN sekolah sehingga hanya dapat mengakses domain ujian (`ujian.smpn29jkt.sch.id`) dan terisolasi dari internet umum. Pendekatan kredensial statis melalui file `.env` atau satu sertifikat bersama memiliki beberapa kelemahan operasional:
- Sulit mengaktifkan dan menonaktifkan peserta per sesi ujian secara tepat waktu.
- Tidak mendukung audit login individual maupun pencegahan berbagi akun antarperangkat.
- Membutuhkan restart atau edit manual pada server VPN setiap kali ada perubahan peserta.

**Sistem VPN Management (`smpn29-vpn-mgmt`)** dibangun sebagai antarmuka terpusat yang mengelola akun, jadwal, grup sesi, whitelist DNS, serta observabilitas langsung pada database PostgreSQL `vpn_db` yang dibaca secara real-time oleh FreeRADIUS.

## 2. Tujuan Produk
1. Menghilangkan pengelolaan kredensial VPN statis di `.env` atau file teks manual.
2. Menyederhanakan proses login perangkat siswa menjadi **server + username + password** melalui IKEv2 (`eap-mschapv2`).
3. Memberikan kontrol penuh dan audit trail real-time kepada panitia ujian dan tim IT sekolah.
4. Menjaga isolasi keamanan dan ketersediaan layanan selama sesi ujian serentak.

## 3. Aktor & Peran (RBAC)
| Role | Tanggung Jawab Utama | Cakupan Akses Data |
| :--- | :--- | :--- |
| `SUPER_ADMIN` | Kelola user sistem, grup VPN, DNS whitelist, dokumen, audit log, dan konfigurasi global | Seluruh data dan modul |
| `PROKTOR_UJIAN` | Kelola jadwal ujian, import CSV akun siswa, CRUD/toggle akun, pantau sesi aktif, force close sesi macet | Seluruh kelas dan sesi ujian |
| `PENGAWAS` | Pantau status akun siswa, lihat log login ruangnya, reset password peserta di kelas binaannya, unduh kartu login | Scoped pada `classroomId` yang ditugaskan |

## 4. Kebutuhan Fungsional (Functional Requirements)
| ID | Fitur | Deskripsi | Prioritas |
| :--- | :--- | :--- | :--- |
| `FR-01` | Autentikasi Admin | Login email/password (Argon2id), cookie sesi `HttpOnly`, rotasi refresh token, logout, dan proteksi CSRF. | Must |
| `FR-02` | CRUD Akun VPN | Tambah, daftar (paginasi & filter), detail, ubah (`PATCH` + optimistic lock), aktif/nonaktif, soft-delete, dan restore. | Must |
| `FR-03` | Hash `NT-Password` | Konversi otomatis password VPN ke MD4 UTF-16LE hex uppercase saat create atau reset password; tanpa penyimpanan plaintext. | Must |
| `FR-04` | Import/Export CSV | Import massal akun peserta per kelas dengan validasi Zod; unduh template CSV ber-BOM UTF-8 dan daftar akun (tanpa password/hash). | Must |
| `FR-05` | Jadwal Sesi Ujian | Pengaturan `exam_start_at` dan `exam_end_at` sehingga akses login otomatis aktif dan berhenti via view `v_radcheck`. | Must |
| `FR-06` | Grup VPN | Manajemen `vpn_groups` (mis. `siswa_ujian`, `guru_pengawas`, `admin_it`) beserta batas sesi default. | Should |
| `FR-07` | Monitoring Sesi Aktif | Daftar koneksi aktif dari `radacct` (IP klien `10.10.x.x`, durasi, traffic) dan fitur *force close* sesi macet (`acctstoptime`). | Must |
| `FR-08` | Log Autentikasi | Penelusuran riwayat `Access-Accept` / `Access-Reject` dari `radpostauth` dengan filter username dan rentang tanggal. | Must |
| `FR-09` | Whitelist DNS | Kelola daftar `dns_whitelist_entries` dan ekspor file konfigurasi `dnsmasq.conf` untuk `smpn29-vpn-dns`. | Should |
| `FR-10` | Dokumen & File Privat | Unggah/unduh CSV import dan berita acara melalui endpoint privat `/api/files/[documentId]` berproteksi RBAC. | Could |
| `FR-11` | Audit Trail | Pencatatan imutabel setiap aksi mutasi (pelaku, waktu, IP, aksi, resource, metadata non-sensitif) ke `audit_logs`. | Must |
| `FR-12` | Portal Publik & Panduan | Halaman publik status layanan VPN/jadwal aktif (tanpa data kredensial) dan panduan setup IKEv2 Android/iOS/Windows. | Should |

## 5. Kebutuhan Non-Fungsional (NFR)
- **Keamanan**: Mengacu pada OWASP Top 10 dan ISO/IEC 27001:2022 (validasi Zod, Argon2id, CSP, `SameSite`, RBAC server-side, least-privilege DB role `vpn_radius` vs `vpn_mgmt`).
- **Kinerja**: Mendukung minimal ~1.000 akun siswa aktif dan ~1.022 IP VPN bersamaan (`10.10.0.0/22`), dengan waktu respons API paginasi < 300 ms pada jaringan internal/Dokploy.
- **Ketersediaan**: Redeploy atau gangguan sementara web dashboard tidak memutus layanan autentikasi VPN selama `smpn29-postgres` dan `smpn29-vpn-radius` tetap berjalan.
- **Maintainability**: Hexagonal Architecture, Atomic Design UI, TypeScript strict, Biome tanpa error, dan unit test Vitest berpola AAA.

## 6. Di Luar Lingkup Fase Awal (Out of Scope)
- Otomatisasi *port forwarding* pada router/Mikrotik sekolah melalui API.
- Pembuatan sertifikat klien individual (`.p12`/`.sswan`/`.mobileconfig`) karena autentikasi IKEv2 memakai `eap-mschapv2` (username/password).
- Aplikasi mobile native terpisah untuk siswa atau pengawas.

## 7. Indikator Keberhasilan
- 100% akun VPN dikelola melalui web management dan database `vpn_db` (0 kredensial siswa di `.env`).
- Perubahan status aktif/nonaktif akun langsung berlaku pada percobaan login RADIUS berikutnya tanpa restart container.
- Seluruh aksi perubahan akun dan force close sesi tercatat pada `audit_logs`.
