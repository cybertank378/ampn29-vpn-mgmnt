# ARCHITECTURE.md — Hexagonal Architecture & Topologi Sistem

## 1. Topologi Infrastruktur End-to-End
Aplikasi berjalan di atas VM Linux Debian (`Docker-Host`, IP statis `192.168.100.244`) di Hyper-V Windows Server 2019:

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
        │ HTTP/HTTPS (80/443)         │ smpn29-db-network (role: vpn_radius, pool 2-10)
        │                    smpn29-vpn-radius:1812,1813 (FreeRADIUS)
        │                             ▲
Perangkat Siswa (IKEv2)               │ smpn29-vpn-network (172.28.0.0/24)
   UDP 500/4500                       │ RADIUS (eap-radius)
   login: username = NIS              │
        └────► smpn29-vpn-ikev2 (172.28.0.3, pool 10.10.0.0/22)
                      │ DNS query
                      ▼
               smpn29-vpn-dns (172.28.0.2, dnsmasq whitelist)
                      └─ ujian.smpn29jkt.sch.id -> 192.168.100.244
                      └─ * -> 0.0.0.0
```

### Segmentasi Jaringan Docker
- **`dokploy-network`**: `cloudflared`, `dokploy-traefik`, `smpn29-vpn-mgmt`, dan aplikasi ujian (`smpn29-cbt-app`).
- **`smpn29-db-network`**: `smpn29-postgres`, `smpn29-pgbouncer`, `smpn29-vpn-mgmt`, dan `smpn29-vpn-radius` (terhubung langsung ke `smpn29-postgres:5432`, tanpa PgBouncer). StrongSwan (`smpn29-vpn-ikev2`) **tidak** berada di jaringan database.
- **`smpn29-vpn-network` (`172.28.0.0/24`)**: `smpn29-vpn-dns` (`172.28.0.2`), `smpn29-vpn-ikev2` (`172.28.0.3`), dan `smpn29-vpn-radius` (`172.28.0.4`).

## 2. Fokus Domain Aplikasi
`smpn29-vpn-mgmt` hanya memiliki **1 jenis admin pengelola** (login ke web dashboard via `username`) dan mengelola **akun VPN siswa** (`vpn_accounts`, `username` = **NIS**).

## 3. Arsitektur Aplikasi (Hexagonal / Ports & Adapters)
Setiap fitur berada di dalam `src/modules/<module>/`:

| Layer | Direktori | Tanggung Jawab |
| :--- | :--- | :--- |
| **Domain** | `domain/` | Entity, Value Object, DTO, Mapper, Query Builder (`<Module>QueryBuilder.ts`), Port Interfaces (murni TypeScript) |
| **Application** | `application/` | Service & UseCase yang mengoordinasikan domain dan port interface |
| **Infrastructure** | `infrastructure/` | `repo/` (Prisma singleton `@/libs/prisma`), `http/` (Controller), `validators/` (Zod) |
| **Presentation** | `presentation/hooks/` + `src/sections/` | Hook API klien & UI Atomic Design memakai primitives `src/shared-ui/` |

Composition root berada di `src/app/api/<module>/_factory.ts`.

## 4. Siklus Request Terproteksi
1. `src/proxy.ts` menyuntikkan security headers (CSP, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`) dan mengarahkan `/dashboard/*` ke `/login` jika cookie sesi tidak ada.
2. Controller memvalidasi CSRF (untuk mutasi), memverifikasi sesi admin via `requireAuth()`, dan memvalidasi payload via Zod.
3. Service/UseCase menjalankan invariant domain, memanggil Repository (`@/libs/prisma` + `<Module>QueryBuilder`), dan mencatat mutasi penting ke `audit_logs`.
4. `fieldGuard.ts` menyaring field sensitif (`passwordHash`, `ntPassword`, `tokenHash`) sebelum respons dikirim.

## 5. Isolasi Firewall VPN
Container `smpn29-vpn-ikev2` memasang aturan `iptables` untuk subnet siswa `10.10.0.0/22`:
- `ACCEPT` ke `172.28.0.2` UDP/TCP port `53` (DNS whitelist).
- `ACCEPT` ke `192.168.100.244` TCP port `80` dan `443` (`dokploy-traefik`).
- `DROP` seluruh trafik lain.
