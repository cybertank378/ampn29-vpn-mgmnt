# MEMORY.md — Status Berjalan & Konteks Proyek

- **Terakhir Diperbarui:** 2026-12-23
- **Fase Aktif:** Audit produksi dashboard admin (`vpn-admin.smpn29jkt.sch.id`, port `3002`), fitur Import/Export Excel, bulk update sesi, endpoint mobile config (`ca-cert` & `[id]/config`), dan sinkronisasi docs selesai. Verifikasi terbaru lulus 100%: `npm run check` (`Checked 345 files. No fixes applied.`), `npm run typecheck` (`0` error), `npm test` (`30 passed (30)`, `88 passed (88)`). Migrasi backend VPN ke StrongSwan + FreeRADIUS dikerjakan terpisah setelah dashboard terverifikasi.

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
- **Konvensi Domain (Dikonfirmasi 2026-12-22):** Aplikasi ini **khusus untuk mengelola pemberian akses VPN siswa** dari database `vpn_db`:
  - **Admin (`users`)**: hanya **1 jenis user pengelola**, login dashboard memakai **`username` + password** (Argon2id), **tanpa** alur `register`, `verify-email`, `forgot-password`, dan `reset-password` publik.
  - **Siswa (`vpn_accounts`)**: akun VPN menggunakan **`username` = NIS** (`NT-Password` MD4 UTF-16LE), tidak login ke dashboard web.
  - **Cakupan disederhanakan**: kelola akun VPN siswa (aktivasi, nonaktif, reset password, jadwal, grup), monitoring sesi aktif (`radacct`), log autentikasi (`radpostauth`), dan audit mutasi admin (`audit_logs`).
- **Aturan Branch Git (`main` vs `dev`):** Branch `main` tidak menyertakan file `*.md` kecuali `README.md` (dilindungi `.gitignore` di `main`), sedangkan `dev` menyertakan seluruh dokumentasi `*.md`. Saat melakukan merge dari `dev` ke `main` di masa mendatang, berhati-hatilah karena Git merge akan ikut membawa kembali file `*.md` yang ada di `dev`. Gunakan PR/cherry-pick atau pastikan filter path tetap menjaga aturan branch `main`.

## Status Bootstrap Aplikasi (`smpn29-vpn-mgmt`)
- **Fase 1A selesai (2026-12-22):** Next.js `16.5.3` + React `19.3.1` + Tailwind CSS `4.3.3` + TypeScript strict (`noUncheckedIndexedAccess: true`), Biome `2.4.2` (`noExplicitAny`, `noBarrelFile`, `noDangerouslySetInnerHtml`, `noStaticOnlyClass`), `next.config.ts` (`output: "standalone"`, `poweredByHeader: false`), `prisma.config.ts` (Prisma `7.10.1` + `@prisma/adapter-pg`), `vitest.config.ts` (`vitest@4.1.12`), `.env.example`, `.gitignore`, `cleanTree.ps1`, struktur folder Hexagonal + Atomic Design, serta Husky `9.1.7` + Commitlint (`feat:`, `fix:`, `chore:`, `docs:`, `test:`, `refactor:`, `ci:`).
- **Fase 1B selesai (2026-12-22):** `prisma/schema.prisma` (Prisma `7.10.1`, `@prisma/adapter-pg`, output ke `src/generated/prisma`), `prisma/sql/01_v_radcheck.sql`, `prisma/sql/02_grants.sql`, seeder idempotent `prisma/seed/`, serta `src/libs/ntHash.ts` + `src/libs/ntHash.test.ts` (TDD AAA, `"test"` → `"0CB6948805F797BF2A82807973B89537"`).
- **Fase 1C selesai (2026-12-22):** `src/core/{base,errors,utils,env.ts}`, `src/libs/{prisma,requestContext,DateUtils,serverLog,network/getIpAddress}.ts`, `src/security/{AuthContext,Permissions,rbacConfig,policyEngine,scopeGuard,fieldGuard,auditLogger,cookieConfig,csrf,rateLimiter,tokenService,sidebar/getSidebarMenu}.ts`, `src/proxy.ts` (CSP, security headers, redirect `/dashboard/*` → `/login`), modul `auth` (Argon2id + rotasi refresh token SHA-256 + CSRF + rate limit + route `/api/auth/{login,logout,refresh-token,register,verify-email,forgot-password,reset-password}` + `_factory.ts`), halaman `(public)/login/page.tsx`, serta 7 suite Vitest AAA (`18 passed`).
- **Tahap 3 selesai (2026-12-22):** Vertical slice penuh `vpn-accounts` (`username` = NIS siswa, `ntPassword` via `toNtPasswordHash`, `version` optimistic lock `409`, soft-delete & restore tetap `isActive = false`, audit log tanpa secret, UI Atomic Design tanpa raw HTML tag). Modul `classrooms`, `exam-schedules`, `dnsWhitelistSeeder`, `DnsWhitelistEntry`, `Document`, serta route publik `register`/`verify-email`/`forgot-password`/`reset-password`/`files`/`public` sudah dihapus.
- **Tahap 4 selesai (2026-12-22):** Modul `active-sessions` (`radacct` aktif `acctstoptime IS NULL`, ringkasan utilisasi pool `10.10.0.0/22` / 1.022 IP, force close `PATCH` → `Admin-Reset` + `audit_logs`, modal konfirmasi Atomic Design).
- **Tahap 5 selesai (2026-12-22):** Modul read-only `auth-logs` (`radpostauth`, `GET /api/auth-logs` & `/summary`, badge emerald/rose) dan `audit-logs` (`audit_logs`, hanya `GET /api/audit-logs`, sanitasi metadata via `fieldGuard`).
- **Tahap 6 selesai (2026-12-22):** `AdminDashboard.tsx`, `useDashboardSummary.ts`, `dashboard/page.tsx`, `(protected)/layout.tsx`, halaman publik aman `src/app/page.tsx`, refactor `useAuthApi.ts` ke `createApiExecutor` (`unwrapApiResponse` + `AbortController`). Audit `console.*` di seluruh `src/` bersih (hanya `serverLog.ts` dengan redaksi field sensitif). Seluruh checklist di `docs/API_UI_INTEGRATION_AUDIT.md` tuntas.
- **Tahap 7 selesai (2026-12-22):** Audit keamanan & aturan repo bersih (0 raw HTML di `src/sections/`, 0 barrel file, 0 `dangerouslySetInnerHTML`, 0 explicit `any` di kode aplikasi, 0 endpoint publik lama, `requireAuth()` & CSRF di seluruh endpoint privat/mutasi). `Dockerfile` multi-stage Node 22 standalone non-root & `.dockerignore` siap untuk Dokploy. Menunggu langkah manual di VM Debian (TLS Certbot, migrasi & `radtest`, uji perangkat IKEv2, deploy Dokploy, verifikasi backup `vpn_db`).
- **Refaktor `src/sections/auth/` selesai (2026-12-22):** Halaman `/login` kini merender `<LoginSection />` dengan Atomic Design (`atoms/{AuthBrandHeader,AuthErrorAlert,PasswordVisibilityToggle}`, `molecules/LoginFormView`, `organisms/LoginView`, `pages/LoginSection`), validasi Zod sisi klien, slot error `min-h-[44px]` (zero layout shift), sanitasi open redirect `next` khusus `/dashboard*`, dan pemetaan pesan error Indonesia (`400`, `401`, `403`, `429`).
- **Catatan verifikasi:** `npx biome check` pada seluruh file konfigurasi root dan `src/app` lulus (`Checked 10 files`). `npm run check` dan `npm run typecheck` secara global saat ini masih melaporkan error dari `src/shared-ui/` bawaan (line ending CRLF, dependensi UI seperti `lucide-react`, `recharts`, `clsx`, dan modul `@/libs/*`, `@/modules/*`, `@/security/*` yang dijadwalkan di Fase 1B–2).

## Langkah Berikutnya
1. Terbitkan sertifikat TLS `vpn.smpn29jkt.sch.id` via Certbot DNS-01 Cloudflare.
2. Bangun dan jalankan `smpn29-vpn-radius` serta `smpn29-vpn-ikev2`, impor `schema.sql` resmi FreeRADIUS, dan buat view `v_radcheck`.
3. Inisialisasi project `smpn29-vpn-mgmt` (Next.js `16.5.3`) dan selesaikan modul `auth` + `src/shared-ui/` + vertical slice `vpn-accounts`.
4. Lanjutkan modul `exam-schedules`, `active-sessions`, `auth-logs`, dan `dns-whitelist`.
