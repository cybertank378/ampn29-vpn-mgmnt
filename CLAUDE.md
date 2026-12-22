# CLAUDE.md

Lihat `AGENTS.md` untuk aturan lengkap repositori dan folder `docs/` untuk detail arsitektur, kontrak API, skema database, standar desain, dan deployment.

## Perintah Umum
- Dev server: `npm run dev`
- Lint & format check: `npm run check` (`biome check .`)
- Auto-fix format/lint: `npm run check:fix`
- Typecheck: `npm run typecheck` (`tsc --noEmit`)
- Unit tests: `npm run test` (`vitest run`)
- Watch tests: `npm run test:watch`
- Prisma generate: `npm run prisma:generate`
- Prisma migrate dev: `npm run prisma:migrate`
- Prisma migrate deploy: `npm run prisma:deploy`
- Prisma seed: `npm run prisma:seed`
- Build production: `npm run build`

## Batasan Keras
- Dilarang memakai explicit `any`, barrel file (`index.ts`), `dangerouslySetInnerHTML`, atau static-only utility class.
- Endpoint partial update wajib memakai **`PATCH`** (bukan `PUT`).
- Jangan mengubah definisi view PostgreSQL `v_radcheck` tanpa memastikan kesesuaiannya dengan query FreeRADIUS (`infra-vpn/radius/sql`).
- Jangan hardcode secret, PSK, token, atau password siswa di `.env` aplikasi maupun source code.
- Untuk perintah terminal lingkungan dev lokal Windows, prioritaskan sintaks **PowerShell**.

## Alur Pembuatan Fitur Baru
1. `domain/` (entity, value object, DTO, interfaces, policy, mapper)
2. `application/` (use case & service)
3. `infrastructure/` (validator Zod, Prisma repository, HTTP controller)
4. `src/app/api/<module>/_factory.ts` dan route handlers (`route.ts`, `[id]/route.ts`, `[id]/restore/route.ts`, `summary/route.ts`)
5. `presentation/hooks/use<Module>Api.ts`
6. `src/sections/<module>/{atoms,molecules,organisms,pages}` memakai primitive `src/shared-ui/`
7. `src/app/(protected)/dashboard/<module>/`
8. Unit test Vitest (`.test.ts`) berpola Arrange-Act-Assert (AAA)
