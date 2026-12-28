-- AlterTable: tambah field deteksi anomali disconnect-reconnect & auto-block pada vpn_accounts
ALTER TABLE "vpn_accounts"
  ADD COLUMN IF NOT EXISTS "is_auto_blocked" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "block_reason" VARCHAR(500),
  ADD COLUMN IF NOT EXISTS "blocked_at" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "violation_count" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "last_unblocked_at" TIMESTAMP(3);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "vpn_accounts_is_auto_blocked_deleted_at_idx"
  ON "vpn_accounts" ("is_auto_blocked", "deleted_at");
