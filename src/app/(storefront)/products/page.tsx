import { prisma } from '@/lib/db';
import { PrismaProductRepository } from '@/lib/repositories/prisma/product.prisma.repository';
import { PrismaCategoryRepository } from '@/lib/repositories/prisma/category.prisma.repository';
import { ProductService } from '@/lib/services/product.service';
import { CategoryService } from '@/lib/services/category.service';
import { ProductCard } from '@/components/storefront/product-card';
import { ProductFilterSidebar } from '@/components/storefront/product-filter-sidebar';
import type { ProductSortBy } from '@/lib/repositories/interfaces/types';
import Link from 'next/link';

export const dynamic = 'force-dynamic';

interface ProductsPageProps {
  searchParams: Promise<{
    search?: string;
    category?: string;
    size?: string;
    color?: string;
    minPrice?: string;
    maxPrice?: string;
    sortBy?: string;
    page?: string;
  }>;
}

export default async function ProductsPage({ searchParams }: ProductsPageProps) {
  const params = await searchParams;

  const productRepo = new PrismaProductRepository(prisma);
  const categoryRepo = new PrismaCategoryRepository(prisma);

  const productService = new ProductService(productRepo);
  const categoryService = new CategoryService(categoryRepo);

  const categories = await categoryService.getTree();

  // Resolve category IDs recursively if a category filter is selected
  let categoryIds: string[] | undefined;
  if (params.category) {
    categoryIds = await categoryService.getDescendantCategoryIds(params.category);
  }

  // Convert TL search params into kuruş for database query
  const minPriceKurus = params.minPrice ? Math.round(parseFloat(params.minPrice) * 100) : undefined;
  const maxPriceKurus = params.maxPrice ? Math.round(parseFloat(params.maxPrice) * 100) : undefined;
  const page = params.page ? parseInt(params.page, 10) : 1;

  const productsData = await productService.listFiltered({
    categoryIds,
    search: params.search,
    size: params.size,
    color: params.color,
    minPrice: minPriceKurus,
    maxPrice: maxPriceKurus,
    sortBy: (params.sortBy as ProductSortBy) || 'newest',
    page,
    limit: 12,
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header & Results Count */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 border-b border-zinc-800 pb-6">
        <div>
          <h1 className="text-3xl font-black text-zinc-100 tracking-tight">
            {params.search ? `"${params.search}" Arama Sonuçları` : 'Tüm Ürünler'}
          </h1>
          <p className="text-xs text-zinc-400 mt-1">
            Toplam <span className="font-mono font-semibold text-zinc-200">{productsData.total}</span> adet ürün listeleniyor.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 items-start">
        {/* Sidebar Filter */}
        <div className="lg:col-span-1">
          <ProductFilterSidebar categories={categories} selectedCategorySlug={params.category} />
        </div>

        {/* Product Catalog Grid */}
        <div className="lg:col-span-3 space-y-8">
          {productsData.items.length === 0 ? (
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-12 text-center space-y-4">
              <div className="text-4xl">🔍</div>
              <div>
                <h3 className="text-base font-semibold text-zinc-200">Aradığınız kriterlere uygun ürün bulunamadı</h3>
                <p className="text-xs text-zinc-500 mt-1">
                  Lütfen farklı bir filtre veya arama terimi deneyin.
                </p>
              </div>
              <Link
                href="/products"
                className="inline-block px-4 py-2 bg-orange-600 hover:bg-orange-500 text-white text-xs font-semibold rounded-lg transition-colors"
              >
                Filtreleri Temizle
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
                const pageUrl = new URLSearchParams(params as Record<string, string>);
                pageUrl.set('page', p.toString());

                return (
                  <Link
                    key={p}
                    href={`/products?${pageUrl.toString()}`}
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
