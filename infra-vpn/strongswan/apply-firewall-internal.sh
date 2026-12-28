#!/bin/sh
set -eu

VPN_SUBNET="${VPN_SUBNET:-10.10.0.0/22}"
DNS_IP="${DNS_IP:-172.28.0.2}"
TARGET_IP="${TARGET_IP:-192.168.100.244}"
ISOLATE_EXAM_ONLY="${ISOLATE_EXAM_ONLY:-false}"
OUT_IF="$(ip route | awk '/default/ {print $5; exit}')"

# 1. NAT MASQUERADE otomatis agar trafik VPN keluar lewat interface default container
iptables -t nat -C POSTROUTING -s "${VPN_SUBNET}" -o "${OUT_IF}" -j MASQUERADE 2>/dev/null || \
  iptables -t nat -A POSTROUTING -s "${VPN_SUBNET}" -o "${OUT_IF}" -j MASQUERADE

# 2. Reset chain isolasi (tanpa menghapus rule FORWARD container lain)
iptables -N SMPN29_ISOLATE 2>/dev/null || iptables -F SMPN29_ISOLATE
iptables -A SMPN29_ISOLATE -m conntrack --ctstate INVALID -j DROP
iptables -A SMPN29_ISOLATE -m conntrack --ctstate RELATED,ESTABLISHED -j ACCEPT

# Izinkan DNS whitelist dan dokploy-traefik (80/443)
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

# Kaitkan chain di posisi paling atas FORWARD tanpa duplikasi
iptables -D FORWARD -j SMPN29_ISOLATE 2>/dev/null || true
iptables -I FORWARD 1 -j SMPN29_ISOLATE

echo "SMPN29 firewall applied (subnet=${VPN_SUBNET}, out=${OUT_IF}, isolate=${ISOLATE_EXAM_ONLY})"
