import "dotenv/config";
import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";
import { createInterface } from "node:readline/promises";
import { Prisma } from "@/generated/prisma/client";
import { createSeedClient } from "./lib/prisma";

interface RawBackupRecord {
  readonly [key: string]: unknown;
}

interface BackupPayload {
  readonly version: number;
  readonly exportedAt: string;
  readonly data: {
    readonly vpnGroups?: RawBackupRecord[];
    readonly users?: RawBackupRecord[];
    readonly vpnAccounts?: RawBackupRecord[];
    readonly auditLogs?: RawBackupRecord[];
    readonly radAcct?: RawBackupRecord[];
    readonly radPostAuth?: RawBackupRecord[];
  };
}

function toBigInt(value: unknown): bigint {
  if (typeof value === "bigint") {
    return value;
  }
  if (typeof value === "number" || typeof value === "string") {
    return BigInt(value);
  }
  throw new Error(
    `Nilai BigInt tidak valid pada file backup: ${String(value)}`,
  );
}

function toNullableBigInt(value: unknown): bigint | null {
  if (value === null || value === undefined || value === "") {
    return null;
  }
  return toBigInt(value);
}

function toNullableJsonInput(
  value: unknown,
): Prisma.NullableJsonNullValueInput | Prisma.InputJsonValue {
  if (value === null || value === undefined) {
    return Prisma.JsonNull;
  }
  return value as Prisma.InputJsonValue;
}

function mapVpnAccountRow(
  row: RawBackupRecord,
): Prisma.VpnAccountCreateManyInput {
  const { id, ...rest } = row;
  return {
    ...(rest as unknown as Omit<Prisma.VpnAccountCreateManyInput, "id">),
    ...(id !== undefined && id !== null ? { id: toBigInt(id) } : {}),
  };
}

function mapAuditLogRow(row: RawBackupRecord): Prisma.AuditLogCreateManyInput {
  const { id, metadata, ...rest } = row;
  return {
    ...(rest as unknown as Omit<
      Prisma.AuditLogCreateManyInput,
      "id" | "metadata"
    >),
    ...(id !== undefined && id !== null ? { id: toBigInt(id) } : {}),
    metadata: toNullableJsonInput(metadata),
  };
}

function mapRadAcctRow(row: RawBackupRecord): Prisma.RadAcctCreateManyInput {
  const {
    radAcctId,
    acctInterval,
    acctSessionTime,
    acctInputOctets,
    acctOutputOctets,
    ...rest
  } = row;
  return {
    ...(rest as unknown as Omit<
      Prisma.RadAcctCreateManyInput,
      | "radAcctId"
      | "acctInterval"
      | "acctSessionTime"
      | "acctInputOctets"
      | "acctOutputOctets"
    >),
    ...(radAcctId !== undefined && radAcctId !== null
      ? { radAcctId: toBigInt(radAcctId) }
      : {}),
    acctInterval: toNullableBigInt(acctInterval),
    acctSessionTime: toNullableBigInt(acctSessionTime),
    acctInputOctets: toNullableBigInt(acctInputOctets),
    acctOutputOctets: toNullableBigInt(acctOutputOctets),
  };
}

function mapRadPostAuthRow(
  row: RawBackupRecord,
): Prisma.RadPostAuthCreateManyInput {
  const { id, ...rest } = row;
  return {
    ...(rest as unknown as Omit<Prisma.RadPostAuthCreateManyInput, "id">),
    ...(id !== undefined && id !== null ? { id: toBigInt(id) } : {}),
  };
}

async function resolveRestoreOptions(): Promise<{
  readonly filePath: string;
  readonly isClean: boolean;
}> {
  const args = process.argv.slice(2);
  const cliClean = args.includes("--clean");
  const cliFile = args.find((arg) => !arg.startsWith("--"));

  if (cliFile) {
    return {
      filePath: path.resolve(process.cwd(), cliFile),
      isClean: cliClean,
    };
  }

  const backupDir = path.resolve(process.cwd(), "backups");
  let entries: string[] = [];

  try {
    entries = await readdir(backupDir);
  } catch {
    throw new Error(
      "Folder backups/ belum ditemukan. Jalankan `npm run db:backup` terlebih dahulu.",
    );
  }

  const jsonFiles = entries.filter((name) => name.endsWith(".json"));
  if (jsonFiles.length === 0) {
    throw new Error(
      "Tidak ada file backup (.json) di folder backups/. Jalankan `npm run db:backup` terlebih dahulu.",
    );
  }

  const withStats = await Promise.all(
    jsonFiles.map(async (name) => {
      const fullPath = path.join(backupDir, name);
      const info = await stat(fullPath);
      return { name, fullPath, mtimeMs: info.mtimeMs };
    }),
  );

  withStats.sort((a, b) => b.mtimeMs - a.mtimeMs);
  const recentFiles = withStats.slice(0, 10);

  console.info("\nDaftar file backup tersedia:");
  recentFiles.forEach((file, idx) => {
    const tag = idx === 0 ? " (terbaru)" : "";
    console.info(`  [${idx + 1}] ${file.name}${tag}`);
  });

  const rl = createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  try {
    const pickAnswer = await rl.question("\nPilih nomor file backup [1]: ");
    const trimmedPick = pickAnswer.trim();
    const selectedIndex =
      trimmedPick.length > 0 ? Number.parseInt(trimmedPick, 10) - 1 : 0;

    if (
      Number.isNaN(selectedIndex) ||
      selectedIndex < 0 ||
      selectedIndex >= recentFiles.length
    ) {
      throw new Error("Nomor pilihan file backup tidak valid.");
    }

    const selectedFile = recentFiles[selectedIndex];
    if (!selectedFile) {
      throw new Error("File backup tidak ditemukan.");
    }

    let isClean = cliClean;
    if (!cliClean) {
      const cleanAnswer = await rl.question(
        "Hapus seluruh data lama sebelum restore (--clean)? (y/N) [N]: ",
      );
      const normalized = cleanAnswer.trim().toLowerCase();
      isClean = normalized === "y" || normalized === "yes";
    }

    return {
      filePath: selectedFile.fullPath,
      isClean,
    };
  } finally {
    rl.close();
  }
}

async function restoreDatabase(): Promise<void> {
  const { filePath, isClean } = await resolveRestoreOptions();
  const rawContent = await readFile(filePath, "utf8");
  const payload = JSON.parse(rawContent) as BackupPayload;
  const { data } = payload;

  const { prisma, pool } = createSeedClient();

  try {
    const existingTableRows = await prisma.$queryRaw<
      Array<{ table_name: string }>
    >`
      SELECT table_name
      FROM information_schema.tables
      WHERE table_schema = current_schema()
        AND table_type = 'BASE TABLE'
    `;
    const existingTables = new Set(
      existingTableRows.map((row) => row.table_name),
    );
    const skippedTables = new Set<string>();

    const hasTable = (tableName: string): boolean => {
      if (existingTables.has(tableName)) {
        return true;
      }
      skippedTables.add(tableName);
      return false;
    };

    await prisma.$transaction(
      async (tx) => {
        if (isClean) {
          console.info(
            "[db:restore] Mode --clean aktif: menghapus data lama...",
          );
          if (hasTable("audit_logs")) await tx.auditLog.deleteMany();
          if (hasTable("radpostauth")) await tx.radPostAuth.deleteMany();
          if (hasTable("radacct")) await tx.radAcct.deleteMany();
          if (hasTable("refresh_tokens")) await tx.refreshToken.deleteMany();
          if (hasTable("vpn_accounts")) await tx.vpnAccount.deleteMany();
          if (hasTable("users")) await tx.user.deleteMany();
          if (hasTable("vpn_groups")) await tx.vpnGroup.deleteMany();
        }

        if (data.vpnGroups?.length && hasTable("vpn_groups")) {
          await tx.vpnGroup.createMany({
            data: data.vpnGroups as unknown as Prisma.VpnGroupCreateManyInput[],
            skipDuplicates: true,
          });
        }
        if (data.users?.length && hasTable("users")) {
          await tx.user.createMany({
            data: data.users as unknown as Prisma.UserCreateManyInput[],
            skipDuplicates: true,
          });
        }
        if (data.vpnAccounts?.length && hasTable("vpn_accounts")) {
          await tx.vpnAccount.createMany({
            data: data.vpnAccounts.map(mapVpnAccountRow),
            skipDuplicates: true,
          });
        }
        if (data.auditLogs?.length && hasTable("audit_logs")) {
          await tx.auditLog.createMany({
            data: data.auditLogs.map(mapAuditLogRow),
            skipDuplicates: true,
          });
        }
        if (data.radAcct?.length && hasTable("radacct")) {
          await tx.radAcct.createMany({
            data: data.radAcct.map(mapRadAcctRow),
            skipDuplicates: true,
          });
        }
        if (data.radPostAuth?.length && hasTable("radpostauth")) {
          await tx.radPostAuth.createMany({
            data: data.radPostAuth.map(mapRadPostAuthRow),
            skipDuplicates: true,
          });
        }
      },
      { timeout: 60_000 },
    );

    if (skippedTables.size > 0) {
      console.warn(
        `[db:restore] Tabel berikut belum ada di database sehingga dilewati: ${Array.from(skippedTables).join(", ")}`,
      );
    }

    console.info(
      `\n[db:restore] Restore selesai dari: ${path.basename(filePath)} (${payload.exportedAt}).`,
    );
  } finally {
    await prisma.$disconnect();
    await pool.end();
  }
}

restoreDatabase().catch((error: unknown) => {
  console.error(
    "[db:restore] Gagal melakukan restore:",
    error instanceof Error ? error.message : error,
  );
  process.exitCode = 1;
});
