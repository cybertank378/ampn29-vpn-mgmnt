import "dotenv/config";
import { createInterface } from "node:readline/promises";
import { UserRole } from "@/generated/prisma/enums";
import { hashSeedPassword } from "./lib/password";
import { createSeedClient } from "./lib/prisma";

interface AdminAccountInput {
  readonly fullName: string;
  readonly username: string;
  readonly email: string | null;
  readonly password: string;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const USERNAME_REGEX = /^[a-zA-Z0-9._-]{3,32}$/;

async function promptText(
  label: string,
  defaultValue: string,
  validate?: (value: string) => string | null,
): Promise<string> {
  while (true) {
    const rl = createInterface({
      input: process.stdin,
      output: process.stdout,
    });

    let answer = "";
    try {
      const suffix = defaultValue ? ` [${defaultValue}]` : "";
      answer = await rl.question(`${label}${suffix}: `);
    } finally {
      rl.close();
    }

    const trimmed = answer.trim();
    const resolved = trimmed.length > 0 ? trimmed : defaultValue;

    if (validate) {
      const error = validate(resolved);
      if (error) {
        console.warn(`${error}\n`);
        continue;
      }
    }

    return resolved;
  }
}

function promptHidden(label: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const stdin = process.stdin;
    const stdout = process.stdout;

    stdout.write(label);

    if (!stdin.isTTY) {
      let fallback = "";
      stdin.setEncoding("utf8");
      stdin.resume();
      const onData = (chunk: string) => {
        fallback += chunk;
        if (fallback.includes("\n")) {
          stdin.pause();
          stdin.removeListener("data", onData);
          resolve(fallback.trim());
        }
      };
      stdin.on("data", onData);
      return;
    }

    let value = "";
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding("utf8");

    const cleanup = () => {
      stdin.setRawMode(false);
      stdin.pause();
      stdin.removeListener("data", onData);
    };

    const onData = (chunk: string) => {
      for (const char of chunk) {
        if (char === "\u0003") {
          cleanup();
          stdout.write("\n");
          reject(new Error("Proses seeding dibatalkan oleh pengguna."));
          return;
        }
        if (char === "\r" || char === "\n") {
          cleanup();
          stdout.write("\n");
          resolve(value);
          return;
        }
        if (char === "\u0008" || char === "\u007f") {
          if (value.length > 0) {
            value = value.slice(0, -1);
            stdout.write("\b \b");
          }
          continue;
        }
        if (char >= " ") {
          value += char;
          stdout.write("*");
        }
      }
    };

    stdin.on("data", onData);
  });
}

async function promptPasswordConfirmed(): Promise<string> {
  while (true) {
    const password = await promptHidden(
      "Password SUPER_ADMIN (min. 10 karakter): ",
    );
    if (password.length < 10) {
      console.warn("Password terlalu pendek. Minimal 10 karakter.\n");
      continue;
    }

    const confirm = await promptHidden("Konfirmasi Password SUPER_ADMIN: ");
    if (password !== confirm) {
      console.warn("Konfirmasi password tidak cocok. Silakan ulangi.\n");
      continue;
    }

    return password;
  }
}

async function collectAdminInput(): Promise<AdminAccountInput> {
  console.info("\n--- Konfigurasi Akun SUPER_ADMIN SMPN 29 Jakarta ---");

  const fullName = await promptText(
    "Nama Lengkap",
    "Super Admin IT SMPN 29",
    (val) => (val.length < 3 ? "Nama lengkap minimal 3 karakter." : null),
  );

  const username = await promptText("Username", "admin_it", (val) =>
    USERNAME_REGEX.test(val)
      ? null
      : "Username harus 3-32 karakter (huruf, angka, titik, underscore, atau strip).",
  );

  const rawEmail = await promptText(
    "Email (opsional)",
    "admin@smpn29jkt.sch.id",
    (val) => {
      if (!val.trim()) return null;
      return EMAIL_REGEX.test(val) ? null : "Format email tidak valid.";
    },
  );

  const password = await promptPasswordConfirmed();

  return {
    fullName,
    username,
    email: rawEmail.trim() ? rawEmail.trim().toLowerCase() : null,
    password,
  };
}

async function seedAdminAccount(): Promise<void> {
  const { prisma, pool } = createSeedClient();

  try {
    const account = await collectAdminInput();
    const passwordHash = await hashSeedPassword(account.password);

    await prisma.user.upsert({
      where: { username: account.username },
      update: {
        fullName: account.fullName,
        email: account.email,
        passwordHash,
        role: UserRole.SUPER_ADMIN,
        isActive: true,
        classroomId: null,
      },
      create: {
        fullName: account.fullName,
        username: account.username,
        email: account.email,
        passwordHash,
        role: UserRole.SUPER_ADMIN,
        isActive: true,
        classroomId: null,
      },
    });

    console.info("\n[db:seed:admin] Berhasil menyimpan akun admin:", {
      role: UserRole.SUPER_ADMIN,
      username: account.username,
      email: account.email,
      fullName: account.fullName,
    });
  } finally {
    await prisma.$disconnect();
    await pool.end();
  }
}

seedAdminAccount().catch((error: unknown) => {
  console.error(
    "[db:seed:admin] Gagal:",
    error instanceof Error ? error.message : error,
  );
  process.exitCode = 1;
});
