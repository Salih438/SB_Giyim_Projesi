// @vitest-environment node
import sharp from 'sharp';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { validateProductImage } from '@/lib/storage/product-image';
import { getProductImageUploadLimit } from '@/lib/storage/product-image-limits';

const sample = { create: { width: 64, height: 64, channels: 3 as const, background: 'white' } };

describe('Product media validation', () => {
  afterEach(() => vi.unstubAllEnvs());

  it.each([['jpeg', 'jpg'], ['png', 'png'], ['webp', 'webp'], ['avif', 'avif']] as const)(
    'decodes and normalizes %s',
    async (format, extension) => {
      const image = await sharp(sample).toFormat(format).toBuffer();
      const result = await validateProductImage(image, 'Test Ürün.image', `image/${format}`);
      expect(result).toMatchObject({ valid: true, fileName: `test__r_n.${extension}` });
      if (result.valid) expect((await sharp(result.buffer).metadata()).width).toBe(64);
    },
  );

  it('rejects mislabeled, corrupt and oversized dimensions before storage', async () => {
    const png = await sharp(sample).png().toBuffer();
    const wide = await sharp({ create: { ...sample.create, width: 4097 } }).png().toBuffer();
    await expect(validateProductImage(png, 'fixture.jpg', 'image/jpeg')).resolves.toMatchObject({ valid: false });
    await expect(validateProductImage(png.subarray(0, 24), 'fixture.png', 'image/png')).resolves.toMatchObject({ valid: false });
    await expect(validateProductImage(wide, 'fixture.png', 'image/png')).resolves.toMatchObject({ valid: false });
    await expect(validateProductImage(png, 'fixture.gif', 'image/gif')).resolves.toMatchObject({ valid: false });
  });

  it('reserves multipart overhead for the default Vercel transport', () => {
    vi.stubEnv('VERCEL', '1');
    vi.stubEnv('VERCEL_SUPPORT_LARGE_REQUEST_BODY', undefined);
    expect(getProductImageUploadLimit()).toBe(4 * 1024 ** 2);
    vi.stubEnv('VERCEL_SUPPORT_LARGE_REQUEST_BODY', '1');
    expect(getProductImageUploadLimit()).toBe(5 * 1024 ** 2);
  });
});
