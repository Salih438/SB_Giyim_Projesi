import 'dotenv/config';
import { createHash } from 'node:crypto';
import { readFile, stat } from 'node:fs/promises';
import { PrismaClient } from '@prisma/client';
import sharp from 'sharp';
import { demoCatalogPhotos } from './products';
import { LEGACY_PRODUCT_PLACEHOLDER, PRODUCT_IMAGES_BUCKET } from '../../src/lib/catalog/demo-catalog-image';
import { MAX_IMAGE_FILE_SIZE_BYTES } from '../../src/lib/storage/product-image-limits';

const MAX_SIDE = 4096;
const sha256 = (data: Buffer) => createHash('sha256').update(data).digest('hex');
type Photo = typeof demoCatalogPhotos[number];
type Gallery = { id: string; name: string; images: { id: string; url: string; variantId: string | null }[] };

async function inspectFile(photo: Photo) {
  try {
    const file = await stat(photo.sourcePath);
    if (!file.isFile() || !file.size || file.size > MAX_IMAGE_FILE_SIZE_BYTES) return { file: 'invalid-size' };
    const contents = await readFile(photo.sourcePath);
    const decoder = sharp(contents, { limitInputPixels: MAX_SIDE ** 2, failOn: 'warning' });
    const { format, width, height, pages } = await decoder.metadata();
    if (format !== 'webp' || !width || !height || width > MAX_SIDE || height > MAX_SIDE || (pages ?? 1) !== 1) return { file: 'invalid-webp' };
    await decoder.stats();
    return { file: 'ready', bytes: contents.length, sha256: sha256(contents) };
  } catch (error) {
    return { file: (error as NodeJS.ErrnoException).code === 'ENOENT' ? 'missing-file' : 'unreadable-webp' };
  }
}

function getProjectOrigin() {
  const api = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? '');
  const database = new URL(process.env.DATABASE_URL ?? '');
  const ref = /^([a-z0-9]{20})\.supabase\.co$/.exec(api.hostname)?.[1];
  const poolerRef = decodeURIComponent(database.username).split('.').at(-1);
  const cloudMatches = api.protocol === 'https:' && !api.port && ref && (database.hostname === `db.${ref}.supabase.co` ||
    (database.hostname.endsWith('.pooler.supabase.com') && ref === poolerRef));
  const localHost = (hostname: string) => hostname === 'localhost' || hostname === '127.0.0.1';
  const localMatches = api.protocol === 'http:' && localHost(api.hostname) && api.port === '54321' &&
    localHost(database.hostname) && database.port === '54322';
  if (api.username || api.password || !['postgresql:', 'postgres:'].includes(database.protocol) || (!cloudMatches && !localMatches)) {
    throw new Error('Target mismatch');
  }
  return api.origin;
}

function galleryStatus(photo: Photo, gallery: Gallery | undefined, savedOwner: string | undefined, publicUrl: string) {
  if (!gallery || gallery.name !== photo.name || (savedOwner && savedOwner !== photo.productId)) return 'check-product-match';
  if (gallery.images.length === 0) return 'empty-gallery';
  if (gallery.images.length !== 1) return 'keep-gallery';
  const [original] = gallery.images;
  if (original?.id !== photo.id || original.variantId) return 'keep-gallery';
  if (original.url === publicUrl) return 'already-linked';
  return [LEGACY_PRODUCT_PLACEHOLDER, photo.legacyUrl].includes(original.url) ? 'replace-seed-placeholder' : 'keep-gallery';
}

async function inspectObject(url: string, expectedHash?: string) {
  try {
    const response = await fetch(url, { method: 'GET', redirect: 'error', signal: AbortSignal.timeout(8000) });
    if (!response.ok) return `http-${response.status}`;
    const length = Number(response.headers.get('content-length'));
    if (!length || length > MAX_IMAGE_FILE_SIZE_BYTES || response.headers.get('content-type')?.split(';')[0] !== 'image/webp') return 'unexpected-object';
    if (!expectedHash) return 'present-unverified';
    return sha256(Buffer.from(await response.arrayBuffer())) === expectedHash ? 'matches-source' : 'different-bytes';
  } catch (error) {
    return `request-failed-${error instanceof Error ? error.name : 'Error'}`;
  }
}

async function reportCatalogue(assets: Awaited<ReturnType<typeof inspectFile>>[]) {
  const origin = getProjectOrigin();
  const prisma = new PrismaClient();
  try {
    const [galleries, imageOwners] = await prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SET TRANSACTION READ ONLY`;
      return Promise.all([
        tx.product.findMany({ where: { id: { in: demoCatalogPhotos.map(({ productId }) => productId) }, deletedAt: null },
          select: { id: true, name: true, images: { select: { id: true, url: true, variantId: true } } } }),
        tx.productImage.findMany({ where: { id: { in: demoCatalogPhotos.map(({ id }) => id) } }, select: { id: true, productId: true } }),
      ]);
    });
    const results = await Promise.all(demoCatalogPhotos.map(async (photo, index) => {
      const publicUrl = `${origin}/storage/v1/object/public/${PRODUCT_IMAGES_BUCKET}/${photo.objectPath}`;
      const gallery = galleries.find(({ id }) => id === photo.productId);
      const owner = imageOwners.find(({ id }) => id === photo.id)?.productId;
      return { product: photo.productId, object: photo.objectPath, ...assets[index],
        gallery: galleryStatus(photo, gallery, owner, publicUrl), objectStatus: await inspectObject(publicUrl, assets[index]?.sha256) };
    }));
    console.table(results);
  } finally {
    await prisma.$disconnect();
  }
}

async function main() {
  const options = process.argv.slice(2);
  if (options.length && (options.length !== 1 || options[0] !== '--inspect-target')) throw new Error('Unknown option');
  const assets = await Promise.all(demoCatalogPhotos.map(inspectFile));
  if (options.length) await reportCatalogue(assets);
  else console.table(demoCatalogPhotos.map((photo, index) => ({ product: photo.productId, object: photo.objectPath, ...assets[index] })));
  if (assets.some(({ file }) => file !== 'ready')) process.exitCode = 1;
}

void main().catch((error: unknown) => {
  console.error('Demo image preflight failed:', error instanceof Error ? error.name : 'Unknown error');
  process.exitCode = 1;
});
