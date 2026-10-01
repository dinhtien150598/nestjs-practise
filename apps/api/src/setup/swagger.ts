import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

/**
 * OpenAPI setup. NOTE: the `@nestjs/swagger` CLI plugin (which infers
 * @ApiProperty from TS types) CANNOT run under the rspack builder — every
 * DTO in this repo declares its schema explicitly.
 *
 * Served at /docs (UI) and /docs-json (raw OpenAPI document).
 */
export function setupSwagger(app: INestApplication): void {
  const config = new DocumentBuilder()
    .setTitle('NestJsPractise API')
    .setDescription(
      'NestJS 12 learning reference — every framework feature, live.',
    )
    .setVersion('0.1.0')
    .addBearerAuth(
      { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
      'access-token',
    )
    .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('docs', app, document);
}
