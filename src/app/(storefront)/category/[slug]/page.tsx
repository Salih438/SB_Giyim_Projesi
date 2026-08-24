import { prisma } from '@/lib/db';
import { PrismaProductRepository } from '@/lib/repositories/prisma/product.prisma.repository';
import { PrismaCategoryRepository } from '@/lib/repositories/prisma/category.prisma.repository';
import { ProductService } from '@/lib/services/product.service';
import { CategoryService } from '@/lib/services/category.service';
import { ProductCard } from '@/components/storefront/product-card';
import { ProductFilterSidebar } from '@/components/storefront/product-filter-sidebar';
import type { ProductSortBy } from '@/lib/repositories/interfaces/types';
import { notFound } from 'next/navigation';
import Link from 'next/link';

export const dynamic = 'force-dynamic';

interface CategoryPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{
    search?: string;
    size?: string;
    color?: string;
    minPrice?: string;
    maxPrice?: string;
    sortBy?: string;
    page?: string;
  }>;
}

export default async function CategoryPage({ params, searchParams }: CategoryPageProps) {
  const { slug } = await params;
  const searchParamsResolved = await searchParams;

  const productRepo = new PrismaProductRepository(prisma);
  const categoryRepo = new PrismaCategoryRepository(prisma);

  const productService = new ProductService(productRepo);
  const categoryService = new CategoryService(categoryRepo);

  let category;
  try {
    category = await categoryService.getBySlug(slug);
  } catch {
    notFound();
  }

  // Recursive category resolution (includes subcategory IDs)
  const descendantCategoryIds = await categoryService.getDescendantCategoryIds(slug);
  const categories = await categoryService.getTree();

  const minPriceKurus = searchParamsResolved.minPrice
    ? Math.round(parseFloat(searchParamsResolved.minPrice) * 100)
    : undefined;
  const maxPriceKurus = searchParamsResolved.maxPrice
    ? Math.round(parseFloat(searchParamsResolved.maxPrice) * 100)
    : undefined;
  const page = searchParamsResolved.page ? parseInt(searchParamsResolved.page, 10) : 1;

  const productsData = await productService.listFiltered({
    categoryIds: descendantCategoryIds,
    search: searchParamsResolved.search,
    size: searchParamsResolved.size,
    color: searchParamsResolved.color,
    minPrice: minPriceKurus,
    maxPrice: maxPriceKurus,
    sortBy: (searchParamsResolved.sortBy as ProductSortBy) || 'newest',
    page,
    limit: 12,
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Category Header & Subcategory Navigation */}
      <div className="space-y-4 border-b border-zinc-800 pb-6">
        <nav className="text-xs text-zinc-500 flex items-center gap-2">
          <Link href="/" className="hover:text-zinc-300">
            Ana Sayfa
          </Link>
          <span>/</span>
          <Link href="/products" className="hover:text-zinc-300">
            Kategoriler
          </Link>
          {category.parent && (
            <>
              <span>/</span>
              <Link href={`/category/${category.parent.slug}`} className="hover:text-zinc-300">
                {category.parent.name}
              </Link>
            </>
          )}
          <span>/</span>
          <span className="text-zinc-300 font-medium">{category.name}</span>
        </nav>

        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
          <div>
            <h1 className="text-3xl font-black text-zinc-100 tracking-tight">
              {category.name} Koleksiyonu
            </h1>
            <p className="text-xs text-zinc-400 mt-1">
              Bu kategoride <span className="font-mono font-semibold text-zinc-200">{productsData.total}</span> adet ürün listeleniyor.
            </p>
          </div>

          {/* Subcategory Pills */}
          {category.children && category.children.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {category.children.map((sub) => (
                <Link
                  key={sub.id}
                  href={`/category/${sub.slug}`}
                  className="px-3 py-1.5 rounded-full text-xs bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-white border border-zinc-800 hover:border-zinc-700 transition-colors"
                >
                  {sub.name}
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 items-start">
        {/* Sidebar */}
        <div className="lg:col-span-1">
          <ProductFilterSidebar categories={categories} selectedCategorySlug={slug} />
        </div>

        {/* Product Catalog Grid */}
        <div className="lg:col-span-3 space-y-8">
          {productsData.items.length === 0 ? (
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-12 text-center space-y-4">
              <div className="text-4xl">👕</div>
              <div>
                <h3 className="text-base font-semibold text-zinc-200">Bu kategoride henüz ürün bulunmuyor</h3>
                <p className="text-xs text-zinc-500 mt-1">
                  Diğer kategorilerimize göz atabilirsiniz.
                </p>
              </div>
              <Link
                href="/products"
                className="inline-block px-4 py-2 bg-orange-600 hover:bg-orange-500 text-white text-xs font-semibold rounded-lg transition-colors"
              >
                Tüm Ürünleri Gör
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {productsData.items.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}

          {/* Pagination Controls */}
          {productsData.totalPages > 1 && (
            <div className="flex justify-center items-center gap-2 pt-6 border-t border-zinc-800">
              {Array.from({ length: productsData.totalPages }, (_, i) => i + 1).map((p) => {
                const isCurrent = p === productsData.page;
                const pageUrl = new URLSearchParams(searchParamsResolved as Record<string, string>);
                pageUrl.set('page', p.toString());

                return (
                  <Link
                    key={p}
                    href={`/category/${slug}?${pageUrl.toString()}`}
                    className={`w-9 h-9 rounded-lg flex items-center justify-center text-xs font-mono font-medium transition-colors ${
                      isCurrent
                        ? 'bg-orange-600 text-white font-bold'
                        : 'bg-zinc-900 text-zinc-400 hover:text-white border border-zinc-800'
                    }`}
                  >
                    {p}
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
