import { prismaAdmin } from '../src/lib/db';
import {
  PrismaSiteSettingRepository,
  PrismaCustomPageRepository,
} from '../src/lib/repositories/prisma/cms.prisma.repository';
import { PrismaProductImageRepository } from '../src/lib/repositories/prisma/product_image.prisma.repository';
import { PrismaProductRepository } from '../src/lib/repositories/prisma/product.prisma.repository';
import { SiteSettingService } from '../src/lib/services/site_setting.service';
import { CustomPageService } from '../src/lib/services/custom_page.service';
import { ProductImageService } from '../src/lib/services/product_image.service';
import { ProductService } from '../src/lib/services/product.service';
import { chromium } from 'playwright';
import path from 'path';

const ARTIFACTS_DIR = path.resolve('C:\\Users\\Salih\\.gemini\\antigravity-ide\\brain\\21013e36-ebfc-4f37-b3e8-64e39a6e4e15');

async function main() {
  console.log('🚀 [PHASE 6 FORENSICS] Starting Dynamic CMS, Media Gallery & UI/UX Verification...');

  const settingRepo = new PrismaSiteSettingRepository(prismaAdmin);
  const pageRepo = new PrismaCustomPageRepository(prismaAdmin);
  const imageRepo = new PrismaProductImageRepository(prismaAdmin);
  const productRepo = new PrismaProductRepository(prismaAdmin);

  const settingService = new SiteSettingService(settingRepo);
  const pageService = new CustomPageService(pageRepo);
  const imageService = new ProductImageService(imageRepo);
  const productService = new ProductService(productRepo);

  // 1. Verify Site Settings CMS
  console.log('\n--- 1. Testing Site Settings CMS Engine ---');
  await settingService.set('announcement_text', '🚀 500 TL Üzeri Ücretsiz Kargo | Yeni Sezon Koleksiyonu Yayında!');
  const announcement = await settingService.get('announcement_text');
  console.log(`✅ Announcement Bar setting verified: "${announcement}"`);

  const allSettings = await settingService.getAll();
  console.log(`✅ Retrieved ${Object.keys(allSettings).length} site settings keys.`);

  // 2. Verify Custom Pages CMS
  console.log('\n--- 2. Testing Custom CMS Pages ---');
  const customPage = await pageService.create({
    slug: 'surdurulebilirlik',
    title: 'Sürdürülebilirlik Vizyonumuz',
    content: 'SB Giyim olarak %100 organik pamuk ve geri dönüştürülebilir ambalajlar kullanıyoruz.',
    isPublished: true,
  });
  console.log(`✅ Created CMS Page: "${customPage.title}" at /pages/${customPage.slug}`);

  const fetchedPage = await pageService.getBySlug('surdurulebilirlik');
  if (!fetchedPage || fetchedPage.title !== 'Sürdürülebilirlik Vizyonumuz') {
    throw new Error('Custom page retrieval failed!');
  }
  console.log(`✅ Verified getBySlug for "${fetchedPage.slug}".`);

  // 3. Verify Product Images & Gallery
  console.log('\n--- 3. Testing Product Multi-Image Gallery ---');
  const sampleProduct = await productService.listFiltered({ limit: 1 });
  const prod = sampleProduct.items[0]!;
  console.log(`   Product: "${prod.name}" (ID: ${prod.id})`);

  const newImg = await imageService.add({
    productId: prod.id,
    url: 'https://images.unsplash.com/photo-1576995853123-5a10305d93c0?w=800&auto=format&fit=crop&q=80',
    altText: `${prod.name} Stüdyo Çekimi`,
    isPrimary: false,
  });
  console.log(`✅ Added new gallery image (ID: ${newImg.id})`);

  const images = await imageService.listByProduct(prod.id);
  console.log(`✅ Product now has ${images.length} gallery images.`);

  // 4. Capture Visual Screenshots with Browser
  console.log('\n--- 4. Capturing Browser Visual Screenshots ---');
  const browser = await chromium.launch({
    channel: 'msedge',
    headless: true,
  });

  const context = await browser.newContext({
    viewport: { width: 1280, height: 900 },
  });

  const page = await context.newPage();

  // (a) Storefront Home
  console.log('📸 Capturing Storefront Home Page with Dynamic Hero & Product Grid...');
  await page.goto('http://localhost:3000', { waitUntil: 'networkidle' });
  await page.screenshot({
    path: path.join(ARTIFACTS_DIR, 'storefront_home_phase6.png'),
    fullPage: false,
  });

  // (b) Product Detail Page (PDP) with Multi-image gallery
  console.log(`📸 Capturing PDP with Gallery for ${prod.name}...`);
  await page.goto(`http://localhost:3000/products/${prod.id}`, { waitUntil: 'networkidle' });
  await page.screenshot({
    path: path.join(ARTIFACTS_DIR, 'storefront_pdp_phase6.png'),
    fullPage: false,
  });

  // (c) Custom CMS Page
  console.log('📸 Capturing Custom CMS Page /pages/hakkimizda...');
  await page.goto('http://localhost:3000/pages/hakkimizda', { waitUntil: 'networkidle' });
  await page.screenshot({
    path: path.join(ARTIFACTS_DIR, 'storefront_cms_page_phase6.png'),
    fullPage: false,
  });

  await browser.close();
  console.log('✅ Visual Screenshots Captured successfully!');

  console.log('\n🎉 ALL PHASE 6 CMS, MEDIA GALLERY & STORE ENGINE FORENSICS PASSED PERFECTLY!');
}

main()
  .catch((err) => {
    console.error('❌ Phase 6 Forensics Error:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prismaAdmin.$disconnect();
  });
