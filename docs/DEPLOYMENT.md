# DEPLOYMENT.md — Panduan Deployment Dokploy, Traefik & Cloudflare Tunnel

## 1. Prasyarat Infrastruktur
- VM Debian (`Docker-Host`, IP statis `192.168.100.244`) di Hyper-V Windows Server 2019.
- Stack `~/infra-smpn29` berjalan sehat: `smpn29-postgres`, `smpn29-pgbouncer`, `smpn29-monitor` (Dozzle `:8080`), `smpn29-db-backup`, `smpn29-cloudflared-1`, `smpn29-cloudflared-2`.
- Stack `~/infra-vpn` berjalan sehat: `smpn29-vpn-dns`, `smpn29-vpn-radius`, `smpn29-vpn-ikev2` (dengan sertifikat TLS valid `vpn.smpn29jkt.sch.id`).
- Database `vpn_db` sudah dibuat dengan role `vpn_mgmt` dan `vpn_radius`, serta `schema.sql` resmi FreeRADIUS sudah diimpor.

## 2. Environment Variables Produksi (Dashboard Dokploy)
Set di menu **Environment** service `smpn29-vpn-mgmt` (jangan pernah commit ke Git):
```env
NODE_ENV=production
APP_URL=https://vpn-mgmt.smpn29jkt.sch.id
DATABASE_URL=postgresql://vpn_mgmt:<PASSWORD_ACAK>@smpn29-postgres:5432/vpn_db?schema=public
JWT_ACCESS_SECRET=<64-hex-random>
JWT_REFRESH_SECRET=<64-hex-random-berbeda>
CSRF_SECRET=<32-hex-random>
STORAGE_LOCAL_DIR=/app/storage
VPN_TARGET_TRAEFIK_IP=192.168.100.244
```

## 3. Konfigurasi Network & Volume Container
Container `smpn29-vpn-mgmt` harus terpasang pada dua jaringan Docker eksternal:
- **`dokploy-network`**: agar `dokploy-traefik:80` dapat meneruskan request dari Cloudflare Tunnel.
- **`smpn29-db-network`**: agar Prisma dapat menjangkau `smpn29-postgres:5432`.

Mount volume persisten untuk berkas upload/dokumen privat:
- `/var/lib/smpn29/vpn-mgmt-storage` → `/app/storage`

## 4. Mapping Cloudflare Tunnel & Dokploy Domains
1. Di **Cloudflare Zero Trust > Networks > Tunnels > Public Hostname**, tambahkan:
   - Subdomain: `vpn-mgmt` | Domain: `smpn29jkt.sch.id` | Type: `HTTP` | Service: `dokploy-traefik:80`
   - Disarankan aktifkan **Cloudflare Access** (OTP email khusus admin/panitia) di depan hostname ini sebagai lapisan pertahanan tambahan.
2. Di **Dokploy > Projects > SMPN29-Apps > `smpn29-vpn-mgmt` > Domains**, tambahkan:
   - Host: `vpn-mgmt.smpn29jkt.sch.id`
   - Container Port: `3000`
   - HTTPS: **Nonaktifkan** (enkripsi TLS ditangani oleh Cloudflare Tunnel untuk mencegah *redirect loop*).

## 5. Catatan Sertifikat & Port Forwarding Server VPN
- Cloudflare Tunnel **tidak** meneruskan trafik inbound UDP publik untuk IKEv2.
- Arahkan record DNS `vpn.smpn29jkt.sch.id` ke IP publik sekolah/VPS dengan status **DNS Only (awan abu-abu)** dan lakukan *port forward* **UDP `500`** serta **UDP `4500`** menuju `192.168.100.244`.
- Perbarui sertifikat TLS Let's Encrypt `vpn.smpn29jkt.sch.id` secara otomatis dengan Certbot DNS-01 Cloudflare dan reload StrongSwan setelah pembaruan.

## 6. Checklist Go-Live
- [ ] `npx prisma migrate deploy` berhasil dan view `v_radcheck` tersedia dengan grant `SELECT` ke `vpn_radius`.
- [ ] Akun `SUPER_ADMIN` awal dibuat dengan password acak kuat; endpoint registrasi publik dinonaktifkan.
- [ ] Uji `docker exec smpn29-vpn-radius radtest -t mschap <user> <pass> 127.0.0.1 0 "$RADIUS_SECRET"` mengembalikan `Access-Accept` untuk akun aktif dan `Access-Reject` setelah dinonaktifkan dari web UI.
- [ ] Uji isolasi perangkat VPN: `ujian.smpn29jkt.sch.id` terbuka, `google.com` dan akses langsung IP eksternal terblokir.
- [ ] Verifikasi dump `vpn_db` muncul di arsip harian `smpn29-db-backup`.
- [ ] Pantau log container real-time lewat Dozzle (`ssh -L 8080:127.0.0.1:8080 rahman@192.168.100.244`).
