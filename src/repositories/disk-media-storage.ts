import { randomUUID } from "node:crypto";
import { createWriteStream } from "node:fs";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import type { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import type { MediaStorage, StoredFile } from "../interfaces/media-storage.js";

export class DiskMediaStorage implements MediaStorage {
  constructor(private readonly folder: string) {}

  async save(content: Readable, extension: string): Promise<StoredFile> {
    const storedName = `${randomUUID()}${extension}`;

    await mkdir(this.folder, { recursive: true });

    const file = createWriteStream(path.join(this.folder, storedName));

    await pipeline(content, file);

    return { storedName, size: file.bytesWritten };
  }
}
