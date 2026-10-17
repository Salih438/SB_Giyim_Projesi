import type { PrismaClient } from '@prisma/client';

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

/** Seeds the catalog, deterministic SKUs, product image fallbacks, and inventory. */
export async function seedProducts(prisma: PrismaClient): Promise<void> {
  for (const item of products) {
    const category = await prisma.category.findUniqueOrThrow({ where: { slug: item.category } });
    const productId = `seed-${item.slug}`;
    const description = `${item.color} renk seçeneğiyle günlük kullanıma uygun, kaliteli kumaştan üretilmiştir.`;
    const product = await prisma.product.upsert({ where: { id: productId }, update: { name: item.name, basePrice: item.price, categoryId: category.id, description, deletedAt: null }, create: { id: productId, name: item.name, basePrice: item.price, categoryId: category.id, description } });
    await prisma.productImage.upsert({ where: { id: `seed-image-${item.slug}` }, update: { productId, url: '/images/product-placeholder.svg', altText: item.name, isPrimary: true }, create: { id: `seed-image-${item.slug}`, productId, url: '/images/product-placeholder.svg', altText: item.name, isPrimary: true } });
    for (const size of item.sizes) {
      const sku = `SB-${item.slug.toUpperCase()}-${size}`;
      const variant = await prisma.variant.upsert({ where: { sku }, update: { productId: product.id, color: `${item.color}|${item.hex}`, size, deletedAt: null }, create: { productId: product.id, color: `${item.color}|${item.hex}`, size, sku } });
      await prisma.inventory.upsert({ where: { variantId: variant.id }, update: { quantity: 20, lowStockThreshold: 5 }, create: { variantId: variant.id, quantity: 20, lowStockThreshold: 5 } });
    }
  }
}
