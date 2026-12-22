import { randomUUID } from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import type {
  FileStorageInterface,
  StoredFileMeta,
} from "@/core/utils/FileStorageInterface";

export class LocalFileStorageService implements FileStorageInterface {
  private readonly baseDir: string;

  constructor(baseDir: string) {
    this.baseDir = path.resolve(baseDir);
  }

  private resolveSafePath(relativePath: string): string {
    const resolved = path.resolve(this.baseDir, relativePath);
    if (!resolved.startsWith(`${this.baseDir}${path.sep}`)) {
      throw new Error("Akses path file di luar direktori penyimpanan ditolak");
    }
    return resolved;
  }

  public async save(fileName: string, buffer: Buffer): Promise<StoredFileMeta> {
    await mkdir(this.baseDir, { recursive: true });
    const sanitizedName = fileName.replace(/[^a-zA-Z0-9._-]/g, "_");
    const storagePath = `${randomUUID()}-${sanitizedName}`;
    const absolutePath = this.resolveSafePath(storagePath);
    await writeFile(absolutePath, buffer);
    return { storagePath, sizeBytes: buffer.byteLength };
  }

  public async read(storagePath: string): Promise<Buffer> {
    const absolutePath = this.resolveSafePath(storagePath);
    return readFile(absolutePath);
  }

  public async remove(storagePath: string): Promise<void> {
    const absolutePath = this.resolveSafePath(storagePath);
    await unlink(absolutePath);
  }
}
