#!/bin/sh
set -e

mkdir -p /app/logs /app/storage "${PM2_HOME:-/home/nextjs/.pm2}"

# Normalisasi host PostgreSQL jika .env masih memakai localhost/127.0.0.1:5432
if [ -n "${DATABASE_URL:-}" ]; then
  export DATABASE_URL="$(printf '%s' "$DATABASE_URL" | sed -E 's/@(127\.0\.0\.1|localhost):5432\//@smpn29-postgres:5432\//g')"
fi

# Pastikan variabel wajib tersedia sebelum PM2 dijalankan
for var in DATABASE_URL JWT_ACCESS_SECRET JWT_REFRESH_SECRET; do
  eval "val=\${$var:-}"
  if [ -z "$val" ]; then
    echo "[entrypoint] ERROR: Variabel $var belum diset."
    exit 1
  fi
done

# Jalankan seeder idempotent dengan retry ringan (matikan via RUN_SEED=false)
if [ "${RUN_SEED:-true}" = "true" ]; then
  echo "[entrypoint] Menjalankan seeder database (idempotent)..."
  seed_ok=0
  attempt=1
  while [ "$attempt" -le 5 ]; do
    if ./node_modules/.bin/tsx /app/prisma/seed.ts; then
      seed_ok=1
      break
    fi
    echo "[entrypoint] Seeder gagal pada percobaan $attempt/5, mencoba ulang dalam 2 detik..."
    attempt=$((attempt + 1))
    sleep 2
  done
  if [ "$seed_ok" -ne 1 ]; then
    echo "[entrypoint] WARNING: Seeder tidak berhasil setelah 5 percobaan. Aplikasi tetap dijalankan."
  fi
fi

# Jalankan Next.js standalone melalui PM2 di foreground
exec pm2-runtime start /app/ecosystem.config.cjs --env production
