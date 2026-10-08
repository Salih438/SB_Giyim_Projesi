/**
 * Comprehensive UI/UX Audit Script — SB_Giyim_Projesi
 * Visits every storefront + admin route, captures screenshots at 3 viewports,
 * checks overflow, console errors, image loading, and DOM overlap.
 */

const { chromium } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

const BASE_URL = 'http://localhost:3000';
const SCREENSHOT_DIR = 'C:\\Users\\Salih\\SB_Giyim_Projesi\\docs\\screenshots\\audit3';

// Ensure output directory exists
if (!fs.existsSync(SCREENSHOT_DIR)) {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
}

const VIEWPORTS = [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'mobile', width: 375, height: 812 },
  { name: 'tablet', width: 768, height: 1024 },
];

const ROUTES = [
  { id: '01_homepage', url: '/', name: 'Homepage' },
  { id: '02_products', url: '/products', name: 'All Products' },
  { id: '03_erkek', url: '/category/erkek', name: 'Category Erkek' },
  { id: '04_kadin', url: '/category/kadin', name: 'Category Kadin' },
  { id: '05_pdp', url: '/products/seed-product-001', name: 'Product Detail (PDP)', fallbacks: ['/products/seed-product-010', '/products/seed-product-060'] },
  { id: '06_cart', url: '/cart', name: 'Cart Page (empty)' },
  { id: '07_login', url: '/login', name: 'Customer Login' },
  { id: '08_register', url: '/register', name: 'Customer Register' },
  { id: '09_forgot', url: '/forgot-password', name: 'Forgot Password' },
  { id: '10_favorites', url: '/favorites', name: 'Favorites / Wishlist' },
  { id: '11_404', url: '/this-page-does-not-exist-xyz', name: '404 Error Page' },
  { id: '12_admin_login', url: '/admin/login', name: 'Admin Login' },
  { id: '13_checkout', url: '/checkout', name: 'Checkout Page' },
];

const findings = [];

function log(msg) {
  console.log(`[AUDIT] ${new Date().toISOString().slice(11,19)} ${msg}`);
}

async function getOverflow(page) {
  return await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
    overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
  }));
}

async function getConsoleErrors(page) {
  const errors = [];
  page.on('console', msg => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  return errors;
}

async function checkBrokenImages(page) {
  return await page.evaluate(() => {
    const imgs = Array.from(document.querySelectorAll('img'));
    return imgs
      .filter(img => !img.complete || img.naturalWidth === 0 || img.naturalHeight === 0)
      .map(img => ({
        src: img.src,
        alt: img.alt,
        naturalWidth: img.naturalWidth,
        naturalHeight: img.naturalHeight,
        complete: img.complete,
      }));
  });
}

async function checkOverlaps(page) {
  return await page.evaluate(() => {
    const issues = [];
    // Check if sticky navbar overlaps content
    const nav = document.querySelector('nav, header');
    if (nav) {
      const navRect = nav.getBoundingClientRect();
      const navBottom = navRect.bottom;
      if (navBottom > 0) {
        // Check main content top
        const main = document.querySelector('main');
        if (main) {
          const mainRect = main.getBoundingClientRect();
          if (mainRect.top < navBottom - 5) {
            issues.push({
              type: 'navbar-content-overlap',
              detail: `Nav bottom: ${Math.round(navBottom)}px, Main top: ${Math.round(mainRect.top)}px, overlap: ${Math.round(navBottom - mainRect.top)}px`,
            });
          }
        }
      }
    }
    return issues;
  });
}

async function auditPage(browser, route, viewport) {
  const context = await browser.newContext({
    viewport: { width: viewport.width, height: viewport.height },
  });
  const page = await context.newPage();

  const consoleErrors = [];
  const consoleWarnings = [];
  page.on('console', msg => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
    if (msg.type() === 'warning') consoleWarnings.push(msg.text());
  });

  const pageErrors = [];
  page.on('pageerror', err => pageErrors.push(err.message));

  const networkErrors = [];
  page.on('response', resp => {
    if (resp.status() >= 400 && resp.url().startsWith(BASE_URL)) {
      networkErrors.push({ url: resp.url(), status: resp.status() });
    }
  });

  const url = BASE_URL + route.url;
  log(`  Visiting ${viewport.name}: ${url}`);

  try {
    const resp = await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 });
    const finalUrl = page.url();
    const statusCode = resp?.status() ?? 0;

    // Wait a bit for fonts/images to settle
    await page.waitForTimeout(2000);

    // Take screenshots at different scroll positions
    const fileBase = `${SCREENSHOT_DIR}\\${route.id}_${viewport.name}`;

    // Top screenshot
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(300);
    await page.screenshot({ path: `${fileBase}_top.png`, type: 'png' });

    // Full page screenshot
    try {
      await page.screenshot({ path: `${fileBase}_full.png`, type: 'png', fullPage: true });
    } catch (e) {
      log(`    WARN: Full page screenshot failed: ${e.message}`);
    }

    // Mid-page screenshot
    const pageHeight = await page.evaluate(() => document.documentElement.scrollHeight);
    await page.evaluate((h) => window.scrollTo(0, h / 2), pageHeight);
    await page.waitForTimeout(300);
    await page.screenshot({ path: `${fileBase}_mid.png`, type: 'png' });

    // Bottom screenshot
    await page.evaluate((h) => window.scrollTo(0, h), pageHeight);
    await page.waitForTimeout(300);
    await page.screenshot({ path: `${fileBase}_bottom.png`, type: 'png' });

    // Scroll back to top for analysis
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(200);

    // Checks
    const overflow = await getOverflow(page);
    const brokenImages = await checkBrokenImages(page);
    const overlaps = await checkOverlaps(page);

    // Check for blank sections (empty divs with expected content)
    const blankChecks = await page.evaluate(() => {
      const results = {};

      // Check hero image
      const heroImg = document.querySelector('section img, .hero img');
      results.heroImgExists = !!heroImg;
      results.heroImgLoaded = heroImg ? (heroImg.complete && heroImg.naturalWidth > 0) : null;

      // Check for product cards
      const productCards = document.querySelectorAll('[class*="product"], [class*="card"], article');
      results.productCardCount = productCards.length;

      // Check for empty white boxes (divs with no content, specific sizes)
      const allDivs = Array.from(document.querySelectorAll('div'));
      results.emptyDivs = allDivs.filter(div => {
        const rect = div.getBoundingClientRect();
        return rect.width > 100 && rect.height > 100 && div.textContent?.trim() === '' && div.children.length === 0;
      }).length;

      // Check page title
      results.pageTitle = document.title;

      // Check h1
      const h1 = document.querySelector('h1');
      results.h1Text = h1?.textContent?.trim()?.slice(0, 100) || null;

      // Check nav
      const nav = document.querySelector('nav');
      results.navVisible = nav ? nav.offsetHeight > 0 : false;

      // Check footer
      const footer = document.querySelector('footer');
      results.footerVisible = footer ? footer.offsetHeight > 0 : false;

      return results;
    });

    const finding = {
      route: route.name,
      url: route.url,
      finalUrl: finalUrl !== url ? finalUrl : null,
      viewport: viewport.name,
      statusCode,
      overflow,
      consoleErrors: [...consoleErrors],
      consoleWarnings: [...consoleWarnings],
      pageErrors: [...pageErrors],
      networkErrors: [...networkErrors],
      brokenImages,
      overlaps,
      blankChecks,
      screenshots: {
        top: `${route.id}_${viewport.name}_top.png`,
        full: `${route.id}_${viewport.name}_full.png`,
        mid: `${route.id}_${viewport.name}_mid.png`,
        bottom: `${route.id}_${viewport.name}_bottom.png`,
      },
    };

    findings.push(finding);

    log(`    overflow=${overflow.overflow}px, consoleErrors=${consoleErrors.length}, brokenImgs=${brokenImages.length}, networkErrors=${networkErrors.length}`);

  } catch (e) {
    log(`    ERROR loading page: ${e.message}`);
    findings.push({
      route: route.name,
      url: route.url,
      viewport: viewport.name,
      loadError: e.message,
      screenshots: {},
    });
  }

  await context.close();
}

async function auditCartDrawer(browser, viewport) {
  const context = await browser.newContext({
    viewport: { width: viewport.width, height: viewport.height },
  });
  const page = await context.newPage();

  const consoleErrors = [];
  page.on('console', msg => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });

  log(`  Cart Drawer test - ${viewport.name}`);

  try {
    await page.goto(BASE_URL + '/', { waitUntil: 'networkidle', timeout: 30000 });
    await page.waitForTimeout(1500);

    // Find and click cart button in navbar
    const cartBtn = await page.$('[aria-label*="Sepet"], [aria-label*="cart"], button[data-testid="cart"], button:has(svg[data-icon="cart"])');
    if (cartBtn) {
      await cartBtn.click();
      await page.waitForTimeout(1000);
    } else {
      // Try by looking for SVG icon buttons in nav area
      const navBtns = await page.$$('nav button, header button');
      log(`    Found ${navBtns.length} nav buttons, trying each for cart...`);
      for (const btn of navBtns) {
        const text = await btn.textContent();
        const ariaLabel = await btn.getAttribute('aria-label');
        if (ariaLabel && (ariaLabel.toLowerCase().includes('sepet') || ariaLabel.toLowerCase().includes('cart'))) {
          await btn.click();
          await page.waitForTimeout(1000);
          break;
        }
      }
    }

    await page.screenshot({ path: `${SCREENSHOT_DIR}\\cart_drawer_${viewport.name}.png`, type: 'png' });

    const overflow = await getOverflow(page);
    const brokenImages = await checkBrokenImages(page);

    findings.push({
      route: 'Cart Drawer (empty)',
      url: '/ (with cart drawer open)',
      viewport: viewport.name,
      overflow,
      consoleErrors,
      brokenImages,
      screenshots: { drawer: `cart_drawer_${viewport.name}.png` },
    });

  } catch (e) {
    log(`    ERROR in cart drawer test: ${e.message}`);
  }

  await context.close();
}

async function auditHomepageSections(browser, viewport) {
  const context = await browser.newContext({
    viewport: { width: viewport.width, height: viewport.height },
  });
  const page = await context.newPage();

  const consoleErrors = [];
  page.on('console', msg => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });

  log(`  Homepage section-by-section - ${viewport.name}`);

  try {
    await page.goto(BASE_URL + '/', { waitUntil: 'networkidle', timeout: 30000 });
    await page.waitForTimeout(2000);

    // Screenshot hero section
    await page.evaluate(() => window.scrollTo(0, 0));
    const heroSection = await page.$('section:first-of-type');
    if (heroSection) {
      await heroSection.screenshot({ path: `${SCREENSHOT_DIR}\\hp_hero_${viewport.name}.png` });
    } else {
      await page.screenshot({ path: `${SCREENSHOT_DIR}\\hp_hero_${viewport.name}.png` });
    }

    // Scroll to category cards section (second section)
    const sections = await page.$$('section');
    log(`    Found ${sections.length} sections on homepage`);

    if (sections.length > 1) {
      await sections[1].scrollIntoViewIfNeeded();
      await page.waitForTimeout(500);
      await sections[1].screenshot({ path: `${SCREENSHOT_DIR}\\hp_categories_${viewport.name}.png` });
    }

    if (sections.length > 2) {
      await sections[2].scrollIntoViewIfNeeded();
      await page.waitForTimeout(500);
      await sections[2].screenshot({ path: `${SCREENSHOT_DIR}\\hp_newarrivals_${viewport.name}.png` });
    }

    if (sections.length > 3) {
      await sections[3].scrollIntoViewIfNeeded();
      await page.waitForTimeout(500);
      await sections[3].screenshot({ path: `${SCREENSHOT_DIR}\\hp_manifesto_${viewport.name}.png` });
    }

    if (sections.length > 4) {
      await sections[4].scrollIntoViewIfNeeded();
      await page.waitForTimeout(500);
      await sections[4].screenshot({ path: `${SCREENSHOT_DIR}\\hp_featured_${viewport.name}.png` });
    }

    // Screenshot footer
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await page.waitForTimeout(500);
    await page.screenshot({ path: `${SCREENSHOT_DIR}\\hp_footer_${viewport.name}.png` });

    // Check hero image specifically
    const heroImgData = await page.evaluate(() => {
      const imgs = Array.from(document.querySelectorAll('section:first-of-type img'));
      return imgs.map(img => ({
        src: img.src?.slice(0, 100),
        alt: img.alt,
        loaded: img.complete && img.naturalWidth > 0,
        naturalWidth: img.naturalWidth,
        naturalHeight: img.naturalHeight,
      }));
    });

    // Check category card images
    const categoryImgData = await page.evaluate(() => {
      // Section 2 (index 1) has category cards
      const sections = document.querySelectorAll('section');
      if (sections.length < 2) return [];
      const imgs = Array.from(sections[1].querySelectorAll('img'));
      return imgs.map(img => ({
        src: img.src?.slice(0, 100),
        alt: img.alt,
        loaded: img.complete && img.naturalWidth > 0,
        naturalWidth: img.naturalWidth,
      }));
    });

    findings.push({
      route: 'Homepage Sections Detail',
      url: '/',
      viewport: viewport.name,
      consoleErrors,
      heroImages: heroImgData,
      categoryImages: categoryImgData,
      sectionCount: sections.length,
      screenshots: {
        hero: `hp_hero_${viewport.name}.png`,
        categories: `hp_categories_${viewport.name}.png`,
        newArrivals: `hp_newarrivals_${viewport.name}.png`,
        manifesto: `hp_manifesto_${viewport.name}.png`,
        featured: `hp_featured_${viewport.name}.png`,
        footer: `hp_footer_${viewport.name}.png`,
      },
    });

  } catch (e) {
    log(`    ERROR in homepage section audit: ${e.message}`);
  }

  await context.close();
}

async function auditNavbar(browser, viewport) {
  const context = await browser.newContext({
    viewport: { width: viewport.width, height: viewport.height },
  });
  const page = await context.newPage();

  log(`  Navbar detail - ${viewport.name}`);

  try {
    await page.goto(BASE_URL + '/', { waitUntil: 'networkidle', timeout: 30000 });
    await page.waitForTimeout(1000);

    const nav = await page.$('nav, header');
    if (nav) {
      await nav.screenshot({ path: `${SCREENSHOT_DIR}\\navbar_${viewport.name}.png` });
    }

    // Check announcement bar
    const announcementData = await page.evaluate(() => {
      // Look for announcement bar (typically first element above nav)
      const elements = Array.from(document.querySelectorAll('div, p, span'));
      const announcement = elements.find(el => {
        const style = window.getComputedStyle(el);
        const rect = el.getBoundingClientRect();
        return rect.top < 50 && rect.width > 300 && el.textContent?.trim().length > 5;
      });
      return {
        text: announcement?.textContent?.trim()?.slice(0, 200),
        width: announcement?.getBoundingClientRect()?.width,
        overflowsViewport: announcement ? (announcement.scrollWidth > announcement.clientWidth) : null,
      };
    });

    // Check navbar height
    const navMetrics = await page.evaluate(() => {
      const nav = document.querySelector('nav, header');
      if (!nav) return null;
      const rect = nav.getBoundingClientRect();
      return {
        height: rect.height,
        top: rect.top,
        width: rect.width,
        overflowsViewport: nav.scrollWidth > nav.clientWidth,
      };
    });

    findings.push({
      route: 'Navbar Component',
      url: '/',
      viewport: viewport.name,
      announcementBar: announcementData,
      navbarMetrics: navMetrics,
      screenshots: { navbar: `navbar_${viewport.name}.png` },
    });

  } catch (e) {
    log(`    ERROR in navbar audit: ${e.message}`);
  }

  await context.close();
}

async function main() {
  log('Starting comprehensive UI/UX audit...');
  log(`Screenshot directory: ${SCREENSHOT_DIR}`);

  const browser = await chromium.launch({ headless: true });

  // Phase 1: Audit all routes at desktop and mobile
  for (const route of ROUTES) {
    log(`\nAuditing: ${route.name} (${route.url})`);
    for (const viewport of VIEWPORTS.slice(0, 2)) { // desktop + mobile only for full route audit
      await auditPage(browser, route, viewport);
    }
  }

  // Phase 2: Tablet check for homepage and products
  log('\nTablet viewport checks...');
  await auditPage(browser, ROUTES[0], VIEWPORTS[2]); // homepage tablet
  await auditPage(browser, ROUTES[1], VIEWPORTS[2]); // products tablet

  // Phase 3: Homepage section-by-section
  log('\nHomepage section-by-section audit...');
  for (const viewport of VIEWPORTS.slice(0, 2)) {
    await auditHomepageSections(browser, viewport);
  }

  // Phase 4: Cart drawer test
  log('\nCart drawer audit...');
  for (const viewport of VIEWPORTS.slice(0, 2)) {
    await auditCartDrawer(browser, viewport);
  }

  // Phase 5: Navbar detail
  log('\nNavbar audit...');
  for (const viewport of VIEWPORTS.slice(0, 2)) {
    await auditNavbar(browser, viewport);
  }

  await browser.close();

  // Write JSON findings
  const jsonPath = `${SCREENSHOT_DIR}\\audit3_findings.json`;
  fs.writeFileSync(jsonPath, JSON.stringify(findings, null, 2));
  log(`\nFindings written to: ${jsonPath}`);

  // Generate summary
  log('\n=== AUDIT SUMMARY ===');
  const overflowIssues = findings.filter(f => f.overflow?.overflow > 0);
  const consoleErrorPages = findings.filter(f => f.consoleErrors?.length > 0);
  const brokenImgPages = findings.filter(f => f.brokenImages?.length > 0);
  const networkErrPages = findings.filter(f => f.networkErrors?.length > 0);

  log(`Total pages audited: ${findings.filter(f => !f.loadError && !f.heroImages).length}`);
  log(`Overflow violations: ${overflowIssues.length}`);
  log(`Pages with console errors: ${consoleErrorPages.length}`);
  log(`Pages with broken images: ${brokenImgPages.length}`);
  log(`Pages with network errors: ${networkErrPages.length}`);

  overflowIssues.forEach(f => {
    log(`  OVERFLOW: ${f.route} (${f.viewport}) — ${f.overflow.overflow}px over`);
  });
  consoleErrorPages.forEach(f => {
    log(`  CONSOLE: ${f.route} (${f.viewport}) — ${f.consoleErrors.length} errors`);
    f.consoleErrors.slice(0, 3).forEach(e => log(`    - ${e.slice(0, 100)}`));
  });
  brokenImgPages.forEach(f => {
    log(`  BROKEN IMGS: ${f.route} (${f.viewport}) — ${f.brokenImages.length} images`);
    f.brokenImages.slice(0, 3).forEach(img => log(`    - ${img.src?.slice(0, 80)} (${img.alt})`));
  });

  return findings;
}

main().catch(console.error);
