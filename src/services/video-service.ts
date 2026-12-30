import path from "node:path";
import type { Readable } from "node:stream";
import type { MediaStorage, StoredFile } from "../interfaces/media-storage.js";

export interface VideoUpload {
  originalName: string;
  content: Readable;
}

export class VideoService {
  constructor(private readonly storage: MediaStorage) {}

  async upload({ originalName, content }: VideoUpload): Promise<StoredFile> {
    const extension = path.extname(originalName).toLowerCase();

    return this.storage.save(content, extension);
  }
}
