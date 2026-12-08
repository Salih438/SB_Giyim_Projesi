import { prismaAdmin } from '@/lib/db';
import { PrismaCustomPageRepository } from '@/lib/repositories/prisma/cms.prisma.repository';
import { CustomPageService } from '@/lib/services/custom_page.service';
import { getStorefrontProfile } from '@/lib/services/customer-account.server';
import { getStorefrontCategories, getStorefrontSettings } from '@/lib/services/storefront-catalog.server';
import { getActiveCartContext } from '@/lib/cart/cart-session';
import { getStorefrontUser } from '@/lib/supabase/storefront-user';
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
  const pageService = new CustomPageService(new PrismaCustomPageRepository(prismaAdmin));
  const userPromise = getStorefrontUser();
  const [categories, settings, pages, { cartSummary }, user, profile] = await Promise.all([
    getStorefrontCategories(),
    getStorefrontSettings(),
    pageService.listAll(false), // only published pages
    getActiveCartContext(),
    userPromise,
    userPromise.then((customer) => customer ? getStorefrontProfile(customer.id) : null),
  ]);

  return (
    <CartProvider initialSummary={cartSummary}>
      <AnalyticsProvider />
      <div className="min-h-screen bg-white text-neutral-900 flex flex-col font-sans selection:bg-neutral-900 selection:text-white antialiased">
        <StorefrontNavbar
          isDemo={isDemoPaymentMode()}

          categories={categories}
          userEmail={user?.email}
          isAdmin={profile?.role === 'ADMIN'}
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


