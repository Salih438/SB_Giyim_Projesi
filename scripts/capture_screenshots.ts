import { chromium } from '@playwright/test';
import { createClient } from '@supabase/supabase-js';
import { prismaAdmin } from '../src/lib/db';
import { mkdir } from 'node:fs/promises';
import * as path from 'path';

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const ARTIFACT_DIR = path.resolve('docs', 'screenshots');

function isolatedCaptureOrigin() {
  for (const [value, port] of [[SUPABASE_URL, '54321'], [process.env.DATABASE_URL, '54322'], [process.env.DIRECT_URL, '54322']]) {
    const endpoint = new URL(value ?? '');
    if (!['localhost', '127.0.0.1'].includes(endpoint.hostname) || endpoint.port !== port) {
      throw new Error('Screenshot fixtures require local Supabase and PostgreSQL.');
    }
  }
  const origin = new URL(process.env.SB_CAPTURE_ORIGIN ?? '');
  if (process.env.E2E_LOCAL_DB !== '1' || origin.protocol !== 'http:' || origin.hostname !== '127.0.0.1' ||
    !origin.port || origin.port === '3000' || origin.port !== process.env.E2E_PORT) {
    throw new Error('Use the isolated Playwright server as SB_CAPTURE_ORIGIN.');
  }
  return origin.origin;
}

async function capture() {
  const origin = isolatedCaptureOrigin();
  await mkdir(ARTIFACT_DIR, { recursive: true });
  console.log('Launching browser (msedge channel)...');
  const browser = await chromium.launch({
    channel: 'msedge',
    headless: true,
  });

  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
  });

  const page = await context.newPage();

  // 1. Screenshot 1: Denied / Redirected Access State (Unauthenticated /admin)
  console.log('1. Capturing unauthenticated access state (/admin)...');
  await page.goto(`${origin}/admin`);
  await page.waitForTimeout(1500);
  const screenshot1 = path.join(ARTIFACT_DIR, 'admin_access_denied.png');
  await page.screenshot({ path: screenshot1, fullPage: true });
  console.log(`Saved screenshot 1: ${screenshot1}`);

  // 2. Setup admin user in DB and Auth
  console.log('2. Setting up admin user...');
  const adminClient = createClient(SUPABASE_URL, SERVICE_KEY);
  const adminEmail = `visual_admin_${Date.now()}@sbtest.com`;
  const adminPass = 'AdminPass123!';

  const { data: adminUser, error: createErr } = await adminClient.auth.admin.createUser({
    email: adminEmail,
    password: adminPass,
    email_confirm: true,
  });

  if (createErr || !adminUser.user) {
    throw new Error(`Admin creation failed: ${createErr?.message}`);
  }

  await prismaAdmin.profile.upsert({
    where: { id: adminUser.user.id },
    create: { id: adminUser.user.id, role: 'ADMIN' },
    update: { role: 'ADMIN' },
  });

  // Login via UI form
  console.log('Logging in via /admin/login form...');
  await page.goto(`${origin}/admin/login`);
  await page.fill('input[name="email"]', adminEmail);
  await page.fill('input[name="password"]', adminPass);
  await page.click('button[type="submit"]');

  await page.waitForTimeout(2500);

  const screenshot2 = path.join(ARTIFACT_DIR, 'admin_dashboard.png');
  await page.screenshot({ path: screenshot2, fullPage: true });
  console.log(`Saved screenshot 2: ${screenshot2}`);

  // 3. Create Product with Two Variants
  console.log('3. Navigating to /admin/products/new...');
  await page.goto(`${origin}/admin/products/new`);
  await page.waitForTimeout(1500);

  await page.fill('input[placeholder*="Oxford"]', 'Klasik Deri Ceket');
  await page.fill('input[placeholder*="499.90"]', '1299.90');
  await page.fill('textarea', 'Hakiki kuzu derisi, fermuarlı premium ceket.');

  // Fill Variant 1
  const colorInputs = page.locator('input[placeholder*="Beyaz"]');
  const sizeInputs = page.locator('input[placeholder*="32"]');
  const skuInputs = page.locator('input[placeholder*="OXF"]');

  await colorInputs.nth(0).fill('Siyah');
  await sizeInputs.nth(0).fill('M');
  await skuInputs.nth(0).fill(`JKT-BLK-M-${Date.now().toString().slice(-4)}`);

  // Add Variant 2
  await page.click('button:has-text("+ Varyant Ekle")');
  await page.waitForTimeout(500);

  await colorInputs.nth(1).fill('Kahverengi');
  await sizeInputs.nth(1).fill('L');
  await skuInputs.nth(1).fill(`JKT-BRN-L-${Date.now().toString().slice(-4)}`);

  await page.click('button[type="submit"]:has-text("Ürünü Oluştur")');
  await page.waitForTimeout(3000);

  await page.goto(`${origin}/admin/products`);
  await page.waitForTimeout(2000);

  const screenshot3 = path.join(ARTIFACT_DIR, 'admin_product_created.png');
  await page.screenshot({ path: screenshot3, fullPage: true });
  console.log(`Saved screenshot 3: ${screenshot3}`);

  // 4. Update Order Status and Verify Persistence
  console.log('4. Creating order and updating status...');
  const order = await prismaAdmin.order.create({
    data: {
      userId: adminUser.user.id,
      totalAmount: 129990,
      status: 'PENDING',
    },
  });

  await page.goto(`${origin}/admin/orders`);
  await page.waitForTimeout(2000);

  await page.locator('select').first().selectOption('PROCESSING');
  await page.waitForTimeout(2000);

  // Reload to verify persistence
  await page.reload();
  await page.waitForTimeout(2000);

  const screenshot4 = path.join(ARTIFACT_DIR, 'admin_order_status_updated.png');
  await page.screenshot({ path: screenshot4, fullPage: true });
  console.log(`Saved screenshot 4: ${screenshot4}`);

  // Cleanup test records
  await prismaAdmin.order.deleteMany({ where: { userId: adminUser.user.id } });
  await adminClient.auth.admin.deleteUser(adminUser.user.id);
  await browser.close();

  console.log('ALL 4 VISUAL SCREENSHOTS CAPTURED SUCCESSFULLY!');
}

capture().catch((e) => {
  console.error('Visual capture error:', e);
  process.exit(1);
});
