# DEPLOYMENT.md — Panduan Deployment Dokploy, Traefik & Cloudflare Tunnel

## 1. Prasyarat Infrastruktur
- VM Debian (`Docker-Host`, IP statis `192.168.100.244`) di Hyper-V Windows Server 2019.
- Stack `~/infra-smpn29` berjalan sehat: `smpn29-postgres`, `smpn29-pgbouncer`, `smpn29-monitor` (Dozzle `:8080`), `smpn29-db-backup`, `smpn29-cloudflared-1`, `smpn29-cloudflared-2`.
- Stack `~/infra-vpn` berjalan sehat: `smpn29-vpn-dns`, `smpn29-vpn-radius`, `smpn29-vpn-ikev2` (dengan sertifikat TLS valid `vpn.smpn29jkt.sch.id`).
- Database `vpn_db` sudah dibuat dengan role `vpn_mgmt` dan `vpn_radius`, serta `schema.sql` resmi FreeRADIUS sudah diimpor.

## 2. Environment Variables Produksi (Dashboard Dokploy)
Set di menu **Environment** service `smpn29-vpn-admin` (jangan pernah commit ke Git):
```env
NODE_ENV=production
PORT=3002
PM2_INSTANCES=1
APP_URL=https://vpn-admin.smpn29jkt.sch.id
DATABASE_URL=postgresql://vpn_mgmt:<PASSWORD_ACAK>@smpn29-postgres:5432/vpn_db?schema=public
JWT_ACCESS_SECRET=<64-hex-random>
JWT_REFRESH_SECRET=<64-hex-random-berbeda>
COOKIE_SECURE=true
RUN_SEED=true
STORAGE_DIR=/app/storage
VPN_SERVER_HOST=vpn.smpn29jkt.sch.id
VPN_DNS_WHITELIST_TARGET_IP=192.168.100.244
```
> **Catatan `PM2_INSTANCES=1`:** Rate limiter login (`src/security/rateLimiter.ts`) berbasis memori (`Map` in-process). Pertahankan `PM2_INSTANCES=1` untuk deployment single-node agar batas percobaan login tetap konsisten.

## 3. Konfigurasi Network, Healthcheck & Volume Container
Container `smpn29-vpn-admin` harus terpasang pada dua jaringan Docker eksternal:
- **`dokploy-network`**: agar `dokploy-traefik:80` dapat meneruskan request dari Cloudflare Tunnel.
- **`smpn29-db-network`**: agar Prisma dapat menjangkau `smpn29-postgres:5432`.

Healthcheck container (`Dockerfile` dan `docker-compose-vpn-admin.yml`) menargetkan endpoint publik ringan:
- `GET http://127.0.0.1:3002/api/health` (liveness probe, `Cache-Control: no-store`, tanpa koneksi DB agar restart DB sesaat tidak memicu restart loop aplikasi).

Mount volume persisten:
- `vpn_admin_storage` → `/app/storage`
- `vpn_admin_logs` → `/app/logs`

## 4. Mapping Cloudflare Tunnel & Dokploy Domains
1. Di **Cloudflare Zero Trust > Networks > Tunnels > Public Hostname**, tambahkan:
   - Subdomain: `vpn-admin` | Domain: `smpn29jkt.sch.id` | Type: `HTTP` | Service: `dokploy-traefik:80`
   - Disarankan aktifkan **Cloudflare Access** (OTP email khusus admin/panitia) di depan hostname ini sebagai lapisan pertahanan tambahan.
2. Di **Dokploy > Projects > SMPN29-Apps > `smpn29-vpn-admin` > Domains**, tambahkan:
   - Host: `vpn-admin.smpn29jkt.sch.id`
   - Container Port: `3002`
   - HTTPS: **Nonaktifkan** (enkripsi TLS ditangani oleh Cloudflare Tunnel untuk mencegah *redirect loop*).

### Kebijakan CSP `/login` & Injeksi Script Edge Cloudflare
- `src/proxy.ts` menetapkan header CSP ketat (`default-src 'self'`, `script-src 'self' 'unsafe-inline'`, `frame-ancestors 'none'`, `base-uri 'self'`, `form-action 'self'`).
- Jika DevTools melaporkan 1 script `(blocked:csp)` berawalan path `vce/...` pada halaman `/login`, script tersebut bukan berasal dari kode aplikasi melainkan injeksi otomatis di edge Cloudflare (mis. Web Analytics / beacon / Rocket Loader). **Jangan** melonggarkan CSP dengan wildcard `*` atau `'unsafe-eval'`.
- Untuk menghilangkan error console tersebut di Cloudflare Dashboard: nonaktifkan **Web Analytics (Automatic Setup)**, **Rocket Loader**, dan **Email Address Obfuscation** untuk subdomain `vpn-admin.smpn29jkt.sch.id` (atau buat Configuration Rule khusus hostname admin).

## 5. Operasional Seed, Backup & Restore di `Docker-Host`
`docker-compose-vpn-admin.yml` menyediakan service profile opsional `ops` (`vpn-admin-ops`, tidak ikut menyala saat `docker compose up -d` biasa) untuk menjalankan utilitas database di jaringan `smpn29-db-network`:

```bash
# Seed grup VPN idempotent (dan admin bila SEED_SUPER_ADMIN_PASSWORD diset di env sementara)
docker compose -f docker-compose-vpn-admin.yml --profile ops run --rm vpn-admin-ops prisma/seed.ts

# Membuat/reset akun SUPER_ADMIN secara interaktif (tanpa menyimpan password di .env atau Git)
docker compose -f docker-compose-vpn-admin.yml --profile ops run --rm vpn-admin-ops prisma/seed/seed-admin.ts

# Backup JSON (menangani BigInt, mengecualikan refresh_tokens) ke ./backups/
docker compose -f docker-compose-vpn-admin.yml --profile ops run --rm vpn-admin-ops prisma/seed/backup-db.ts

# Restore interaktif dari ./backups/
docker compose -f docker-compose-vpn-admin.yml --profile ops run --rm vpn-admin-ops prisma/seed/restore-db.ts
```

> **Catatan Migrasi VPN:** Migrasi backend VPN dari container lama ke **StrongSwan (`eap-radius`) + FreeRADIUS (`rlm_sql_postgresql`)** dikerjakan pada tahap terpisah setelah dashboard admin terverifikasi penuh.

## 6. Catatan Sertifikat & Port Forwarding Server VPN
- Cloudflare Tunnel **tidak** meneruskan trafik inbound UDP publik untuk IKEv2.
- Arahkan record DNS `vpn.smpn29jkt.sch.id` ke IP publik sekolah/VPS dengan status **DNS Only (awan abu-abu)** dan lakukan *port forward* **UDP `500`** serta **UDP `4500`** menuju `192.168.100.244`.
- Perbarui sertifikat TLS Let's Encrypt `vpn.smpn29jkt.sch.id` secara otomatis dengan Certbot DNS-01 Cloudflare dan reload StrongSwan setelah pembaruan.

## 7. Checklist Go-Live
- [ ] `npx prisma migrate deploy` berhasil dan view `v_radcheck` tersedia dengan grant `SELECT` ke `vpn_radius`.
- [ ] Endpoint `GET /api/health` mengembalikan HTTP `200` (`{ "status": "ok", "timestamp": "..." }`).
- [ ] Akun `SUPER_ADMIN` awal dibuat dengan password acak kuat via `seed-admin.ts` (atau env sementara); endpoint registrasi publik tidak ada.
- [ ] Uji `docker exec smpn29-vpn-radius radtest -t mschap <user> <pass> 127.0.0.1 0 "$RADIUS_SECRET"` mengembalikan `Access-Accept` untuk akun aktif dan `Access-Reject` setelah dinonaktifkan dari web UI.
- [ ] Uji isolasi perangkat VPN: `ujian.smpn29jkt.sch.id` terbuka, `google.com` dan akses langsung IP eksternal terblokir.
- [ ] Verifikasi dump `vpn_db` muncul di arsip harian `smpn29-db-backup`.
- [ ] Pantau log container real-time lewat Dozzle (`ssh -L 8080:127.0.0.1:8080 rahman@192.168.100.244`).
