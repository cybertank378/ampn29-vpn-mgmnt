export interface StoredFileMeta {
  readonly storagePath: string;
  readonly sizeBytes: number;
}

export interface FileStorageInterface {
  save(fileName: string, buffer: Buffer): Promise<StoredFileMeta>;
  read(storagePath: string): Promise<Buffer>;
  remove(storagePath: string): Promise<void>;
}
