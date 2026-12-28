#!/usr/bin/env bash
set -euo pipefail

VPN_DNS_NAME="${VPN_DNS_NAME:-vpn.smpn29jkt.sch.id}"
VPN_SUBNET="${VPN_SUBNET:-10.10.0.0/22}"
DNS_IP="${DNS_IP:-172.28.0.2}"
RADIUS_IP="${RADIUS_IP:-172.28.0.4}"
TARGET_IP="${TARGET_IP:-192.168.100.244}"
ISOLATE_EXAM_ONLY="${ISOLATE_EXAM_ONLY:-false}"
OUT_IF="$(ip route | awk '/default/ {print $5; exit}')"

if [ -z "${RADIUS_SECRET:-}" ]; then
  echo "ERROR: RADIUS_SECRET wajib diisi." >&2
  exit 1
fi

# 1. Konfigurasi plugin eap-radius di StrongSwan
cat > /etc/strongswan.d/charon/eap-radius.conf <<INNER_EOF
eap-radius {
    load = yes
    accounting = yes
    servers {
        smpn29 {
            address = ${RADIUS_IP}
            secret = "${RADIUS_SECRET}"
            auth_port = 1812
            acct_port = 1813
        }
    }
}
INNER_EOF

# 2. Konfigurasi IKEv2 (fragmentation + modp4096 untuk menghindari putaran N(INVAL_KE))
cat > /etc/ipsec.conf <<INNER_EOF
config setup
    charondebug="ike 1, knl 1, cfg 1"
    uniqueids=never

conn smpn29-ikev2
    auto=add
    compress=no
    type=tunnel
    keyexchange=ikev2
    ike=aes256gcm16-prfsha384-modp4096,aes256gcm16-prfsha384-ecp384,aes256-sha256-modp2048!
    esp=aes256gcm16-modp4096,aes256gcm16-ecp384,aes256-sha256-modp2048!
    fragmentation=yes
    forceencaps=yes
    dpdaction=clear
    dpddelay=300s
    rekey=no
    left=%any
    leftid=@${VPN_DNS_NAME}
    leftcert=fullchain.pem
    leftsendcert=always
    leftsubnet=0.0.0.0/0
    right=%any
    rightid=%any
    rightauth=eap-radius
    rightsourceip=${VPN_SUBNET}
    rightdns=${DNS_IP}
    rightsendcert=never
    eap_identity=%identity
INNER_EOF

echo ': RSA "privkey.pem"' > /etc/ipsec.secrets
chmod 600 /etc/ipsec.secrets

# 3. Terapkan firewall tunggal (tidak menimpa chain FORWARD secara destruktif)
if [ -x /usr/local/bin/apply-firewall-internal.sh ]; then
  VPN_SUBNET="${VPN_SUBNET}" \
  DNS_IP="${DNS_IP}" \
  TARGET_IP="${TARGET_IP}" \
  ISOLATE_EXAM_ONLY="${ISOLATE_EXAM_ONLY}" \
  /usr/local/bin/apply-firewall-internal.sh
else
  iptables -t nat -C POSTROUTING -s "${VPN_SUBNET}" -o "${OUT_IF}" -j MASQUERADE 2>/dev/null || \
    iptables -t nat -A POSTROUTING -s "${VPN_SUBNET}" -o "${OUT_IF}" -j MASQUERADE

  iptables -N SMPN29_ISOLATE 2>/dev/null || iptables -F SMPN29_ISOLATE
  iptables -A SMPN29_ISOLATE -m conntrack --ctstate INVALID -j DROP
  iptables -A SMPN29_ISOLATE -m conntrack --ctstate RELATED,ESTABLISHED -j ACCEPT
  iptables -A SMPN29_ISOLATE -s "${VPN_SUBNET}" -d "${DNS_IP}" -p udp --dport 53 -j ACCEPT
  iptables -A SMPN29_ISOLATE -s "${VPN_SUBNET}" -d "${DNS_IP}" -p tcp --dport 53 -j ACCEPT
  iptables -A SMPN29_ISOLATE -s "${VPN_SUBNET}" -d "${TARGET_IP}" -p tcp --dport 80 -j ACCEPT
  iptables -A SMPN29_ISOLATE -s "${VPN_SUBNET}" -d "${TARGET_IP}" -p tcp --dport 443 -j ACCEPT

  if [ "${ISOLATE_EXAM_ONLY}" = "true" ]; then
    iptables -A SMPN29_ISOLATE -s "${VPN_SUBNET}" -j DROP
    iptables -A SMPN29_ISOLATE -d "${VPN_SUBNET}" -j DROP
  else
    iptables -A SMPN29_ISOLATE -s "${VPN_SUBNET}" -j ACCEPT
    iptables -A SMPN29_ISOLATE -d "${VPN_SUBNET}" -j ACCEPT
  fi

  iptables -D FORWARD -j SMPN29_ISOLATE 2>/dev/null || true
  iptables -I FORWARD 1 -j SMPN29_ISOLATE
fi

exec ipsec start --nofork
