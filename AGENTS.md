# AGENTS.md — Panduan Agen AI (SMPN 29 VPN Management)

## Konteks Proyek
Aplikasi manajemen akun dan monitoring VPN ujian **SMP Negeri 29 Jakarta** (`smpn29-vpn-mgmt`) berbasis **Next.js `16.5.3`**, **TypeScript Strict**, **Prisma v7 + PostgreSQL 16 (`vpn_db`)**, dan integrasi **StrongSwan (`eap-radius`) + FreeRADIUS (`rlm_sql_postgresql`)**.

## Dokumen Wajib Dibaca Sebelum Mengubah Kode
1. `docs/ARCHITECTURE.md` — Batas Hexagonal Architecture, composition root (`_factory.ts`), dan topologi container.
2. `docs/RULES.md` — Aturan Biome, TypeScript strict, TDD/AAA, dan keamanan.
3. `docs/DATABASE.md` — Skema `vpn_db`, view `v_radcheck`, dan pemisahan role PostgreSQL.
4. `docs/API.md` — Kontrak endpoint REST dan format respons standar.
5. `docs/MEMORY.md` — Status progres aktif dan catatan infrastruktur terkini.

## Aturan Arsitektur (Hexagonal / Ports & Adapters)
- **`src/modules/<module>/domain/`**: Hanya berisi entity, value object, DTO, mapper, builder, policy, types, dan port interface. **Dilarang** mengimpor Prisma, Next.js, React, atau library HTTP.
- **`src/modules/<module>/application/`**: Hanya berisi service dan use case yang mengoordinasikan domain entity dan port interface.
- **`src/modules/<module>/infrastructure/`**: Implementasi adapter (Prisma repository, HTTP controller, Zod validator).
- **`src/modules/<module>/presentation/` & `src/sections/<module>/`**: Hooks API klien dan UI Atomic Design (`atoms`, `molecules`, `organisms`, `pages`).
- **`src/app/api/<module>/_factory.ts`**: Satu-satunya composition root per modul yang merakit dependency (Prisma → Repository → UseCase → Controller).

## Aturan Kode & Kualitas (Enforced via Biome)
- `strict: true` dan `noUncheckedIndexedAccess: true`.
- **Dilarang**: explicit `any` (`noExplicitAny`), barrel exports `index.ts` (`noBarrelFile`), `dangerouslySetInnerHTML`, dan class yang hanya berisi static methods (`noStaticOnlyClass`).
- Gunakan **HTTP `PATCH`** untuk pembaruan parsial (hindari `PUT`).
- Seluruh input HTTP (`body`, `query`, `params`) wajib divalidasi dengan **Zod**.
- Di dalam `src/sections/<module>/`, gunakan UI primitives dari `src/shared-ui/components/` (hindari tag HTML native mentah seperti `<div>`, `<button>`, `<input>`).
- Gunakan named function exports untuk helper murni.

## Alur Kerja & Testing
- Ikuti **TDD (Red-Green-Refactor)** dengan blok **Arrange-Act-Assert (AAA)** di Vitest.
- Gunakan Conventional Commits (`feat:`, `fix:`, `chore:`, `docs:`, `test:`, `refactor:`, `ci:`).
- Jalankan verifikasi sebelum commit:
  - `npx biome check .`
  - `npx tsc --noEmit`
  - `npx vitest run`

## Konvensi Keamanan (OWASP Top 10 & ISO/IEC 27001:2022)
- Password login admin/operator wajib memakai **Argon2id** (`@node-rs/argon2`).
- Kredensial VPN siswa wajib disimpan sebagai **`NT-Password` (MD4 UTF-16LE hex uppercase, 32 karakter)** via `src/libs/ntHash.ts`, bukan plaintext.
- Cookie sesi wajib `HttpOnly`, `Secure` (produksi), dan `SameSite=Lax`.
- Field sensitif (`passwordHash`, `ntPassword`, token hash) tidak boleh dikembalikan oleh API maupun dicatat ke log.
- Semua mutasi data wajib dicatat ke tabel `audit_logs` melalui `src/security/auditLogger.ts`.
