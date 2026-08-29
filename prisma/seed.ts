/**
 * Database Seed Script — SB_Giyim_Projesi
 *
 * Populates the development database with realistic sample data:
 * - 2 top-level categories (Men, Women) with 2 subcategories each
 * - 5 products distributed across subcategories
 * - 2-3 variants per product (color × size combinations)
 * - Inventory records for every variant
 * - Legal & Compliance CMS Pages
 *
 * Run: npx prisma db seed   (via prisma.seed in package.json)
 *  OR: npm run seed
 */

import { PrismaClient, type Prisma } from '@prisma/client';

const prisma = new PrismaClient();

// ─── Price helper (kuruş) ──────────────────────────────────────────────────────
const tl = (amount: number): number => amount * 100;

// ─── Category data ────────────────────────────────────────────────────────────

const categoryData: Prisma.CategoryCreateInput[] = [
  { name: 'Erkek', slug: 'erkek' },
  { name: 'Kadın', slug: 'kadin' },
];

const subCategoryData = [
  { name: 'Gömlekler', slug: 'erkek-gomlek',     parentSlug: 'erkek' },
  { name: 'Pantolonlar', slug: 'erkek-pantolon',  parentSlug: 'erkek' },
  { name: 'Elbiseler', slug: 'kadin-elbise',      parentSlug: 'kadin' },
  { name: 'Üstler', slug: 'kadin-ust',            parentSlug: 'kadin' },
];

// ─── Product + Variant data ───────────────────────────────────────────────────

type SeedVariant = { color: string; size: string; sku: string; quantity: number };

type SeedProduct = {
  name: string;
  description: string;
  basePrice: number;
  categorySlug: string;
  variants: SeedVariant[];
};

const productData: SeedProduct[] = [
  {
    name: 'Oxford Gömlek',
    description: 'Klasik kesim, %100 pamuk Oxford gömlek. İş ve günlük kullanım için ideal.',
    basePrice: tl(499),
    categorySlug: 'erkek-gomlek',
    variants: [
      { color: 'Beyaz', size: 'M',  sku: 'OXF-WHT-M',  quantity: 20 },
      { color: 'Beyaz', size: 'L',  sku: 'OXF-WHT-L',  quantity: 15 },
      { color: 'Mavi',  size: 'M',  sku: 'OXF-BLU-M',  quantity: 18 },
    ],
  },
  {
    name: 'Slim Fit Chino',
    description: 'Dar kesim, esnek dokuma chino pantolon. Her ortama uygun şıklık.',
    basePrice: tl(649),
    categorySlug: 'erkek-pantolon',
    variants: [
      { color: 'Lacivert', size: '30', sku: 'CHN-NVY-30', quantity: 12 },
      { color: 'Lacivert', size: '32', sku: 'CHN-NVY-32', quantity: 10 },
    ],
  },
  {
    name: 'Çiçek Desenli Elbise',
    description: 'Yazlık çiçek desenli midi elbise. Hafif viskon kumaş.',
    basePrice: tl(799),
    categorySlug: 'kadin-elbise',
    variants: [
      { color: 'Kırmızı', size: 'S',  sku: 'FLR-RED-S',  quantity: 8  },
      { color: 'Kırmızı', size: 'M',  sku: 'FLR-RED-M',  quantity: 10 },
      { color: 'Yeşil',   size: 'S',  sku: 'FLR-GRN-S',  quantity: 6  },
    ],
  },
  {
    name: 'Basic Crop Top',
    description: 'Günlük kullanım için %100 organik pamuk crop top.',
    basePrice: tl(249),
    categorySlug: 'kadin-ust',
    variants: [
      { color: 'Beyaz', size: 'S', sku: 'CRP-WHT-S', quantity: 25 },
      { color: 'Beyaz', size: 'M', sku: 'CRP-WHT-M', quantity: 20 },
    ],
  },
  {
    name: 'Keten Gömlek',
    description: 'Yaz için hafif keten gömlek. Rahat kesim, nefes alır kumaş.',
    basePrice: tl(549),
    categorySlug: 'erkek-gomlek',
    variants: [
      { color: 'Bej', size: 'M', sku: 'LNN-BEJ-M', quantity: 14 },
      { color: 'Bej', size: 'L', sku: 'LNN-BEJ-L', quantity: 9  },
    ],
  },
];

// ─── Legal & Compliance CMS Pages ─────────────────────────────────────────────

const customPagesData = [
  {
    slug: 'mesafeli-satis-sozlesmesi',
    title: 'Mesafeli Satış Sözleşmesi',
    content: `MADDE 1 - TARAFLAR
SATICI: SB Giyim A.Ş.
Adres: Nişantaşı, Abdi İpekçi Cad. No: 42 Şişli / İstanbul
E-posta: iletisim@sbgiyim.com

ALICI (MÜŞTERİ):
Sipariş formunda belirtilen ve ödeme işlemini gerçekleştiren kullanıcı.

MADDE 2 - SÖZLEŞMENİN KONUSU
İşbu Sözleşme'nin konusu, ALICI'nın SATICI'ya ait www.sbgiyim.com internet sitesinden elektronik ortamda siparişini yaptığı ürünlerin satışı ve teslimi ile ilgili olarak 6502 sayılı Tüketicinin Korunması Hakkında Kanun ve Mesafeli Sözleşmeler Yönetmeliği hükümleri gereğince tarafların hak ve yükümlülüklerinin belirlenmesidir.

MADDE 3 - CAYMA HAKKI
ALICI, hiçbir hukuki ve cezai sorumluluk üstlenmeksizin ve hiçbir gerekçe göstermeksizin, satın aldığı ürünü teslim aldığı tarihten itibaren 14 (on dört) gün içerisinde cayma hakkını kullanabilir. Cayma bildiriminin SATICI'ya ulaştırılması halinde ürün bedeli 14 gün içerisinde kesintisiz iade edilir.

MADDE 4 - YETKİLİ MAHKEME
İşbu sözleşmeden doğan uyuşmazlıklarda Tüketici Hakem Heyetleri ve Tüketici Mahkemeleri yetkilidir.`,
  },
  {
    slug: 'gizlilik-ve-cerez-politikasi',
    title: 'Gizlilik ve Çerez Politikası',
    content: `SB Giyim olarak müşterilerimizin ve web sitemizi ziyaret eden tüm bireylerin kişisel verilerinin güvenliğine en üst düzeyde önem veriyoruz.

1. TOPLANAN VERİLER
Sipariş oluşturma, üyelik ve bülten kayıt süreçlerinde ad, soyad, e-posta, teslimat adresi ve telefon numaranız toplanmaktadır. Ödeme kartı bilgileriniz doğrudan 256-Bit SSL şifrelemeli PCI-DSS uyumlu lisanslı ödeme altyapısı (Stripe) tarafından işlenir ve sunucularımızda ASLA saklanmaz.

2. ÇEREZLER (COOKIES)
Sitemizde oturum yönetimi, sepet hatırlama ve analitik performans ölçümleri için zorunlu ve işlevsel çerezler kullanılmaktadır.

3. VERİ PAYLAŞIMI
Kişisel verileriniz yalnızca siparişinizin teslimatı amacıyla anlaşmalı kargo firmaları ile paylaşılmaktadır. Üçüncü taraflara reklam veya pazarlama amacıyla satılmaz.`,
  },
  {
    slug: 'teslimat-ve-iade-kosullari',
    title: 'Teslimat ve İade Koşulları',
    content: `TESLİMAT SÜRECİ
Siparişleriniz, ödemenizin onaylanmasını takiben 1-3 iş günü içerisinde özenle hazırlanarak anlaşmalı kargo firmamıza (Yurtiçi Kargo, MNG Kargo, Aras Kargo, HepsiJet) teslim edilir. Kargo takip kodunuz SMS ve e-posta ile tarafınıza iletilir.

500 TL ve üzeri tüm alışverişlerinizde kargo ücretsizdir.

İADE VE DEĞİŞİM
Teslim aldığınız ürünü kullanılmamış, etiketleri koparılmamış ve orijinal ambalajında olmak kaydıyla 14 gün içerisinde ücretsiz olarak iade edebilirsiniz. İade talebinizi hesabım panelinden oluşturarak verilen iade kodu ile kargoya teslim edebilirsiniz.`,
  },
  {
    slug: 'kvkk-aydinlatma-metni',
    title: 'KVKK Aydınlatma Metni',
    content: `6698 sayılı Kişisel Verilerin Korunması Kanunu ("KVKK") uyarınca, SB Giyim A.Ş. ("Veri Sorumlusu") sıfatıyla kişisel verilerinizi kanuni sınırlar çerçevesinde işlemekteyiz.

1. KİŞİSEL VERİLERİN İŞLENME AMACI
Sipariş ve satış sözleşmelerinin ifası, faturalandırma, kargo teslimat operasyonları ve yasal yükümlülüklerin yerine getirilmesi.

2. HAKLARINIZ
KVKK'nın 11. maddesi uyarınca verilerinizin işlenip işlenmediğini öğrenme, düzeltme, silme ve yok edilmesini talep etme hakkına sahipsiniz. Başvurularınızı kvkk@sbgiyim.com adresine iletebilirsiniz.`,
  },
  {
    slug: 'on-bilgilendirme-formu',
    title: 'Ön Bilgilendirme Koşulları',
    content: `İşbu Ön Bilgilendirme Formu, 6502 sayılı Tüketicinin Korunması Hakkında Kanun ve Mesafeli Sözleşmeler Yönetmeliği uyarınca alıcıyı bilgilendirmek amacıyla hazırlanmıştır.

1. SATICI BİLGİLERİ
Ünvan: SB Giyim A.Ş.
Adres: Nişantaşı, Abdi İpekçi Cad. No: 42 Şişli / İstanbul
E-posta: siparis@sbgiyim.com

2. SÖZLEŞME KONUSU ÜRÜN VE ÖDEME
Ürünün cinsi, miktarı, rengi, vergiler dahil satış bedeli ve teslimat masrafları sipariş özetinde belirtildiği gibidir.

3. TESLİMAT VE İFA
Ürün, yasal 30 günlük süreyi aşmamak koşuluyla siparişte belirtilen teslimat adresine teslim edilir.`,
  },
];

// ─── Main Seed ────────────────────────────────────────────────────────────────

async function seed(): Promise<void> {
  console.log('🌱 Starting database seed...');

  // 1. Seed Categories
  const categoryMap = new Map<string, string>();

  for (const cat of categoryData) {
    const created = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: {},
      create: cat,
    });
    categoryMap.set(cat.slug, created.id);
  }

  for (const sub of subCategoryData) {
    const parentId = categoryMap.get(sub.parentSlug);
    const created = await prisma.category.upsert({
      where: { slug: sub.slug },
      update: { parentId },
      create: {
        name: sub.name,
        slug: sub.slug,
        parentId,
      },
    });
    categoryMap.set(sub.slug, created.id);
  }

  // 2. Seed Products + Variants + Inventory
  for (const p of productData) {
    const categoryId = categoryMap.get(p.categorySlug);
    if (!categoryId) {
      console.warn(`Category not found: ${p.categorySlug}`);
      continue;
    }

    const product = await prisma.product.upsert({
      where: { id: `seed-${p.categorySlug}-${p.name}` },
      update: {},
      create: {
        id: `seed-${p.categorySlug}-${p.name}`,
        name: p.name,
        description: p.description,
        basePrice: p.basePrice,
        categoryId,
      },
    });

    for (const v of p.variants) {
      const variant = await prisma.variant.upsert({
        where: { sku: v.sku },
        update: {},
        create: {
          color: v.color,
          size: v.size,
          sku: v.sku,
          productId: product.id,
        },
      });

      await prisma.inventory.upsert({
        where: { variantId: variant.id },
        update: {},
        create: {
          variantId: variant.id,
          quantity: v.quantity,
          lowStockThreshold: 5,
        },
      });
    }
  }

  // 3. Seed Legal & Compliance CMS Pages
  for (const page of customPagesData) {
    await prisma.customPage.upsert({
      where: { slug: page.slug },
      update: {
        title: page.title,
        content: page.content,
        isPublished: true,
      },
      create: {
        slug: page.slug,
        title: page.title,
        content: page.content,
        isPublished: true,
      },
    });
  }

  // 4. Seed Promotional Coupons
  const couponsData = [
    {
      code: 'HOSGELDIN15',
      discountType: 'PERCENTAGE' as const,
      discountValue: 15, // 15%
      minOrderAmount: tl(200), // Min 200 TL
      isActive: true,
    },
    {
      code: 'SB100',
      discountType: 'FIXED_AMOUNT' as const,
      discountValue: tl(100), // 100 TL
      minOrderAmount: tl(500), // Min 500 TL
      isActive: true,
    },
  ];

  for (const c of couponsData) {
    const couponTable = (prisma as unknown as {
      coupon?: {
        upsert: (args: unknown) => Promise<unknown>;
      };
    }).coupon;

    if (couponTable) {
      await couponTable.upsert({
        where: { code: c.code },
        update: {},
        create: c,
      });
    }
  }


  console.log('✅ Seed complete with categories, products, inventory, legal CMS pages, and coupons.');
}


seed()
  .catch((error: unknown) => {
    console.error('❌ Seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
