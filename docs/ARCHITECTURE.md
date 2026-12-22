# ARCHITECTURE.md — Hexagonal Architecture & Topologi Sistem

## 1. Topologi Infrastruktur End-to-End
Aplikasi berjalan di atas VM Linux Debian (`Docker-Host`, IP LAN `192.168.100.244`) di Hyper-V Windows Server 2019, terpisah menjadi tiga jaringan Docker yang saling terkontrol:

```text
Internet / Admin Browser
        │ HTTPS
        ▼
Cloudflare Tunnel HA (smpn29-cloudflared-1 & smpn29-cloudflared-2, QUIC)
        │ dokploy-network
        ▼
dokploy-traefik:80 ────────► smpn29-vpn-mgmt:3000 (Next.js 16.5.3)
        ▲                             │ smpn29-db-network (role: vpn_mgmt)
        │                             ▼
        │                    smpn29-postgres:5432  [ db: vpn_db ]
        │                             ▲
        │ HTTP/HTTPS (80/443)         │ smpn29-db-network (role: vpn_radius)
        │                    smpn29-vpn-radius:1812,1813 (FreeRADIUS)
        │                             ▲
Perangkat Siswa (IKEv2)               │ smpn29-vpn-network (172.28.0.0/24)
   UDP 500/4500                       │ RADIUS (eap-radius)
        └────► smpn29-vpn-ikev2 (172.28.0.3, pool 10.10.0.0/22)
                      │ DNS query
                      ▼
               smpn29-vpn-dns (172.28.0.2, dnsmasq whitelist)
                      └─ ujian.smpn29jkt.sch.id -> 192.168.100.244
                      └─ * -> 0.0.0.0
```

### Segmentasi Jaringan Docker
- **`dokploy-network`**: Menghubungkan `cloudflared`, `dokploy-traefik`, `smpn29-vpn-mgmt`, dan aplikasi ujian (`smpn29-cbt-app`).
- **`smpn29-db-network`**: Jaringan internal terisolasi berisi `smpn29-postgres`, `smpn29-pgbouncer`, `smpn29-vpn-mgmt`, dan `smpn29-vpn-radius`. StrongSwan (`smpn29-vpn-ikev2`) **tidak** terhubung ke jaringan database.
- **`smpn29-vpn-network` (`172.28.0.0/24`)**: Jaringan privat komunikasi `smpn29-vpn-dns` (`172.28.0.2`), `smpn29-vpn-ikev2` (`172.28.0.3`), dan `smpn29-vpn-radius` (`172.28.0.4`).

## 2. Arsitektur Aplikasi (Hexagonal / Ports & Adapters)
Setiap fitur berada di dalam `src/modules/<module>/` dan dibagi menjadi empat layer tegas:

| Layer | Direktori | Tanggung Jawab | Aturan Dependensi |
| :--- | :--- | :--- | :--- |
| **Domain** | `domain/` | Entity, Value Object, DTO, Mapper, Query Builder, Authorization Policy, Port Interfaces | Murni TypeScript — tidak boleh mengimpor Prisma, Next.js, React, atau library HTTP |
| **Application** | `application/` | UseCase (`Create`, `Update`, `GetById`, `Paginate`, `Delete`, `Restore`) & Service orkestrasi | Hanya bergantung pada `domain/` dan `src/core/` |
| **Infrastructure** | `infrastructure/` | Repository Prisma (Adapter), HTTP Controller, Zod Validator | Mengimplementasikan interface `domain/`, memanggil `prisma`, mengembalikan `Result<T, AppError>` |
| **Presentation** | `presentation/` + `src/sections/` | Hook API klien (`use<Module>Api.ts`) dan komponen UI Atomic Design | Mengonsumsi `/api/*` melalui `src/shared/lib/api/` dan memakai primitive `src/shared-ui/` |

### Struktur Core Bersama (`src/core/`)
- `base/`: `BaseEntity`, `BaseValueObject`, `BaseRepository`, `BaseService`, `BaseUseCase`, `BaseUploadUseCase`, `BaseController`, `PaginationDTO`, `BaseApiResponseDTO`, `Result`.
- `errors/`: `AppError`, `ApiError`, `DomainError`, `ValidationError`, `OptimisticLockError`, `handleZodError`, `errorUtils`.
- `utils/`: `HttpResultHandler`, `CsvExportAdapter`, `FileStorageInterface`, `LocalFileStorageService`, `QueryParams`, `RouteParamHelper`, `runWithRequestContext`, `validators/validateAuthorization`.
- `env.ts`: Validasi environment variable saat startup memakai Zod.

## 3. Composition Root (`_factory.ts`)
Setiap route API di `src/app/api/<module>/_factory.ts` bertindak sebagai *composition root* yang merangkai dependency secara eksplisit (DI manual tanpa framework tambahan):
`prisma` → `<Module>Repository` → `<Action><Module>UseCase` → `<Module>Controller`.

Keuntungannya, unit test pada layer `application/` dan `domain/` dapat menyuntikkan mock repository secara langsung tanpa menyentuh PostgreSQL.

## 4. Siklus Request Terproteksi
1. `src/proxy.ts` (Next.js 16) menyuntikkan security headers (CSP, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`) dan memeriksa cookie sesi untuk path `/dashboard/:path*`.
2. Route handler memanggil `_factory.ts` dan meneruskan request ke Controller.
3. Controller memvalidasi CSRF (untuk mutasi), mengekstrak `AuthContext`, mengevaluasi RBAC & scope (`policyEngine.ts`, `scopeGuard.ts`), serta memvalidasi payload via Zod.
4. UseCase menjalankan logika domain (invariant entity, pembangkitan `NT-Password`, pengecekan optimistic locking `version`) lalu menyimpan via Repository Port dan menulis `audit_logs`.
5. `fieldGuard.ts` menyaring field sensitif sebelum `HttpResultHandler` memetakan `Result<T, AppError>` menjadi JSON standar.

## 5. Isolasi Firewall VPN
Container `smpn29-vpn-ikev2` memasang aturan `iptables` saat startup (`entrypoint.sh`) untuk subnet siswa `10.10.0.0/22`:
- `ACCEPT` ke `172.28.0.2` UDP/TCP port `53` (DNS whitelist).
- `ACCEPT` ke `192.168.100.244` TCP port `80` dan `443` (`dokploy-traefik`).
- `DROP` seluruh trafik lain (internet umum, DNS eksternal, DoH via IP langsung, port admin `:22`/`:3000`, serta antarperangkat siswa).
