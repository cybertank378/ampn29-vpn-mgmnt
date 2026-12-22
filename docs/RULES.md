# RULES.md — Standar Kode, Testing, Git & Keamanan

## 1. Aturan TypeScript & Biome
- Wajib mengaktifkan `strict: true` dan `noUncheckedIndexedAccess: true`.
- **Dilarang**:
  - Explicit `any` (`noExplicitAny: "error"`).
  - Barrel exports `index.ts` (`noBarrelFile: "error"`).
  - `dangerouslySetInnerHTML` (`noDangerouslySetInnerHtml: "error"`).
  - Class yang hanya berisi static methods (`noStaticOnlyClass: "error"`) — gunakan named function exports.
- Seluruh import internal menggunakan path alias `@/*`.

## 2. Aturan Arsitektur Hexagonal
- Arah dependensi wajib satu arah: `domain` ← `application` ← `infrastructure` ← `app/api`.
- Layer `domain/` tidak boleh bergantung pada Prisma, Next.js, React, atau library pihak ketiga HTTP/IO.
- Error bisnis dan validasi dikembalikan dengan tipe **`Result<T, AppError>`**, bukan melempar exception liar ke route handler.
- Endpoint pembaruan parsial wajib menggunakan **`PATCH`** disertai validasi `version` untuk entitas yang mendukung optimistic locking.

## 3. Aturan Frontend (Atomic Design)
- Feature sections di `src/sections/<module>/` wajib mengonsumsi UI primitives dari `src/shared-ui/components/`.
- Hindari tag HTML native mentah di feature section.
- Pastikan loading skeleton, tabel, dan badge memiliki dimensi stabil (zero layout shift).
- Jangan melakukan mutasi data langsung dari `useEffect` tanpa pemicu aksi atau guard pembatalan (`AbortController`).

## 4. Aturan Pengujian (TDD & AAA)
- Terapkan siklus **Red-Green-Refactor** untuk setiap invariant domain, value object, helper kripto (`ntHash`), dan use case.
- Strukturkan setiap blok test Vitest dengan komentar eksplisit:
  - `// Arrange`
  - `// Act`
  - `// Assert`
- Mock repository port pada test layer `application/` agar suite berjalan cepat tanpa ketergantungan database.

## 5. Aturan Git & Conventional Commits
- Format pesan commit wajib Conventional Commits: `feat:`, `fix:`, `chore:`, `docs:`, `test:`, `refactor:`, `ci:`.
- Penjagaan otomatis menggunakan **Husky + Commitlint** serta pengecekan PR di GitHub Actions.
- Jangan pernah commit file `.env`, folder `certificates/`, file CSV data peserta asli, atau dump database `.sql`.

## 6. Standar Keamanan (OWASP Top 10 & ISO/IEC 27001:2022)
- Validasi seluruh input HTTP (`body`, `query`, `params`) menggunakan **Zod**.
- Gunakan **Argon2id** untuk password dashboard operator dan **`NT-Password` (MD4 UTF-16LE)** untuk kredensial VPN siswa.
- Cookie sesi wajib `HttpOnly`, `Secure` (produksi), dan `SameSite=Lax`.
- Pastikan setiap endpoint privat memeriksa autentikasi, role (`rbacConfig.ts`), dan scope kepemilikan (`scopeGuard.ts`).
- Cegah SSRF, SQL injection (hanya query terparameterisasi Prisma), dan XSS (CSP ketat + tanpa `dangerouslySetInnerHTML`).
- Catat setiap operasi mutasi sensitif ke `audit_logs` tanpa menyertakan password mentah, token, atau secret.
