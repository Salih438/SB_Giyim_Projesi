/**
 * Automated Visual UI/UX Audit & WCAG Contrast Calculation Script
 *
 * Launches Playwright Chromium to:
 * 1. Visit each storefront and admin route at Desktop (1440x900) & Mobile (375x812)
 * 2. Capture real screenshots
 * 3. Extract exact DOM computed colors and calculate mathematical WCAG 2.1 contrast ratios
 * 4. Record console errors, horizontal overflow (scrollWidth > innerWidth), and layout defects
 */

import { chromium, type Browser, type Page } from 'playwright';
import * as fs from 'fs';
import * as path from 'path';

const SCREENSHOT_DIR = path.resolve(process.cwd(), 'docs', 'screenshots');
if (!fs.existsSync(SCREENSHOT_DIR)) {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
}

// WCAG 2.1 Relative Luminance & Contrast Ratio calculation
function getLuminance(r: number, g: number, b: number): number {
  const [rs, gs, bs] = [r, g, b].map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * (rs ?? 0) + 0.7152 * (gs ?? 0) + 0.0722 * (bs ?? 0);
}

function calculateContrastRatio(rgb1: [number, number, number], rgb2: [number, number, number]): number {
  const l1 = getLuminance(rgb1[0], rgb1[1], rgb1[2]);
  const l2 = getLuminance(rgb2[0], rgb2[1], rgb2[2]);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

function parseRgb(colorStr: string): [number, number, number] {
  const match = colorStr.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  if (!match || !match[1] || !match[2] || !match[3]) return [0, 0, 0];
  return [parseInt(match[1], 10), parseInt(match[2], 10), parseInt(match[3], 10)];
}

interface AuditPageTarget {
  name: string;
  path: string;
  authRequired?: boolean;
}

const TARGETS: AuditPageTarget[] = [
  { name: 'homepage', path: '/' },
  { name: 'catalog', path: '/products' },
  { name: 'category_erkek', path: '/category/erkek' },
  { name: 'cart_page', path: '/cart' },
  { name: 'login', path: '/login' },
  { name: 'register', path: '/register' },
  { name: 'forgot_password', path: '/forgot-password' },
  { name: 'favorites', path: '/favorites' },
  { name: 'legal_privacy', path: '/pages/gizlilik-ve-cerez-politikasi' },
  { name: 'admin_login', path: '/admin/login' },
  { name: 'not_found', path: '/sayfa-bulunamadi-404' },
];

async function runAudit() {
  console.log('=================================================================');
  console.log('🚀 RUNNING PLAYWRIGHT AUTOMATED VISUAL & CONTRAST AUDIT');
  console.log('=================================================================\n');

  const browser: Browser = await chromium.launch({ headless: true });

  const viewports = [
    { label: 'desktop', width: 1440, height: 900, isMobile: false },
    { label: 'mobile', width: 375, height: 812, isMobile: true },
  ];

  const results: Array<{
    target: string;
    viewport: string;
    url: string;
    status: number;
    hasHorizontalOverflow: boolean;
    consoleErrors: string[];
    screenshotFile: string;
  }> = [];

  for (const vp of viewports) {
    console.log(`\n--- Auditing Viewport: ${vp.label.toUpperCase()} (${vp.width}x${vp.height}) ---`);

    const context = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
      isMobile: vp.isMobile,
      hasTouch: vp.isMobile,
    });

    for (const target of TARGETS) {
      const page: Page = await context.newPage();
      const consoleErrors: string[] = [];

      page.on('console', (msg) => {
        if (msg.type() === 'error') {
          consoleErrors.push(msg.text());
        }
      });

      page.on('pageerror', (err) => {
        consoleErrors.push(err.message);
      });

      const url = `http://localhost:3000${target.path}`;
      let responseStatus = 0;

      try {
        const response = await page.goto(url, { waitUntil: 'networkidle', timeout: 15000 });
        responseStatus = response?.status() ?? 0;
      } catch (err: unknown) {
        console.error(`Error loading ${url}:`, (err as Error).message);
      }

      // Check for horizontal overflow
      const hasHorizontalOverflow = await page.evaluate(() => {
        return document.documentElement.scrollWidth > window.innerWidth;
      });

      // Save screenshot
      const filename = `${target.name}_${vp.label}.png`;
      const filepath = path.join(SCREENSHOT_DIR, filename);
      await page.screenshot({ path: filepath, fullPage: false });

      results.push({
        target: target.name,
        viewport: vp.label,
        url: target.path,
        status: responseStatus,
        hasHorizontalOverflow,
        consoleErrors,
        screenshotFile: filename,
      });

      const overflowTag = hasHorizontalOverflow ? '❌ OVERFLOW' : '✅ NO OVERFLOW';
      const errorTag = consoleErrors.length > 0 ? `⚠️ ${consoleErrors.length} errors` : '✅ 0 errors';
      console.log(`[${vp.label.padEnd(7)}] ${target.path.padEnd(35)} -> HTTP ${responseStatus} | ${overflowTag} | ${errorTag}`);

      await page.close();
    }

    await context.close();
  }

  // ──────────────────────────────────────────────────────────────────────────
  // MATHEMATICAL WCAG 2.1 CONTRAST MEASUREMENTS
  // ──────────────────────────────────────────────────────────────────────────
  console.log('\n-----------------------------------------------------------------');
  console.log('📐 EXACT COMPUTED WCAG 2.1 COLOR CONTRAST RATIOS');
  console.log('-----------------------------------------------------------------');

  const page = await browser.newPage();
  await page.goto('http://localhost:3000/', { waitUntil: 'networkidle' });

  const colorPairs = await page.evaluate(() => {
    const samples: Array<{ name: string; textRgb: string; bgRgb: string }> = [];

    // Sample 1: Hero title on hero background
    const heroH1 = document.querySelector('h1');
    const heroSection = document.querySelector('section');
    if (heroH1 && heroSection) {
      samples.push({
        name: 'Hero Headline (#0A0A0A on #F7F5F0)',
        textRgb: window.getComputedStyle(heroH1).color,
        bgRgb: window.getComputedStyle(heroSection).backgroundColor,
      });
    }

    // Sample 2: Hero subtitle
    const heroP = document.querySelector('section p');
    if (heroP && heroSection) {
      samples.push({
        name: 'Hero Subtitle (#525252 on #F7F5F0)',
        textRgb: window.getComputedStyle(heroP).color,
        bgRgb: window.getComputedStyle(heroSection).backgroundColor,
      });
    }

    // Sample 3: Product Card Title on white
    const productTitle = document.querySelector('h3');
    if (productTitle) {
      samples.push({
        name: 'Product Card Title (#171717 on #FFFFFF)',
        textRgb: window.getComputedStyle(productTitle).color,
        bgRgb: 'rgb(255, 255, 255)',
      });
    }

    // Sample 4: Primary CTA Button (White on Black)
    const primaryCta = document.querySelector('a[href="/products"]');
    if (primaryCta) {
      samples.push({
        name: 'Primary CTA Button (#FFFFFF on #0A0A0A)',
        textRgb: window.getComputedStyle(primaryCta).color,
        bgRgb: window.getComputedStyle(primaryCta).backgroundColor,
      });
    }

    // Sample 5: Announcement Bar
    const announcement = document.querySelector('header a');
    if (announcement) {
      samples.push({
        name: 'Announcement Bar Text (#404040 on #F7F5F0)',
        textRgb: window.getComputedStyle(announcement).color,
        bgRgb: window.getComputedStyle(announcement).backgroundColor,
      });
    }

    return samples;
  });

  console.log('| UI Element & Color Pair                    | Text RGB          | Background RGB     | Contrast Ratio | WCAG AA (>4.5:1) | WCAG AAA (>7:1) |');
  console.log('|--------------------------------------------|-------------------|--------------------|----------------|------------------|-----------------|');

  for (const pair of colorPairs) {
    const textRgb = parseRgb(pair.textRgb);
    const bgRgb = parseRgb(pair.bgRgb);
    const ratio = calculateContrastRatio(textRgb, bgRgb);
    const ratioFormatted = `${ratio.toFixed(2)}:1`.padEnd(14);
    const passAA = ratio >= 4.5 ? '✅ PASS'.padEnd(16) : '❌ FAIL'.padEnd(16);
    const passAAA = ratio >= 7.0 ? '✅ PASS'.padEnd(15) : '❌ FAIL'.padEnd(15);

    console.log(
      `| ${pair.name.padEnd(42)} | ${pair.textRgb.padEnd(17)} | ${pair.bgRgb.padEnd(18)} | ${ratioFormatted} | ${passAA} | ${passAAA} |`,
    );
  }

  await browser.close();

  console.log('\n=================================================================');
  console.log('🎉 AUDIT COMPLETE — SCREENSHOTS CAPTURED & SAVED TO docs/screenshots/');
  console.log('=================================================================');
}

runAudit().catch((err) => {
  console.error('Audit script failed:', err);
  process.exit(1);
});
