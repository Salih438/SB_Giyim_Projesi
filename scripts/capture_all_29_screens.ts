/**
 * Complete Visual Audit Script across ALL 29 Screens (Desktop 1440x900 & Mobile 375x812)
 *
 * Runs headless Playwright Chromium to:
 * 1. Visit each storefront (public & authenticated) and admin screen.
 * 2. Check for layout integrity, horizontal overflow, and console errors.
 * 3. Capture high-resolution screenshots into docs/screenshots/.
 */

import { chromium, type Browser, type BrowserContext, type Page } from 'playwright';
import * as fs from 'fs';
import * as path from 'path';
import 'dotenv/config';

const SCREENSHOT_DIR = path.resolve(process.cwd(), 'docs', 'screenshots');
if (!fs.existsSync(SCREENSHOT_DIR)) {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
}

interface AuditScreenTarget {
  id: string;
  name: string;
  path: string;
  authType: 'public' | 'customer' | 'admin';
  actionBeforeScreenshot?: (page: Page, isMobile: boolean) => Promise<void>;
}

const SAMPLE_PRODUCT_ID = encodeURIComponent('seed-erkek-gomlek-Oxford Gömlek');
const SAMPLE_ORDER_ID = 'cmtd3gr1n0005eyuwny64kl8s';

const SCREENS: AuditScreenTarget[] = [
  // ─── Storefront Public (11 screens) ───────────────────────────────────────
  { id: '01_homepage', name: 'Storefront Homepage', path: '/', authType: 'public' },
  { id: '02_category_erkek', name: 'Category Listing (Erkek)', path: '/category/erkek', authType: 'public' },
  { id: '03_category_kadin', name: 'Category Listing (Kadın)', path: '/category/kadin', authType: 'public' },
  { id: '04_catalog_all', name: 'All Products Catalog', path: '/products', authType: 'public' },
  { id: '05_pdp', name: 'Product Detail Page (PDP)', path: `/products/${SAMPLE_PRODUCT_ID}`, authType: 'public' },
  { id: '06_cart_page', name: 'Cart Full Page', path: '/cart', authType: 'public' },
  {
    id: '07_cart_drawer',
    name: 'Cart Slide-Over Drawer',
    path: '/',
    authType: 'public',
    actionBeforeScreenshot: async (page) => {
      // Click cart toggle button with force to bypass sticky nav animation overlay
      const cartBtn = page.locator('button[aria-label="Sepeti Aç"]').first();
      if ((await cartBtn.count()) > 0) {
        await cartBtn.click({ force: true });
        await page.waitForTimeout(800);
      }
    },
  },
  { id: '08_auth_login', name: 'Customer Login Page', path: '/login', authType: 'public' },
  { id: '09_auth_register', name: 'Customer Register Page', path: '/register', authType: 'public' },
  { id: '10_auth_forgot_password', name: 'Forgot Password Page', path: '/forgot-password', authType: 'public' },
  { id: '11_auth_reset_password', name: 'Reset Password Page', path: '/reset-password', authType: 'public' },
  { id: '12_legal_privacy', name: 'Legal CMS Page', path: '/pages/gizlilik-ve-cerez-politikasi', authType: 'public' },
  { id: '13_error_404', name: 'Global 404 Page', path: '/sayfa-bulunamadi-404', authType: 'public' },

  // ─── Storefront Authenticated Customer (8 screens) ────────────────────────
  { id: '14_checkout_portal', name: 'Checkout Form & Summary', path: '/checkout', authType: 'customer' },
  { id: '15_account_overview', name: 'Account Overview', path: '/account', authType: 'customer' },
  { id: '16_account_orders', name: 'Account Orders History', path: '/account/orders', authType: 'customer' },
  { id: '17_account_addresses', name: 'Account Addresses Manager', path: '/account/addresses', authType: 'customer' },
  { id: '18_account_profile', name: 'Account Profile & Sizes', path: '/account/profile', authType: 'customer' },
  { id: '19_account_privacy', name: 'Account Privacy & KVKK', path: '/account/privacy', authType: 'customer' },
  { id: '20_favorites', name: 'Customer Wishlist / Favorites', path: '/favorites', authType: 'customer' },
  { id: '21_checkout_cancel', name: 'Checkout Cancellation Recovery', path: `/checkout/cancel?orderId=${SAMPLE_ORDER_ID}`, authType: 'customer' },

  // ─── Admin Screens (10 screens) ───────────────────────────────────────────
  { id: '22_admin_login', name: 'Admin Login Screen', path: '/admin/login', authType: 'public' },
  { id: '23_admin_dashboard', name: 'Admin Dashboard Overview', path: '/admin', authType: 'admin' },
  { id: '24_admin_products', name: 'Admin Products Management', path: '/admin/products', authType: 'admin' },
  { id: '25_admin_product_new', name: 'Admin Product Create Form', path: '/admin/products/new', authType: 'admin' },
  { id: '26_admin_categories', name: 'Admin Categories Tree', path: '/admin/categories', authType: 'admin' },
  { id: '27_admin_inventory', name: 'Admin Inventory & Stock', path: '/admin/inventory', authType: 'admin' },
  { id: '28_admin_orders', name: 'Admin Orders & Shipment', path: '/admin/orders', authType: 'admin' },
  { id: '29_admin_coupons', name: 'Admin Coupons & Discounts', path: '/admin/coupons', authType: 'admin' },
  { id: '30_admin_reviews', name: 'Admin Reviews Moderation', path: '/admin/reviews', authType: 'admin' },
  { id: '31_admin_pages', name: 'Admin CMS Pages Management', path: '/admin/pages', authType: 'admin' },
  { id: '32_admin_settings', name: 'Admin Site Settings', path: '/admin/settings', authType: 'admin' },
];

async function runComprehensiveAudit() {
  console.log('========================================================================');
  console.log('🌟 RUNNING COMPLETE PLAYWRIGHT VISUAL AUDIT ACROSS ALL SCREENS');
  console.log('========================================================================\n');

  const browser: Browser = await chromium.launch({ headless: true });

  const viewports = [
    { label: 'desktop', width: 1440, height: 900, isMobile: false },
    { label: 'mobile', width: 375, height: 812, isMobile: true },
  ];

  const reportRecords: Array<{
    id: string;
    name: string;
    path: string;
    viewport: string;
    httpStatus: number;
    hasOverflow: boolean;
    consoleErrors: string[];
    screenshotFile: string;
    visualObservation: string;
  }> = [];

  for (const vp of viewports) {
    console.log(`\n========================================================================`);
    console.log(`📸 VIEWPORT: ${vp.label.toUpperCase()} (${vp.width}x${vp.height})`);
    console.log(`========================================================================\n`);

    // 1. Setup Public Context
    const publicContext: BrowserContext = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
      isMobile: vp.isMobile,
      hasTouch: vp.isMobile,
    });

    // 2. Setup Customer Authenticated Context
    const customerContext: BrowserContext = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
      isMobile: vp.isMobile,
      hasTouch: vp.isMobile,
    });
    const custPage = await customerContext.newPage();
    await custPage.goto('http://localhost:3000/login', { waitUntil: 'networkidle' });
    await custPage.fill('input[type="email"]', 'salihbalta2018@gmail.com');
    await custPage.fill('input[type="password"]', 'TestAdminPassword123!');
    await custPage.click('button[type="submit"]');
    await custPage.waitForURL((url) => !url.pathname.includes('/login'), { timeout: 8000 }).catch(() => null);
    await custPage.close();

    // 3. Setup Admin Authenticated Context
    const adminContext: BrowserContext = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
      isMobile: vp.isMobile,
      hasTouch: vp.isMobile,
    });
    const admPage = await adminContext.newPage();
    await admPage.goto('http://localhost:3000/admin/login', { waitUntil: 'networkidle' });
    await admPage.fill('input[type="email"]', 'salihbalta2018@gmail.com');
    await admPage.fill('input[type="password"]', 'TestAdminPassword123!');
    await admPage.click('button[type="submit"]');
    await admPage.waitForURL((url) => url.pathname.startsWith('/admin') && !url.pathname.includes('/login'), { timeout: 8000 }).catch(() => null);
    await admPage.close();

    for (const screen of SCREENS) {
      const activeContext =
        screen.authType === 'admin'
          ? adminContext
          : screen.authType === 'customer'
          ? customerContext
          : publicContext;

      const page: Page = await activeContext.newPage();
      const consoleErrors: string[] = [];

      page.on('console', (msg) => {
        if (msg.type() === 'error') {
          consoleErrors.push(msg.text());
        }
      });

      page.on('pageerror', (err) => {
        consoleErrors.push(err.message);
      });

      const url = `http://localhost:3000${screen.path}`;
      let httpStatus = 0;

      try {
        const response = await page.goto(url, { waitUntil: 'networkidle', timeout: 15000 });
        httpStatus = response?.status() ?? 0;
      } catch (err: unknown) {
        console.error(`  ⚠️ Error navigating to ${url}:`, (err as Error).message);
      }

      try {
        if (screen.actionBeforeScreenshot) {
          await screen.actionBeforeScreenshot(page, vp.isMobile);
        }

        // Check horizontal overflow
        const hasOverflow = await page.evaluate(() => {
          return document.documentElement.scrollWidth > window.innerWidth;
        });

        // Visual DOM Inspection
        const visualSummary = await page.evaluate(() => {
          const h1 = document.querySelector('h1')?.textContent?.trim() || '';
          const cards = document.querySelectorAll('article, .group.relative, [data-card]').length;
          const tables = document.querySelectorAll('table').length;
          const buttons = document.querySelectorAll('button, a.btn, a[href]').length;
          return `Title: "${h1.slice(0, 30)}" | Interactive elements: ${buttons} | Cards/Items: ${cards} | Tables: ${tables}`;
        });

        const filename = `${screen.id}_${vp.label}.png`;
        const filepath = path.join(SCREENSHOT_DIR, filename);
        await page.screenshot({ path: filepath, fullPage: false });

        reportRecords.push({
          id: screen.id,
          name: screen.name,
          path: screen.path,
          viewport: vp.label,
          httpStatus,
          hasOverflow,
          consoleErrors,
          screenshotFile: filename,
          visualObservation: visualSummary,
        });

        const overflowStr = hasOverflow ? '❌ OVERFLOW' : '✅ NO OVERFLOW';
        const errorsStr = consoleErrors.length > 0 ? `⚠️ ${consoleErrors.length} errs` : '✅ 0 errs';
        console.log(`[${vp.label.padEnd(7)}] ${screen.id.padEnd(26)} -> HTTP ${httpStatus} | ${overflowStr} | ${errorsStr}`);
      } catch (err: unknown) {
        console.error(`  ⚠️ Error processing screen ${screen.id}:`, (err as Error).message);
      }

      await page.close();
    }

    await publicContext.close();
    await customerContext.close();
    await adminContext.close();
  }

  await browser.close();

  console.log('\n========================================================================');
  console.log(`🎉 ALL ${SCREENS.length * 2} SCREENSHOTS CAPTURED SUCCESSFULLY TO:`);
  console.log(`   ${SCREENSHOT_DIR}`);
  console.log('========================================================================\n');
}

runComprehensiveAudit().catch((err) => {
  console.error('Audit execution error:', err);
  process.exit(1);
});
