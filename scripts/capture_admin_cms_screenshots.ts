import { chromium } from 'playwright';
import path from 'path';

const ARTIFACTS_DIR = path.resolve('C:\\Users\\Salih\\.gemini\\antigravity-ide\\brain\\21013e36-ebfc-4f37-b3e8-64e39a6e4e15');

async function main() {
  const browser = await chromium.launch({
    channel: 'msedge',
    headless: true,
  });

  const context = await browser.newContext({
    viewport: { width: 1280, height: 900 },
  });

  const page = await context.newPage();

  // Login as admin
  console.log('Logging in as admin...');
  await page.goto('http://localhost:3000/admin/login');
  await page.fill('input[type="email"]', 'salih_admin_test@sbgiyim.com');
  await page.fill('input[type="password"]', 'AdminPass123!');
  await page.click('button[type="submit"]');
  await page.waitForURL('**/admin**', { timeout: 15000 });

  // 1. Admin Settings Page
  console.log('📸 Capturing Admin Settings Page (/admin/settings)...');
  await page.goto('http://localhost:3000/admin/settings', { waitUntil: 'networkidle' });
  await page.screenshot({
    path: path.join(ARTIFACTS_DIR, 'admin_settings_phase6.png'),
    fullPage: false,
  });

  // 2. Admin Pages List
  console.log('📸 Capturing Admin CMS Pages Table (/admin/pages)...');
  await page.goto('http://localhost:3000/admin/pages', { waitUntil: 'networkidle' });
  await page.screenshot({
    path: path.join(ARTIFACTS_DIR, 'admin_pages_phase6.png'),
    fullPage: false,
  });

  await browser.close();
  console.log('✅ Admin screenshots captured!');
}

main().catch((err) => {
  console.error('Admin screenshot error:', err);
  process.exit(1);
});
