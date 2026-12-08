import { describe, expect, it } from 'vitest';
import { canOptimizeProductPhoto, storefrontPhotoUrl, withStorefrontProductPhotos } from '@/lib/catalog/demo-catalog-image';
import type { ProductEntity } from '@/lib/repositories/interfaces/types';
import { demoCatalogPhotos } from '../../../prisma/seed/products';

function seedProduct(slug: string): ProductEntity {
  const id = `seed-${slug}`;
  const date = new Date(0);
  return {
    id, name: 'Demo ürün', categoryId: 'test-category', description: null,
    basePrice: 1000, createdAt: date, updatedAt: date, deletedAt: null,
    images: [{ id: `seed-image-${slug}`, productId: id, url: '/images/product-placeholder.svg',
      altText: null, variantId: null, displayOrder: 0, isPrimary: true, createdAt: date }],
  };
}

describe('demo catalogue photo rendering', () => {
  it('maps 16 unique products to Storage without requiring the local source folder', () => {
    expect(new Set(demoCatalogPhotos.map(({ objectPath }) => objectPath)).size).toBe(16);
    for (const photo of demoCatalogPhotos) {
      const slug = photo.productId.replace(/^seed-/, '');
      expect(photo.id).toBe(`seed-image-${slug}`);
      expect(photo.objectPath).toBe(`demo-catalog/v1/${slug}.webp`);
      expect(storefrontPhotoUrl(photo.legacyUrl)).toBeUndefined();
    }
  });

  it('retains the real gallery without mutating the stored placeholder or variant association', () => {
    const known = seedProduct('oxford-gomlek');
    const image = known.images![0]!;
    const adminPhoto = { ...image, id: 'shop-image', variantId: 'variant', url: 'https://images.example/upload.webp' };
    const gallery = { ...known, images: [image, adminPhoto] };
    expect(withStorefrontProductPhotos(gallery).images).toEqual([adminPhoto]);
    expect(gallery.images).toEqual([image, adminPhoto]);
    expect(canOptimizeProductPhoto(adminPhoto.url)).toBe(false);
    expect(canOptimizeProductPhoto('https://project.supabase.co/storage/v1/object/public/product-images/a.webp')).toBe(true);
  });
});
