import { prismaAdmin } from '@/lib/db';
import { PrismaCategoryRepository } from '@/lib/repositories/prisma/category.prisma.repository';
import { PrismaProfileRepository } from '@/lib/repositories/prisma/profile.prisma.repository';
import {
  PrismaSiteSettingRepository,
  PrismaCustomPageRepository,
} from '@/lib/repositories/prisma/cms.prisma.repository';
import { CategoryService } from '@/lib/services/category.service';
import { SiteSettingService } from '@/lib/services/site_setting.service';
import { CustomPageService } from '@/lib/services/custom_page.service';
import { getActiveCartContext } from '@/lib/cart/cart-session';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { CartProvider } from '@/components/storefront/cart-provider';
import { CartDrawer } from '@/components/storefront/cart-drawer';
import { isDemoPaymentMode } from '@/lib/services/payment/payment-mode';
import { StorefrontNavbar } from '@/components/storefront/storefront-navbar';
import { StorefrontFooter } from '@/components/storefront/storefront-footer';
import { CookieBanner } from '@/components/storefront/cookie-banner';
import { AnalyticsProvider } from '@/components/analytics/analytics-provider';
import { Toaster } from '@/components/ui/toaster';

export const dynamic = 'force-dynamic';

export default async function StorefrontLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const categoryRepo = new PrismaCategoryRepository(prismaAdmin);
  const profileRepo = new PrismaProfileRepository(prismaAdmin);
  const settingRepo = new PrismaSiteSettingRepository(prismaAdmin);
  const pageRepo = new PrismaCustomPageRepository(prismaAdmin);

  const categoryService = new CategoryService(categoryRepo);
  const settingService = new SiteSettingService(settingRepo);
  const pageService = new CustomPageService(pageRepo);

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let isAdmin = false;
  if (user) {
    const profile = await profileRepo.getById(user.id);
    isAdmin = profile?.role === 'ADMIN';
  }

  const [categories, settings, pages, { cartSummary }] = await Promise.all([
    categoryService.getTree(),
    settingService.getAll(),
    pageService.listAll(false), // only published pages
    getActiveCartContext(),
  ]);

  return (
    <CartProvider initialSummary={cartSummary}>
      <AnalyticsProvider />
      <div className="min-h-screen bg-white text-neutral-900 flex flex-col font-sans selection:bg-neutral-900 selection:text-white antialiased">
        <StorefrontNavbar
          isDemo={isDemoPaymentMode()}

          categories={categories}
          userEmail={user?.email}
          isAdmin={isAdmin}
          announcementText={settings['announcement_text']}
          announcementLink={settings['announcement_link']}
        />
        <CartDrawer />
        <main className="flex-1">{children}</main>
        <StorefrontFooter
          isDemo={isDemoPaymentMode()}
          categories={categories}
          pages={pages}
          settings={settings}
        />
        <CookieBanner />
        <Toaster />
      </div>
    </CartProvider>
  );
}


