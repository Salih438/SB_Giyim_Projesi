import { chromium } from 'playwright';
import path from 'path';

const ARTIFACTS_DIR = path.resolve('C:\\Users\\Salih\\.gemini\\antigravity-ide\\brain\\21013e36-ebfc-4f37-b3e8-64e39a6e4e15');

async function main() {
  const browser = await chromium.launch({
    channel: 'msedge',
    headless: true,
  });

  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
  });

  const page = await context.newPage();

  console.log('📸 1. Capturing Storefront Homepage...');
  await page.goto('http://localhost:3000/', { waitUntil: 'networkidle' });
  await page.screenshot({ path: path.join(ARTIFACTS_DIR, 'storefront_homepage.png'), fullPage: false });

  console.log('📸 2. Capturing Storefront Products Catalog...');
  await page.goto('http://localhost:3000/products', { waitUntil: 'networkidle' });
  await page.screenshot({ path: path.join(ARTIFACTS_DIR, 'storefront_products.png'), fullPage: false });

  console.log('📸 3. Capturing Storefront Category View (Erkek)...');
  await page.goto('http://localhost:3000/category/erkek', { waitUntil: 'networkidle' });
  await page.screenshot({ path: path.join(ARTIFACTS_DIR, 'storefront_category.png'), fullPage: false });

  console.log('📸 4. Capturing Storefront Shopping Cart...');
  await page.goto('http://localhost:3000/cart', { waitUntil: 'networkidle' });
  await page.screenshot({ path: path.join(ARTIFACTS_DIR, 'storefront_cart.png'), fullPage: false });

  await browser.close();
  console.log('✅ All Storefront Screenshots Captured successfully!');
}

main().catch((err) => {
  console.error('Screenshot capture failed:', err);
  process.exit(1);
});
