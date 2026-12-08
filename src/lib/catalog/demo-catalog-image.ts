import type { ProductEntity } from '../repositories/interfaces/types';

export const PRODUCT_IMAGES_BUCKET = 'product-images';
export const LEGACY_PRODUCT_PLACEHOLDER = '/images/product-placeholder.svg';
export const LOCAL_DEMO_PHOTO_PREFIX = '/images/demo-catalog/';
const DEMO_PHOTO_STORAGE_PREFIX = 'demo-catalog/v1/';

/** Returns the stable Storage key for a demo product slug from the seed. */
export function demoPhotoObjectPath(slug: string): string {
  return `${DEMO_PHOTO_STORAGE_PREFIX}${slug}.webp`;
}

/** Keeps machine-local seed references out of published storefront URLs. */
export function storefrontPhotoUrl(url?: string | null): string | undefined {
  if (!url || url === LEGACY_PRODUCT_PLACEHOLDER || url.startsWith(LOCAL_DEMO_PHOTO_PREFIX)) return undefined;
  if (url.startsWith('/images/')) return url;
  if (!URL.canParse(url)) return undefined;
  const parsed = new URL(url);
  if (parsed.protocol === 'https:') return url;
  if (parsed.origin === process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, '') &&
    /^(localhost|127\.0\.0\.1)$/.test(parsed.hostname) && parsed.port === '54321' &&
    parsed.pathname.startsWith('/storage/v1/object/public/product-images/')) return url;
}

/** Uses Next.js optimization for configured origins and leaves legacy HTTPS photos to the browser. */
export function canOptimizeProductPhoto(url: string): boolean {
  if (url.startsWith('/images/')) return true;
  const { hostname } = new URL(url);
  return hostname.endsWith('.supabase.co') || ['images.unsplash.com', 'res.cloudinary.com', '127.0.0.1', 'localhost'].includes(hostname);
}

/** Filters legacy references without changing the persisted gallery or variants. */
export function withStorefrontProductPhotos(product: ProductEntity): ProductEntity {
  const variants = product.variants?.filter((variant) => !variant.deletedAt);
  const images = product.images?.filter((image) => storefrontPhotoUrl(image.url) &&
    (!image.variantId || !variants || variants.some(({ id }) => id === image.variantId)));
  return { ...product, variants, images };
}
