#!/bin/sh
set -eu

VPN_DOMAIN="${VPN_DOMAIN:-vpn.smpn29jkt.sch.id}"
VPN_POOL_CIDR="${VPN_POOL_CIDR:-10.10.0.0/22}"
VPN_DNS_IP="${VPN_DNS_IP:-172.28.0.2}"
VPN_RADIUS_IP="${VPN_RADIUS_IP:-172.28.0.4}"
TRAEFIK_HOST_IP="${TRAEFIK_HOST_IP:-192.168.100.244}"

if [ -z "${RADIUS_SHARED_SECRET:-}" ]; then
  echo "ERROR: RADIUS_SHARED_SECRET wajib diisi." >&2
  exit 1
fi

# 1. Aktifkan IP forwarding
sysctl -w net.ipv4.ip_forward=1 >/dev/null

# 2. Pasang sertifikat TLS Let's Encrypt ke direktori swanctl
mkdir -p /etc/swanctl/x509 /etc/swanctl/private /etc/swanctl/x509ca /etc/swanctl/conf.d
cp /certs/fullchain.pem /etc/swanctl/x509/server.pem
cp /certs/privkey.pem /etc/swanctl/private/server.key
cp /certs/chain.pem /etc/swanctl/x509ca/chain.pem
chmod 600 /etc/swanctl/private/server.key

# Ekspor hanya sertifikat publik CA/chain ke folder bersama web admin (tanpa private key)
if [ -d /export-ca ] && [ -f /certs/chain.pem ]; then
  cp /certs/chain.pem /export-ca/ca.crt
  chmod 644 /export-ca/ca.crt
fi

# 3. Konfigurasi plugin eap-radius di StrongSwan
cat >/etc/strongswan.d/charon/eap-radius.conf <<EOF
eap-radius {
  load = yes
  accounting = yes
  accounting_requires_vip = yes
  servers {
    primary {
      address = ${VPN_RADIUS_IP}
      secret = ${RADIUS_SHARED_SECRET}
      auth_port = 1812
      acct_port = 1813
      nas_identifier = smpn29-vpn-ikev2
    }
  }
}
EOF

# 4. Konfigurasi koneksi IKEv2 (EAP-MSCHAPv2 via RADIUS, pool 10.10.0.0/22)
cat >/etc/swanctl/conf.d/smpn29-ikev2.conf <<EOF
connections {
  ikev2-eap-radius {
    version = 2
    proposals = aes256gcm16-prfsha384-ecp384,aes256-sha256-modp2048,aes128-sha256-ecp256
    local_addrs = %any
    pools = smpn29_pool
    send_cert = always
    dpd_delay = 30s
    dpd_timeout = 120s
    fragmentation = yes
    unique = never

    local {
      auth = pubkey
      certs = server.pem
      id = ${VPN_DOMAIN}
    }

    remote {
      auth = eap-radius
      eap_id = %any
    }

    children {
      net {
        local_ts = 0.0.0.0/0
        esp_proposals = aes256gcm16-ecp384,aes256-sha256-modp2048,aes128-sha256
        dpd_action = clear
        close_action = clear
      }
    }
  }
}

pools {
  smpn29_pool {
    addrs = ${VPN_POOL_CIDR}
    dns = ${VPN_DNS_IP}
  }
}
EOF

# 5. Isolasi firewall ketat untuk subnet siswa (10.10.0.0/22)
#    - Izinkan hanya DNS whitelist ke 172.28.0.2:53 (UDP/TCP)
#    - Izinkan hanya HTTP/HTTPS ke Traefik 192.168.100.244:80,443
#    - DROP seluruh trafik lainnya (internet, DoH, port admin, antar-siswa)
iptables -F FORWARD
iptables -A FORWARD -m conntrack --ctstate ESTABLISHED,RELATED -j ACCEPT
iptables -A FORWARD -s "${VPN_POOL_CIDR}" -d "${VPN_DNS_IP}" -p udp --dport 53 -j ACCEPT
iptables -A FORWARD -s "${VPN_POOL_CIDR}" -d "${VPN_DNS_IP}" -p tcp --dport 53 -j ACCEPT
iptables -A FORWARD -s "${VPN_POOL_CIDR}" -d "${TRAEFIK_HOST_IP}" -p tcp -m multiport --dports 80,443 -j ACCEPT
iptables -A FORWARD -s "${VPN_POOL_CIDR}" -j DROP

# NAT trafik keluar siswa ke IP interface container menuju Traefik
iptables -t nat -F POSTROUTING
iptables -t nat -A POSTROUTING -s "${VPN_POOL_CIDR}" -d "${TRAEFIK_HOST_IP}" -j MASQUERADE

# 6. Jalankan charon di background sebentar untuk memuat swanctl, lalu wait
/usr/lib/ipsec/charon &
CHARON_PID=$!

for i in $(seq 1 20); do
  if [ -S /var/run/charon.vici ]; then
    break
  fi
  sleep 0.5
done

swanctl --load-all
echo "StrongSwan IKEv2 (eap-radius) aktif untuk ${VPN_DOMAIN}, pool ${VPN_POOL_CIDR}."

wait "${CHARON_PID}"
