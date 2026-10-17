import type { PrismaClient } from '@prisma/client';

/** Seeds the Turkish apparel category hierarchy by stable slug. */
export async function seedCategories(prisma: PrismaClient): Promise<void> {
  const categories = [
    { name: 'Erkek', slug: 'erkek' }, { name: 'Kadın', slug: 'kadin' }, { name: 'Çocuk', slug: 'cocuk' },
    { name: 'Erkek Üst Giyim', slug: 'erkek-ust-giyim', parent: 'erkek' },
    { name: 'Erkek Pantolon', slug: 'erkek-pantolon', parent: 'erkek' },
    { name: 'Erkek Dış Giyim', slug: 'erkek-dis-giyim', parent: 'erkek' },
    { name: 'Erkek Aksesuar', slug: 'erkek-aksesuar', parent: 'erkek' },
    { name: 'Kadın Üst Giyim', slug: 'kadin-ust-giyim', parent: 'kadin' },
    { name: 'Kadın Pantolon', slug: 'kadin-pantolon', parent: 'kadin' },
    { name: 'Kadın Elbise', slug: 'kadin-elbise', parent: 'kadin' },
    { name: 'Kadın Dış Giyim', slug: 'kadin-dis-giyim', parent: 'kadin' },
    { name: 'Kadın Aksesuar', slug: 'kadin-aksesuar', parent: 'kadin' },
    { name: 'Çocuk Üst Giyim', slug: 'cocuk-ust-giyim', parent: 'cocuk' },
    { name: 'Çocuk Alt Giyim', slug: 'cocuk-alt-giyim', parent: 'cocuk' },
    { name: 'Çocuk Dış Giyim', slug: 'cocuk-dis-giyim', parent: 'cocuk' },
  ];
  for (const category of categories) {
    const parentId = category.parent ? (await prisma.category.findUniqueOrThrow({ where: { slug: category.parent } })).id : null;
    await prisma.category.upsert({ where: { slug: category.slug }, update: { name: category.name, parentId }, create: { name: category.name, slug: category.slug, parentId } });
  }
}
