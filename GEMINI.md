# GEMINI.md — Konteks Khusus Gemini / Antigravity IDE

## Ringkasan Proyek
- **Nama Project**: `smpn29-vpn-mgmt` (Sistem VPN Management SMP Negeri 29 Jakarta)
- **Framework**: Next.js `16.5.3` (App Router + `src/proxy.ts`), TypeScript Strict
- **Quality & Test**: Biome (`biome.json`), Vitest (TDD Red-Green-Refactor, pola AAA), Husky + Commitlint
- **Database**: Prisma v7 (`@prisma/adapter-pg`, `prisma.config.ts`) + PostgreSQL 16 (`vpn_db`)
- **UI**: Atomic Design di `src/sections/<module>/{atoms,molecules,organisms,pages}` + UI primitives di `src/shared-ui/` (zero layout shift)

## Topologi Integrasi VPN
- Aplikasi Next.js terhubung ke `smpn29-postgres:5432/vpn_db` menggunakan role `vpn_mgmt`.
- Container `smpn29-vpn-radius` (FreeRADIUS `rlm_sql_postgresql`) membaca view **`v_radcheck`** secara real-time menggunakan role read/accounting `vpn_radius` dan menulis sesi ke `radacct` serta `radpostauth`.
- Container `smpn29-vpn-ikev2` (StrongSwan `eap-radius`) menerima koneksi IKEv2 siswa di UDP `500`/`4500` dengan pool `10.10.0.0/22` dan DNS whitelist `smpn29-vpn-dns` (`172.28.0.2`).
- Web app dipublikasikan melalui Dokploy (`dokploy-traefik:80`) dan Cloudflare Tunnel HA (`smpn29-cloudflared-1/2`).

## Preferensi Lingkungan & Workflow
- Lingkungan pengembangan lokal menggunakan **Windows (PowerShell)** dan Antigravity IDE.
- Lingkungan produksi berjalan di **Linux Debian VM (`Docker-Host`, Hyper-V di Windows Server 2019)**.
- Setiap kali menyelesaikan fitur atau keputusan arsitektur baru:
  - Perbarui `docs/DECISIONS.md` bila ada ADR baru.
  - Perbarui `docs/API_UI_INTEGRATION_AUDIT.md` bila ada endpoint atau halaman baru.
  - Perbarui `docs/MEMORY.md` untuk status progres berjalan.
- Hindari membuat `index.ts` barrel export dan pastikan tidak ada raw tag HTML native di dalam `src/sections/`.
- Jangan pernah menuliskan kredensial asli, `.env`, atau file sertifikat ke dalam respons dokumentasi atau commit.
