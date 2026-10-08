import type { Metadata } from 'next';
import { prismaAdmin } from '@/lib/db';
import { PrismaProductRepository } from '@/lib/repositories/prisma/product.prisma.repository';
import { PrismaCategoryRepository } from '@/lib/repositories/prisma/category.prisma.repository';
import { ProductService } from '@/lib/services/product.service';
import { CategoryService } from '@/lib/services/category.service';
import { ProductCard } from '@/components/storefront/product-card';
import { ProductFilterSidebar } from '@/components/storefront/product-filter-sidebar';
import { ProductPagination } from '@/components/storefront/product-pagination';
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
    limit?: string;
    inStock?: string;
  }>;
}

export async function generateMetadata({ searchParams }: ProductsPageProps): Promise<Metadata> {
  const params = await searchParams;
  const query = params.search ? `"${params.search}" Arama Sonuçları` : 'Tüm Koleksiyon';
  const title = `${query} | SB Giyim Luxury Ready-to-Wear`;
  const description = 'SB Giyim premium erkek ve kadın giyim koleksiyonunu keşfedin. Lüks kumaşlar, zamansız tasarımlar.';

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: 'website',
      url: 'https://sbgiyim.com/products',
    },
    twitter: {
      card: 'summary',
      title,
      description,
    },
  };
}

const TRENDING_SEARCH_TERMS = ['Keten Gömlek', 'Oversize T-Shirt', 'Triko Kazak', 'Takım Elbise', 'Polo Yaka'];

export default async function ProductsPage({ searchParams }: ProductsPageProps) {
  const params = await searchParams;

  const productRepo = new PrismaProductRepository(prismaAdmin);
  const categoryRepo = new PrismaCategoryRepository(prismaAdmin);

  const productService = new ProductService(productRepo);
  const categoryService = new CategoryService(categoryRepo);

  const categories = await categoryService.getTree();

  // Resolve category IDs recursively if a category filter is selected
  let categoryIds: string[] | undefined;
  if (params.category) {
    categoryIds = await categoryService.getDescendantCategoryIds(params.category);
  }

  // Convert TL search params into kuruş for database query with safe NaN guards
  const rawMinPrice = params.minPrice ? parseFloat(params.minPrice) : NaN;
  const rawMaxPrice = params.maxPrice ? parseFloat(params.maxPrice) : NaN;
  const minPriceKurus = Number.isFinite(rawMinPrice) && rawMinPrice >= 0 ? Math.round(rawMinPrice * 100) : undefined;
  const maxPriceKurus = Number.isFinite(rawMaxPrice) && rawMaxPrice >= 0 ? Math.round(rawMaxPrice * 100) : undefined;

  const rawPage = params.page ? parseInt(params.page, 10) : 1;
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? rawPage : 1;

  const rawLimit = params.limit ? parseInt(params.limit, 10) : 12;
  const limit = Number.isFinite(rawLimit) && rawLimit >= 1 && rawLimit <= 100 ? rawLimit : 12;

  const inStockOnly = params.inStock === 'true';

  const productsData = await productService.listFiltered({
    categoryIds,
    search: params.search,
    size: params.size,
    color: params.color,
    minPrice: minPriceKurus,
    maxPrice: maxPriceKurus,
    sortBy: (params.sortBy as ProductSortBy) || 'newest',
    inStockOnly: inStockOnly || undefined,
    page,
    limit,
  });

  // URL without the search parameter for 1-click dismissal
  const buildUrlWithoutSearch = () => {
    const q = new URLSearchParams();
    if (params.category) q.set('category', params.category);
    if (params.size) q.set('size', params.size);
    if (params.color) q.set('color', params.color);
    if (params.minPrice) q.set('minPrice', params.minPrice);
    if (params.maxPrice) q.set('maxPrice', params.maxPrice);
    if (params.sortBy) q.set('sortBy', params.sortBy);
    if (params.inStock) q.set('inStock', params.inStock);
    const str = q.toString();
    return str ? `/products?${str}` : '/products';
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header & Results Count */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 border-b border-stone-brand pb-6">
        <div>
          <nav aria-label="breadcrumb" className="text-[11px] font-bold text-neutral-500 uppercase tracking-widest mb-1">
            <ol className="flex items-center gap-2">
              <li className="inline-flex items-center">
                <Link href="/" className="hover:text-neutral-950 transition-colors">Ana Sayfa</Link>
              </li>
              <li aria-hidden="true" className="select-none text-neutral-300">/</li>
              <li className="inline-flex items-center" aria-current="page">
                <span className="text-neutral-900">Katalog</span>
              </li>
            </ol>
          </nav>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-neutral-950 tracking-tight">
            {params.search ? `"${params.search}" Arama Sonuçları` : 'Tüm Koleksiyon'}
          </h1>
          <p className="text-xs text-neutral-500 mt-1">
            Toplam <span className="font-bold text-neutral-900">{productsData.total}</span> adet ürün listeleniyor.
          </p>

          {/* Dismissible Search Query Chip */}
          {params.search && (
            <div className="mt-3 flex items-center gap-2">
              <span className="text-xs text-neutral-500 font-semibold">Aktif Arama:</span>
              <Link
                href={buildUrlWithoutSearch()}
                className="inline-flex items-center gap-1.5 px-3 py-1 bg-neutral-950 text-white rounded-full text-xs font-bold transition-transform hover:scale-105 shadow-xs"
                title="Aramayı Temizle"
              >
                <span>&ldquo;{params.search}&rdquo;</span>
                <span className="text-neutral-400 hover:text-white">✕</span>
              </Link>
            </div>
          )}
        </div>

        {/* Quick Category Pills */}
        <div className="flex items-center gap-2 overflow-x-auto max-w-full pb-1">
          <Link
            href="/products"
            className={`px-3 py-1.5 rounded-full text-xs font-semibold uppercase tracking-wider whitespace-nowrap transition-all border ${
              !params.category
                ? 'bg-neutral-950 text-white border-neutral-950'
                : 'bg-white text-neutral-700 border-stone-brand hover:border-neutral-400'
            }`}
          >
            Tümü
          </Link>
          {categories.map((c) => (
            <Link
              key={c.id}
              href={`/category/${c.slug}`}
              className="px-3 py-1.5 rounded-full text-xs font-semibold uppercase tracking-wider whitespace-nowrap bg-white text-neutral-700 border border-stone-brand hover:border-neutral-400 transition-all"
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
            <div className="bg-cream border border-stone-brand rounded-3xl p-12 sm:p-16 text-center space-y-6">
              <span className="text-5xl opacity-40 select-none">🔍</span>
              <div className="space-y-2">
                <h3 className="font-serif text-xl font-bold text-neutral-900">
                  Aradığınız kriterlere uygun ürün bulunamadı
                </h3>
                <p className="text-xs text-neutral-500 max-w-md mx-auto leading-relaxed">
                  {params.search
                    ? `"${params.search}" aramanızla eşleşen ürün bulunamadı. Yazımı kontrol edebilir veya popüler aramalardan birini seçebilirsiniz.`
                    : 'Seçili filtrelere uygun ürün bulunamadı. Filtreleri temizleyerek tüm koleksiyonu görüntüleyebilirsiniz.'}
                </p>
              </div>

              {/* Suggested Trending Searches */}
              <div className="space-y-2 pt-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block">
                  Önerilen Aramalar
                </span>
                <div className="flex flex-wrap justify-center gap-2">
                  {TRENDING_SEARCH_TERMS.map((term) => (
                    <Link
                      key={term}
                      href={`/products?search=${encodeURIComponent(term)}`}
                      className="px-3 py-1.5 bg-white hover:bg-neutral-950 hover:text-white border border-stone-brand rounded-full text-xs text-neutral-800 transition-all font-medium"
                    >
                      🔥 {term}
                    </Link>
                  ))}
                </div>
              </div>

              <div className="pt-4">
                <Link
                  href="/products"
                  className="inline-block px-8 py-3 bg-neutral-950 hover:bg-neutral-800 text-white text-xs font-bold uppercase tracking-wider rounded-xl transition-all shadow-sm"
                >
                  Tüm Koleksiyonu İncele
                </Link>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 sm:gap-6">
              {productsData.items.map((product, i) => (
                <ProductCard key={product.id} product={product} priority={i < 4} />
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
