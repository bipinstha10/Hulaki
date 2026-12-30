import path from "node:path";
import type { Readable } from "node:stream";
import { MAX_VIDEO_BYTES, VIDEO_EXTENSIONS } from "../constants/media.js";
import type { MediaStorage, StoredFile } from "../interfaces/media-storage.js";
import { UnsupportedVideoError } from "../models/errors.js";

export interface VideoUpload {
  originalName: string;
  content: Readable;
}

export class VideoService {
  constructor(
    private readonly storage: MediaStorage,
    private readonly maxBytes = MAX_VIDEO_BYTES,
  ) {}

  async upload({ originalName, content }: VideoUpload): Promise<StoredFile> {
    const extension = path.extname(originalName).toLowerCase();

    if (!VIDEO_EXTENSIONS.includes(extension)) {
      throw new UnsupportedVideoError();
    }

    return this.storage.save(content, extension, this.maxBytes);
  }
}
