# =============================================================================
# SMPN 29 VPN Admin (ampn29-vpn-mgmnt) — Multi-Stage Dockerfile (Node 24 + PM2)
# =============================================================================
ARG NODE_VERSION=24

FROM node:${NODE_VERSION}-alpine AS base
WORKDIR /app
RUN apk add --no-cache libc6-compat openssl

FROM base AS deps
RUN apk add --no-cache python3 make g++
COPY package.json package-lock.json ./
RUN npm ci

FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

ENV NEXT_TELEMETRY_DISABLED=1
# Placeholder hanya untuk prisma generate & compile-time build (tidak dipakai saat runtime)
ENV DATABASE_URL="postgresql://placeholder:placeholder@localhost:5432/vpn_db?schema=public"
RUN npx prisma generate && npm run build

FROM node:${NODE_VERSION}-alpine AS runner
WORKDIR /app

RUN apk add --no-cache libc6-compat openssl wget git \
    && npm install -g pm2 \
    && addgroup --system --gid 1001 nodejs \
    && adduser --system --uid 1001 nextjs \
    && mkdir -p /app/logs /app/storage /app/certs /home/nextjs/.pm2 \
    && chown -R nextjs:nodejs /app/logs /app/storage /app/certs /home/nextjs/.pm2

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3002
ENV HOSTNAME="0.0.0.0"
ENV STORAGE_DIR="/app/storage"
ENV PM2_HOME="/home/nextjs/.pm2"

COPY --from=deps --chown=nextjs:nodejs /app/node_modules ./node_modules
COPY --from=builder --chown=nextjs:nodejs /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder --chown=nextjs:nodejs /app/prisma ./prisma
COPY --from=builder --chown=nextjs:nodejs /app/prisma.config.ts ./prisma.config.ts
COPY --from=builder --chown=nextjs:nodejs /app/tsconfig.json ./tsconfig.json
COPY --from=builder --chown=nextjs:nodejs /app/src/generated ./src/generated
COPY --chown=nextjs:nodejs ecosystem.config.cjs ./ecosystem.config.cjs
COPY --chown=nextjs:nodejs entrypoint.sh /entrypoint.sh

RUN sed -i 's/\r$//' /entrypoint.sh && chmod +x /entrypoint.sh

USER nextjs

EXPOSE 3002

HEALTHCHECK --interval=15s --timeout=5s --start-period=30s --retries=3 \
    CMD wget -qO- http://127.0.0.1:3002/api/health >/dev/null || exit 1

ENTRYPOINT ["/entrypoint.sh"]
