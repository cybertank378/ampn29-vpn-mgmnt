# PHASES.md — Roadmap & Tahapan Implementasi

## Fase 1 — Fondasi Project, Database, Auth Admin & Infrastruktur VPN
- [x] Finalisasi arsitektur VPN (**StrongSwan `eap-radius` + FreeRADIUS + PostgreSQL `vpn_db`**).
- [x] Bootstrap Next.js `16.5.3`, Biome strict, TypeScript strict, Vitest, Husky & Commitlint.
- [x] Skema Prisma v7 (`vpn_db`), SQL `v_radcheck`, grant least-privilege, seeder awal, dan `src/libs/ntHash.ts` (TDD AAA).
- [x] Konfigurasi `infra-vpn/` (`Dockerfile.radius`, `radius/*`, `Dockerfile.vpn`, `strongswan/entrypoint.sh`, `docker-compose.vpn.yml`).
- [x] Fondasi `src/core/`, `src/libs/`, `src/security/`, `src/proxy.ts`, dan autentikasi admin via `username` (Argon2id + refresh token rotation).
- [x] Selaraskan skema `users` & modul `auth` menjadi 1 jenis admin pengelola saja (endpoint publik `register`, `verify-email`, `forgot-password`, `reset-password` sudah dihapus; hanya `login`, `logout`, `refresh-token`).
- [ ] Terbitkan sertifikat TLS `vpn.smpn29jkt.sch.id` (Certbot DNS-01 Cloudflare), jalankan migrasi Prisma, impor `schema.sql` FreeRADIUS, dan uji `radtest -t mschap`.

## Fase 2 — Kelola Akses VPN Siswa (Inti)
- [x] Klien API bersama `src/shared/lib/api/` (CSRF, refresh queue, `AbortController`) dan UI primitives inti `src/shared-ui/components/`.
- [x] Modul pendukung `vpn-groups` (validasi `defaultMaxSessions` 1–5).
- [x] Vertical slice penuh `vpn-accounts` (paginasi, filter NIS/status/grup, create, detail, `PATCH` optimistic lock `version`, toggle aktif/nonaktif, reset password `NT-Password`, soft-delete/restore).

## Fase 3 — Monitoring Sesi & Log RADIUS
- [x] Modul `active-sessions` (monitoring `radacct` aktif & *force close* sesi macet).
- [x] Modul `auth-logs` (riwayat `Access-Accept`/`Access-Reject` dari `radpostauth`).
- [x] Modul `audit-logs` (read-only mutasi admin) dan halaman ringkasan `/dashboard`.

## Fase 4 — Hardening, Uji Beban & Go-Live
- [x] Audit keamanan OWASP Top 10, CSP, CSRF, rate limit login, dan verifikasi `fieldGuard.ts`.
- [ ] Uji end-to-end koneksi IKEv2 siswa (Android, iOS, Windows) menggunakan `username` = NIS.
- [ ] Deploy `smpn29-vpn-mgmt` ke Dokploy (`vpn-mgmt.smpn29jkt.sch.id`), pasang Cloudflare Access, dan verifikasi backup harian `vpn_db`.
