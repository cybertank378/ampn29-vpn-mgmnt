const SENSITIVE_FIELDS = new Set([
  "passwordHash",
  "password_hash",
  "ntPassword",
  "nt_password",
  "tokenHash",
  "token_hash",
]);

function stripRecursive(value: unknown): unknown {
  if (value === null || value === undefined) {
    return value;
  }

  if (value instanceof Date || typeof value !== "object") {
    return value;
  }

  if (Array.isArray(value)) {
    return value.map((item) => stripRecursive(item));
  }

  const output: Record<string, unknown> = {};
  for (const [key, entryValue] of Object.entries(value)) {
    if (SENSITIVE_FIELDS.has(key)) {
      continue;
    }
    output[key] = stripRecursive(entryValue);
  }

  return output;
}

export function stripSensitiveFields<T>(data: T): T {
  return stripRecursive(data) as T;
}
