import sharp from 'sharp';
import { MAX_IMAGE_FILE_SIZE_BYTES } from './product-image-limits';

const FORMATS = {
  'image/jpeg': { encoder: 'jpeg', extension: 'jpg', decoded: 'jpeg' },
  'image/png': { encoder: 'png', extension: 'png', decoded: 'png' },
  'image/webp': { encoder: 'webp', extension: 'webp', decoded: 'webp' },
  'image/avif': { encoder: 'avif', extension: 'avif', decoded: 'heif' },
} as const;

export const ALLOWED_IMAGE_MIME_TYPES = Object.keys(FORMATS);
const MAX_IMAGE_DIMENSION = 4096;
const INVALID_IMAGE = 'Görsel bozuk, desteklenmiyor veya 4096 × 4096 piksel sınırını aşıyor.';

function hasSupportedSignature(buffer: Buffer, encoder: (typeof FORMATS)[keyof typeof FORMATS]['encoder']) {
  if (buffer.length < 12) return false;
  switch (encoder) {
    case 'jpeg': return buffer.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]));
    case 'png': return buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
    case 'webp': return buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP';
    case 'avif': {
      if (buffer.toString('ascii', 4, 8) !== 'ftyp') return false;
      const length = buffer.readUInt32BE(0);
      if (length < 16 || length > buffer.length) return false;
      if (buffer.toString('ascii', 8, 12) === 'avif') return true;
      for (let offset = 16; offset + 4 <= length; offset += 4) {
        if (buffer.toString('ascii', offset, offset + 4) === 'avif') return true;
      }
      return false;
    }
  }
}

/** Decodes a single supported image and removes embedded metadata before storage. */
export async function validateProductImage(fileBuffer: Buffer, fileName: string, contentType: string) {
  if (!Object.hasOwn(FORMATS, contentType)) return { valid: false as const, error: INVALID_IMAGE };
  if (!fileBuffer.length || fileBuffer.length > MAX_IMAGE_FILE_SIZE_BYTES) {
    return { valid: false as const, error: 'Dosya boş veya 5 MB sınırını aşıyor.' };
  }

  const format = FORMATS[contentType as keyof typeof FORMATS];
  if (!hasSupportedSignature(fileBuffer, format.encoder)) return { valid: false as const, error: INVALID_IMAGE };
  try {
    const image = sharp(fileBuffer, { failOn: 'warning', limitInputPixels: MAX_IMAGE_DIMENSION ** 2 });
    const meta = await image.metadata();
    if (meta.format !== format.decoded || (format.encoder === 'avif' && meta.compression !== 'av1')
      || !meta.width || !meta.height || meta.width > MAX_IMAGE_DIMENSION || meta.height > MAX_IMAGE_DIMENSION
      || (meta.pages ?? 1) !== 1) return { valid: false as const, error: INVALID_IMAGE };
    const buffer = await image.autoOrient().toFormat(format.encoder).toBuffer();
    if (buffer.length > MAX_IMAGE_FILE_SIZE_BYTES) return { valid: false as const, error: 'İşlenen görsel 5 MB sınırını aşıyor.' };
    const name = fileName.split(/[\\/]/).at(-1)?.replace(/\.[^.]*$/, '').toLowerCase().replace(/[^a-z0-9-]/g, '_').slice(0, 80);
    return { valid: true as const, buffer, fileName: `${name || 'urun'}.${format.extension}`, contentType };
  } catch {
    console.info('[Product image] Decoder rejected upload');
    return { valid: false as const, error: INVALID_IMAGE };
  }
}
