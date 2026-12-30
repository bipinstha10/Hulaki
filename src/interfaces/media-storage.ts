import type { Readable } from "node:stream";

export interface StoredFile {
  storedName: string;
  size: number;
}

export interface MediaStorage {
  save(content: Readable, extension: string, maxBytes: number): Promise<StoredFile>;
  open(storedName: string): Promise<Blob>;
  delete(storedName: string): Promise<void>;
}
