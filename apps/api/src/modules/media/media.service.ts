import {
  BadRequestException,
  Injectable,
  NotFoundException,
  StreamableFile,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { createReadStream, existsSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { extname, join } from 'node:path';

/** uploads/ lives at the repo root (gitignored). */
export const UPLOAD_DIR = join(import.meta.dirname, '../../../../uploads');
const ALLOWED_EXTENSIONS = [
  '.png',
  '.jpg',
  '.jpeg',
  '.gif',
  '.pdf',
  '.txt',
  '.md',
];
const MAX_SIZE_BYTES = 5 * 1024 * 1024;

export interface StoredFile {
  filename: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
}

@Injectable()
export class MediaService {
  private readonly uploadsRoot = UPLOAD_DIR;

  async store(file: {
    originalname: string;
    mimetype: string;
    size: number;
    buffer: Buffer;
  }): Promise<StoredFile> {
    if (!file.buffer?.length) throw new BadRequestException('Empty file');
    if (file.size > MAX_SIZE_BYTES) {
      throw new BadRequestException(`File exceeds ${MAX_SIZE_BYTES} bytes`);
    }
    const ext = extname(file.originalname).toLowerCase();
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
      throw new BadRequestException(`Extension ${ext || '(none)'} not allowed`);
    }

    await mkdir(this.uploadsRoot, { recursive: true });
    // Never trust client names: server-side UUID + extension only.
    const filename = `${randomUUID()}${ext}`;
    await writeFile(join(this.uploadsRoot, filename), file.buffer);
    return {
      filename,
      originalName: file.originalname,
      mimeType: file.mimetype,
      sizeBytes: file.size,
    };
  }

  /** Streams from disk — `StreamableFile` keeps memory flat for big files. */
  open(filename: string): { stream: StreamableFile; mimeType: string } {
    if (filename.includes('/') || filename.includes('..')) {
      throw new BadRequestException('Invalid filename');
    }
    const path = join(this.uploadsRoot, filename);
    if (!existsSync(path))
      throw new NotFoundException(`File ${filename} not found`);

    const ext = extname(filename).toLowerCase();
    const mimeType =
      ext === '.png'
        ? 'image/png'
        : ext === '.jpg' || ext === '.jpeg'
          ? 'image/jpeg'
          : ext === '.gif'
            ? 'image/gif'
            : ext === '.pdf'
              ? 'application/pdf'
              : 'text/plain';
    return {
      stream: new StreamableFile(createReadStream(path), {
        disposition: `attachment; filename="${filename}"`,
      }),
      mimeType,
    };
  }
}
