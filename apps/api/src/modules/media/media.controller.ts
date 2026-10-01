import {
  Controller,
  Get,
  Header,
  Param,
  Post,
  Res,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBearerAuth,
  ApiConsumes,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { memoryStorage } from 'multer';
import { IsPublic } from '@app/common';
import type { Response } from 'express';
import { MediaService } from './media.service.js';

/**
 * File upload + streaming download.
 *
 * - `FileInterceptor('file')` with MEMORY storage: small files buffered for
 *   validation (size/ext) before hitting disk. Disk storage (or S3) replaces
 *   the storage engine only.
 * - Download streams via `StreamableFile` — no whole-file buffering.
 */
@ApiTags('media')
@Controller({ path: 'media' })
export class MediaController {
  constructor(private readonly mediaService: MediaService) {}

  @Post('upload')
  @ApiBearerAuth()
  @ApiConsumes('multipart/form-data')
  @ApiOperation({
    summary: 'Multipart upload (memory storage, size/ext validated)',
  })
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: 5 * 1024 * 1024 },
    }),
  )
  async upload(@UploadedFile() file?: Express.Multer.File) {
    if (!file) {
      return { ok: false, reason: 'No file under the "file" field' };
    }
    return { ok: true, file: await this.mediaService.store(file) };
  }

  @Get(':filename')
  @IsPublic()
  @ApiOperation({ summary: 'Stream a stored file back' })
  @Header('Cache-Control', 'public, max-age=60')
  download(
    @Param('filename') filename: string,
    @Res({ passthrough: true }) response: Response,
  ) {
    const { stream, mimeType } = this.mediaService.open(filename);
    response.setHeader('Content-Type', mimeType);
    return stream;
  }
}
