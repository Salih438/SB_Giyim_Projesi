import { createHash } from 'node:crypto';
import { readFile, stat } from 'node:fs/promises';
import type { PrismaClient } from '@prisma/client';
import { createClient } from '@supabase/supabase-js';
import sharp from 'sharp';
import { LEGACY_PRODUCT_PLACEHOLDER, PRODUCT_IMAGES_BUCKET } from '../../src/lib/catalog/demo-catalog-image';
import { MAX_IMAGE_FILE_SIZE_BYTES } from '../../src/lib/storage/product-image-limits';
import { expansionProducts } from './catalog-expansion';

const MAX_SIDE = 4096;
const SHA = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex');
type Product = typeof expansionProducts[number];
type Asset = { product: Product; file: 'ready'; buffer: Buffer } | { product: Product; file: 'missing' | 'invalid' };

async function readPhoto(product: Product): Promise<Asset> {
  try {
    const file = await stat(product.photo.sourcePath);
    if (!file.isFile() || file.size < 1 || file.size > MAX_IMAGE_FILE_SIZE_BYTES) return { product, file: 'invalid' };
    const buffer = await readFile(product.photo.sourcePath);
    const decoder = sharp(buffer, { limitInputPixels: MAX_SIDE ** 2, failOn: 'warning' });
    const { width, height, format, pages } = await decoder.metadata();
    if (!width || !height || width * 5 !== height * 4 || width > MAX_SIDE || height > MAX_SIDE || format !== 'webp' || (pages ?? 1) !== 1) {
      return { product, file: 'invalid' };
    }
    await decoder.stats();
    return { product, file: 'ready', buffer };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return { product, file: 'missing' };
    console.warn('Could not decode demo catalogue photo', product.id);
    return { product, file: 'invalid' };
  }
}

/** Reports the source WebP availability independently of Supabase. */
export async function inspectExpansionPhotos() {
  const photos: Asset[] = [];
  for (const product of expansionProducts) photos.push(await readPhoto(product));
  return photos;
}

function photoUrl(origin: string, product: Product) {
  return `${origin}/storage/v1/object/public/${PRODUCT_IMAGES_BUCKET}/${product.photo.objectPath}`;
}

async function checkObject(url: string, buffer: Buffer) {
  const response = await fetch(url, { signal: AbortSignal.timeout(8000), redirect: 'error' });
  if (!response.ok) return response.status === 400 || response.status === 404 ? 'not-public' : 'unavailable';
  if (response.headers.get('content-type')?.split(';')[0] !== 'image/webp' ||
    Number(response.headers.get('content-length')) !== buffer.length) return 'different-content';
  return SHA(new Uint8Array(await response.arrayBuffer())) === SHA(buffer) ? 'matched' : 'different-content';
}

/** Checks public Storage objects without uploading or changing product records. */
export async function inspectExpansionObjects(origin: string, assets: Asset[]) {
  const states: Record<string, number> = {};
  for (const entry of assets) {
    const state = entry.file === 'ready' ? await checkObject(photoUrl(origin, entry.product), entry.buffer) : entry.file;
    states[state] = (states[state] ?? 0) + 1;
  }
  return states;
}

/** Uploads and links matching store-owned photos, leaving admin galleries untouched. */
export async function linkExpansionPhotos(prisma: PrismaClient, origin: string, assets: Asset[]) {
  if (!/^http:\/\/(localhost|127\.0\.0\.1):54321$/.test(origin)) throw new Error('Image upload requires local Supabase Storage');
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw new Error('The local Storage credential is missing');
  const storage = createClient(origin, key, { auth: { autoRefreshToken: false, persistSession: false } }).storage;
  const bucketCheck = await storage.getBucket(PRODUCT_IMAGES_BUCKET);
  if (bucketCheck.error || !bucketCheck.data?.public) throw new Error('The local product image bucket is unavailable');
  const bucket = storage.from(PRODUCT_IMAGES_BUCKET);
  const results: Record<string, number> = {};
  for (const entry of assets) {
    const state = entry.file === 'ready' ? await linkPhoto(prisma, bucket, origin, entry) : entry.file;
    results[state] = (results[state] ?? 0) + 1;
  }
  return results;
}

type Bucket = ReturnType<ReturnType<typeof createClient>['storage']['from']>;

async function linkPhoto(prisma: PrismaClient, bucket: Bucket, origin: string, { product, buffer }: Extract<Asset, { file: 'ready' }>) {
  const { photo } = product;
  const expectedUrl = photoUrl(origin, product);
  const record = await prisma.product.findFirst({ where: { id: product.id, deletedAt: null }, select: { images: { select: { id: true, url: true, variantId: true } } } });
  const entry = record?.images[0];
  const placeholders = [LEGACY_PRODUCT_PLACEHOLDER, photo.legacyUrl];
  if (record?.images.length !== 1 || entry?.id !== photo.id || entry.variantId ||
    ![...placeholders, expectedUrl].includes(entry.url)) return 'kept-gallery';

  const before = await checkObject(expectedUrl, buffer);
  if (before === 'not-public') {
    const uploaded = await bucket.upload(photo.objectPath, buffer, { upsert: false, contentType: 'image/webp', cacheControl: '86400' });
    if (await checkObject(expectedUrl, buffer) !== 'matched') {
      console.warn('Could not verify stored image', product.id, uploaded.error?.name ?? 'unavailable');
      return 'upload-unverified';
    }
  } else if (before !== 'matched') return before;
  if (entry.url === expectedUrl) return 'already-linked';

  const changed = await prisma.productImage.updateMany({
    where: { id: photo.id, productId: product.id, variantId: null, url: { in: placeholders },
      product: { deletedAt: null, images: { none: { id: { not: photo.id } } } } },
    data: { url: expectedUrl },
  });
  return changed.count === 1 ? 'linked' : 'kept-gallery';
}
