# DESIGN.md — Sistem Desain & Atomic Design

## 1. Prinsip Antarmuka
- **Zero Layout Shift (Antislop UI)**: Semua tabel, KPI card, badge status, dan skeleton memiliki ukuran minimum tetap agar tampilan tidak bergeser saat data selesai dimuat.
- **Modular UI Primitives**: Semua feature section di `src/sections/<module>/` **wajib** memakai komponen dari `src/shared-ui/components/` (`PageShell`, `Stack`, `Card`, `Button`, `DataTable`, `Badge`, `TextField`, `SelectField`, `Modal`, `Heading`, `Text`, `EmptyState`). Dilarang menulis tag HTML native mentah (`<div>`, `<button>`, `<input>`, `<table>`) langsung di dalam feature section.
- **Kejelasan Operasional Ujian**: Status aktif/nonaktif, sesi berjalan, dan peringatan konflik versi harus mudah terbaca cepat oleh proktor saat hari ujian.

## 2. Token Warna & Status Semantik
| Token | Nilai | Penggunaan |
| :--- | :--- | :--- |
| Background Utama | `#F8FAFC` | Latar area konten dashboard |
| Surface Kartu | `#FFFFFF` | Card, modal, tabel |
| Sidebar Dark | `#0F172A` | Navigasi utama (`AppSidebar`) |
| Accent Primary | `#0F766E` | Tombol utama, tautan aktif, brand SMPN 29 |
| Status Aktif / `Access-Accept` | `emerald` (`#059669`) | Badge akun aktif & login berhasil |
| Status Terjadwal / Pending | `sky` (`#0284C7`) | Jadwal sesi yang belum dimulai |
| Status Nonaktif / Kedaluwarsa | `slate` (`#64748B`) | Akun nonaktif atau di luar jadwal |
| Status Error / `Access-Reject` | `rose` (`#E11D48`) | Login ditolak, force close, alert error |
| Status Peringatan | `amber` (`#D97706`) | Optimistic lock conflict, mendekati batas pool |

## 3. Tipografi
- **UI & Paragraf**: `Inter` (ukuran dasar 14px untuk kepadatan tabel operasional yang nyaman).
- **Data Teknis (Monospace)**: `JetBrains Mono` / system monospace untuk `username`, IP address (`10.10.x.x`), ID sesi `radacct`, dan timestamp WIB (`tabular-nums`).

## 4. Konvensi Atomic Design (`src/sections/<module>/`)
- **`atoms/`**: Elemen terkecil khusus modul (mis. `VpnAccountStatusBadge.tsx`, `VpnAccountDetailField.tsx`, `VpnAccountHeroCard.tsx`).
- **`molecules/`**: Gabungan atoms (mis. `VpnAccountFormView.tsx`, `VpnAccountTableView.tsx`, `VpnAccountDetailCard.tsx`, `VpnAccountHeroView.tsx`).
- **`organisms/`**: Alur lengkap CRUD/tampilan (mis. `CreateVpnAccountView.tsx`, `EditVpnAccountView.tsx`, `VpnAccountDetailView.tsx`, `VpnAccountView.tsx`).
- **`pages/`**: Komponen `*Section.tsx` yang menghubungkan hook `src/modules/<module>/presentation/hooks/` dengan organisms untuk dirender oleh `src/app/(protected)/dashboard/<module>/.../page.tsx`.

## 5. Layout Global (`src/shared-ui/layout/`)
- `AppLayout.tsx`: Shell dashboard responsif (sidebar + topbar + konten utama).
- `AppSidebar.tsx` + `RecursiveSidebarItem.tsx`: Menu dinamis berdasarkan `src/security/sidebar/getSidebarMenu.ts`.
- `AppTopbar.tsx`: Judul halaman, indikator jam WIB server, dan menu akun pengguna.

## 6. Standar Bahasa & Aksesibilitas
- Seluruh label UI, validasi form, toast, dan empty state menggunakan **Bahasa Indonesia** yang ringkas dan profesional.
- Pastikan kontras teks minimal WCAG AA, fokus keyboard terlihat, dan setiap ikon tombol memiliki `aria-label`.

## 7. Struktur Proyek (Hexagonal Architecture + Atomic Design)
```text
├── certificates/                          # Sertifikat SSL / kredensial lokal (di-ignore Git)
├── docs/                                  # Dokumentasi arsitektur, keamanan & roadmap (branch dev)
├── infra-vpn/                             # Konfigurasi Docker FreeRADIUS & StrongSwan
├── prisma/
│   ├── migrations/
│   │   ├── <timestamp>_<migration_name>/
│   │   │   └── migration.sql
│   │   └── migration_lock.toml
│   ├── sql/
│   │   ├── 01_v_radcheck.sql              # View real-time jembatan FreeRADIUS
│   │   └── 02_grants.sql                  # Least-privilege grants vpn_mgmt & vpn_radius
│   ├── seed/
│   │   ├── data/                          # Master kelas, grup VPN, jadwal contoh, DNS whitelist
│   │   │   └── seedData.ts
│   │   ├── lib/                           # Helper seeder (prisma client, password, logger, dll.)
│   │   │   └── prisma.ts
│   │   ├── logs/                          # Output log validasi seeder
│   │   └── seeders/                       # Runner seeder per entitas (idempotent)
│   │       ├── classroomsSeeder.ts
│   │       ├── dnsWhitelistSeeder.ts
│   │       ├── examSchedulesSeeder.ts
│   │       ├── superAdminSeeder.ts
│   │       └── vpnGroupsSeeder.ts
│   ├── schema.prisma
│   └── seed.ts
├── src/
│   ├── app/
│   │   ├── (protected)/                   # Route yang membutuhkan autentikasi
│   │   │   ├── dashboard/
│   │   │   │   ├── <module>/              # vpn-accounts, exam-schedules, vpn-groups, classrooms, active-sessions, auth-logs, audit-logs
│   │   │   │   │   ├── [id]/
│   │   │   │   │   │   ├── edit/
│   │   │   │   │   │   │   └── page.tsx
│   │   │   │   │   │   └── page.tsx       # Detail view
│   │   │   │   │   ├── create/
│   │   │   │   │   │   └── page.tsx
│   │   │   │   │   └── page.tsx           # List / index view
│   │   │   │   ├── components/            # Komponen ringkasan dashboard admin
│   │   │   │   │   └── AdminDashboard.tsx
│   │   │   │   └── page.tsx
│   │   │   └── layout.tsx
│   │   ├── (public)/                      # Route publik (login admin saja)
│   │   │   ├── login/page.tsx
│   │   │   └── layout.tsx
│   │   ├── api/
│   │   │   ├── auth/
│   │   │   │   ├── login/route.ts
│   │   │   │   ├── logout/route.ts
│   │   │   │   ├── refresh-token/route.ts
│   │   │   │   └── _factory.ts
│   │   │   ├── files/
│   │   │   │   └── [documentId]/route.ts  # Private file streaming + RBAC
│   │   │   ├── public/
│   │   │   │   ├── dashboard/route.ts
│   │   │   │   ├── directory/route.ts
│   │   │   │   ├── export/route.ts        # CSV UTF-8 BOM
│   │   │   │   └── _factory.ts
│   │   │   └── <module>/
│   │   │       ├── [id]/
│   │   │       │   ├── restore/route.ts   # Action endpoints
│   │   │       │   └── route.ts           # GET, PATCH, DELETE by ID
│   │   │       ├── summary/route.ts       # Aggregation / custom query endpoints
│   │   │       ├── _factory.ts            # Dependency injection composition root
│   │   │       └── route.ts               # GET (list), POST (create)
│   │   ├── favicon.ico
│   │   ├── layout.tsx
│   │   └── page.tsx                       # Portal Publik SMPN 29 VPN Management
│   ├── core/                              # Fondasi Clean / Hexagonal Architecture
│   │   ├── base/
│   │   │   ├── BaseApiResponseDTO.ts
│   │   │   ├── BaseController.ts
│   │   │   ├── BaseEntity.ts
│   │   │   ├── BaseRepository.ts
│   │   │   ├── BaseService.ts
│   │   │   ├── BaseUploadUseCase.ts
│   │   │   ├── BaseUseCase.ts
│   │   │   ├── BaseValueObject.ts
│   │   │   ├── PaginationDTO.ts
│   │   │   └── Result.ts
│   │   ├── errors/
│   │   │   ├── AppError.ts
│   │   │   ├── errorUtils.ts
│   │   │   └── handleZodError.ts
│   │   ├── response/
│   │   ├── types/
│   │   ├── utils/
│   │   │   ├── validators/
│   │   │   │   └── validateAuthorization.ts
│   │   │   ├── CsvExportAdapter.ts
│   │   │   ├── FileStorageInterface.ts
│   │   │   ├── HttpResultHandler.ts
│   │   │   ├── LocalFileStorageService.ts
│   │   │   ├── QueryParams.ts
│   │   │   ├── RouteParamHelper.ts
│   │   │   └── runWithRequestContext.ts
│   │   └── env.ts
│   ├── libs/                              # Integrasi pihak ketiga & utilitas global
│   │   ├── constants/
│   │   ├── network/
│   │   │   └── getIpAddress.ts
│   │   ├── providers/
│   │   ├── DateUtils.ts
│   │   ├── ntHash.ts
│   │   ├── prisma.ts
│   │   ├── requestContext.ts
│   │   └── serverLog.ts
│   ├── modules/                           # Feature Modules (Hexagonal / DDD)
│   │   └── <module>/
│   │       ├── application/
│   │       │   ├── services/
│   │       │   │   └── <Module>Service.ts
│   │       │   └── usecases/
│   │       │       ├── Create<Module>UseCase.ts
│   │       │       ├── Delete<Module>UseCase.ts
│   │       │       ├── Get<Module>ByIdUseCase.ts
│   │       │       ├── Paginate<Module>sUseCase.ts
│   │       │       ├── Restore<Module>UseCase.ts
│   │       │       └── Update<Module>UseCase.ts
│   │       ├── domain/
│   │       │   ├── builders/
│   │       │   │   └── <Module>QueryBuilder.ts
│   │       │   ├── dto/
│   │       │   │   ├── <Module>RequestDTO.ts
│   │       │   │   └── <Module>ResponseDTO.ts
│   │       │   ├── entities/
│   │       │   │   └── <Module>Entity.ts
│   │       │   ├── interfaces/
│   │       │   │   └── <Module>Interfaces.ts
│   │       │   ├── mappers/
│   │       │   │   └── <Module>Mapper.ts
│   │       │   ├── policies/
│   │       │   │   └── <Module>AuthorizationPolicy.ts
│   │       │   ├── types/
│   │       │   │   ├── <Module>Filter.ts
│   │       │   │   ├── <Module>Include.ts
│   │       │   │   └── <Module>Metadata.ts
│   │       │   └── value-objects/
│   │       │       └── <Module>Code.ts
│   │       ├── infrastructure/
│   │       │   ├── http/
│   │       │   │   └── <Module>Controller.ts
│   │       │   ├── repo/
│   │       │   │   └── Prisma<Module>Repository.ts
│   │       │   └── validators/
│   │       │       └── <module>.validator.ts
│   │       └── presentation/
│   │           └── hooks/
│   │               └── use<Module>Api.ts
│   ├── sections/                          # Feature UI (Atomic Design)
│   │   └── <module>/
│   │       ├── atoms/
│   │       ├── molecules/
│   │       ├── organisms/
│   │       └── pages/
│   ├── security/                          # RBAC, Policy Engine, & Audit
│   │   ├── sidebar/
│   │   │   └── getSidebarMenu.ts
│   │   ├── auditLogger.ts
│   │   ├── AuthContext.ts
│   │   ├── cookieConfig.ts
│   │   ├── csrf.ts
│   │   ├── fieldGuard.ts
│   │   ├── Permissions.ts
│   │   ├── policyEngine.ts
│   │   ├── rateLimiter.ts
│   │   ├── rbacConfig.ts
│   │   ├── scopeGuard.ts
│   │   └── tokenService.ts
│   ├── shared/                            # Shared client utilities & API client
│   │   ├── constants/
│   │   ├── helpers/
│   │   └── lib/
│   │       └── api/
│   ├── shared-ui/                         # Design System / Reusable UI Primitives
│   │   ├── components/
│   │   │   ├── Form/
│   │   │   ├── Grid/
│   │   │   └── <Primitive>.tsx
│   │   └── layout/
│   │       ├── sidebar/
│   │       │   └── RecursiveSidebarItem.tsx
│   │       ├── AppLayout.tsx
│   │       ├── AppSidebar.tsx
│   │       └── AppTopbar.tsx
│   ├── styles/
│   └── proxy.ts
├── .editorconfig
├── .env.example
├── .gitignore
├── AGENTS.md
├── biome.json
├── CLAUDE.md
├── cleanTree.ps1
├── commitlint.config.mjs
├── next.config.ts
├── package.json
├── prisma.config.ts
├── README.md
├── tsconfig.json
└── vitest.config.ts
```
