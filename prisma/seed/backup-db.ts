import "dotenv/config";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { Prisma } from "@/generated/prisma/client";
import { createSeedClient } from "./lib/prisma";

function jsonBigIntReplacer(_key: string, value: unknown): unknown {
  if (typeof value === "bigint") {
    return value.toString();
  }
  return value;
}

async function safeFindMany<T>(
  tableName: string,
  query: () => Promise<T[]>,
): Promise<T[]> {
  try {
    return await query();
  } catch (error: unknown) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2021"
    ) {
      console.warn(
        `[db:backup] Tabel "${tableName}" belum ada di database, dilewati.`,
      );
      return [];
    }
    throw error;
  }
}

async function backupDatabase(): Promise<void> {
  const { prisma, pool } = createSeedClient();

  try {
    const [vpnGroups, users, vpnAccounts, auditLogs, radAcct, radPostAuth] =
      await Promise.all([
        safeFindMany("vpn_groups", () =>
          prisma.vpnGroup.findMany({ orderBy: { id: "asc" } }),
        ),
        safeFindMany("users", () =>
          prisma.user.findMany({ orderBy: { id: "asc" } }),
        ),
        safeFindMany("vpn_accounts", () =>
          prisma.vpnAccount.findMany({ orderBy: { id: "asc" } }),
        ),
        safeFindMany("audit_logs", () =>
          prisma.auditLog.findMany({ orderBy: { id: "asc" } }),
        ),
        safeFindMany("radacct", () =>
          prisma.radAcct.findMany({ orderBy: { radAcctId: "asc" } }),
        ),
        safeFindMany("radpostauth", () =>
          prisma.radPostAuth.findMany({ orderBy: { id: "asc" } }),
        ),
      ]);

    const data = {
      vpnGroups,
      users,
      vpnAccounts,
      auditLogs,
      radAcct,
      radPostAuth,
    };

    const counts = Object.fromEntries(
      Object.entries(data).map(([table, rows]) => [table, rows.length]),
    );

    const payload = {
      version: 1,
      exportedAt: new Date().toISOString(),
      counts,
      data,
    };

    const backupDir = path.resolve(process.cwd(), "backups");
    await mkdir(backupDir, { recursive: true });

    const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
    const filePath = path.join(
      backupDir,
      `smpn29-vpn-backup-${timestamp}.json`,
    );

    await writeFile(
      filePath,
      JSON.stringify(payload, jsonBigIntReplacer, 2),
      "utf8",
    );

    console.info("[db:backup] Backup berhasil disimpan:", filePath);
    console.info("[db:backup] Ringkasan jumlah baris:", counts);
    console.info(
      "[db:backup] Catatan: tabel refresh_tokens sengaja dikecualikan demi keamanan sesi.",
    );
  } finally {
    await prisma.$disconnect();
    await pool.end();
  }
}

backupDatabase().catch((error: unknown) => {
  console.error(
    "[db:backup] Gagal melakukan backup:",
    error instanceof Error ? error.message : error,
  );
  process.exitCode = 1;
});
