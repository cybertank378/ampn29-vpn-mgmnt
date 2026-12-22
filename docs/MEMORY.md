# MEMORY.md — Status Berjalan & Konteks Proyek

- **Terakhir Diperbarui:** 2026-12-22
- **Fase Aktif:** Fase 1 — Fondasi Next.js `16.5.3`, Prisma `vpn_db`, dan integrasi FreeRADIUS.

## Status Infrastruktur yang Sudah Terverifikasi
- **Host Virtualisasi:** Windows Server 2019 + VM Debian (`Docker-Host`, IP LAN `192.168.100.244`) di Hyper-V.
- **Reverse Proxy & Dashboard:** Dokploy + `dokploy-traefik` aktif (port `80`/`443`), `traefik.yml` terhubung ke `dokploy-network`.
- **Stack Infrastruktur (`~/infra-smpn29`):**
  - `smpn29-postgres` (PostgreSQL 16, status `healthy`)
  - `smpn29-pgbouncer` (`Up`, port internal `6432`)
  - `smpn29-monitor` (Dozzle `Up`, lokal `127.0.0.1:8080`)
  - `smpn29-db-backup` (backup otomatis harian)
  - `smpn29-cloudflared-1` & `smpn29-cloudflared-2` (HA QUIC, terhubung ke `sin12`)
- **Stack VPN (`~/infra-vpn`):**
  - `smpn29-vpn-dns` (`dockurr/dnsmasq`, IP `172.28.0.2`, network `smpn29-vpn-network`) telah diuji: `nslookup -type=A ujian.smpn29jkt.sch.id 172.28.0.2` → `192.168.100.244`, `google.com` → `0.0.0.0`.
  - Arsitektur autentikasi telah diputuskan beralih dari `hwdsl2/ipsec-vpn-server` menuju **StrongSwan (`eap-radius`) + FreeRADIUS (`rlm_sql_postgresql`)** agar kredensial dibaca langsung dari database `vpn_db` (`v_radcheck`).

## Catatan Teknis Penting
- `dockurr/dnsmasq` awalnya gagal karena bind-mount `./vpn/dnsmasq.conf` tidak sesuai dengan lokasi file `./dnsmasq.conf` — sudah diperbaiki dan terverifikasi.
- Kredensial siswa tidak boleh ditulis di `.env`. Gunakan `vpn_accounts` di PostgreSQL dengan hash `NT-Password` (`js-md4`).
- Aplikasi ujian (`smpn29-cbt-app`) belum di-deploy; pengujian jalur HTTP Traefik bisa memakai container dummy `traefik/whoami`.
- Hindari menyimpan kredensial/password uji asli ke dalam dokumen maupun log Git.
- **Aturan Branch Git (`main` vs `dev`):** Branch `main` tidak menyertakan file `*.md` kecuali `README.md` (dilindungi `.gitignore` di `main`), sedangkan `dev` menyertakan seluruh dokumentasi `*.md`. Saat melakukan merge dari `dev` ke `main` di masa mendatang, berhati-hatilah karena Git merge akan ikut membawa kembali file `*.md` yang ada di `dev`. Gunakan PR/cherry-pick atau pastikan filter path tetap menjaga aturan branch `main`.

## Status Bootstrap Aplikasi (`smpn29-vpn-mgmt`)
- **Fase 1A selesai (2026-12-22):** Next.js `16.5.3` + React `19.3.1` + Tailwind CSS `4.3.3` + TypeScript strict (`noUncheckedIndexedAccess: true`), Biome `2.4.2` (`noExplicitAny`, `noBarrelFile`, `noDangerouslySetInnerHtml`, `noStaticOnlyClass`), `next.config.ts` (`output: "standalone"`, `poweredByHeader: false`), `prisma.config.ts` (Prisma `7.10.1` + `@prisma/adapter-pg`), `vitest.config.ts` (`vitest@4.1.12`), `.env.example`, `.gitignore`, `cleanTree.ps1`, struktur folder Hexagonal + Atomic Design, serta Husky `9.1.7` + Commitlint (`feat:`, `fix:`, `chore:`, `docs:`, `test:`, `refactor:`, `ci:`).
- **Catatan verifikasi:** `npx biome check` pada seluruh file konfigurasi root dan `src/app` lulus (`Checked 10 files`). `npm run check` dan `npm run typecheck` secara global saat ini masih melaporkan error dari `src/shared-ui/` bawaan (line ending CRLF, dependensi UI seperti `lucide-react`, `recharts`, `clsx`, dan modul `@/libs/*`, `@/modules/*`, `@/security/*` yang dijadwalkan di Fase 1B–2).

## Langkah Berikutnya
1. Terbitkan sertifikat TLS `vpn.smpn29jkt.sch.id` via Certbot DNS-01 Cloudflare.
2. Bangun dan jalankan `smpn29-vpn-radius` serta `smpn29-vpn-ikev2`, impor `schema.sql` resmi FreeRADIUS, dan buat view `v_radcheck`.
3. Inisialisasi project `smpn29-vpn-mgmt` (Next.js `16.5.3`) dan selesaikan modul `auth` + `src/shared-ui/` + vertical slice `vpn-accounts`.
4. Lanjutkan modul `exam-schedules`, `active-sessions`, `auth-logs`, dan `dns-whitelist`.
