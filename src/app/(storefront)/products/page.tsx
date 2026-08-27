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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header & Results Count */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 border-b border-[#EAE7E1] pb-6">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-bold text-neutral-500 uppercase tracking-widest mb-1">
            <Link href="/" className="hover:text-neutral-950">Ana Sayfa</Link>
            <span>/</span>
            <span className="text-neutral-900">Katalog</span>
          </div>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-neutral-950 tracking-tight">
            {params.search ? `"${params.search}" Arama Sonuçları` : 'Tüm Koleksiyon'}
          </h1>
          <p className="text-xs text-neutral-500 mt-1">
            Toplam <span className="font-bold text-neutral-900">{productsData.total}</span> adet ürün listeleniyor.
          </p>
        </div>

        {/* Quick Category Pills */}
        <div className="flex items-center gap-2 overflow-x-auto max-w-full pb-1">
          <Link
            href="/products"
            className={`px-3 py-1.5 rounded-full text-xs font-semibold uppercase tracking-wider whitespace-nowrap transition-all border ${
              !params.category
                ? 'bg-neutral-950 text-white border-neutral-950'
                : 'bg-white text-neutral-700 border-[#EAE7E1] hover:border-neutral-400'
            }`}
          >
            Tümü
          </Link>
          {categories.map((c) => (
            <Link
              key={c.id}
              href={`/category/${c.slug}`}
              className="px-3 py-1.5 rounded-full text-xs font-semibold uppercase tracking-wider whitespace-nowrap bg-white text-neutral-700 border border-[#EAE7E1] hover:border-neutral-400 transition-all"
            >
              {c.name}
            </Link>
          ))}
        </div>
      </div>

      {/* Main Layout: Sidebar + Grid */}
      <div className="flex flex-col lg:flex-row gap-8">
        <ProductFilterSidebar categories={categories} />

        <div className="flex-1 space-y-8">
          {productsData.items.length === 0 ? (
            <div className="bg-[#FBF9F6] border border-[#EAE7E1] rounded-3xl p-16 text-center space-y-4">
              <span className="text-5xl opacity-40">🔍</span>
              <h3 className="font-serif text-xl font-bold text-neutral-900">
                Aradığınız kriterlere uygun ürün bulunamadı
              </h3>
              <p className="text-xs text-neutral-500 max-w-sm mx-auto">
                Farklı bir filtre seçebilir veya arama teriminizi değiştirerek tekrar deneyebilirsiniz.
              </p>
              <Link
                href="/products"
                className="inline-block px-6 py-2.5 bg-neutral-950 hover:bg-neutral-800 text-white text-xs font-bold uppercase tracking-wider rounded-xl transition-all shadow-sm"
              >
                Filtreleri Temizle
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 sm:gap-6">
              {productsData.items.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}

          {/* Pagination */}
          {productsData.totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-8 border-t border-[#EAE7E1]">
              {page > 1 && (
                <Link
                  href={`/products?page=${page - 1}${params.search ? `&search=${params.search}` : ''}${params.sortBy ? `&sortBy=${params.sortBy}` : ''}`}
                  className="px-4 py-2 bg-white hover:bg-[#F7F5F0] text-neutral-800 text-xs font-bold rounded-xl transition-colors border border-[#EAE7E1]"
                >
                  ← Önceki Sayfa
                </Link>
              )}

              <span className="text-xs font-mono font-bold text-neutral-600 px-4">
                Sayfa {page} / {productsData.totalPages}
              </span>

              {page < productsData.totalPages && (
                <Link
                  href={`/products?page=${page + 1}${params.search ? `&search=${params.search}` : ''}${params.sortBy ? `&sortBy=${params.sortBy}` : ''}`}
                  className="px-4 py-2 bg-neutral-950 hover:bg-neutral-800 text-white text-xs font-bold rounded-xl transition-colors shadow-sm"
                >
                  Sonraki Sayfa →
                </Link>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
