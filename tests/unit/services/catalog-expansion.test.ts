import { describe, expect, it, vi } from 'vitest';
import { expansionProducts, planExpandedCatalogue } from '../../../prisma/seed/catalog-expansion';
import { expansionTarget } from '../../../prisma/seed/catalog-expansion-target';
import { demoCatalogPhotos } from '../../../prisma/seed/products';

type CatalogueDb = Parameters<typeof planExpandedCatalogue>[0];

function fixture() {
  const categories = [...new Set(expansionProducts.map(({ category }) => category))];
  const baseline = demoCatalogPhotos.map(({ productId, name }) => {
    const root = productId.includes('cocuk-') ? 'cocuk' :
      /bluz|fitilli-basic|straight-jean|elbise|trenckot/.test(productId) ? 'kadin' : 'erkek';
    return { id: productId, name, deletedAt: null as Date | null, category: { slug: root, parent: null } };
  });
  const db = {
    product: { findMany: vi.fn(async () => baseline) },
    category: { findMany: vi.fn(async () => categories.map((slug) => ({ slug, id: slug }))) },
    variant: { findMany: vi.fn(async () => [] as { sku: string }[]) },
    productImage: { findMany: vi.fn(async () => []) },
  };
  return { baseline, db, plan: () => planExpandedCatalogue(db as unknown as CatalogueDb) };
}

describe('additive demo catalogue', () => {
  it('plans separate products, deterministic variants and a placeholder for every new listing', async () => {
    const { plan } = fixture();
    const result = await plan();
    expect(result.conflicts).toEqual([]);
    expect(result.active).toBe(16);
    expect(result.projected).toEqual({ erkek: 18, kadin: 18, cocuk: 14 });
    expect(result.insertions).toEqual({ products: 34, variants: 136, placeholders: 34 });
    expect(new Set(expansionProducts.map(({ photo }) => photo.objectPath)).size).toBe(34);
  });

  it('preserves existing IDs and reports name and SKU collisions with unrelated records', async () => {
    const { baseline, db, plan } = fixture();
    const [renamed, collision] = expansionProducts;
    baseline.push({ ...baseline[0]!, id: renamed!.id, name: 'Yöneticinin güncel başlığı' });
    baseline.push({ ...baseline[0]!, id: 'another-product', name: ` ${collision!.name.toLocaleUpperCase('tr-TR')} ` });
    db.variant.findMany.mockResolvedValueOnce([{ sku: collision!.variants[0]!.sku }]);
    const result = await plan();
    expect(result.pending.some(({ id }) => id === renamed!.id)).toBe(false);
    expect(result.conflicts).toEqual([`duplicate name ${collision!.id}`, `reserved SKU ${collision!.variants[0]!.sku}`]);
  });

  it('rejects mixed database and Storage targets before the seed can connect', () => {
    const local = { DATABASE_URL: 'postgres://runtime@127.0.0.1:54322/postgres', DIRECT_URL: 'postgres://direct@localhost:54322/postgres', NEXT_PUBLIC_SUPABASE_URL: 'http://127.0.0.1:54321' };
    expect(expansionTarget(local)).toEqual({ local: true, origin: local.NEXT_PUBLIC_SUPABASE_URL });
    expect(() => expansionTarget({ ...local, DIRECT_URL: 'postgres://direct@db.example.invalid:5432/postgres' })).toThrow('targets do not match');
  });
});
