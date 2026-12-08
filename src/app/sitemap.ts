import type { MetadataRoute } from 'next';
import { prismaAdmin } from '@/lib/db';
import { allowSearchIndexing, getSiteOrigin } from '@/lib/site-origin';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (!allowSearchIndexing()) return [];
  const baseUrl = getSiteOrigin();

  const [categories, products, pages] = await Promise.all([
    prismaAdmin.category.findMany({ select: { slug: true } }),
    prismaAdmin.product.findMany({ where: { deletedAt: null }, select: { id: true, updatedAt: true } }),
    prismaAdmin.customPage.findMany({ where: { isPublished: true }, select: { slug: true, updatedAt: true } }),
  ]);

  const staticUrls: MetadataRoute.Sitemap = [
    {
      url: baseUrl,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 1.0,
    },
    {
      url: `${baseUrl}/products`,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 0.9,
    },
  ];

  const categoryUrls: MetadataRoute.Sitemap = categories.map((cat) => ({
    url: `${baseUrl}/category/${encodeURIComponent(cat.slug)}`,
    lastModified: new Date(),
    changeFrequency: 'weekly',
    priority: 0.8,
  }));

  const productUrls: MetadataRoute.Sitemap = products.map((prod) => ({
    url: `${baseUrl}/products/${encodeURIComponent(prod.id)}`,
    lastModified: prod.updatedAt,
    changeFrequency: 'weekly',
    priority: 0.7,
  }));

  const pageUrls: MetadataRoute.Sitemap = pages.map((page) => ({
    url: `${baseUrl}/pages/${encodeURIComponent(page.slug)}`,
    lastModified: page.updatedAt,
    changeFrequency: 'monthly',
    priority: 0.5,
  }));

  return [...staticUrls, ...categoryUrls, ...productUrls, ...pageUrls];
}
