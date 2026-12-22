import { randomUUID } from "crypto";
import { mkdir, rm } from "node:fs/promises";
import { createWriteStream } from "node:fs";
import path from "node:path";
import type { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { AppError } from "./api-error.js";

export interface StorageConfig {
  uploadsDir: string;
  publicBaseUrl: string;
}

export class StorageService {
  private cfg: StorageConfig;

  constructor(cfg: StorageConfig) {
    this.cfg = cfg;
  }

  private async ensureDir(key: string): Promise<void> {
    const dir = path.dirname(path.join(this.cfg.uploadsDir, key));
    await mkdir(dir, { recursive: true });
  }

  absolutePath(key: string): string {
    return path.join(this.cfg.uploadsDir, key);
  }

  publicUrl(key: string): string {
    const base = this.cfg.publicBaseUrl.replace(/\/$/, "");
    return `${base}/${key}`;
  }

  async putObject(key: string, data: Buffer | Readable): Promise<void> {
    await this.ensureDir(key);
    const dest = this.absolutePath(key);
    if (data instanceof Buffer) {
      const { writeFile } = await import("node:fs/promises");
      await writeFile(dest, data);
    } else {
      await pipeline(data, createWriteStream(dest));
    }
  }

  /**
   * Saves an uploaded file and then records it. A file that broke off, hit the upload limit or could not be recorded
   * is deleted.
   */
  async saveUpload<T>(key: string, file: Readable & { truncated?: boolean }, record: () => Promise<T>): Promise<T> {
    try {
      await this.putObject(key, file);
      // @fastify/multipart ends a file at the limit without an error: only this flag says it is cut.
      if (file.truncated) throw new AppError(413, "Fișierul depășește 500 MB");
      return await record();
    } catch (err) {
      await this.deleteObject(key);
      throw err;
    }
  }

  async deleteObject(key: string): Promise<void> {
    // A file that is already gone is no error.
    await rm(this.absolutePath(key), { force: true });
  }
}

export function listingImageKey(listingId: string, ext: string): string {
  return `listings/${listingId}/${randomUUID()}.${ext}`;
}

export function listingAssetKey(listingId: string, filename: string): string {
  const sanitized = filename.replace(/[^A-Za-z0-9._-]/g, "_");
  return `listings/${listingId}/assets/${randomUUID()}-${sanitized}`;
}
