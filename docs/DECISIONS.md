# DECISIONS.md — Architecture Decision Records (ADR)

## ADR-001: StrongSwan (`eap-radius`) + FreeRADIUS Menggantikan `hwdsl2/ipsec-vpn-server`
- **Tanggal:** 2026-12-22
- **Status:** Accepted
- **Konteks:** `hwdsl2/ipsec-vpn-server` menyimpan akun di file lokal/env statis dan mode IKEv2 bawaannya berbasis file sertifikat (`.p12`/`.sswan`/`.mobileconfig`).
- **Keputusan:** Mengadopsi **StrongSwan (`eap-radius`) + FreeRADIUS (`rlm_sql_postgresql`)** yang membaca view `v_radcheck` di PostgreSQL `vpn_db`.
- **Konsekuensi:** Login siswa cukup memakai username/password melalui VPN bawaan OS, aktivasi mengikuti jadwal secara real-time tanpa restart, kapasitas pool meningkat ke `10.10.0.0/22` (~1.022 IP), dan pencatatan sesi (`radacct`) serta `Simultaneous-Use` tersedia bawaan.

## ADR-002: Pemisahan Algoritma Hash (Argon2id vs `NT-Password`)
- **Tanggal:** 2026-12-22
- **Status:** Accepted
- **Konteks:** Protokol *challenge-response* EAP-MSCHAPv2 membutuhkan `NT-Password` (MD4 UTF-16LE), sehingga tidak bisa memverifikasi hash bcrypt/Argon2id.
- **Keputusan:** Akun dashboard web memakai **Argon2id** (`@node-rs/argon2`), sedangkan akun VPN siswa menyimpan **`NT-Password`** yang dihitung via pustaka pure-JS `js-md4` (menghindari pembatasan OpenSSL 3 yang menonaktifkan MD4 bawaan di Node.js 22/24).
- **Konsekuensi:** Kredensial siswa tidak pernah disimpan dalam bentuk plaintext sekaligus tetap kompatibel penuh dengan FreeRADIUS MS-CHAPv2.

## ADR-003: Koneksi Langsung FreeRADIUS ke `smpn29-postgres:5432`
- **Tanggal:** 2026-12-22
- **Status:** Accepted
- **Konteks:** PgBouncer transaction pooling dapat menimbulkan kendala pada driver SQL berbasis sesi/prepared statement.
- **Keputusan:** Container `smpn29-vpn-radius` terhubung langsung ke `smpn29-postgres:5432` dengan role `vpn_radius` dan pool kecil (2–10 koneksi), sementara container StrongSwan tetap di luar `smpn29-db-network`.
- **Konsekuensi:** Isolasi jaringan tetap ketat dan stabilitas autentikasi RADIUS terjaga.

## ADR-004: HTTP `PATCH` dan Optimistic Locking (`version`)
- **Tanggal:** 2026-12-22
- **Status:** Accepted
- **Keputusan:** Semua endpoint update parsial menggunakan **`PATCH`** dan kolom `version` untuk mencegah *lost update* saat dua proktor mengubah data akun yang sama.
- **Konsekuensi:** Konflik pembaruan menghasilkan respons `409 OPTIMISTIC_LOCK_CONFLICT` sehingga UI dapat meminta user memuat ulang data terbaru.

## ADR-005: `src/proxy.ts` (Next.js 16) + Biome Strict Rules Tanpa Barrel Exports
- **Tanggal:** 2026-12-22
- **Status:** Accepted
- **Keputusan:** Menggunakan `src/proxy.ts` untuk injeksi CSP/security headers dan penjagaan rute `/dashboard/*`, serta melarang explicit `any`, barrel file (`index.ts`), `dangerouslySetInnerHTML`, dan static-only class di `biome.json`.
- **Konsekuensi:** Bundle lebih terukur, resolusi modul eksplisit, dan kepatuhan standar keamanan konsisten.

## ADR-006: Routing DNS VPN Lokal Langsung ke IP VM `192.168.100.244`
- **Tanggal:** 2026-12-22
- **Status:** Accepted
- **Konteks:** Aplikasi ujian dan VPN berada pada VM `Docker-Host` yang sama (`192.168.100.244`). IP internal container bersifat dinamis dan port aplikasi (`4000`) bukan port standar HTTP/HTTPS.
- **Keputusan:** `smpn29-vpn-dns` mengarahkan `ujian.smpn29jkt.sch.id` ke **`192.168.100.244`** agar trafik siswa masuk ke `dokploy-traefik:80/443` dan memanfaatkan load balancer Dokploy tanpa memutar keluar ke Cloudflare.
- **Konsekuensi:** Latensi ujian sangat rendah; perlu memastikan IP `192.168.100.244` dikonfigurasi statis pada VM Debian.

## ADR-007: Healthcheck Liveness `/api/health` & Profile Compose `ops`
- **Tanggal:** 2026-12-23
- **Status:** Accepted
- **Konteks:** Healthcheck container sebelumnya menargetkan `/login` sehingga tidak memisahkan status liveness proses web dari rendering halaman UI, dan utilitas seed/backup membutuhkan runtime `tsx` + `prisma/`.
- **Keputusan:** Menyediakan `GET /api/health` (HTTP `200`, `Cache-Control: no-store`, tanpa koneksi DB atau informasi internal) sebagai target `HEALTHCHECK` di port `3002`, serta menambahkan profile Compose opsional `ops` (`vpn-admin-ops`) untuk operasi seed/backup/restore satu kali di `smpn29-db-network`.
- **Konsekuensi:** Restart PostgreSQL sesaat tidak memicu restart loop container Next.js; utilitas operasional tetap terisolasi dari startup default `up -d`.

## ADR-008: Import & Export Akun VPN Excel (`.xlsx`) Menggunakan `read-excel-file` + `write-excel-file` In-Memory & Dua Tahap
- **Tanggal:** 2026-12-23 (diperbarui 2026-12-27)
- **Status:** Accepted
- **Konteks:** Admin membutuhkan impor massal akun VPN siswa (hingga 2.000 baris) dan ekspor Excel tanpa mengorbankan keamanan kredensial siswa atau kerentanan parsing legacy `xlsx`. Pada 2026-12-27, `exceljs@4.4.0` juga diketahui menarik 6 paket transitif deprecated (`rimraf@2.7.1`, `lodash.isequal@4.5.0`, `inflight@1.0.6`, `glob@7.2.3`, `fstream@1.0.12`, `uuid@8.3.2`).
- **Keputusan:** Mengganti `exceljs` dengan **`read-excel-file` + `write-excel-file`** (pure JS, tanpa dependensi deprecated maupun kompilasi native di `node:24-alpine`, ditambahkan ke `serverExternalPackages`), parsing `Buffer` sepenuhnya in-memory (tidak menulis file ke `/app/storage`), validasi ekstensi `.xlsx` + magic bytes ZIP OOXML (`50 4B 03 04`) + batas 5 MB / 2.000 baris, dua tahap (`Preview` → `Commit` dengan verifikasi `fileSha256`), eksekusi batch 50 baris *partial success*, sanitasi formula injection (`=`, `+`, `-`, `@`, `\t`, `\r`), serta blokir header `__proto__`/`constructor`/`prototype`.
- **Konsekuensi:** Jumlah paket `node_modules` berkurang ~149 paket dan seluruh 6 peringatan `npm warn deprecated` terhapus. File siswa/password tidak pernah tertinggal di disk; kegagalan 1 baris tidak membatalkan baris valid lainnya; password sementara (CSPRNG) hanya dikembalikan sekali dalam memori sesi untuk diunduh admin. *Trade-off:* `write-excel-file` tidak menyematkan *data validation dropdown* native Excel di template, tetapi validasi server tetap menegakkan seluruh aturan `vpn_groups` dan status `AKTIF`/`NONAKTIF`.
