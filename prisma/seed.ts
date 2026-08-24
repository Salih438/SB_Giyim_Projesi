/**
 * Database Seed Script — SB_Giyim_Projesi
 *
 * Populates the development database with realistic sample data:
 * - 2 top-level categories (Men, Women) with 2 subcategories each
 * - 5 products distributed across subcategories
 * - 2-3 variants per product (color × size combinations)
 * - Inventory records for every variant
 *
 * Run: npx prisma db seed   (via prisma.seed in package.json)
 *  OR: npm run seed
 *
 * NOTE: Profile rows are created by the auth trigger (prisma/sql/auth_trigger.sql)
 * on Supabase user signup — they are intentionally NOT seeded here.
 */

import { PrismaClient, type Prisma } from '@prisma/client';

const prisma = new PrismaClient();

// ─── Price helper (kuruş) ──────────────────────────────────────────────────────
const tl = (amount: number): number => amount * 100;

// ─── Category data ────────────────────────────────────────────────────────────

const categoryData: Prisma.CategoryCreateInput[] = [
  { name: 'Erkek', slug: 'erkek' },
  { name: 'Kadın', slug: 'kadin' },
];

const subCategoryData = [
  { name: 'Gömlekler', slug: 'erkek-gomlek',     parentSlug: 'erkek' },
  { name: 'Pantolonlar', slug: 'erkek-pantolon',  parentSlug: 'erkek' },
  { name: 'Elbiseler', slug: 'kadin-elbise',      parentSlug: 'kadin' },
  { name: 'Üstler', slug: 'kadin-ust',            parentSlug: 'kadin' },
];

// ─── Product + Variant data ───────────────────────────────────────────────────

type SeedVariant = { color: string; size: string; sku: string; quantity: number };

type SeedProduct = {
  name: string;
  description: string;
  basePrice: number;
  categorySlug: string;
  variants: SeedVariant[];
};

const productData: SeedProduct[] = [
  {
    name: 'Oxford Gömlek',
    description: 'Klasik kesim, %100 pamuk Oxford gömlek. İş ve günlük kullanım için ideal.',
    basePrice: tl(499),
    categorySlug: 'erkek-gomlek',
    variants: [
      { color: 'Beyaz', size: 'M',  sku: 'OXF-WHT-M',  quantity: 20 },
      { color: 'Beyaz', size: 'L',  sku: 'OXF-WHT-L',  quantity: 15 },
      { color: 'Mavi',  size: 'M',  sku: 'OXF-BLU-M',  quantity: 18 },
    ],
  },
  {
    name: 'Slim Fit Chino',
    description: 'Dar kesim, esnek dokuma chino pantolon. Her ortama uygun şıklık.',
    basePrice: tl(649),
    categorySlug: 'erkek-pantolon',
    variants: [
      { color: 'Lacivert', size: '30', sku: 'CHN-NVY-30', quantity: 12 },
      { color: 'Lacivert', size: '32', sku: 'CHN-NVY-32', quantity: 10 },
    ],
  },
  {
    name: 'Çiçek Desenli Elbise',
    description: 'Yazlık çiçek desenli midi elbise. Hafif viskon kumaş.',
    basePrice: tl(799),
    categorySlug: 'kadin-elbise',
    variants: [
      { color: 'Kırmızı', size: 'S',  sku: 'FLR-RED-S',  quantity: 8  },
      { color: 'Kırmızı', size: 'M',  sku: 'FLR-RED-M',  quantity: 10 },
      { color: 'Yeşil',   size: 'S',  sku: 'FLR-GRN-S',  quantity: 6  },
    ],
  },
  {
    name: 'Basic Crop Top',
    description: 'Günlük kullanım için %100 organik pamuk crop top.',
    basePrice: tl(249),
    categorySlug: 'kadin-ust',
    variants: [
      { color: 'Beyaz', size: 'S', sku: 'CRP-WHT-S', quantity: 25 },
      { color: 'Beyaz', size: 'M', sku: 'CRP-WHT-M', quantity: 20 },
    ],
  },
  {
    name: 'Keten Gömlek',
    description: 'Yaz için hafif keten gömlek. Rahat kesim, nefes alır kumaş.',
    basePrice: tl(549),
    categorySlug: 'erkek-gomlek',
    variants: [
      { color: 'Bej', size: 'M', sku: 'LNN-BEJ-M', quantity: 14 },
      { color: 'Bej', size: 'L', sku: 'LNN-BEJ-L', quantity: 9  },
    ],
  },
];

// ─── Seed function ────────────────────────────────────────────────────────────

async function seed(): Promise<void> {
  console.log('🌱 Seeding database…');

  // 1. Top-level categories
  console.log('  → Creating top-level categories…');
  for (const cat of categoryData) {
    await prisma.category.upsert({
      where: { slug: cat.slug },
      update: {},
      create: cat,
    });
  }

  // 2. Sub-categories
  console.log('  → Creating sub-categories…');
  for (const sub of subCategoryData) {
    const parent = await prisma.category.findUniqueOrThrow({
      where: { slug: sub.parentSlug },
    });
    await prisma.category.upsert({
      where: { slug: sub.slug },
      update: {},
      create: { name: sub.name, slug: sub.slug, parentId: parent.id },
    });
  }

  // 3. Products with variants and inventory
  console.log('  → Creating products, variants, and inventory…');
  for (const p of productData) {
    const category = await prisma.category.findUniqueOrThrow({
      where: { slug: p.categorySlug },
    });

    const product = await prisma.product.upsert({
      where: { id: `seed-${p.categorySlug}-${p.name}` },
      update: {},
      create: {
        id: `seed-${p.categorySlug}-${p.name}`,
        name: p.name,
        description: p.description,
        basePrice: p.basePrice,
        categoryId: category.id,
      },
    });

    for (const v of p.variants) {
      const variant = await prisma.variant.upsert({
        where: { sku: v.sku },
        update: {},
        create: {
          color: v.color,
          size: v.size,
          sku: v.sku,
          productId: product.id,
        },
      });

      await prisma.inventory.upsert({
        where: { variantId: variant.id },
        update: {},
        create: {
          variantId: variant.id,
          quantity: v.quantity,
          lowStockThreshold: 5,
        },
      });
    }
  }

  console.log('✅ Seed complete.');
}

seed()
  .catch((error: unknown) => {
    console.error('❌ Seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
