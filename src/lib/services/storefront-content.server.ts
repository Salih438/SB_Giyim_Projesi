import { prismaAdmin } from '../db';
import { PrismaCustomPageRepository } from '../repositories/prisma/cms.prisma.repository';
import { CustomPageService } from './custom_page.service';
import { isDemoPaymentMode } from './payment/payment-mode';

const cookieDescription = 'Demo mağazada oturum açma, misafir sepeti ve çerez tercihleri için tarayıcınızda bilgi saklanır. Çerez tercihlerinizi bildirimdeki ayarlardan yönetebilirsiniz. Test için sentetik bilgiler kullanın.';
const demoPages: Record<string, { title: string; content: string } | undefined> = {
  'on-bilgilendirme-formu': {
    title: 'Demo Ön Bilgilendirme Formu',
    content: 'Bu mağaza bir e-ticaret demosudur. Sepet, kupon ve teslimat seçenekleri örnek bir siparişin tutarını hesaplamak için kullanılır. Kart bilgisi istenmez, gerçek tahsilat ve fiziksel gönderim yapılmaz. Lütfen yalnızca test bilgileri kullanın.',
  },
  'mesafeli-satis-sozlesmesi': {
    title: 'Demo Mesafeli Satış Koşulları',
    content: 'Bu metin demo sipariş akışını açıklar. Onay, ödeme ve iade adımlarının simüle edilmesini kabul ettiğinizi belirtir. Gerçek satış sözleşmesi kurulmaz, para çekilmez, para iadesi ve fiziksel teslimat yapılmaz.',
  },
  'gizlilik-ve-cerez-politikasi': {
    title: 'Gizlilik ve Çerez Politikası',
    content: cookieDescription,
  },
};

/** Reads configured storefront content, with built-in explanations for the demo. */
export async function readStorefrontContent(slug: string) {
  const pages = new CustomPageService(new PrismaCustomPageRepository(prismaAdmin));
  const page = await pages.getBySlug(slug);
  if (page?.title.trim() && page.content.trim()) return page;
  if (!isDemoPaymentMode() || !Object.hasOwn(demoPages, slug)) return null;
  const fallback = demoPages[slug];
  if (!fallback) return null;
  if (slug === 'gizlilik-ve-cerez-politikasi') {
    const privacy = await pages.getBySlug('gizlilik-politikasi');
    if (privacy?.content.trim()) return { ...fallback, content: `${privacy.content}\n\n${cookieDescription}`, updatedAt: privacy.updatedAt };
  }
  return { ...fallback, updatedAt: null };
}

/** Checks the two documents that must be readable before checkout consent. */
export async function checkoutDocumentsAvailable(): Promise<boolean> {
  try {
    const pages = await Promise.all([
      readStorefrontContent('on-bilgilendirme-formu'),
      readStorefrontContent('mesafeli-satis-sozlesmesi'),
    ]);
    return pages.every(Boolean);
  } catch (error) {
    console.error('[Checkout] Consent documents could not be loaded', error instanceof Error ? error.name : 'Unknown error');
    return false;
  }
}
