import { prisma } from '@/lib/db';
import { PrismaProductRepository } from '@/lib/repositories/prisma/product.prisma.repository';
import { PrismaSiteSettingRepository } from '@/lib/repositories/prisma/cms.prisma.repository';
import { ProductService } from '@/lib/services/product.service';
import { SiteSettingService } from '@/lib/services/site_setting.service';
import { ProductCard } from '@/components/storefront/product-card';
import Link from 'next/link';


export const dynamic = 'force-dynamic';

export default async function StorefrontHomePage() {
  const productRepo = new PrismaProductRepository(prisma);
  const settingRepo = new PrismaSiteSettingRepository(prisma);

  const productService = new ProductService(productRepo);
  const settingService = new SiteSettingService(settingRepo);


  const [settings, newArrivals, featured] = await Promise.all([
    settingService.getAll(),
    productService.listFiltered({ limit: 8, sortBy: 'newest' }),
    productService.listFiltered({ limit: 4 }),
  ]);


  const heroBadge = settings['hero_badge'] || '2026 İLKBAHAR / YAZ EDİTORYAL';
  const heroTitle = settings['hero_title'] || 'Zamansız Formlar, Kusursuz Doku.';
  const heroSubtitle =
    settings['hero_subtitle'] ||
    'Doğal keten, saf pamuk ve rafine terzilik detaylarıyla tasarlanan yeni sezon koleksiyonunu keşfedin.';
  const heroCtaLink = settings['hero_cta_link'] || '/products';

  return (
    <div className="space-y-20 pb-20">
      {/* Full-Bleed High-Fashion Hero Banner */}
      <section className="relative bg-[#F7F5F0] border-b border-[#EAE7E1] overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 sm:py-32 lg:py-36 relative z-10 flex flex-col items-center text-center">
          <span className="inline-block px-3 py-1 bg-white text-neutral-900 border border-[#EAE7E1] text-[10px] sm:text-xs font-bold tracking-[0.25em] uppercase rounded-full mb-6">
            {heroBadge}
          </span>

          <h1 className="font-serif text-4xl sm:text-6xl lg:text-7xl font-black text-neutral-950 max-w-4xl tracking-tight leading-[1.1] mb-6">
            {heroTitle}
          </h1>

          <p className="text-sm sm:text-base text-neutral-600 max-w-xl mx-auto leading-relaxed mb-10 font-normal">
            {heroSubtitle}
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4 w-full max-w-md mx-auto">
            <Link
              href={heroCtaLink}
              className="w-full sm:w-auto px-8 py-3.5 sm:py-4 bg-neutral-950 hover:bg-neutral-800 text-white font-bold text-xs uppercase tracking-widest rounded-xl transition-all shadow-md hover:scale-[1.02] text-center"
            >
              Koleksiyonu Keşfet
            </Link>
            <div className="flex w-full sm:w-auto gap-3">
              <Link
                href="/category/erkek"
                className="flex-1 sm:flex-initial px-6 py-3.5 sm:py-4 bg-white hover:bg-[#FBF9F6] text-neutral-950 font-bold text-xs uppercase tracking-widest rounded-xl transition-all border border-[#EAE7E1] shadow-xs text-center"
              >
                Erkek
              </Link>
              <Link
                href="/category/kadin"
                className="flex-1 sm:flex-initial px-6 py-3.5 sm:py-4 bg-white hover:bg-[#FBF9F6] text-neutral-950 font-bold text-xs uppercase tracking-widest rounded-xl transition-all border border-[#EAE7E1] shadow-xs text-center"
              >
                Kadın
              </Link>
            </div>
          </div>

        </div>
      </section>

      {/* Featured Category Split Banners (Altınyıldız / NetWork style) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* Card 1: Erkek */}
          <Link
            href="/category/erkek"
            className="group relative h-96 bg-[#F5F2EC] rounded-2xl overflow-hidden p-8 flex flex-col justify-end border border-[#EAE7E1] transition-all hover:shadow-xl duration-500"
          >
            <div className="absolute top-6 left-6 z-20">
              <span className="text-[10px] font-bold tracking-widest uppercase bg-white/90 px-2.5 py-1 rounded-md text-neutral-900 border border-neutral-200">
                KOLEKSİYON
              </span>
            </div>
            <div className="relative z-20 space-y-2">
              <h3 className="font-serif text-2xl font-bold text-neutral-950 group-hover:translate-x-1 transition-transform">
                Erkek Giyim
              </h3>
              <p className="text-xs text-neutral-600">
                Keten gömlekler, trikolar, pantolonlar ve modern ceketler.
              </p>
              <span className="inline-block text-xs font-bold text-neutral-950 underline underline-offset-4 pt-2">
                İncele →
              </span>
            </div>
          </Link>

          {/* Card 2: Kadın */}
          <Link
            href="/category/kadin"
            className="group relative h-96 bg-[#F8F6F0] rounded-2xl overflow-hidden p-8 flex flex-col justify-end border border-[#EAE7E1] transition-all hover:shadow-xl duration-500"
          >
            <div className="absolute top-6 left-6 z-20">
              <span className="text-[10px] font-bold tracking-widest uppercase bg-white/90 px-2.5 py-1 rounded-md text-neutral-900 border border-neutral-200">
                TRENDLER
              </span>
            </div>
            <div className="relative z-20 space-y-2">
              <h3 className="font-serif text-2xl font-bold text-neutral-950 group-hover:translate-x-1 transition-transform">
                Kadın Giyim
              </h3>
              <p className="text-xs text-neutral-600">
                Zarif elbiseler, ipek bluzlar ve zamansız takımlar.
              </p>
              <span className="inline-block text-xs font-bold text-neutral-950 underline underline-offset-4 pt-2">
                İncele →
              </span>
            </div>
          </Link>

          {/* Card 3: Aksesuar & Yeni Sezon */}
          <Link
            href="/products?sort=newest"
            className="group relative h-96 bg-[#EFECE6] rounded-2xl overflow-hidden p-8 flex flex-col justify-end border border-[#EAE7E1] transition-all hover:shadow-xl duration-500 md:col-span-2 lg:col-span-1"
          >
            <div className="absolute top-6 left-6 z-20">
              <span className="text-[10px] font-bold tracking-widest uppercase bg-white/90 px-2.5 py-1 rounded-md text-neutral-900 border border-neutral-200">
                YENİ SEZON
              </span>
            </div>
            <div className="relative z-20 space-y-2">
              <h3 className="font-serif text-2xl font-bold text-neutral-950 group-hover:translate-x-1 transition-transform">
                Tüm Yeni Gelenler
              </h3>
              <p className="text-xs text-neutral-600">
                Sezonun öne çıkan renk paletleri ve en son tasarımlar.
              </p>
              <span className="inline-block text-xs font-bold text-neutral-950 underline underline-offset-4 pt-2">
                Keşfet →
              </span>
            </div>
          </Link>
        </div>
      </section>

      {/* New Arrivals Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#EAE7E1] pb-5">
          <div>
            <span className="text-[11px] font-bold tracking-widest uppercase text-neutral-500">
              HAFTALIK SEÇKİ
            </span>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-neutral-950 mt-1">
              Yeni Gelenler
            </h2>
          </div>
          <Link
            href="/products?sortBy=newest"
            className="text-xs font-bold text-neutral-900 hover:text-neutral-600 underline underline-offset-4 transition-colors"
          >
            Tüm Yeni Parçaları Gör ({newArrivals.total}) →
          </Link>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
          {newArrivals.items.map((prod) => (
            <ProductCard key={prod.id} product={prod} />
          ))}
        </div>
      </section>

      {/* Atelier Manifesto Strip */}
      <section className="bg-[#F5F2EC] border-y border-[#EAE7E1] py-16">
        <div className="max-w-4xl mx-auto px-4 text-center space-y-4">
          <span className="text-[10px] font-bold tracking-[0.3em] uppercase text-neutral-500">
            SB GİYİM ATELIER
          </span>
          <h3 className="font-serif text-2xl sm:text-3xl font-bold text-neutral-950 leading-snug">
            “Kalıcı tarz, geçici heveslerden değil; nitelikli kumaş ve usta ellerden doğar.”
          </h3>
          <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed max-w-2xl mx-auto">
            Her parçamız, birinci sınıf doğal lifler ve titiz terzilik standartlarıyla üretilir.
            Gardırobunuza değer katan sürdürülebilir lüks deneyimi.
          </p>
        </div>
      </section>

      {/* Featured Showcase */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#EAE7E1] pb-5">
          <div>
            <span className="text-[11px] font-bold tracking-widest uppercase text-neutral-500">
              EDİTÖRÜN FAVORİLERİ
            </span>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-neutral-950 mt-1">
              Öne Çıkanlar
            </h2>
          </div>
          <Link
            href="/products"
            className="text-xs font-bold text-neutral-900 hover:text-neutral-600 underline underline-offset-4 transition-colors"
          >
            Kataloğu Aç →
          </Link>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
          {featured.items.map((prod) => (
            <ProductCard key={prod.id} product={prod} />
          ))}
        </div>
      </section>
    </div>
  );
}
