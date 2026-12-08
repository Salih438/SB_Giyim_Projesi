import type { PrismaClient } from '@prisma/client';
import { demoPhotoObjectPath, LEGACY_PRODUCT_PLACEHOLDER, LOCAL_DEMO_PHOTO_PREFIX } from '../../src/lib/catalog/demo-catalog-image';

const products = [
  { name: 'Pamuklu Basic Tişört', slug: 'pamuklu-basic-tisort', category: 'erkek-ust-giyim', price: 59900, color: 'Siyah', hex: '#111111', sizes: ['S', 'M', 'L', 'XL'] },
  { name: 'Oxford Gömlek', slug: 'oxford-gomlek', category: 'erkek-ust-giyim', price: 129900, color: 'Lacivert', hex: '#1D3557', sizes: ['S', 'M', 'L', 'XL'] },
  { name: 'Pike Polo Yaka Tişört', slug: 'pike-polo-tisort', category: 'erkek-ust-giyim', price: 89900, color: 'Beyaz', hex: '#F7F7F7', sizes: ['S', 'M', 'L', 'XL'] },
  { name: 'Bisiklet Yaka Sweatshirt', slug: 'bisiklet-yaka-sweatshirt', category: 'erkek-ust-giyim', price: 119900, color: 'Gri', hex: '#929292', sizes: ['S', 'M', 'L', 'XL'] },
  { name: 'Düz Kesim Chino Pantolon', slug: 'duz-kesim-chino', category: 'erkek-pantolon', price: 169900, color: 'Taş', hex: '#C9B89A', sizes: ['36', '38', '40', '42'] },
  { name: 'Kapüşonlu Mevsimlik Mont', slug: 'kapusonlu-mevsimlik-mont', category: 'erkek-dis-giyim', price: 329900, color: 'Haki', hex: '#6B705C', sizes: ['S', 'M', 'L', 'XL'] },
  { name: 'Keten Karışımlı Bluz', slug: 'keten-karisimli-bluz', category: 'kadin-ust-giyim', price: 119900, color: 'Ekru', hex: '#EEE6D8', sizes: ['S', 'M', 'L', 'XL'] },
  { name: 'Fitilli Basic Tişört', slug: 'fitilli-basic-tisort', category: 'kadin-ust-giyim', price: 69900, color: 'Bordo', hex: '#800020', sizes: ['S', 'M', 'L', 'XL'] },
  { name: 'Yüksek Bel Straight Jean', slug: 'yuksek-bel-straight-jean', category: 'kadin-pantolon', price: 189900, color: 'Mavi', hex: '#477998', sizes: ['36', '38', '40', '42'] },
  { name: 'Çiçek Desenli Midi Elbise', slug: 'cicek-desenli-midi-elbise', category: 'kadin-elbise', price: 229900, color: 'Gül Kurusu', hex: '#B56576', sizes: ['36', '38', '40', '42'] },
  { name: 'Kruvaze Dokuma Elbise', slug: 'kruvaze-dokuma-elbise', category: 'kadin-elbise', price: 259900, color: 'Zümrüt', hex: '#176B5B', sizes: ['36', '38', '40', '42'] },
  { name: 'Kuşaklı Trençkot', slug: 'kusakli-trenckot', category: 'kadin-dis-giyim', price: 399900, color: 'Camel', hex: '#B08D57', sizes: ['S', 'M', 'L', 'XL'] },
  { name: 'Çocuk Günlük Sweatshirt', slug: 'cocuk-gunluk-sweatshirt', category: 'cocuk-ust-giyim', price: 79900, color: 'Mavi', hex: '#2878B5', sizes: ['S', 'M', 'L', 'XL'] },
  { name: 'Çocuk Baskılı Tişört', slug: 'cocuk-baskili-tisort', category: 'cocuk-ust-giyim', price: 49900, color: 'Sarı', hex: '#F2C14E', sizes: ['S', 'M', 'L', 'XL'] },
  { name: 'Çocuk Jogger Pantolon', slug: 'cocuk-jogger-pantolon', category: 'cocuk-alt-giyim', price: 89900, color: 'Antrasit', hex: '#41444B', sizes: ['S', 'M', 'L', 'XL'] },
  { name: 'Çocuk Kapitone Yelek', slug: 'cocuk-kapitone-yelek', category: 'cocuk-dis-giyim', price: 149900, color: 'Kiremit', hex: '#B85C38', sizes: ['S', 'M', 'L', 'XL'] },
];

export const demoCatalogPhotos = products.map(({ slug, name, color }) => ({
  name,
  productId: `seed-${slug}`,
  id: `seed-image-${slug}`,
  sourcePath: `public${LOCAL_DEMO_PHOTO_PREFIX}${slug}.webp`,
  legacyUrl: `${LOCAL_DEMO_PHOTO_PREFIX}${slug}.webp`,
  objectPath: demoPhotoObjectPath(slug),
  altText: `${name}, ${color.toLocaleLowerCase('tr-TR')}`,
}));

/** Ensures seed products have a placeholder without reading files or changing any gallery. */
export async function seedProductImages(prisma: PrismaClient): Promise<void> {
  const emptyGalleries = await prisma.product.findMany({
    where: { id: { in: demoCatalogPhotos.map(({ productId }) => productId) }, deletedAt: null, images: { none: {} } },
    select: { id: true },
  });
  const emptyProductIds = new Set(emptyGalleries.map(({ id }) => id));
  const missing = demoCatalogPhotos.filter(({ productId }) => emptyProductIds.has(productId));
  if (missing.length === 0) return;
  await prisma.productImage.createMany({
    data: missing.map(({ id, productId, altText }) => ({ id, productId, altText, url: LEGACY_PRODUCT_PLACEHOLDER })),
    skipDuplicates: true,
  });
}

/** Seeds the demo catalog, deterministic SKUs, and inventory. */
export async function seedProducts(prisma: PrismaClient): Promise<void> {
  for (const item of products) {
    const category = await prisma.category.findUniqueOrThrow({ where: { slug: item.category } });
    const productId = `seed-${item.slug}`;
    const description = `${item.color} renk seçeneğiyle günlük kullanıma uygun, kaliteli kumaştan üretilmiştir.`;
    const product = await prisma.product.upsert({ where: { id: productId }, update: { name: item.name, basePrice: item.price, categoryId: category.id, description, deletedAt: null }, create: { id: productId, name: item.name, basePrice: item.price, categoryId: category.id, description } });
    for (const size of item.sizes) {
      const sku = `SB-${item.slug.toUpperCase()}-${size}`;
      const variant = await prisma.variant.upsert({ where: { sku }, update: { productId: product.id, color: `${item.color}|${item.hex}`, size, deletedAt: null }, create: { productId: product.id, color: `${item.color}|${item.hex}`, size, sku } });
      await prisma.inventory.upsert({ where: { variantId: variant.id }, update: {}, create: { variantId: variant.id, quantity: 20, lowStockThreshold: 5 } });
    }
  }
}
