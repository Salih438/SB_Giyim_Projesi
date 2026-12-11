import type { Prisma, PrismaClient } from '@prisma/client';
import { demoPhotoObjectPath, LEGACY_PRODUCT_PLACEHOLDER, LOCAL_DEMO_PHOTO_PREFIX } from '../../src/lib/catalog/demo-catalog-image';
import { catalogExpansion } from './catalog-expansion-data';

type Database = Pick<Prisma.TransactionClient, 'category' | 'product' | 'variant' | 'inventory' | 'productImage'>;
const normalName = (name: string) => name.trim().normalize('NFC').toLocaleLowerCase('tr-TR');

/** Derives the same product, SKU, and image conventions as the original catalogue. */
export const expansionProducts = catalogExpansion.map((entry) => {
  const { slug, name, color, hex, sizes, stockPerSize } = entry;
  const id = `seed-${slug}`;
  return {
    ...entry,
    id,
    variants: sizes.map((size) => ({ id: `${id}-${size.toLowerCase()}`, productId: id, sku: `SB-${slug.toUpperCase()}-${size}`, color: `${color}|${hex}`, size })),
    stockPerSize,
    photo: { id: `seed-image-${slug}`, productId: id, altText: `${name}, ${color.toLocaleLowerCase('tr-TR')}`,
      sourcePath: `public${LOCAL_DEMO_PHOTO_PREFIX}${slug}.webp`, legacyUrl: `${LOCAL_DEMO_PHOTO_PREFIX}${slug}.webp`, objectPath: demoPhotoObjectPath(slug) },
  };
});

function checkManifest() {
  const unique = (keys: string[]) => new Set(keys).size === keys.length;
  if (!unique(expansionProducts.map(({ id }) => id)) || !unique(expansionProducts.map(({ name }) => normalName(name))) ||
    !unique(expansionProducts.flatMap(({ variants }) => variants.map(({ sku }) => sku)))) throw new Error('Catalogue manifest contains duplicates');
  if (expansionProducts.some(({ slug, price, stockPerSize, hex, variants }) =>
    !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || !Number.isInteger(price) || price <= 0 ||
    !Number.isInteger(stockPerSize) || stockPerSize < 1 || !/^#[\dA-F]{6}$/i.test(hex) || !variants.length)) {
    throw new Error('Catalogue manifest contains invalid entries');
  }
}

/** Reads existing records and identifies insertions without changing the database. */
export async function planExpandedCatalogue(db: Database) {
  checkManifest();
  const [products, categories] = await Promise.all([
    db.product.findMany({ select: { id: true, name: true, deletedAt: true, category: { select: { slug: true, parent: { select: { slug: true } } } } } }),
    db.category.findMany({ where: { slug: { in: expansionProducts.map(({ category }) => category) } }, select: { id: true, slug: true } }),
  ]);
  const categoryIds = new Map(categories.map(({ slug, id }) => [slug, id]));
  const existing = new Map(products.map((product) => [product.id, product]));
  const occupiedNames = new Set(products.map(({ name }) => normalName(name)));
  const pending = expansionProducts.filter(({ id }) => !existing.has(id));
  const conflicts = pending.flatMap((entry) => [
    ...(!categoryIds.has(entry.category) ? [`missing category ${entry.category}`] : []),
    ...(occupiedNames.has(normalName(entry.name)) ? [`duplicate name ${entry.id}`] : []),
  ]);
  for (const entry of expansionProducts) if (existing.get(entry.id)?.deletedAt) conflicts.push(`archived product ${entry.id}`);
  const [variants, images] = await findPendingConflicts(db, pending);
  conflicts.push(...variants.map(({ sku }) => `reserved SKU ${sku}`), ...images.map(({ id }) => `reserved image ${id}`));
  const totals = countActiveProducts(products);
  const insertions = { products: pending.length, variants: pending.reduce((sum, { variants }) => sum + variants.length, 0), placeholders: pending.length };
  const projected = { ...totals };
  for (const { category } of pending) {
    const root = category.split('-')[0]!;
    projected[root] = (projected[root] ?? 0) + 1;
  }
  return { pending, categoryIds, conflicts, totals, projected, insertions, active: Object.values(totals).reduce((sum, count) => sum + count, 0) };
}

function countActiveProducts(products: Array<{ deletedAt: Date | null; category: { slug: string; parent: { slug: string } | null } }>) {
  const totals: Record<string, number> = {};
  for (const { deletedAt, category } of products) {
    if (deletedAt) continue;
    const root = category.parent?.slug ?? category.slug;
    totals[root] = (totals[root] ?? 0) + 1;
  }
  return totals;
}

function findPendingConflicts(db: Database, pending: typeof expansionProducts) {
  const variants = pending.flatMap(({ variants }) => variants);
  return Promise.all([
    db.variant.findMany({ where: { OR: [{ sku: { in: variants.map(({ sku }) => sku) } }, { id: { in: variants.map(({ id }) => id) } }] }, select: { sku: true } }),
    db.productImage.findMany({ where: { id: { in: pending.map(({ photo }) => photo.id) } }, select: { id: true } }),
  ]);
}

/** Inserts the missing collection atomically and preserves every existing record. */
export function insertExpandedCatalogue(prisma: PrismaClient) {
  return prisma.$transaction(async (db) => {
    // Concurrent runs of this command see the first committed insertion before planning again.
    await db.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('sb-giyim/catalog-expansion/v1'))`;
    const plan = await planExpandedCatalogue(db);
    if (plan.conflicts.length || !plan.pending.length) return plan;

    await db.product.createMany({ data: plan.pending.map(({ id, name, description, price, category }) => ({
      id, name, description, basePrice: price, categoryId: plan.categoryIds.get(category)!,
    })) });
    await db.variant.createMany({ data: plan.pending.flatMap(({ variants }) => variants) });
    await db.inventory.createMany({ data: plan.pending.flatMap(({ variants, stockPerSize }) => variants.map(({ id }) => ({
      variantId: id, quantity: stockPerSize, lowStockThreshold: 4,
    }))) });
    await db.productImage.createMany({ data: plan.pending.map(({ photo }) => ({
      id: photo.id, productId: photo.productId, altText: photo.altText, isPrimary: true, url: LEGACY_PRODUCT_PLACEHOLDER,
    })) });
    return plan;
  }, { timeout: 15_000 });
}
