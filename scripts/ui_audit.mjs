import { chromium } from 'playwright';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BASE_URL = 'http://localhost:3000';
const SCREENSHOT_DIR = path.join(__dirname, '../docs/screenshots/audit2');
const AUDIT_LOG_PATH = path.join(__dirname, '../docs/screenshots/audit2/audit-raw-log.json');
fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

const VIEWPORTS = {
  desktop: { width: 1440, height: 900 },
  mobile: { width: 375, height: 812 },
  tablet: { width: 768, height: 1024 },
};

const PAGES = [
  { name: 'homepage', url: '/', viewports: ['desktop', 'mobile', 'tablet'] },
  { name: 'products', url: '/products', viewports: ['desktop', 'mobile'] },
  { name: 'category_erkek', url: '/category/erkek', viewports: ['desktop', 'mobile'] },
  { name: 'category_kadin', url: '/category/kadin', viewports: ['desktop', 'mobile'] },
  { name: 'cart_empty', url: '/cart', viewports: ['desktop', 'mobile'] },
  { name: 'login', url: '/login', viewports: ['desktop', 'mobile'] },
  { name: 'register', url: '/register', viewports: ['desktop', 'mobile'] },
  { name: 'admin_login', url: '/admin/login', viewports: ['desktop', 'mobile'] },
  { name: 'favorites', url: '/favorites', viewports: ['desktop', 'mobile'] },
];

const auditResults = [];

async function checkPage(page, url, pageLabel, viewportName, viewport) {
  const consoleErrors = [];
  const consoleWarnings = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
    if (msg.type() === 'warning') consoleWarnings.push(msg.text());
  });
  page.on('pageerror', (err) => { consoleErrors.push('[PAGE ERROR] ' + err.message); });
  await page.setViewportSize(viewport);
  let navigationOk = true;
  let finalUrl = url;
  try {
    const response = await page.goto(BASE_URL + url, { waitUntil: 'networkidle', timeout: 15000 });
    finalUrl = page.url();
    if (response && !response.ok()) consoleErrors.push('HTTP ' + response.status() + ' on ' + url);
  } catch (e) { consoleErrors.push('Navigation error: ' + e.message); navigationOk = false; }
  await page.waitForTimeout(2000);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, pageLabel + '_' + viewportName + '.png'), fullPage: false });
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, pageLabel + '_' + viewportName + '_full.png'), fullPage: true });
  const overflowData = await page.evaluate(() => ({ hasOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth, scrollWidth: document.documentElement.scrollWidth, clientWidth: document.documentElement.clientWidth }));
  const brokenImages = await page.evaluate(() => Array.from(document.querySelectorAll('img')).filter(img => !img.complete || img.naturalWidth === 0).map(img => ({ src: img.src, alt: img.alt })));
  const emptyDivs = await page.evaluate(() => Array.from(document.querySelectorAll('section')).filter(el => { const r=el.getBoundingClientRect(); return r.width>0 && r.height>0 && el.children.length===0; }).map(el => ({ cls: el.className.substring(0,80) })));
  const pageTitle = await page.title();
  const hydrationErrors = consoleErrors.filter(e => e.includes('Hydration') || e.includes('hydration') || e.includes('did not match'));
  return { pageLabel, url, finalUrl, viewportName, viewport, navigationOk, pageTitle, consoleErrors, consoleWarnings, overflowData, brokenImages, emptyDivs, hydrationErrors, screenshots: { vp: pageLabel+'_'+viewportName+'.png', full: pageLabel+'_'+viewportName+'_full.png' } };
}

(async () => {
  console.log('Starting UI/UX Audit...');
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();
  try {
    // Homepage section screenshots
    await page.setViewportSize(VIEWPORTS.desktop);
    await page.goto(BASE_URL + '/', { waitUntil: 'networkidle', timeout: 15000 });
    await page.waitForTimeout(2000);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'hp_hero_desktop.png') });
    await page.evaluate(() => { const s=document.querySelectorAll('section'); if(s[1]) s[1].scrollIntoView(); });
    await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'hp_categories_desktop.png') });
    await page.evaluate(() => { const s=document.querySelectorAll('section'); if(s[2]) s[2].scrollIntoView(); });
    await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'hp_new_arrivals_desktop.png') });
    await page.evaluate(() => { const s=document.querySelectorAll('section'); if(s[3]) s[3].scrollIntoView(); });
    await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'hp_manifesto_desktop.png') });
    await page.evaluate(() => { const s=document.querySelectorAll('section'); if(s[4]) s[4].scrollIntoView(); });
    await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'hp_featured_desktop.png') });
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'hp_footer_desktop.png') });
    
    const heroImgStatus = await page.evaluate(() => { const img=document.querySelector('section:first-child img'); if(!img) return {found:false}; return {found:true,src:img.src,complete:img.complete,naturalWidth:img.naturalWidth,naturalHeight:img.naturalHeight}; });
    const categoryImgs = await page.evaluate(() => Array.from(document.querySelectorAll('section:nth-child(2) img')).map(img => ({src:img.src,complete:img.complete,naturalWidth:img.naturalWidth})));
    const allImgData = await page.evaluate(() => { const imgs=Array.from(document.querySelectorAll('section img')); return {total:imgs.length, loaded:imgs.filter(i=>i.complete&&i.naturalWidth>0).length, broken:imgs.filter(i=>!i.complete||i.naturalWidth===0).map(i=>i.src)}; });
    auditResults.push({ type: 'homepage_sections', heroImgStatus, categoryImgs, allImgData });

    // Mobile homepage
    await page.setViewportSize(VIEWPORTS.mobile);
    await page.goto(BASE_URL + '/', { waitUntil: 'networkidle', timeout: 15000 });
    await page.waitForTimeout(2000);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'hp_mobile_top.png') });
    await page.evaluate(() => window.scrollTo(0, 700));
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'hp_mobile_products.png') });
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'hp_mobile_full.png'), fullPage: true });
    const mobileOverflow = await page.evaluate(() => ({ hasOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth, scrollWidth: document.documentElement.scrollWidth, clientWidth: document.documentElement.clientWidth }));
    const heroTextData = await page.evaluate(() => { const h1=document.querySelector('h1'); if(!h1) return null; const r=h1.getBoundingClientRect(); return {text:h1.textContent.trim().substring(0,50),width:Math.round(r.width),overflowsViewport:r.right>window.innerWidth}; });
    auditResults.push({ type: 'homepage_mobile', overflowData: mobileOverflow, heroTextData });

    // Per-page audit
    for (const pageConfig of PAGES) {
      for (const vpName of pageConfig.viewports) {
        console.log('Auditing ' + pageConfig.name + ' @ ' + vpName + '...');
        page.removeAllListeners('console');
        page.removeAllListeners('pageerror');
        const result = await checkPage(page, pageConfig.url, pageConfig.name, vpName, VIEWPORTS[vpName]);
        auditResults.push({ type: 'page', ...result });
        if (result.consoleErrors.length > 0) { console.log('  ERRORS: ' + result.consoleErrors.slice(0,3).join(' | ').substring(0,200)); }
        if (result.overflowData.hasOverflow) { console.log('  OVERFLOW: scrollW=' + result.overflowData.scrollWidth + ' clientW=' + result.overflowData.clientWidth); }
        if (result.brokenImages.length > 0) { console.log('  BROKEN IMAGES: ' + result.brokenImages.length); }
      }
    }

    // Cart Drawer
    console.log('Auditing Cart Drawer...');
    for (const vpName of ['desktop', 'mobile']) {
      page.removeAllListeners('console');
      page.removeAllListeners('pageerror');
      const errs = [];
      page.on('console', m => { if(m.type()==='error') errs.push(m.text()); });
      await page.setViewportSize(VIEWPORTS[vpName]);
      await page.goto(BASE_URL + '/', { waitUntil: 'networkidle', timeout: 15000 });
      await page.waitForTimeout(1500);
      let cartOpened = false;
      try {
        await page.locator('button[aria-label="Sepeti Aç"]').first().click();
        await page.waitForTimeout(1500);
        cartOpened = true;
      } catch(e) { errs.push('Cart click failed: ' + e.message); }
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'cart_drawer_' + vpName + '.png') });
      const overflow = await page.evaluate(() => ({ hasOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth, scrollWidth: document.documentElement.scrollWidth, clientWidth: document.documentElement.clientWidth }));
      auditResults.push({ type: 'cart_drawer', viewportName: vpName, cartOpened, consoleErrors: errs, overflowData: overflow });
    }

    // PDP
    console.log('Auditing PDP...');
    for (const vpName of ['desktop', 'mobile']) {
      const pdpPage = await browser.newPage();
      const pdpErrs = [];
      pdpPage.on('console', m => { if(m.type()==='error') pdpErrs.push(m.text()); });
      await pdpPage.setViewportSize(VIEWPORTS[vpName]);
      await pdpPage.goto(BASE_URL + '/products', { waitUntil: 'networkidle', timeout: 15000 });
      await pdpPage.waitForTimeout(2000);
      let pdpUrl = null;
      try {
        const link = pdpPage.locator('a[href*="/products/"]').first();
        pdpUrl = await link.getAttribute('href');
        await link.click();
        await pdpPage.waitForLoadState('networkidle', { timeout: 10000 });
        await pdpPage.waitForTimeout(2000);
      } catch(e) { pdpErrs.push('PDP nav error: ' + e.message); }
      await pdpPage.screenshot({ path: path.join(SCREENSHOT_DIR, 'pdp_' + vpName + '.png') });
      await pdpPage.screenshot({ path: path.join(SCREENSHOT_DIR, 'pdp_' + vpName + '_full.png'), fullPage: true });
      const pdpOverflow = await pdpPage.evaluate(() => ({ hasOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth, scrollWidth: document.documentElement.scrollWidth, clientWidth: document.documentElement.clientWidth }));
      const pdpBroken = await pdpPage.evaluate(() => Array.from(document.querySelectorAll('img')).filter(img=>!img.complete||img.naturalWidth===0).map(img=>img.src));
      auditResults.push({ type: 'pdp', viewportName: vpName, pdpUrl, consoleErrors: pdpErrs, overflowData: pdpOverflow, brokenImages: pdpBroken });
      await pdpPage.close();
    }

    // Tablet homepage
    await page.setViewportSize(VIEWPORTS.tablet);
    await page.goto(BASE_URL + '/', { waitUntil: 'networkidle', timeout: 15000 });
    await page.waitForTimeout(2000);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'hp_tablet_full.png'), fullPage: true });
    const tabletOverflow = await page.evaluate(() => ({ hasOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth, scrollWidth: document.documentElement.scrollWidth, clientWidth: document.documentElement.clientWidth }));
    auditResults.push({ type: 'tablet_homepage', overflowData: tabletOverflow });

  } finally {
    fs.writeFileSync(AUDIT_LOG_PATH, JSON.stringify(auditResults, null, 2));
    await browser.close();
  }

  // SUMMARY
  console.log('\n=== AUDIT SUMMARY ===');
  const allErrors = auditResults.flatMap(r => r.consoleErrors || []);
  const allOverflows = auditResults.filter(r => r.overflowData?.hasOverflow);
  const allBroken = auditResults.flatMap(r => r.brokenImages || []);
  console.log('Pages: ' + PAGES.length);
  console.log('Console Errors: ' + allErrors.length);
  console.log('Overflow Violations: ' + allOverflows.length);
  console.log('Broken Images: ' + allBroken.length);

  console.log('\n--- CONSOLE ERRORS BY PAGE ---');
  auditResults.filter(r => r.type==='page' && r.consoleErrors?.length>0).forEach(r => {
    console.log(r.pageLabel + ' @ ' + r.viewportName + ':');
    r.consoleErrors.forEach(e => console.log('  ERR: ' + e.substring(0,200)));
  });

  console.log('\n--- HORIZONTAL OVERFLOW ---');
  auditResults.filter(r => r.overflowData?.hasOverflow).forEach(r => {
    console.log((r.pageLabel||r.type) + ' @ ' + (r.viewportName||'?') + ': scrollW=' + r.overflowData.scrollWidth + ' clientW=' + r.overflowData.clientWidth + ' delta=' + (r.overflowData.scrollWidth-r.overflowData.clientWidth));
  });

  console.log('\n--- BROKEN IMAGES ---');
  auditResults.filter(r => r.brokenImages?.length>0).forEach(r => {
    console.log((r.pageLabel||r.type) + ' @ ' + (r.viewportName||'?') + ': ' + r.brokenImages.length + ' broken');
    r.brokenImages.slice(0,5).forEach(img => { const s=typeof img==='string'?img:img.src; console.log('  ' + (s||'?').substring(0,100)); });
  });

  console.log('\n--- HOMEPAGE SECTIONS ---');
  const hs = auditResults.find(r => r.type==='homepage_sections');
  if(hs) {
    console.log('Hero img found: ' + hs.heroImgStatus?.found + ', loaded: ' + (hs.heroImgStatus?.naturalWidth>0) + ', src: ' + (hs.heroImgStatus?.src||'').substring(0,80));
    console.log('Category imgs: ' + hs.categoryImgs?.length + ', loaded: ' + hs.categoryImgs?.filter(i=>i.naturalWidth>0).length);
    console.log('All section imgs: ' + hs.allImgData?.total + ', loaded: ' + hs.allImgData?.loaded + ', broken: ' + hs.allImgData?.broken?.length);
  }
  const hm = auditResults.find(r => r.type==='homepage_mobile');
  if(hm) {
    console.log('Mobile overflow: ' + hm.overflowData?.hasOverflow + ' (scrollW=' + hm.overflowData?.scrollWidth + ', clientW=' + hm.overflowData?.clientWidth + ')');
    console.log('Hero text overflows: ' + hm.heroTextData?.overflowsViewport);
  }

  console.log('\n--- CART DRAWER ---');
  auditResults.filter(r => r.type==='cart_drawer').forEach(r => {
    console.log(r.viewportName + ': opened=' + r.cartOpened + ', errors=' + (r.consoleErrors?.length||0) + ', overflow=' + r.overflowData?.hasOverflow);
  });

  console.log('\n--- PDP ---');
  auditResults.filter(r => r.type==='pdp').forEach(r => {
    console.log(r.viewportName + ': url=' + r.pdpUrl + ', broken=' + (r.brokenImages?.length||0) + ', overflow=' + r.overflowData?.hasOverflow + ', errors=' + (r.consoleErrors?.length||0));
  });

  console.log('\n--- SCREENSHOTS ---');
  const files = fs.readdirSync(SCREENSHOT_DIR).filter(f => f.endsWith('.png'));
  console.log('Total: ' + files.length);
  files.forEach(f => console.log('  ' + f));
  console.log('\nRaw log: ' + AUDIT_LOG_PATH);
})();
