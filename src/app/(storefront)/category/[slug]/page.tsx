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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Category Header & Subcategory Navigation */}
      <div className="space-y-6 border-b border-[#EAE7E1] pb-6">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-[11px] font-bold text-neutral-500 uppercase tracking-widest">
          <Link href="/" className="hover:text-neutral-950">Ana Sayfa</Link>
          <span>/</span>
          <Link href="/products" className="hover:text-neutral-950">Koleksiyon</Link>
          <span>/</span>
          <span className="text-neutral-950">{category.name}</span>
        </div>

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


        {/* Subcategory Horizontal Pills (TrendyolMilla / Altınyıldız style) */}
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
                className="px-4 py-2 rounded-full text-xs font-medium uppercase tracking-wider bg-white text-neutral-700 hover:text-neutral-950 hover:bg-[#F7F5F0] border border-[#EAE7E1] whitespace-nowrap transition-all shadow-2xs"
              >
                {sub.name}
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Main Layout: Sidebar + Grid */}
      <div className="flex flex-col lg:flex-row gap-8">
        <ProductFilterSidebar
          categories={categories}
          selectedCategorySlug={slug}
        />

        <div className="flex-1 space-y-8">
          {productsData.items.length === 0 ? (
            <div className="bg-[#FBF9F6] border border-[#EAE7E1] rounded-3xl p-16 text-center space-y-4">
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
                  href={`/category/${slug}?page=${page - 1}${searchParamsResolved.sortBy ? `&sortBy=${searchParamsResolved.sortBy}` : ''}`}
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
                  href={`/category/${slug}?page=${page + 1}${searchParamsResolved.sortBy ? `&sortBy=${searchParamsResolved.sortBy}` : ''}`}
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
