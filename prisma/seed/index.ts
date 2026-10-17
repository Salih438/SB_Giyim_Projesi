import { PrismaClient } from '@prisma/client';
import { seedCategories } from './categories';
import { seedProducts } from './products';

/** Runs the idempotent catalog seed without creating customer or order records. */
async function main(): Promise<void> {
  const prisma = new PrismaClient();
  try {
    await seedCategories(prisma);
    await seedProducts(prisma);
    for (const coupon of [
      { code: 'HOSGELDIN10', discountType: 'PERCENTAGE' as const, discountValue: 10, minOrderAmount: 100000 },
      { code: 'SB500', discountType: 'FIXED_AMOUNT' as const, discountValue: 50000, minOrderAmount: 250000 },
    ]) {
      await prisma.coupon.upsert({ where: { code: coupon.code }, update: coupon, create: coupon });
    }
    const pages = [
      { slug: 'hakkimizda', title: 'Hakkımızda', content: 'SB Giyim, günlük yaşam için zamansız ve rahat giyim tasarımları sunar.' },
      { slug: 'gizlilik-politikasi', title: 'Gizlilik Politikası', content: 'Kişisel verileriniz yürürlükteki mevzuat ve gizlilik ilkelerimiz doğrultusunda işlenir.' },
      { slug: 'iade-ve-degisim', title: 'İade ve Değişim', content: 'İade ve değişim talepleriniz için müşteri hizmetlerimizle iletişime geçebilirsiniz.' },
    ];
    for (const page of pages) await prisma.customPage.upsert({ where: { slug: page.slug }, update: page, create: page });
    console.info('Seed complete: 16 products, 15 categories, 64 variants, 64 inventory rows, 16 fallback images, 2 coupons, 3 CMS pages.');
  }
  finally { await prisma.$disconnect(); }
}
void main().catch((error: unknown) => { console.error('Catalog seed failed', error); process.exitCode = 1; });
