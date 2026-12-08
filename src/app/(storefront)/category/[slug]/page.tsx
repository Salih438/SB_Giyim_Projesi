import type { Metadata } from 'next';
import { cache } from 'react';
import { prismaAdmin } from '@/lib/db';
import { PrismaProductRepository } from '@/lib/repositories/prisma/product.prisma.repository';
import { PrismaCategoryRepository } from '@/lib/repositories/prisma/category.prisma.repository';
import { ProductService } from '@/lib/services/product.service';
import { CategoryService } from '@/lib/services/category.service';
import { getStorefrontCategories } from '@/lib/services/storefront-catalog.server';
import { ProductCard } from '@/components/storefront/product-card';
import { ProductFilterSidebar } from '@/components/storefront/product-filter-sidebar';
import { ProductPagination } from '@/components/storefront/product-pagination';
import { parseStorefrontProductFilters } from '@/lib/catalog/storefront-product-filters';
import { notFound } from 'next/navigation';
import Link from 'next/link';

export const dynamic = 'force-dynamic';

interface CategoryPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

const categoryService = new CategoryService(new PrismaCategoryRepository(prismaAdmin));
const readCategory = cache(async (slug: string) => {
  const category = categoryService.getCategoryInTree(await getStorefrontCategories(), slug);
  if (!category) notFound();
  return category;
});

export async function generateMetadata({ params }: CategoryPageProps): Promise<Metadata> {
  const category = await readCategory((await params).slug);
  const title = `${category.name} Koleksiyonu | SB Giyim Luxury Ready-to-Wear`;
  const description = `SB Giyim ${category.name} koleksiyonunu keşfedin. Özel tasarım, premium kumaşlar ve lüks hazır giyim.`;

  return {
    title,
    description,
    alternates: { canonical: `/category/${encodeURIComponent(category.slug)}` },
    openGraph: {
      title,
      description,
      type: 'website',
      url: `/category/${encodeURIComponent(category.slug)}`,
    },
    twitter: {
      card: 'summary',
      title,
      description,
    },
  };
}

export default async function CategoryPage({ params, searchParams }: CategoryPageProps) {
  const { slug } = await params;
  const filters = parseStorefrontProductFilters(await searchParams);

  const category = await readCategory(slug);
  const productService = new ProductService(new PrismaProductRepository(prismaAdmin));

  const categories = await getStorefrontCategories();
  const descendantCategoryIds = await categoryService.getDescendantCategoryIds(slug, categories);
  const { page, limit } = filters;

  const productsData = await productService.listFiltered({
    categoryIds: descendantCategoryIds,
    search: filters.search,
    size: filters.size,
    color: filters.color,
    minPrice: filters.minPriceKurus,
    maxPrice: filters.maxPriceKurus,
    sortBy: filters.sortBy,
    inStockOnly: filters.inStock === 'true' || undefined,
    page,
    limit,
  });


  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Category Header & Subcategory Navigation */}
      <div className="space-y-6 border-b border-stone-brand pb-6">
        {/* Breadcrumb */}
        <nav aria-label="breadcrumb" className="text-[11px] font-bold text-neutral-500 uppercase tracking-widest">
          <ol className="flex items-center gap-2 flex-wrap">
            <li className="inline-flex items-center">
              <Link href="/" className="hover:text-neutral-950 transition-colors">Ana Sayfa</Link>
            </li>
            <li aria-hidden="true" className="select-none text-neutral-300">/</li>
            <li className="inline-flex items-center">
              <Link href="/products" className="hover:text-neutral-950 transition-colors">Koleksiyon</Link>
            </li>
            <li aria-hidden="true" className="select-none text-neutral-300">/</li>
            <li className="inline-flex items-center" aria-current="page">
              <span className="text-neutral-950">{category.name}</span>
            </li>
          </ol>
        </nav>

        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
          <div>
            <h1 className="font-serif text-3xl sm:text-4xl font-bold text-neutral-950 tracking-tight">
              {category.name} Koleksiyonu
            </h1>
            <p className="text-xs text-neutral-500 mt-1">
              Toplam <span className="font-bold text-neutral-900">{productsData.total}</span> adet ürün listeleniyor.
            </p>
          </div>
        </div>

        {/* Subcategory Horizontal Pills */}
        {category.children && category.children.length > 0 && (
          <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
            <Link
              href={`/category/${category.slug}`}
              className="px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider bg-neutral-950 text-white whitespace-nowrap shadow-xs"
            >
              Tüm {category.name}
            </Link>
            {category.children.map((sub) => (
              <Link
                key={sub.id}
                href={`/category/${sub.slug}`}
                className="px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider whitespace-nowrap bg-white text-neutral-700 border border-stone-brand hover:border-neutral-400 transition-all"
              >
                {sub.name}
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Main Layout: Sidebar + Grid */}
      <div className="flex flex-col lg:flex-row gap-8">
        <ProductFilterSidebar categories={categories} />

        <div className="flex-1 space-y-8">
          {productsData.items.length === 0 ? (
            <div className="bg-cream border border-stone-brand rounded-3xl p-16 text-center space-y-4">
              <span className="text-5xl opacity-40">🛍️</span>
              <h3 className="font-serif text-xl font-bold text-neutral-900">
                Bu kategoride henüz ürün bulunmuyor
              </h3>
              <p className="text-xs text-neutral-500 max-w-sm mx-auto">
                Diğer kategorilerimizi inceleyebilir veya arama yaparak aradığınız ürüne ulaşabilirsiniz.
              </p>
              <Link
                href="/products"
                className="inline-block px-6 py-2.5 bg-neutral-950 hover:bg-neutral-800 text-white text-xs font-bold uppercase tracking-wider rounded-xl transition-all shadow-sm"
              >
                Tüm Koleksiyonu Gör
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 sm:gap-6">
              {productsData.items.map((product, i) => (
                <ProductCard key={product.id} product={product} priority={i < 2} catalogueGrid />
              ))}
            </div>
          )}

          {/* Enhanced Pagination */}
          <ProductPagination
            currentPage={page}
            totalPages={productsData.totalPages}
            totalItems={productsData.total}
            limit={limit}
          />
        </div>
      </div>
    </div>
  );
}
