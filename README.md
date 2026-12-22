# SMPN 29 Jakarta — Sistem VPN Management

Portal manajemen akun, penjadwalan sesi ujian, monitoring koneksi, dan audit trail VPN sekolah berbasis **Next.js `16.5.3`**, **Hexagonal Architecture**, **Prisma v7**, dan **PostgreSQL 16 (`vpn_db`)**. Aplikasi ini terintegrasi langsung secara real-time dengan **StrongSwan (`eap-radius`) + FreeRADIUS** pada stack Docker, Dokploy, dan Cloudflare Tunnel HA.

## Fitur Utama
- **Manajemen Akun VPN (`vpn-accounts`)**: CRUD akun siswa/guru, toggle aktif/nonaktif, soft-delete/restore, optimistik locking (`version`), bulk import CSV, dan reset password.
- **Keamanan Kredensial Modern**: Password dashboard admin menggunakan **Argon2id**; kredensial VPN siswa otomatis dikonversi ke hash **`NT-Password` (MD4 UTF-16LE)** untuk autentikasi IKEv2 `eap-mschapv2` tanpa menyimpan plaintext.
- **Jadwal Sesi Ujian Otomatis (`exam-schedules`)**: Aktivasi dan kedaluwarsa akun dikendalikan otomatis oleh database view `v_radcheck` berdasarkan `exam_start_at` dan `exam_end_at`.
- **Monitoring Sesi Real-Time (`active-sessions`)**: Pembacaan sesi aktif dari `radacct`, pembatasan perangkat serentak (`Simultaneous-Use`), serta *force close* sesi macet.
- **Log Autentikasi (`auth-logs`)**: Penelusuran riwayat `Access-Accept` dan `Access-Reject` dari `radpostauth`.
- **Whitelist DNS (`dns-whitelist`)**: Pengelolaan domain yang diizinkan (default `ujian.smpn29jkt.sch.id` -> `192.168.100.244`) dan ekspor blok `dnsmasq.conf`.
- **RBAC & Audit Trail (`users`, `audit-logs`)**: 3 peran (`SUPER_ADMIN`, `PROKTOR_UJIAN`, `PENGAWAS`), scope per kelas, dan pencatatan jejak audit imutabel (ISO/IEC 27001:2022).

## Stack Teknologi
- **Frontend & API**: Next.js `16.5.3` (App Router + `src/proxy.ts`), React 19, TypeScript Strict, Tailwind CSS v4
- **ORM & DB**: Prisma v7 (`@prisma/adapter-pg`), PostgreSQL 16 (`vpn_db`)
- **Validasi & Kripto**: Zod, `@node-rs/argon2`, `js-md4` (pure-JS untuk `NT-Password`)
- **Kualitas & Test**: Biome, Vitest (TDD / AAA), Husky + Commitlint
- **Infrastruktur**: Docker, Dokploy (`dokploy-traefik`), Cloudflare Tunnel HA, StrongSwan, FreeRADIUS, Dnsmasq

## Prasyarat
- Node.js 22+ (disarankan via NVM for Windows)
- PostgreSQL 16 (`smpn29-postgres`) dengan database `vpn_db` serta role `vpn_mgmt` dan `vpn_radius`
- Stack container VPN (`smpn29-vpn-dns`, `smpn29-vpn-radius`, `smpn29-vpn-ikev2`)

## Instalasi Lokal (Windows PowerShell)
```powershell
Copy-Item .env.example .env
npm install
npm run prisma:generate
npm run prisma:migrate
npm run prisma:seed
npm run dev
```

## Verifikasi Kualitas
```powershell
npm run check
npm run typecheck
npm run test
npm run build
```

## Daftar Dokumentasi (`docs/`)
- [`docs/PRD.md`](docs/PRD.md) — Kebutuhan produk, aktor, dan batasan ruang lingkup
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — Topologi infrastruktur & Hexagonal Architecture
- [`docs/DATABASE.md`](docs/DATABASE.md) — Skema `vpn_db`, view `v_radcheck`, dan hak akses role
- [`docs/API.md`](docs/API.md) — Kontrak endpoint REST API & format respons
- [`docs/API_UI_INTEGRATION_AUDIT.md`](docs/API_UI_INTEGRATION_AUDIT.md) — Pemetaan endpoint ke halaman/hook UI
- [`docs/DESIGN.md`](docs/DESIGN.md) — Token visual, prinsip zero layout shift, dan Atomic Design
- [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) — Panduan deployment Dokploy, Traefik & Cloudflare Tunnel
- [`docs/RULES.md`](docs/RULES.md) — Aturan coding, Biome, TDD, Git workflow, dan keamanan
- [`docs/DECISIONS.md`](docs/DECISIONS.md) — Architecture Decision Records (ADR)
- [`docs/PHASES.md`](docs/PHASES.md) — Roadmap & tahapan implementasi
- [`docs/MEMORY.md`](docs/MEMORY.md) — Catatan status berjalan & konteks infrastruktur
