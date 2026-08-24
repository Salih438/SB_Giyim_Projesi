import { prisma } from '@/lib/db';
import { PrismaProductRepository } from '@/lib/repositories/prisma/product.prisma.repository';
import { PrismaCategoryRepository } from '@/lib/repositories/prisma/category.prisma.repository';
import { PrismaSiteSettingRepository } from '@/lib/repositories/prisma/cms.prisma.repository';
import { ProductService } from '@/lib/services/product.service';
import { CategoryService } from '@/lib/services/category.service';
import { SiteSettingService } from '@/lib/services/site_setting.service';
import { ProductCard } from '@/components/storefront/product-card';
import Link from 'next/link';

export const dynamic = 'force-dynamic';

export default async function StorefrontHomePage() {
  const productRepo = new PrismaProductRepository(prisma);
  const categoryRepo = new PrismaCategoryRepository(prisma);
  const settingRepo = new PrismaSiteSettingRepository(prisma);

  const productService = new ProductService(productRepo);
  const categoryService = new CategoryService(categoryRepo);
  const settingService = new SiteSettingService(settingRepo);

  const [categories, settings, newArrivals, featured] = await Promise.all([
    categoryService.getTree(),
    settingService.getAll(),
    productService.listFiltered({ limit: 8, sortBy: 'newest' }),
    productService.listFiltered({ limit: 4 }),
  ]);

  const heroBadge = settings['hero_badge'] || '✨ 2026 İlkbahar / Yaz Koleksiyonu';
  const heroTitle = settings['hero_title'] || 'Tarzını Yeniden Keşfet. Zamansız & Kaliteli.';
  const heroSubtitle =
    settings['hero_subtitle'] ||
    'Günlük şıklığı ve konforu bir arada sunan özel kumaşlar, modern kesimler ve zamansız renklerle dolu yeni sezon ürünlerimizi inceleyin.';
  const heroCtaLink = settings['hero_cta_link'] || '/products';

  return (
    <div className="space-y-16 pb-16">
      {/* Hero Banner */}
      <section className="relative overflow-hidden bg-gradient-to-b from-zinc-900 to-zinc-950 border-b border-zinc-800/80 py-20 lg:py-28">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_var(--tw-gradient-stops))] from-orange-600/10 via-transparent to-transparent pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center space-y-6">
          <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-xs font-semibold bg-orange-600/20 text-orange-400 border border-orange-500/30">
            {heroBadge}
          </span>

          <h1 className="text-4xl sm:text-6xl lg:text-7xl font-black tracking-tight text-zinc-100 max-w-4xl mx-auto leading-tight">
            {heroTitle}
          </h1>

          <p className="text-base sm:text-lg text-zinc-400 max-w-2xl mx-auto leading-relaxed">
            {heroSubtitle}
          </p>

          <div className="flex flex-wrap justify-center gap-4 pt-4">
            <Link
              href={heroCtaLink}
              className="px-6 py-3.5 bg-orange-600 hover:bg-orange-500 text-white font-bold text-sm rounded-xl transition-all shadow-lg shadow-orange-950/50 hover:scale-105"
            >
              Hemen Keşfet →
            </Link>
            <Link
              href="/category/erkek"
              className="px-6 py-3.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-100 font-bold text-sm rounded-xl transition-all border border-zinc-700 hover:scale-105"
            >
              Erkek Koleksiyonu
            </Link>
            <Link
              href="/category/kadin"
              className="px-6 py-3.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-100 font-bold text-sm rounded-xl transition-all border border-zinc-700 hover:scale-105"
            >
              Kadın Koleksiyonu
            </Link>
          </div>
        </div>
      </section>

      {/* Category Grid Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex justify-between items-end">
          <div>
            <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-zinc-100">
              Kategorilere Göre Keşfet
            </h2>
            <p className="text-xs text-zinc-400 mt-1">Stilinize uygun koleksiyonu seçin</p>
          </div>
          <Link
            href="/products"
            className="text-xs font-semibold text-orange-400 hover:text-orange-300"
          >
            Tümünü Gör →
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              href={`/category/${cat.slug}`}
              className="group relative h-64 bg-zinc-900 border border-zinc-800 rounded-3xl overflow-hidden p-8 flex flex-col justify-between hover:border-orange-500/50 transition-all duration-300 shadow-md hover:shadow-xl hover:shadow-orange-950/30"
            >
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent z-10" />

              <div className="relative z-20">
                <span className="text-3xl">
                  {cat.slug === 'erkek' ? '👔' : cat.slug === 'kadin' ? '👗' : '🧒'}
                </span>
              </div>

              <div className="relative z-20 space-y-1">
                <h3 className="text-xl font-bold text-zinc-100 group-hover:text-orange-400 transition-colors">
                  {cat.name} Koleksiyonu
                </h3>
                <p className="text-xs text-zinc-400">
                  {cat.children?.map((c) => c.name).join(' • ') || 'Tüm ürünleri incele'}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* New Arrivals */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex justify-between items-end">
          <div>
            <span className="text-xs font-bold text-orange-400 uppercase tracking-wider">
              En Yeniler
            </span>
            <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-zinc-100 mt-1">
              Yeni Gelenler
            </h2>
          </div>
          <Link
            href="/products?sortBy=newest"
            className="text-xs font-semibold text-orange-400 hover:text-orange-300"
          >
            Tüm Yeni Ürünler →
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {newArrivals.items.map((prod) => (
            <ProductCard key={prod.id} product={prod} />
          ))}
        </div>
      </section>

      {/* Featured Showcase */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex justify-between items-end">
          <div>
            <span className="text-xs font-bold text-orange-400 uppercase tracking-wider">
              Öne Çıkanlar
            </span>
            <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-zinc-100 mt-1">
              Haftanın Favorileri
            </h2>
          </div>
          <Link
            href="/products"
            className="text-xs font-semibold text-orange-400 hover:text-orange-300"
          >
            Kataloğu Aç →
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {featured.items.map((prod) => (
            <ProductCard key={prod.id} product={prod} />
          ))}
        </div>
      </section>
    </div>
  );
}
