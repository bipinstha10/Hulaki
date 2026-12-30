import { randomUUID } from "node:crypto";
import { createWriteStream, openAsBlob } from "node:fs";
import { mkdir, rm } from "node:fs/promises";
import path from "node:path";
import type { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import type { MediaStorage, StoredFile } from "../interfaces/media-storage.js";
import { VideoTooLargeError } from "../models/errors.js";

function limitSize(maxBytes: number) {
  return async function* (content: AsyncIterable<Buffer>) {
    let received = 0;

    for await (const piece of content) {
      received += piece.length;

      if (received > maxBytes) {
        throw new VideoTooLargeError();
      }

      yield piece;
    }
  };
}

export class DiskMediaStorage implements MediaStorage {
  constructor(private readonly folder: string) {}

  async save(content: Readable, extension: string, maxBytes: number): Promise<StoredFile> {
    const storedName = `${randomUUID()}${extension}`;

    await mkdir(this.folder, { recursive: true });

    const filePath = path.join(this.folder, storedName);
    const file = createWriteStream(filePath);

    try {
      await pipeline(content, limitSize(maxBytes), file);
    } catch (error) {
      await rm(filePath, { force: true });

      throw error;
    }

    return { storedName, size: file.bytesWritten };
  }

  async open(storedName: string): Promise<Blob> {
    return openAsBlob(path.join(this.folder, storedName));
  }

  async delete(storedName: string): Promise<void> {
    await rm(path.join(this.folder, storedName), { force: true });
  }
}
