import { prismaAdmin } from '../src/lib/db';

async function main() {
  console.log('🌱 Seeding CMS Site Settings, Custom Pages, and Product Images...');

  // 1. Site Settings
  const settings: Record<string, string> = {
    announcement_text: '🚀 500 TL ve Üzeri Alışverişlerde Ücretsiz Kargo | Yeni Sezon Yayında!',
    announcement_link: '/products?sortBy=newest',
    hero_title: 'Tarzını Yeniden Keşfet. Zamansız & Kaliteli.',
    hero_subtitle: 'Günlük şıklığı ve konforu bir arada sunan özel kumaşlar, modern kesimler ve zamansız renklerle dolu yeni sezon ürünlerimizi inceleyin.',
    hero_badge: '✨ 2026 İlkbahar / Yaz Koleksiyonu',
    hero_cta_link: '/category/erkek',
    contact_email: 'destek@sbgiyim.com',
    contact_phone: '0850 123 45 67',
    contact_address: 'Levent Mah. Büyükdere Cad. No: 123, Beşiktaş, İstanbul',
    social_instagram: 'https://instagram.com/sbgiyim',
    social_facebook: 'https://facebook.com/sbgiyim',
    social_twitter: 'https://x.com/sbgiyim',
  };

  for (const [key, value] of Object.entries(settings)) {
    await prismaAdmin.siteSetting.upsert({
      where: { key },
      create: { key, value },
      update: { value },
    });
  }
  console.log('✅ Site Settings seeded.');

  // 2. Custom Pages
  const pages = [
    {
      slug: 'hakkimizda',
      title: 'Hakkımızda',
      content: `SB Giyim, 2026 yılında modern, zamansız ve kaliteli giyim anlayışını herkes için ulaşılabilir kılmak amacıyla kuruldu.

Birinci sınıf pamuk ve nefes alabilir kumaşlardan üretilen koleksiyonlarımız; erkek, kadın ve çocuk giyiminde günlük konfor ile sofistike şıklığı bir araya getiriyor.

Üretim sürecimizin her aşamasında sürdürülebilirlik ilkelerine bağlı kalarak çevreye duyarlı modayı destekliyoruz.`,
    },
    {
      slug: 'gizlilik-politikasi',
      title: 'Gizlilik ve Güvenlik Politikası',
      content: `SB Giyim olarak müşterilerimizin kişisel verilerinin güvenliğine en üst düzeyde önem veriyoruz.

1. Bilgi Toplama ve Kullanımı:
Siparişinizin güvenle işlenmesi, teslimatınızın yapılması ve size daha iyi hizmet sunulabilmesi için gerekli olan temel bilgiler toplanır.

2. Ödeme Güvenliği:
Kredi kartı bilgileriniz hiçbir şekilde sunucularımızda saklanmaz. Tüm ödemeler 256-bit SSL şifreleme ve 3D Secure güvencesiyle Stripe altyapısı üzerinden gerçekleştirilir.

3. Çerez Politikası:
Sitemizde alışveriş sepetinizin hatırlanması ve kullanıcı deneyiminin iyileştirilmesi amacıyla güvenli çerezler kullanılır.`,
    },
    {
      slug: 'teslimat-ve-iade',
      title: 'Teslimat ve İade Koşulları',
      content: `Hızlı teslimat ve kolay iade süreçlerimizle alışverişinizi güvenle tamamlayın.

🚚 Teslimat Koşulları:
- Saat 14:00'e kadar verilen siparişler aynı gün kargoya verilir.
- 500 TL ve üzeri siparişlerde kargo tamamen ücretsizdir.
- Standart kargo süresi 1-3 iş günüdür.

🔄 İade ve Değişim:
- Ürünü teslim aldığınız tarihten itibaren 14 gün içinde ücretsiz olarak iade edebilirsiniz.
- İade edilecek ürünlerin kullanılmamış, etiketleri sökülmemiş ve orijinal ambalajında olması gerekmektedir.
- İade talebinizi hesabım panelinden veya destek hattımızdan kolayca oluşturabilirsiniz.`,
    },
  ];

  for (const p of pages) {
    await prismaAdmin.customPage.upsert({
      where: { slug: p.slug },
      create: {
        slug: p.slug,
        title: p.title,
        content: p.content,
        isPublished: true,
      },
      update: {
        title: p.title,
        content: p.content,
        isPublished: true,
      },
    });
  }
  console.log('✅ Custom CMS Pages seeded.');

  // 3. Attach curated product images to seeded products
  const sampleImages: Record<string, string[]> = {
    'Oxford Pamuk Gömlek': [
      'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?w=800&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?w=800&auto=format&fit=crop&q=80',
    ],
    'Oversize Basic T-Shirt': [
      'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=800&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1581655353564-df123a1eb820?w=800&auto=format&fit=crop&q=80',
    ],
    'Slim Fit Jean': [
      'https://images.unsplash.com/photo-1542272604-780c96856592?w=800&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1541099649105-f69ad21f3246?w=800&auto=format&fit=crop&q=80',
    ],
    'Kapüşonlu Sweatshirt': [
      'https://images.unsplash.com/photo-1556905055-8f358a7a47b2?w=800&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1509967419530-da38b4704bc6?w=800&auto=format&fit=crop&q=80',
    ],
    'Keten Elbise': [
      'https://images.unsplash.com/photo-1595777457583-95e059d581b8?w=800&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1572804013309-59a88b7e92f1?w=800&auto=format&fit=crop&q=80',
    ],
  };

  const products = await prismaAdmin.product.findMany();
  for (const prod of products) {
    const urls = sampleImages[prod.name] || [
      'https://images.unsplash.com/photo-1523381210434-271e8be1f52b?w=800&auto=format&fit=crop&q=80',
    ];

    // Clear existing images
    await prismaAdmin.productImage.deleteMany({ where: { productId: prod.id } });

    for (let i = 0; i < urls.length; i++) {
      await prismaAdmin.productImage.create({
        data: {
          productId: prod.id,
          url: urls[i]!,
          altText: `${prod.name} - Görsel ${i + 1}`,
          displayOrder: i,
          isPrimary: i === 0,
        },
      });
    }
  }
  console.log('✅ Curated fashion product images seeded.');

  console.log('\n🎉 ALL CMS & MEDIA SEEDING COMPLETED SUCCESSFULLY!');
}

main()
  .catch((err) => {
    console.error('Seed Error:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prismaAdmin.$disconnect();
  });
