import { describe, expect, it } from 'vitest';
import { BadRequestException } from '@nestjs/common';
import { z } from 'zod';
import { StandardSchemaValidationPipe } from './standard-schema-validation.pipe.js';
import { TrimPipe } from './trim.pipe.js';

const gadgetSchema = z.object({
  name: z.string().min(2),
  quantity: z.coerce.number().int().min(1),
});

describe('StandardSchemaValidationPipe', () => {
  const pipe = new StandardSchemaValidationPipe(gadgetSchema);

  it('parses and coerces through the ~standard interface', async () => {
    const result = await pipe.transform(
      { name: 'Gizmo', quantity: '5' },
      {} as never,
    );
    expect(result).toEqual({ name: 'Gizmo', quantity: 5 });
  });

  it('throws BadRequestException with structured issues', async () => {
    await expect(
      pipe.transform({ name: 'G', quantity: 0 }, {} as never),
    ).rejects.toThrow(BadRequestException);
  });

  it('passes through null/undefined untouched', async () => {
    expect(await pipe.transform(null, {} as never)).toBeNull();
  });
});

describe('TrimPipe', () => {
  it('trims strings and leaves other types alone', () => {
    const pipe = new TrimPipe();
    expect(pipe.transform('  hi  ')).toBe('hi');
    expect(pipe.transform(42)).toBe(42);
  });
});
