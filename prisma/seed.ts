/**
 * Prisma Seed — Moda Giyim E-Ticaret Kataloğu
 *
 * İçerik:
 * - 18 kategori (Erkek/Kadın hiyerarşisi + Ayakkabı/Çanta/Aksesuar)
 * - 60 gerçekçi ürün
 * - 10 kurgu marka (şema mevcut Brand modelini içermediği için ürün verisinde marka adı tutulur)
 * - Ürün varyantları (renk × beden)
 * - Her varyant için Inventory
 * - Her ürün için 3 görsel
 * - Mevcut CMS sayfaları ve kuponlar
 *
 * Fiyatlar kuruş cinsindendir.
 * Çalıştırma: npx prisma db seed
 *
 * NOT:
 * Mevcut schema.prisma içinde Brand ve Product discount alanı bulunmuyor.
 * Bu nedenle marka/indirim bilgisi Product tablosuna ayrı kolon olarak yazılamaz.
 * Marka bilgisi seed katalog verisinde korunmuştur; kalıcı normalize Brand ilişkisi
 * için schema'ya Brand modeli ve Product.brandId eklenmesi gerekir.
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const tl = (amount: number): number => amount * 100;

type SeedVariant = {
  color: string;
  size: string;
  sku: string;
  quantity: number;
};

type SeedProduct = {
  name: string;
  brand: string;
  description: string;
  basePrice: number;
  categorySlug: string;
  variants: SeedVariant[];
};

const categoryData = [

  { name: 'Erkek', slug: 'erkek', parentSlug: null },
  { name: 'Kadın', slug: 'kadin', parentSlug: null },
  { name: 'Üst Giyim', slug: 'erkek-ust', parentSlug: 'erkek' },
  { name: 'Gömlekler', slug: 'erkek-gomlek', parentSlug: 'erkek' },
  { name: 'Sweatshirt & Hoodie', slug: 'erkek-sweat', parentSlug: 'erkek' },
  { name: 'Triko', slug: 'erkek-triko', parentSlug: 'erkek' },
  { name: 'Pantolonlar', slug: 'erkek-pantolon', parentSlug: 'erkek' },
  { name: 'Şortlar', slug: 'erkek-sort', parentSlug: 'erkek' },
  { name: 'Dış Giyim', slug: 'erkek-dis-giyim', parentSlug: 'erkek' },
  { name: 'Elbiseler', slug: 'kadin-elbise', parentSlug: 'kadin' },
  { name: 'Kadın Üst Giyim', slug: 'kadin-ust', parentSlug: 'kadin' },
  { name: 'Kadın Pantolon', slug: 'kadin-pantolon', parentSlug: 'kadin' },
  { name: 'Etekler', slug: 'kadin-etek', parentSlug: 'kadin' },
  { name: 'Kadın Triko', slug: 'kadin-triko', parentSlug: 'kadin' },
  { name: 'Kadın Dış Giyim', slug: 'kadin-dis-giyim', parentSlug: 'kadin' },
  { name: 'Ayakkabı', slug: 'ayakkabi', parentSlug: null },
  { name: 'Çantalar', slug: 'canta', parentSlug: null },
  { name: 'Aksesuar', slug: 'aksesuar', parentSlug: null },
];

const imageBase = 'https://images.unsplash.com/';
const imageIds = ['photo-1521572163474-6864f9cf17ab', 'photo-1551488831-00ddcb6c6bd3', 'photo-1529139574466-a303027c1d8b', 'photo-1489987707025-afc232f7ea0f', 'photo-1496747611176-843222e1e57c', 'photo-1515886657613-9f3515b0c78f', 'photo-1512436991641-6745cdb1723f', 'photo-1542291026-7eec264c27ff', 'photo-1553062407-98eeb64c6a62', 'photo-1523779917675-b6ed3a42a561'];

const productData: SeedProduct[] = [
  {
    name: 'Premium Oversize Basic Tişört – Siyah',
    brand: 'Urban Line',
    description: 'Yüksek gramajlı pamuklu kumaştan üretilen, modern oversize kalıplı premium basic tişört.',
    basePrice: tl(599),
    categorySlug: 'erkek-ust',
    variants: [
      { color: 'Siyah', size: 'S', sku: 'SB-001-01-01', quantity: 15 },
      { color: 'Siyah', size: 'M', sku: 'SB-001-01-02', quantity: 18 },
      { color: 'Siyah', size: 'L', sku: 'SB-001-01-03', quantity: 21 },
      { color: 'Siyah', size: 'XL', sku: 'SB-001-01-04', quantity: 24 },
      { color: 'Siyah', size: 'XXL', sku: 'SB-001-01-05', quantity: 8 },
    ],
  },
  {
    name: 'Regular Fit Basic Tişört – Beyaz',
    brand: 'North Avenue',
    description: 'Günlük kullanım için yumuşak dokulu, regular fit basic tişört.',
    basePrice: tl(449),
    categorySlug: 'erkek-ust',
    variants: [
      { color: 'Beyaz', size: 'S', sku: 'SB-002-01-01', quantity: 22 },
      { color: 'Beyaz', size: 'M', sku: 'SB-002-01-02', quantity: 25 },
      { color: 'Beyaz', size: 'L', sku: 'SB-002-01-03', quantity: 9 },
      { color: 'Beyaz', size: 'XL', sku: 'SB-002-01-04', quantity: 12 },
      { color: 'Beyaz', size: 'XXL', sku: 'SB-002-01-05', quantity: 15 },
    ],
  },
  {
    name: 'Heavyweight Oversize Tişört – Antrasit',
    brand: 'Street Mode',
    description: 'Tok ve ağır gramajlı kumaşıyla streetwear stiline uygun oversize tişört.',
    basePrice: tl(749),
    categorySlug: 'erkek-ust',
    variants: [
      { color: 'Antrasit', size: 'S', sku: 'SB-003-01-01', quantity: 10 },
      { color: 'Antrasit', size: 'M', sku: 'SB-003-01-02', quantity: 13 },
      { color: 'Antrasit', size: 'L', sku: 'SB-003-01-03', quantity: 16 },
      { color: 'Antrasit', size: 'XL', sku: 'SB-003-01-04', quantity: 19 },
    ],
  },
  {
    name: 'Polo Yaka Tişört – Lacivert',
    brand: 'Urban Line',
    description: 'Klasik polo yaka ve nefes alan pamuklu kumaş ile günlük şıklık.',
    basePrice: tl(899),
    categorySlug: 'erkek-ust',
    variants: [
      { color: 'Lacivert', size: 'S', sku: 'SB-004-01-01', quantity: 17 },
      { color: 'Lacivert', size: 'M', sku: 'SB-004-01-02', quantity: 20 },
      { color: 'Lacivert', size: 'L', sku: 'SB-004-01-03', quantity: 23 },
      { color: 'Lacivert', size: 'XL', sku: 'SB-004-01-04', quantity: 26 },
      { color: 'Lacivert', size: 'XXL', sku: 'SB-004-01-05', quantity: 10 },
    ],
  },
  {
    name: 'Oxford Slim Fit Gömlek – Beyaz',
    brand: 'North Avenue',
    description: 'Pamuklu Oxford kumaştan, şehirli ve düzenli görünüm için slim fit gömlek.',
    basePrice: tl(1199),
    categorySlug: 'erkek-gomlek',
    variants: [
      { color: 'Beyaz', size: 'S', sku: 'SB-005-01-01', quantity: 24 },
      { color: 'Beyaz', size: 'M', sku: 'SB-005-01-02', quantity: 8 },
      { color: 'Beyaz', size: 'L', sku: 'SB-005-01-03', quantity: 11 },
      { color: 'Beyaz', size: 'XL', sku: 'SB-005-01-04', quantity: 14 },
      { color: 'Beyaz', size: 'XXL', sku: 'SB-005-01-05', quantity: 17 },
    ],
  },
  {
    name: 'Oversize Keten Gömlek – Bej',
    brand: 'Linen House',
    description: 'Yaz ayları için hafif ve nefes alan keten karışımlı oversize gömlek.',
    basePrice: tl(1399),
    categorySlug: 'erkek-gomlek',
    variants: [
      { color: 'Bej', size: 'S', sku: 'SB-006-01-01', quantity: 12 },
      { color: 'Bej', size: 'M', sku: 'SB-006-01-02', quantity: 15 },
      { color: 'Bej', size: 'L', sku: 'SB-006-01-03', quantity: 18 },
      { color: 'Bej', size: 'XL', sku: 'SB-006-01-04', quantity: 21 },
    ],
  },
  {
    name: 'Relaxed Fit Gömlek – Açık Mavi',
    brand: 'Urban Line',
    description: 'Rahat kalıbı ve yumuşak dokusuyla günlük kombinlere uygun gömlek.',
    basePrice: tl(1099),
    categorySlug: 'erkek-gomlek',
    variants: [
      { color: 'Açık Mavi', size: 'S', sku: 'SB-007-01-01', quantity: 19 },
      { color: 'Açık Mavi', size: 'M', sku: 'SB-007-01-02', quantity: 22 },
      { color: 'Açık Mavi', size: 'L', sku: 'SB-007-01-03', quantity: 25 },
      { color: 'Açık Mavi', size: 'XL', sku: 'SB-007-01-04', quantity: 9 },
      { color: 'Açık Mavi', size: 'XXL', sku: 'SB-007-01-05', quantity: 12 },
    ],
  },
  {
    name: 'Basic Kapüşonlu Sweatshirt – Gri',
    brand: 'Street Mode',
    description: 'Yumuşak iç yüzeyli, kanguru cepli ve kapüşonlu basic sweatshirt.',
    basePrice: tl(1299),
    categorySlug: 'erkek-sweat',
    variants: [
      { color: 'Gri', size: 'S', sku: 'SB-008-01-01', quantity: 26 },
      { color: 'Gri', size: 'M', sku: 'SB-008-01-02', quantity: 10 },
      { color: 'Gri', size: 'L', sku: 'SB-008-01-03', quantity: 13 },
      { color: 'Gri', size: 'XL', sku: 'SB-008-01-04', quantity: 16 },
      { color: 'Gri', size: 'XXL', sku: 'SB-008-01-05', quantity: 19 },
    ],
  },
  {
    name: 'Oversize Hoodie – Siyah',
    brand: 'Street Mode',
    description: 'Kalın kumaşlı, düşük omuzlu oversize hoodie.',
    basePrice: tl(1599),
    categorySlug: 'erkek-sweat',
    variants: [
      { color: 'Siyah', size: 'S', sku: 'SB-009-01-01', quantity: 14 },
      { color: 'Siyah', size: 'M', sku: 'SB-009-01-02', quantity: 17 },
      { color: 'Siyah', size: 'L', sku: 'SB-009-01-03', quantity: 20 },
      { color: 'Siyah', size: 'XL', sku: 'SB-009-01-04', quantity: 23 },
    ],
  },
  {
    name: 'Fermuarlı Sweatshirt – Ekru',
    brand: 'Urban Line',
    description: 'Günlük katmanlama için fermuarlı, rahat kesimli sweatshirt.',
    basePrice: tl(1349),
    categorySlug: 'erkek-sweat',
    variants: [
      { color: 'Ekru', size: 'S', sku: 'SB-010-01-01', quantity: 21 },
      { color: 'Ekru', size: 'M', sku: 'SB-010-01-02', quantity: 24 },
      { color: 'Ekru', size: 'L', sku: 'SB-010-01-03', quantity: 8 },
      { color: 'Ekru', size: 'XL', sku: 'SB-010-01-04', quantity: 11 },
      { color: 'Ekru', size: 'XXL', sku: 'SB-010-01-05', quantity: 14 },
    ],
  },
  {
    name: 'Bisiklet Yaka Triko Kazak – Krem',
    brand: 'Knitwear Co.',
    description: 'İnce dokulu ve yumuşak hisli bisiklet yaka triko kazak.',
    basePrice: tl(1499),
    categorySlug: 'erkek-triko',
    variants: [
      { color: 'Krem', size: 'S', sku: 'SB-011-01-01', quantity: 9 },
      { color: 'Krem', size: 'M', sku: 'SB-011-01-02', quantity: 12 },
      { color: 'Krem', size: 'L', sku: 'SB-011-01-03', quantity: 15 },
      { color: 'Krem', size: 'XL', sku: 'SB-011-01-04', quantity: 18 },
    ],
  },
  {
    name: 'Balıkçı Yaka Triko – Kahverengi',
    brand: 'Knitwear Co.',
    description: 'Soğuk havalarda sıcak tutan, klasik balıkçı yaka triko.',
    basePrice: tl(1699),
    categorySlug: 'erkek-triko',
    variants: [
      { color: 'Kahverengi', size: 'S', sku: 'SB-012-01-01', quantity: 16 },
      { color: 'Kahverengi', size: 'M', sku: 'SB-012-01-02', quantity: 19 },
      { color: 'Kahverengi', size: 'L', sku: 'SB-012-01-03', quantity: 22 },
      { color: 'Kahverengi', size: 'XL', sku: 'SB-012-01-04', quantity: 25 },
    ],
  },
  {
    name: 'Straight Fit Jean – Açık Mavi',
    brand: 'Denim Lab',
    description: 'Klasik straight fit kesimli, günlük kullanıma uygun denim pantolon.',
    basePrice: tl(1499),
    categorySlug: 'erkek-pantolon',
    variants: [
      { color: 'Açık Mavi', size: '28', sku: 'SB-013-01-01', quantity: 23 },
      { color: 'Açık Mavi', size: '30', sku: 'SB-013-01-02', quantity: 26 },
      { color: 'Açık Mavi', size: '32', sku: 'SB-013-01-03', quantity: 10 },
      { color: 'Açık Mavi', size: '34', sku: 'SB-013-01-04', quantity: 13 },
      { color: 'Açık Mavi', size: '36', sku: 'SB-013-01-05', quantity: 16 },
      { color: 'Açık Mavi', size: '38', sku: 'SB-013-01-06', quantity: 19 },
    ],
  },
  {
    name: 'Slim Fit Jean – Koyu İndigo',
    brand: 'Denim Lab',
    description: 'Esnek denim kumaşlı, vücuda oturan modern slim fit jean.',
    basePrice: tl(1399),
    categorySlug: 'erkek-pantolon',
    variants: [
      { color: 'Koyu İndigo', size: '28', sku: 'SB-014-01-01', quantity: 11 },
      { color: 'Koyu İndigo', size: '30', sku: 'SB-014-01-02', quantity: 14 },
      { color: 'Koyu İndigo', size: '32', sku: 'SB-014-01-03', quantity: 17 },
      { color: 'Koyu İndigo', size: '34', sku: 'SB-014-01-04', quantity: 20 },
      { color: 'Koyu İndigo', size: '36', sku: 'SB-014-01-05', quantity: 23 },
      { color: 'Koyu İndigo', size: '38', sku: 'SB-014-01-06', quantity: 26 },
    ],
  },
  {
    name: 'Wide Leg Jean – Açık Mavi',
    brand: 'Street Mode',
    description: 'Geniş paça silüeti ve yüksek konfor sunan wide leg jean.',
    basePrice: tl(1599),
    categorySlug: 'erkek-pantolon',
    variants: [
      { color: 'Açık Mavi', size: '28', sku: 'SB-015-01-01', quantity: 18 },
      { color: 'Açık Mavi', size: '30', sku: 'SB-015-01-02', quantity: 21 },
      { color: 'Açık Mavi', size: '32', sku: 'SB-015-01-03', quantity: 24 },
      { color: 'Açık Mavi', size: '34', sku: 'SB-015-01-04', quantity: 8 },
      { color: 'Açık Mavi', size: '36', sku: 'SB-015-01-05', quantity: 11 },
    ],
  },
  {
    name: 'Baggy Jean – Füme',
    brand: 'Street Mode',
    description: 'Rahat kalıplı baggy jean, modern streetwear kombinleri için tasarlandı.',
    basePrice: tl(1649),
    categorySlug: 'erkek-pantolon',
    variants: [
      { color: 'Füme', size: '28', sku: 'SB-016-01-01', quantity: 25 },
      { color: 'Füme', size: '30', sku: 'SB-016-01-02', quantity: 9 },
      { color: 'Füme', size: '32', sku: 'SB-016-01-03', quantity: 12 },
      { color: 'Füme', size: '34', sku: 'SB-016-01-04', quantity: 15 },
      { color: 'Füme', size: '36', sku: 'SB-016-01-05', quantity: 18 },
      { color: 'Füme', size: '38', sku: 'SB-016-01-06', quantity: 21 },
    ],
  },
  {
    name: 'Relaxed Fit Kargo Pantolon – Haki',
    brand: 'Urban Line',
    description: 'Çoklu cep detaylı, rahat kesimli kargo pantolon.',
    basePrice: tl(1499),
    categorySlug: 'erkek-pantolon',
    variants: [
      { color: 'Haki', size: 'S', sku: 'SB-017-01-01', quantity: 13 },
      { color: 'Haki', size: 'M', sku: 'SB-017-01-02', quantity: 16 },
      { color: 'Haki', size: 'L', sku: 'SB-017-01-03', quantity: 19 },
      { color: 'Haki', size: 'XL', sku: 'SB-017-01-04', quantity: 22 },
      { color: 'Haki', size: 'XXL', sku: 'SB-017-01-05', quantity: 25 },
    ],
  },
  {
    name: 'Slim Fit Chino Pantolon – Bej',
    brand: 'North Avenue',
    description: 'Esnek dokuma kumaşlı chino pantolon; günlük ve smart-casual kullanım için.',
    basePrice: tl(1299),
    categorySlug: 'erkek-pantolon',
    variants: [
      { color: 'Bej', size: '30', sku: 'SB-018-01-01', quantity: 20 },
      { color: 'Bej', size: '32', sku: 'SB-018-01-02', quantity: 23 },
      { color: 'Bej', size: '34', sku: 'SB-018-01-03', quantity: 26 },
      { color: 'Bej', size: '36', sku: 'SB-018-01-04', quantity: 10 },
      { color: 'Bej', size: '38', sku: 'SB-018-01-05', quantity: 13 },
    ],
  },
  {
    name: 'Regular Fit Kumaş Pantolon – Antrasit',
    brand: 'North Avenue',
    description: 'Klasik regular fit kesimli, şehir stiline uygun kumaş pantolon.',
    basePrice: tl(1399),
    categorySlug: 'erkek-pantolon',
    variants: [
      { color: 'Antrasit', size: '30', sku: 'SB-019-01-01', quantity: 8 },
      { color: 'Antrasit', size: '32', sku: 'SB-019-01-02', quantity: 11 },
      { color: 'Antrasit', size: '34', sku: 'SB-019-01-03', quantity: 14 },
      { color: 'Antrasit', size: '36', sku: 'SB-019-01-04', quantity: 17 },
      { color: 'Antrasit', size: '38', sku: 'SB-019-01-05', quantity: 20 },
    ],
  },
  {
    name: 'Jogger Pantolon – Siyah',
    brand: 'Street Mode',
    description: 'Esnek bel ve paça yapısına sahip konforlu günlük jogger.',
    basePrice: tl(999),
    categorySlug: 'erkek-pantolon',
    variants: [
      { color: 'Siyah', size: 'S', sku: 'SB-020-01-01', quantity: 15 },
      { color: 'Siyah', size: 'M', sku: 'SB-020-01-02', quantity: 18 },
      { color: 'Siyah', size: 'L', sku: 'SB-020-01-03', quantity: 21 },
      { color: 'Siyah', size: 'XL', sku: 'SB-020-01-04', quantity: 24 },
      { color: 'Siyah', size: 'XXL', sku: 'SB-020-01-05', quantity: 8 },
    ],
  },
  {
    name: 'Denim Bermuda Şort – Mavi',
    brand: 'Denim Lab',
    description: 'Yaz kombinleri için diz üstü denim bermuda şort.',
    basePrice: tl(899),
    categorySlug: 'erkek-sort',
    variants: [
      { color: 'Mavi', size: '28', sku: 'SB-021-01-01', quantity: 22 },
      { color: 'Mavi', size: '30', sku: 'SB-021-01-02', quantity: 25 },
      { color: 'Mavi', size: '32', sku: 'SB-021-01-03', quantity: 9 },
      { color: 'Mavi', size: '34', sku: 'SB-021-01-04', quantity: 12 },
      { color: 'Mavi', size: '36', sku: 'SB-021-01-05', quantity: 15 },
    ],
  },
  {
    name: 'Relaxed Fit Şort – Bej',
    brand: 'Urban Line',
    description: 'Hafif kumaşlı, rahat kesimli günlük şort.',
    basePrice: tl(799),
    categorySlug: 'erkek-sort',
    variants: [
      { color: 'Bej', size: 'S', sku: 'SB-022-01-01', quantity: 10 },
      { color: 'Bej', size: 'M', sku: 'SB-022-01-02', quantity: 13 },
      { color: 'Bej', size: 'L', sku: 'SB-022-01-03', quantity: 16 },
      { color: 'Bej', size: 'XL', sku: 'SB-022-01-04', quantity: 19 },
    ],
  },
  {
    name: 'Kargo Şort – Siyah',
    brand: 'Street Mode',
    description: 'Fonksiyonel cep detaylarıyla günlük streetwear kargo şort.',
    basePrice: tl(899),
    categorySlug: 'erkek-sort',
    variants: [
      { color: 'Siyah', size: 'S', sku: 'SB-023-01-01', quantity: 17 },
      { color: 'Siyah', size: 'M', sku: 'SB-023-01-02', quantity: 20 },
      { color: 'Siyah', size: 'L', sku: 'SB-023-01-03', quantity: 23 },
      { color: 'Siyah', size: 'XL', sku: 'SB-023-01-04', quantity: 26 },
    ],
  },
  {
    name: 'Oversize Denim Ceket – Açık Mavi',
    brand: 'Denim Lab',
    description: 'Oversize kalıplı klasik denim ceket.',
    basePrice: tl(1999),
    categorySlug: 'erkek-dis-giyim',
    variants: [
      { color: 'Açık Mavi', size: 'S', sku: 'SB-024-01-01', quantity: 24 },
      { color: 'Açık Mavi', size: 'M', sku: 'SB-024-01-02', quantity: 8 },
      { color: 'Açık Mavi', size: 'L', sku: 'SB-024-01-03', quantity: 11 },
      { color: 'Açık Mavi', size: 'XL', sku: 'SB-024-01-04', quantity: 14 },
    ],
  },
  {
    name: 'Basic Bomber Mont – Siyah',
    brand: 'Urban Line',
    description: 'Minimal tasarımlı, ribanalı yaka ve manşetlere sahip bomber mont.',
    basePrice: tl(2299),
    categorySlug: 'erkek-dis-giyim',
    variants: [
      { color: 'Siyah', size: 'S', sku: 'SB-025-01-01', quantity: 12 },
      { color: 'Siyah', size: 'M', sku: 'SB-025-01-02', quantity: 15 },
      { color: 'Siyah', size: 'L', sku: 'SB-025-01-03', quantity: 18 },
      { color: 'Siyah', size: 'XL', sku: 'SB-025-01-04', quantity: 21 },
      { color: 'Siyah', size: 'XXL', sku: 'SB-025-01-05', quantity: 24 },
    ],
  },
  {
    name: 'Su Geçirmez Yağmurluk – Haki',
    brand: 'North Avenue',
    description: 'Hafif yapılı, şehir kullanımına uygun su geçirmez yağmurluk.',
    basePrice: tl(1899),
    categorySlug: 'erkek-dis-giyim',
    variants: [
      { color: 'Haki', size: 'S', sku: 'SB-026-01-01', quantity: 19 },
      { color: 'Haki', size: 'M', sku: 'SB-026-01-02', quantity: 22 },
      { color: 'Haki', size: 'L', sku: 'SB-026-01-03', quantity: 25 },
      { color: 'Haki', size: 'XL', sku: 'SB-026-01-04', quantity: 9 },
    ],
  },
  {
    name: 'Kapüşonlu Şişme Mont – Siyah',
    brand: 'Urban Line',
    description: 'Kış koşulları için sıcak tutan kapüşonlu şişme mont.',
    basePrice: tl(2799),
    categorySlug: 'erkek-dis-giyim',
    variants: [
      { color: 'Siyah', size: 'S', sku: 'SB-027-01-01', quantity: 26 },
      { color: 'Siyah', size: 'M', sku: 'SB-027-01-02', quantity: 10 },
      { color: 'Siyah', size: 'L', sku: 'SB-027-01-03', quantity: 13 },
      { color: 'Siyah', size: 'XL', sku: 'SB-027-01-04', quantity: 16 },
      { color: 'Siyah', size: 'XXL', sku: 'SB-027-01-05', quantity: 19 },
    ],
  },
  {
    name: 'Oversize Kaşe Kaban – Antrasit',
    brand: 'North Avenue',
    description: 'Şehir stiline uygun, yumuşak dokulu oversize kaşe kaban.',
    basePrice: tl(3499),
    categorySlug: 'erkek-dis-giyim',
    variants: [
      { color: 'Antrasit', size: 'S', sku: 'SB-028-01-01', quantity: 14 },
      { color: 'Antrasit', size: 'M', sku: 'SB-028-01-02', quantity: 17 },
      { color: 'Antrasit', size: 'L', sku: 'SB-028-01-03', quantity: 20 },
      { color: 'Antrasit', size: 'XL', sku: 'SB-028-01-04', quantity: 23 },
    ],
  },
  {
    name: 'Çift Cepli Süet Görünümlü Ceket – Taba',
    brand: 'Urban Line',
    description: 'Süet görünümlü yüzey ve çift cep detayına sahip günlük ceket.',
    basePrice: tl(2399),
    categorySlug: 'erkek-dis-giyim',
    variants: [
      { color: 'Taba', size: 'S', sku: 'SB-029-01-01', quantity: 21 },
      { color: 'Taba', size: 'M', sku: 'SB-029-01-02', quantity: 24 },
      { color: 'Taba', size: 'L', sku: 'SB-029-01-03', quantity: 8 },
      { color: 'Taba', size: 'XL', sku: 'SB-029-01-04', quantity: 11 },
    ],
  },
  {
    name: 'Oversize Trençkot – Bej',
    brand: 'Linen House',
    description: 'Klasik trençkot detaylarını modern oversize kalıpla birleştiren dış giyim ürünü.',
    basePrice: tl(2899),
    categorySlug: 'kadin-dis-giyim',
    variants: [
      { color: 'Bej', size: 'XS', sku: 'SB-030-01-01', quantity: 9 },
      { color: 'Bej', size: 'S', sku: 'SB-030-01-02', quantity: 12 },
      { color: 'Bej', size: 'M', sku: 'SB-030-01-03', quantity: 15 },
      { color: 'Bej', size: 'L', sku: 'SB-030-01-04', quantity: 18 },
      { color: 'Bej', size: 'XL', sku: 'SB-030-01-05', quantity: 21 },
    ],
  },
  {
    name: 'Saten Midi Elbise – Siyah',
    brand: 'Femme Studio',
    description: 'Akışkan saten dokulu, zarif midi elbise.',
    basePrice: tl(1899),
    categorySlug: 'kadin-elbise',
    variants: [
      { color: 'Siyah', size: 'XS', sku: 'SB-031-01-01', quantity: 16 },
      { color: 'Siyah', size: 'S', sku: 'SB-031-01-02', quantity: 19 },
      { color: 'Siyah', size: 'M', sku: 'SB-031-01-03', quantity: 22 },
      { color: 'Siyah', size: 'L', sku: 'SB-031-01-04', quantity: 25 },
      { color: 'Siyah', size: 'XL', sku: 'SB-031-01-05', quantity: 9 },
    ],
  },
  {
    name: 'Çiçek Desenli Maxi Elbise – Ekru',
    brand: 'Femme Studio',
    description: 'Hafif kumaşlı, çiçek desenli maxi elbise.',
    basePrice: tl(2199),
    categorySlug: 'kadin-elbise',
    variants: [
      { color: 'Ekru', size: 'XS', sku: 'SB-032-01-01', quantity: 23 },
      { color: 'Ekru', size: 'S', sku: 'SB-032-01-02', quantity: 26 },
      { color: 'Ekru', size: 'M', sku: 'SB-032-01-03', quantity: 10 },
      { color: 'Ekru', size: 'L', sku: 'SB-032-01-04', quantity: 13 },
      { color: 'Ekru', size: 'XL', sku: 'SB-032-01-05', quantity: 16 },
    ],
  },
  {
    name: 'Basic Crop Top – Beyaz',
    brand: 'Femme Studio',
    description: 'Günlük kombinlerin temel parçası olan pamuklu basic crop top.',
    basePrice: tl(499),
    categorySlug: 'kadin-ust',
    variants: [
      { color: 'Beyaz', size: 'XS', sku: 'SB-033-01-01', quantity: 11 },
      { color: 'Beyaz', size: 'S', sku: 'SB-033-01-02', quantity: 14 },
      { color: 'Beyaz', size: 'M', sku: 'SB-033-01-03', quantity: 17 },
      { color: 'Beyaz', size: 'L', sku: 'SB-033-01-04', quantity: 20 },
      { color: 'Beyaz', size: 'XL', sku: 'SB-033-01-05', quantity: 23 },
    ],
  },
  {
    name: 'Oversize Bluz – Açık Mavi',
    brand: 'Linen House',
    description: 'Rahat kalıplı, hafif dokulu oversize bluz.',
    basePrice: tl(999),
    categorySlug: 'kadin-ust',
    variants: [
      { color: 'Açık Mavi', size: 'XS', sku: 'SB-034-01-01', quantity: 18 },
      { color: 'Açık Mavi', size: 'S', sku: 'SB-034-01-02', quantity: 21 },
      { color: 'Açık Mavi', size: 'M', sku: 'SB-034-01-03', quantity: 24 },
      { color: 'Açık Mavi', size: 'L', sku: 'SB-034-01-04', quantity: 8 },
      { color: 'Açık Mavi', size: 'XL', sku: 'SB-034-01-05', quantity: 11 },
    ],
  },
  {
    name: 'Yüksek Bel Straight Jean – Mavi',
    brand: 'Denim Lab',
    description: 'Yüksek belli ve straight fit kesimli klasik kadın jean.',
    basePrice: tl(1499),
    categorySlug: 'kadin-pantolon',
    variants: [
      { color: 'Mavi', size: '26', sku: 'SB-035-01-01', quantity: 25 },
      { color: 'Mavi', size: '28', sku: 'SB-035-01-02', quantity: 9 },
      { color: 'Mavi', size: '30', sku: 'SB-035-01-03', quantity: 12 },
      { color: 'Mavi', size: '32', sku: 'SB-035-01-04', quantity: 15 },
      { color: 'Mavi', size: '34', sku: 'SB-035-01-05', quantity: 18 },
      { color: 'Mavi', size: '36', sku: 'SB-035-01-06', quantity: 21 },
      { color: 'Mavi', size: '38', sku: 'SB-035-01-07', quantity: 24 },
    ],
  },
  {
    name: 'Palazzo Pantolon – Siyah',
    brand: 'Femme Studio',
    description: 'Geniş paça palazzo pantolon, akışkan kumaş ve yüksek bel tasarım.',
    basePrice: tl(1399),
    categorySlug: 'kadin-pantolon',
    variants: [
      { color: 'Siyah', size: 'XS', sku: 'SB-036-01-01', quantity: 13 },
      { color: 'Siyah', size: 'S', sku: 'SB-036-01-02', quantity: 16 },
      { color: 'Siyah', size: 'M', sku: 'SB-036-01-03', quantity: 19 },
      { color: 'Siyah', size: 'L', sku: 'SB-036-01-04', quantity: 22 },
      { color: 'Siyah', size: 'XL', sku: 'SB-036-01-05', quantity: 25 },
    ],
  },
  {
    name: 'Pileli Midi Etek – Kahverengi',
    brand: 'Femme Studio',
    description: 'Zarif pile detaylarına sahip midi etek.',
    basePrice: tl(1199),
    categorySlug: 'kadin-etek',
    variants: [
      { color: 'Kahverengi', size: 'XS', sku: 'SB-037-01-01', quantity: 20 },
      { color: 'Kahverengi', size: 'S', sku: 'SB-037-01-02', quantity: 23 },
      { color: 'Kahverengi', size: 'M', sku: 'SB-037-01-03', quantity: 26 },
      { color: 'Kahverengi', size: 'L', sku: 'SB-037-01-04', quantity: 10 },
    ],
  },
  {
    name: 'Denim Mini Etek – Açık Mavi',
    brand: 'Denim Lab',
    description: 'Günlük kombinlere uygun klasik denim mini etek.',
    basePrice: tl(999),
    categorySlug: 'kadin-etek',
    variants: [
      { color: 'Açık Mavi', size: 'XS', sku: 'SB-038-01-01', quantity: 8 },
      { color: 'Açık Mavi', size: 'S', sku: 'SB-038-01-02', quantity: 11 },
      { color: 'Açık Mavi', size: 'M', sku: 'SB-038-01-03', quantity: 14 },
      { color: 'Açık Mavi', size: 'L', sku: 'SB-038-01-04', quantity: 17 },
      { color: 'Açık Mavi', size: 'XL', sku: 'SB-038-01-05', quantity: 20 },
    ],
  },
  {
    name: 'Oversize Hırka – Krem',
    brand: 'Knitwear Co.',
    description: 'Yumuşak örgü dokulu, oversize kadın hırka.',
    basePrice: tl(1499),
    categorySlug: 'kadin-triko',
    variants: [
      { color: 'Krem', size: 'XS', sku: 'SB-039-01-01', quantity: 15 },
      { color: 'Krem', size: 'S', sku: 'SB-039-01-02', quantity: 18 },
      { color: 'Krem', size: 'M', sku: 'SB-039-01-03', quantity: 21 },
      { color: 'Krem', size: 'L', sku: 'SB-039-01-04', quantity: 24 },
      { color: 'Krem', size: 'XL', sku: 'SB-039-01-05', quantity: 8 },
    ],
  },
  {
    name: 'Basic V Yaka Kazak – Bordo',
    brand: 'Knitwear Co.',
    description: 'V yaka tasarımlı, kolay kombinlenen basic triko kazak.',
    basePrice: tl(1299),
    categorySlug: 'kadin-triko',
    variants: [
      { color: 'Bordo', size: 'XS', sku: 'SB-040-01-01', quantity: 22 },
      { color: 'Bordo', size: 'S', sku: 'SB-040-01-02', quantity: 25 },
      { color: 'Bordo', size: 'M', sku: 'SB-040-01-03', quantity: 9 },
      { color: 'Bordo', size: 'L', sku: 'SB-040-01-04', quantity: 12 },
      { color: 'Bordo', size: 'XL', sku: 'SB-040-01-05', quantity: 15 },
    ],
  },
  {
    name: 'Kapitone Kısa Mont – Haki',
    brand: 'Femme Studio',
    description: 'Hafif dolgulu, kısa kesimli kapitone mont.',
    basePrice: tl(2199),
    categorySlug: 'kadin-dis-giyim',
    variants: [
      { color: 'Haki', size: 'XS', sku: 'SB-041-01-01', quantity: 10 },
      { color: 'Haki', size: 'S', sku: 'SB-041-01-02', quantity: 13 },
      { color: 'Haki', size: 'M', sku: 'SB-041-01-03', quantity: 16 },
      { color: 'Haki', size: 'L', sku: 'SB-041-01-04', quantity: 19 },
      { color: 'Haki', size: 'XL', sku: 'SB-041-01-05', quantity: 22 },
    ],
  },
  {
    name: 'Retro Günlük Sneaker – Beyaz/Gri',
    brand: 'Step One',
    description: 'Retro esintili günlük sneaker; şehir yaşamı için konforlu taban.',
    basePrice: tl(1999),
    categorySlug: 'ayakkabi',
    variants: [
      { color: 'Beyaz/Gri', size: '36', sku: 'SB-042-01-01', quantity: 17 },
      { color: 'Beyaz/Gri', size: '37', sku: 'SB-042-01-02', quantity: 20 },
      { color: 'Beyaz/Gri', size: '38', sku: 'SB-042-01-03', quantity: 23 },
      { color: 'Beyaz/Gri', size: '39', sku: 'SB-042-01-04', quantity: 26 },
      { color: 'Beyaz/Gri', size: '40', sku: 'SB-042-01-05', quantity: 10 },
      { color: 'Beyaz/Gri', size: '41', sku: 'SB-042-01-06', quantity: 13 },
      { color: 'Beyaz/Gri', size: '42', sku: 'SB-042-01-07', quantity: 16 },
      { color: 'Beyaz/Gri', size: '43', sku: 'SB-042-01-08', quantity: 19 },
      { color: 'Beyaz/Gri', size: '44', sku: 'SB-042-01-09', quantity: 22 },
      { color: 'Beyaz/Gri', size: '45', sku: 'SB-042-01-10', quantity: 25 },
    ],
  },
  {
    name: 'Chunky Sneaker – Beyaz/Siyah',
    brand: 'Step One',
    description: 'Kalın tabanlı modern chunky sneaker.',
    basePrice: tl(2299),
    categorySlug: 'ayakkabi',
    variants: [
      { color: 'Beyaz/Siyah', size: '36', sku: 'SB-043-01-01', quantity: 24 },
      { color: 'Beyaz/Siyah', size: '37', sku: 'SB-043-01-02', quantity: 8 },
      { color: 'Beyaz/Siyah', size: '38', sku: 'SB-043-01-03', quantity: 11 },
      { color: 'Beyaz/Siyah', size: '39', sku: 'SB-043-01-04', quantity: 14 },
      { color: 'Beyaz/Siyah', size: '40', sku: 'SB-043-01-05', quantity: 17 },
      { color: 'Beyaz/Siyah', size: '41', sku: 'SB-043-01-06', quantity: 20 },
      { color: 'Beyaz/Siyah', size: '42', sku: 'SB-043-01-07', quantity: 23 },
      { color: 'Beyaz/Siyah', size: '43', sku: 'SB-043-01-08', quantity: 26 },
      { color: 'Beyaz/Siyah', size: '44', sku: 'SB-043-01-09', quantity: 10 },
    ],
  },
  {
    name: 'Minimal Leather Sneaker – Beyaz',
    brand: 'Urban Step',
    description: 'Minimal çizgilere sahip günlük deri görünümlü sneaker.',
    basePrice: tl(2499),
    categorySlug: 'ayakkabi',
    variants: [
      { color: 'Beyaz', size: '36', sku: 'SB-044-01-01', quantity: 12 },
      { color: 'Beyaz', size: '37', sku: 'SB-044-01-02', quantity: 15 },
      { color: 'Beyaz', size: '38', sku: 'SB-044-01-03', quantity: 18 },
      { color: 'Beyaz', size: '39', sku: 'SB-044-01-04', quantity: 21 },
      { color: 'Beyaz', size: '40', sku: 'SB-044-01-05', quantity: 24 },
      { color: 'Beyaz', size: '41', sku: 'SB-044-01-06', quantity: 8 },
      { color: 'Beyaz', size: '42', sku: 'SB-044-01-07', quantity: 11 },
      { color: 'Beyaz', size: '43', sku: 'SB-044-01-08', quantity: 14 },
      { color: 'Beyaz', size: '44', sku: 'SB-044-01-09', quantity: 17 },
      { color: 'Beyaz', size: '45', sku: 'SB-044-01-10', quantity: 20 },
    ],
  },
  {
    name: 'Süet Loafer – Taba',
    brand: 'Urban Step',
    description: 'Smart-casual kombinler için yumuşak süet görünümlü loafer.',
    basePrice: tl(2199),
    categorySlug: 'ayakkabi',
    variants: [
      { color: 'Taba', size: '36', sku: 'SB-045-01-01', quantity: 19 },
      { color: 'Taba', size: '37', sku: 'SB-045-01-02', quantity: 22 },
      { color: 'Taba', size: '38', sku: 'SB-045-01-03', quantity: 25 },
      { color: 'Taba', size: '39', sku: 'SB-045-01-04', quantity: 9 },
      { color: 'Taba', size: '40', sku: 'SB-045-01-05', quantity: 12 },
      { color: 'Taba', size: '41', sku: 'SB-045-01-06', quantity: 15 },
      { color: 'Taba', size: '42', sku: 'SB-045-01-07', quantity: 18 },
      { color: 'Taba', size: '43', sku: 'SB-045-01-08', quantity: 21 },
      { color: 'Taba', size: '44', sku: 'SB-045-01-09', quantity: 24 },
    ],
  },
  {
    name: 'Chelsea Bot – Siyah',
    brand: 'Urban Step',
    description: 'Elastik yan panelli klasik Chelsea bot.',
    basePrice: tl(2799),
    categorySlug: 'ayakkabi',
    variants: [
      { color: 'Siyah', size: '36', sku: 'SB-046-01-01', quantity: 26 },
      { color: 'Siyah', size: '37', sku: 'SB-046-01-02', quantity: 10 },
      { color: 'Siyah', size: '38', sku: 'SB-046-01-03', quantity: 13 },
      { color: 'Siyah', size: '39', sku: 'SB-046-01-04', quantity: 16 },
      { color: 'Siyah', size: '40', sku: 'SB-046-01-05', quantity: 19 },
      { color: 'Siyah', size: '41', sku: 'SB-046-01-06', quantity: 22 },
      { color: 'Siyah', size: '42', sku: 'SB-046-01-07', quantity: 25 },
      { color: 'Siyah', size: '43', sku: 'SB-046-01-08', quantity: 9 },
      { color: 'Siyah', size: '44', sku: 'SB-046-01-09', quantity: 12 },
      { color: 'Siyah', size: '45', sku: 'SB-046-01-10', quantity: 15 },
    ],
  },
  {
    name: 'Günlük Bilekli Bot – Kahverengi',
    brand: 'Urban Step',
    description: 'Günlük kış kombinleri için bilekli bot.',
    basePrice: tl(2599),
    categorySlug: 'ayakkabi',
    variants: [
      { color: 'Kahverengi', size: '36', sku: 'SB-047-01-01', quantity: 14 },
      { color: 'Kahverengi', size: '37', sku: 'SB-047-01-02', quantity: 17 },
      { color: 'Kahverengi', size: '38', sku: 'SB-047-01-03', quantity: 20 },
      { color: 'Kahverengi', size: '39', sku: 'SB-047-01-04', quantity: 23 },
      { color: 'Kahverengi', size: '40', sku: 'SB-047-01-05', quantity: 26 },
      { color: 'Kahverengi', size: '41', sku: 'SB-047-01-06', quantity: 10 },
      { color: 'Kahverengi', size: '42', sku: 'SB-047-01-07', quantity: 13 },
      { color: 'Kahverengi', size: '43', sku: 'SB-047-01-08', quantity: 16 },
      { color: 'Kahverengi', size: '44', sku: 'SB-047-01-09', quantity: 19 },
    ],
  },
  {
    name: 'Minimal Omuz Çantası – Siyah',
    brand: 'Mode Accessories',
    description: 'Günlük kullanım için kompakt ve minimal omuz çantası.',
    basePrice: tl(999),
    categorySlug: 'canta',
    variants: [
      { color: 'Siyah', size: 'Standart', sku: 'SB-048-01-01', quantity: 21 },
    ],
  },
  {
    name: 'Günlük Tote Çanta – Ekru',
    brand: 'Mode Accessories',
    description: 'Geniş iç hacimli, günlük kullanıma uygun tote çanta.',
    basePrice: tl(799),
    categorySlug: 'canta',
    variants: [
      { color: 'Ekru', size: 'Standart', sku: 'SB-049-01-01', quantity: 9 },
    ],
  },
  {
    name: 'Mini Crossbody Çanta – Taba',
    brand: 'Mode Accessories',
    description: 'Ayarlanabilir askılı, kompakt crossbody çanta.',
    basePrice: tl(899),
    categorySlug: 'canta',
    variants: [
      { color: 'Taba', size: 'Standart', sku: 'SB-050-01-01', quantity: 16 },
    ],
  },
  {
    name: 'Unisex Canvas Sırt Çantası – Siyah',
    brand: 'Street Mode',
    description: 'Günlük şehir kullanımı ve hafif yükler için kanvas sırt çantası.',
    basePrice: tl(1199),
    categorySlug: 'canta',
    variants: [
      { color: 'Siyah', size: 'Standart', sku: 'SB-051-01-01', quantity: 23 },
    ],
  },
  {
    name: 'Klasik Deri Görünümlü Kemer – Siyah',
    brand: 'Mode Accessories',
    description: 'Minimal tokalı, klasik deri görünümlü kemer.',
    basePrice: tl(499),
    categorySlug: 'aksesuar',
    variants: [
      { color: 'Siyah', size: '80', sku: 'SB-052-01-01', quantity: 11 },
      { color: 'Siyah', size: '85', sku: 'SB-052-01-02', quantity: 14 },
      { color: 'Siyah', size: '90', sku: 'SB-052-01-03', quantity: 17 },
      { color: 'Siyah', size: '95', sku: 'SB-052-01-04', quantity: 20 },
      { color: 'Siyah', size: '100', sku: 'SB-052-01-05', quantity: 23 },
      { color: 'Siyah', size: '105', sku: 'SB-052-01-06', quantity: 26 },
    ],
  },
  {
    name: 'Minimal Güneş Gözlüğü – Siyah',
    brand: 'Mode Accessories',
    description: 'Zamansız çerçeve formuna sahip günlük güneş gözlüğü.',
    basePrice: tl(699),
    categorySlug: 'aksesuar',
    variants: [
      { color: 'Siyah', size: 'Standart', sku: 'SB-053-01-01', quantity: 18 },
    ],
  },
  {
    name: 'Ribana Örgü Bere – Gri',
    brand: 'Knitwear Co.',
    description: 'Soğuk havalar için yumuşak ribana örgülü bere.',
    basePrice: tl(399),
    categorySlug: 'aksesuar',
    variants: [
      { color: 'Gri', size: 'Standart', sku: 'SB-054-01-01', quantity: 25 },
    ],
  },
  {
    name: 'Basic Dad Cap – Bej',
    brand: 'Street Mode',
    description: 'Ayarlanabilir arka bantlı klasik dad cap.',
    basePrice: tl(499),
    categorySlug: 'aksesuar',
    variants: [
      { color: 'Bej', size: 'Standart', sku: 'SB-055-01-01', quantity: 13 },
    ],
  },
  {
    name: 'Oversize Atkı – Antrasit',
    brand: 'Knitwear Co.',
    description: 'Geniş ve yumuşak dokulu oversize atkı.',
    basePrice: tl(599),
    categorySlug: 'aksesuar',
    variants: [
      { color: 'Antrasit', size: 'Standart', sku: 'SB-056-01-01', quantity: 20 },
    ],
  },
  {
    name: 'Metal Detaylı Kartlık – Kahverengi',
    brand: 'Mode Accessories',
    description: 'Günlük kullanım için kompakt kartlık.',
    basePrice: tl(549),
    categorySlug: 'aksesuar',
    variants: [
      { color: 'Kahverengi', size: 'Standart', sku: 'SB-057-01-01', quantity: 8 },
    ],
  },
  {
    name: 'Günlük Bel Çantası – Haki',
    brand: 'Street Mode',
    description: 'Hafif ve ayarlanabilir askılı günlük bel çantası.',
    basePrice: tl(699),
    categorySlug: 'canta',
    variants: [
      { color: 'Haki', size: 'Standart', sku: 'SB-058-01-01', quantity: 15 },
    ],
  },
  {
    name: 'Unisex Basic Kanvas Kemer Çantası – Siyah',
    brand: 'Mode Accessories',
    description: 'Hafif kanvas gövdesi ve ayarlanabilir askısıyla günlük kullanım için pratik bel çantası.',
    basePrice: tl(649),
    categorySlug: 'canta',
    variants: [
      { color: 'Siyah', size: 'Standart', sku: 'SB-060-01-01', quantity: 18 },
    ],
  },
  {
    name: 'Örgü Kova Şapka – Krem',
    brand: 'Mode Accessories',
    description: 'Örgü dokulu modern kova şapka.',
    basePrice: tl(599),
    categorySlug: 'aksesuar',
    variants: [
      { color: 'Krem', size: 'Standart', sku: 'SB-059-01-01', quantity: 22 },
    ],
  },
];

const customPagesData = [
  {
    slug: 'mesafeli-satis-sozlesmesi',
    title: 'Mesafeli Satış Sözleşmesi',
    content: `MADDE 1 - TARAFLAR
SATICI: SB Giyim A.Ş.
Adres: Nişantaşı, Abdi İpekçi Cad. No: 42 Şişli / İstanbul
E-posta: iletisim@sbgiyim.com

MADDE 2 - SÖZLEŞMENİN KONUSU
İşbu sözleşme, elektronik ortamda sipariş edilen ürünlerin satışı ve teslimine ilişkin tarafların hak ve yükümlülüklerini düzenler.

MADDE 3 - CAYMA HAKKI
ALICI, mevzuatta öngörülen koşullar çerçevesinde teslimden itibaren 14 gün içinde cayma hakkını kullanabilir.`,
  },
  {
    slug: 'gizlilik-ve-cerez-politikasi',
    title: 'Gizlilik ve Çerez Politikası',
    content: `SB Giyim, kullanıcıların kişisel verilerinin güvenliğine önem verir. Sipariş, üyelik ve teslimat süreçleri için gerekli bilgiler işlenir. Ödeme kartı bilgileri ödeme sağlayıcısı tarafından işlenir ve uygulama veritabanında saklanmaz.`,
  },
  {
    slug: 'teslimat-ve-iade-kosullari',
    title: 'Teslimat ve İade Koşulları',
    content: `Siparişler ödeme onayından sonra hazırlanır ve kargo firmasına teslim edilir. Kullanılmamış ve yeniden satılabilir durumdaki ürünler, yürürlükteki mevzuat ve mağaza koşulları çerçevesinde iade edilebilir.`,
  },
  {
    slug: 'kvkk-aydinlatma-metni',
    title: 'KVKK Aydınlatma Metni',
    content: `6698 sayılı KVKK kapsamında kişisel veriler; sipariş, satış sözleşmesi, faturalandırma, teslimat ve yasal yükümlülüklerin yerine getirilmesi amaçlarıyla işlenebilir.`,
  },
  {
    slug: 'on-bilgilendirme-formu',
    title: 'Ön Bilgilendirme Koşulları',
    content: `Sipariş öncesinde ürünün cinsi, miktarı, varyantı, vergiler dahil satış bedeli ve teslimat bilgileri kullanıcıya sunulur.`,
  },
];

const couponsData = [
  {
    code: 'HOSGELDIN15',
    discountType: 'PERCENTAGE' as const,
    discountValue: 15,
    minOrderAmount: tl(200),
    isActive: true,
  },
  {
    code: 'SB100',
    discountType: 'FIXED_AMOUNT' as const,
    discountValue: tl(100),
    minOrderAmount: tl(500),
    isActive: true,
  },
];

async function seed(): Promise<void> {
  console.log('🌱 Moda giyim katalog seed başlıyor...');

  // 1. Kategoriler
  const categoryMap = new Map<string, string>();

  for (const cat of categoryData.filter((c) => !c.parentSlug)) {
    const created = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: { name: cat.name },
      create: { name: cat.name, slug: cat.slug },
    });
    categoryMap.set(cat.slug, created.id);
  }

  for (const cat of categoryData.filter((c) => c.parentSlug)) {
    const parentId = categoryMap.get(cat.parentSlug!);
    if (!parentId) throw new Error(`Parent category not found: ${cat.parentSlug}`);

    const created = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: { name: cat.name, parentId },
      create: { name: cat.name, slug: cat.slug, parentId },
    });
    categoryMap.set(cat.slug, created.id);
  }

  // 2. Ürünler + varyantlar + stok + görseller
  for (const [productIndex, p] of productData.entries()) {
    const categoryId = categoryMap.get(p.categorySlug);

    if (!categoryId) {
      throw new Error(`Category not found: ${p.categorySlug}`);
    }

    // Marka Product modelinde olmadığı için deterministik ürün ID'si marka ile de ayrıştırılır.
    const productId = `seed-product-${String(productIndex + 1).padStart(3, '0')}`;

    const product = await prisma.product.upsert({
      where: { id: productId },
      update: {
        name: p.name,
        description: p.description,
        basePrice: p.basePrice,
        categoryId,
        deletedAt: null,
      },
      create: {
        id: productId,
        name: p.name,
        description: p.description,
        basePrice: p.basePrice,
        categoryId,
      },
    });

    for (const v of p.variants) {
      const variant = await prisma.variant.upsert({
        where: { sku: v.sku },
        update: {
          productId: product.id,
          color: v.color,
          size: v.size,
        },
        create: {
          productId: product.id,
          color: v.color,
          size: v.size,
          sku: v.sku,
        },
      });

      await prisma.inventory.upsert({
        where: { variantId: variant.id },
        update: {
          quantity: v.quantity,
          lowStockThreshold: 5,
        },
        create: {
          variantId: variant.id,
          quantity: v.quantity,
          lowStockThreshold: 5,
        },
      });
    }

    // Ürün başına 3 görsel. Eski seed görsellerini deterministik olarak yeniler.
    for (let imageIndex = 0; imageIndex < 3; imageIndex++) {
      const displayOrder = imageIndex;
      const imageId = `seed-image-${String(productIndex + 1).padStart(3, '0')}-${imageIndex + 1}`;

      await prisma.productImage.upsert({
        where: { id: imageId },
        update: {
          productId: product.id,
          url: `${imageBase}${imageIds[(productIndex * 3 + imageIndex) % imageIds.length]}?auto=format&fit=crop&w=1200&q=85`,
          altText: `${p.name} – ${p.brand} – Görsel ${imageIndex + 1}`,
          displayOrder,
          isPrimary: imageIndex === 0,
        },
        create: {
          id: imageId,
          productId: product.id,
          url: `${imageBase}${imageIds[(productIndex * 3 + imageIndex) % imageIds.length]}?auto=format&fit=crop&w=1200&q=85`,
          altText: `${p.name} – ${p.brand} – Görsel ${imageIndex + 1}`,
          displayOrder,
          isPrimary: imageIndex === 0,
        },
      });
    }

    console.log(`✓ ${productIndex + 1}/60 ${p.brand} — ${p.name}`);
  }

  // 3. CMS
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

  // 4. Kuponlar
  for (const coupon of couponsData) {
    await prisma.coupon.upsert({
      where: { code: coupon.code },
      update: {
        discountType: coupon.discountType,
        discountValue: coupon.discountValue,
        minOrderAmount: coupon.minOrderAmount,
        isActive: coupon.isActive,
      },
      create: coupon,
    });
  }

  const [categoryCount, productCount, variantCount, inventoryCount, imageCount] =
    await Promise.all([
      prisma.category.count(),
      prisma.product.count({ where: { deletedAt: null } }),
      prisma.variant.count(),
      prisma.inventory.count(),
      prisma.productImage.count(),
    ]);

  console.log('');
  console.log('✅ Seed tamamlandı.');
  console.log(`   Kategori: ${categoryCount}`);
  console.log(`   Aktif ürün: ${productCount}`);
  console.log(`   Varyant: ${variantCount}`);
  console.log(`   Inventory: ${inventoryCount}`);
  console.log(`   Ürün görseli: ${imageCount}`);
  console.log('');
  console.log('ℹ️ Marka bilgileri seed kataloğunda korunuyor ancak mevcut Prisma schema');
  console.log('   Brand modeli içermediği için ayrı tabloya yazılmıyor.');
}

seed()
  .catch((error: unknown) => {
    console.error('❌ Seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
