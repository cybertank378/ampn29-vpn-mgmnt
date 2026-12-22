# PHASES.md — Roadmap & Tahapan Implementasi

## Fase 1 — Fondasi Project, Database & Auth
- [x] Finalisasi keputusan arsitektur VPN (**StrongSwan `eap-radius` + FreeRADIUS + PostgreSQL**).
- [x] Desain struktur folder Hexagonal Architecture + Atomic Design dan paket dokumentasi (`docs/` & root `.md`).
- [x] Bootstrap direktori `smpn29-vpn-mgmt`, `package.json`, `biome.json`, `tsconfig.json`, `vitest.config.ts`, Husky & Commitlint.
- [ ] Terbitkan sertifikat TLS `vpn.smpn29jkt.sch.id` (DNS-01 Cloudflare) dan aktifkan `smpn29-vpn-radius` + `smpn29-vpn-ikev2`.
- [ ] Jalankan migrasi Prisma `vpn_db`, impor `schema.sql` FreeRADIUS, buat view `v_radcheck`, dan atur hak akses role `vpn_radius` / `vpn_mgmt`.
- [ ] Implementasi `src/core/`, `src/security/`, `src/proxy.ts`, `src/libs/ntHash.ts` (TDD AAA), serta modul `auth` (Argon2id + refresh token rotation).

## Fase 2 — Inti Manajemen Akun & Penjadwalan
- [ ] Bangun UI primitives `src/shared-ui/components/` dan layout `AppLayout`/`AppSidebar`/`AppTopbar`.
- [ ] Implementasi penuh modul `classrooms`, `vpn-groups`, dan `exam-schedules`.
- [ ] Selesaikan vertical slice `vpn-accounts` (paginasi, filter, create, detail, `PATCH` optimistic lock, reset password `NT-Password`, soft-delete/restore).
- [ ] Tambahkan bulk import CSV tervalidasi Zod, ekspor template UTF-8 BOM, dan tampilan kartu akun siswa.

## Fase 3 — Monitoring, Whitelist DNS & Audit
- [ ] Implementasi modul `active-sessions` (monitoring `radacct` & fitur *force close* sesi macet).
- [ ] Implementasi modul `auth-logs` (`radpostauth` Accept/Reject).
- [ ] Implementasi modul `dns-whitelist` + ekspor blok `dnsmasq.conf`.
- [ ] Implementasi modul `documents` (streaming `/api/files/[documentId]`), `audit-logs`, `users`, `profile`, dan halaman `help`.
- [ ] Selesaikan dashboard per role (`SuperAdminDashboard`, `ProktorDashboard`, `PengawasDashboard`) dan portal publik `/`.

## Fase 4 — Hardening, Uji Beban & Go-Live
- [ ] Audit keamanan OWASP Top 10, CSP, CSRF, rate limiting login, dan verifikasi `fieldGuard.ts`.
- [ ] Uji end-to-end koneksi IKEv2 pada perangkat Android, iOS, dan Windows (uji akses `ujian.smpn29jkt.sch.id` & blokir internet).
- [ ] Uji beban simulasi autentikasi serentak sesuai jumlah peserta ujian terbesar.
- [ ] Deploy container `smpn29-vpn-mgmt` ke Dokploy (`vpn-mgmt.smpn29jkt.sch.id`), pasang Cloudflare Access, dan verifikasi backup harian `vpn_db`.
