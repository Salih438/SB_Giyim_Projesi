import { randomUUID } from 'node:crypto';
import { PrismaClient } from '@prisma/client';
import { createClient } from '@supabase/supabase-js';
import { expect, test as base, type Locator, type Page } from '@playwright/test';
import { DemoCheckoutService } from '../../src/lib/services/payment/demo-checkout.service';
import { SimulatedPaymentProvider } from '../../src/lib/services/payment/SimulatedPaymentProvider';
import { PrismaTransactionManager } from '../../src/lib/repositories/prisma/transaction.prisma.manager';

const address = 'Sentetik test teslimat adresi';
const viewport = { width: 375, height: 850 };
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jXxkAAAAASUVORK5CYII=', 'base64');
const exact = (page: Page, role: 'button' | 'heading' | 'link', name: string) => page.getByRole(role, { name, exact: true });

function hydrationErrors(page: Page) {
  const messages: string[] = [];
  page.on('console', (message) => {
    if (/hydration|\bhydrated\b|did not match server-rendered/i.test(message.text())) {
      messages.push(`${new URL(page.url()).pathname}\n${message.text()}`);
    }
  });
  return messages;
}

async function contrastRatio(text: Locator) {
  return text.evaluate((element) => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1;
    const sample = canvas.getContext('2d')!;
    function color(value: string) {
      sample.clearRect(0, 0, 1, 1);
      sample.fillStyle = value;
      sample.fillRect(0, 0, 1, 1);
      return [...sample.getImageData(0, 0, 1, 1).data];
    }
    const luminance = (rgb: number[]) => rgb.slice(0, 3).reduce((result, channel, index) => {
      const value = channel / 255;
      const linear = value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
      return result + linear * [0.2126, 0.7152, 0.0722][index]!;
    }, 0);
    let background = [255, 255, 255, 255];
    for (let ancestor: Element | null = element; ancestor; ancestor = ancestor.parentElement) {
      const pixel = color(getComputedStyle(ancestor).backgroundColor);
      if (pixel[3] === 255) { background = pixel; break; }
    }
    const lightness = [luminance(color(getComputedStyle(element).color)), luminance(background)];
    return (Math.max(...lightness) + 0.05) / (Math.min(...lightness) + 0.05);
  });
}

function localUrl(key: 'DATABASE_URL' | 'DIRECT_URL' | 'NEXT_PUBLIC_SUPABASE_URL', port: string, protocols: string[]) {
  const value = process.env[key];
  if (!value) throw new Error(`Missing ${key} for local browser tests`);
  const url = new URL(value);
  if (!['127.0.0.1', 'localhost'].includes(url.hostname) || url.port !== port || !protocols.includes(url.protocol)) {
    throw new Error(`Local-only browser tests refused ${key}`);
  }
  return url;
}

async function connectLocal() {
  const localApi = localUrl('NEXT_PUBLIC_SUPABASE_URL', '54321', ['http:']);
  const database = localUrl('DATABASE_URL', '54322', ['postgres:', 'postgresql:']);
  const directUrl = localUrl('DIRECT_URL', '54322', ['postgres:', 'postgresql:']);
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const adminKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!anonKey || !adminKey) throw new Error('Missing local Supabase test keys');
  const health = await fetch(new URL('/auth/v1/health', localApi), { headers: { apikey: anonKey } });
  expect(health.ok, 'Local Auth health').toBe(true);
  const db = new PrismaClient({ datasourceUrl: database.href });
  const direct = new PrismaClient({ datasourceUrl: directUrl.href });
  const [role] = await db.$queryRaw<{ restricted: boolean }[]>`
    SELECT pg_has_role(current_user, 'sb_giyim_runtime', 'MEMBER') AND NOT rolbypassrls AND NOT rolsuper AS restricted
    FROM pg_roles WHERE rolname = current_user
  `;
  expect(role?.restricted, 'Application role must be restricted').toBe(true);
  return { db, direct, auth: createClient(localApi.origin, adminKey, { auth: { persistSession: false } }) };
}

type Account = { id: string; email: string; password: string };
type Fixture = Awaited<ReturnType<typeof connectLocal>> & {
  productId: string; variantId: string; productName: string; code: string; fileName: string;
  customer: Account; admin: Account; guestSessions: Set<string>;
};

const test = base.extend<{ shop: Fixture }>({
  shop: async ({}, use) => {
    const clients = await connectLocal();
    const { auth, db, direct } = clients;
    const tag = randomUUID();
    const productId = `frontend-test-${tag}`;
    const variantId = `${productId}-m`;
    const productName = `Yerel test ürünü ${tag.slice(0, 8)}`;
    const code = `UI-${tag.slice(0, 8).toUpperCase()}`;
    const fileName = `${productId}.png`;
    const guestSessions = new Set<string>();
    const users: string[] = [];

    async function account(role: 'CUSTOMER' | 'ADMIN'): Promise<Account> {
      const email = `ui-${role.toLowerCase()}-${tag}@example.com`;
      const password = `Test-${randomUUID()}`;
      const { data, error } = await auth.auth.admin.createUser({ email, password, email_confirm: true });
      if (error || !data.user) throw new Error('Local Auth fixture could not be created');
      users.push(data.user.id);
      if (role === 'ADMIN') await direct.profile.update({ where: { id: data.user.id }, data: { role } });
      return { id: data.user.id, email, password };
    }

    try {
      const seed = await db.product.findUniqueOrThrow({ where: { id: 'seed-kusakli-trenckot' } });
      await db.product.create({ data: {
        id: productId, name: productName, categoryId: seed.categoryId, basePrice: 26000,
        description: 'Frontend test ürünü',
        images: { create: { url: '/images/product-placeholder.svg', altText: 'Test görseli', isPrimary: true } },
        variants: { create: ['M', 'S'].map((size) => ({
          id: size === 'M' ? variantId : `${productId}-s`, sku: `${productId}-${size}`, size,
          color: 'Lacivert|#253551', inventory: { create: { quantity: 15 } },
        })) },
      } });
      await db.coupon.create({ data: { code, discountType: 'PERCENTAGE', discountValue: 10, usageLimit: 1 } });
      const [customer, admin] = await Promise.all([account('CUSTOMER'), account('ADMIN')]);
      await db.address.create({ data: {
        userId: customer.id, title: 'Test adresi', fullName: 'Test Alıcı', phone: '0000000000',
        city: 'İstanbul', district: 'Kadıköy', fullAddress: 'Varsayılan test teslimat adresi', postalCode: '34000', isDefault: true,
      } });
      await use({ ...clients, productId, variantId, productName, code, fileName, customer, admin, guestSessions });
    } finally {
      try {
        await db.$transaction([
          db.order.deleteMany({ where: { userId: { in: users } } }),
          db.cart.deleteMany({ where: { OR: [{ userId: { in: users } }, { sessionId: { in: [...guestSessions] } }] } }),
          db.coupon.deleteMany({ where: { code } }),
          db.product.deleteMany({ where: { id: productId } }),
        ]);
        for (const id of users) {
          const { error } = await auth.auth.admin.deleteUser(id);
          if (error) throw new Error('Local Auth fixture cleanup failed');
        }
        const bucket = auth.storage.from('product-images');
        const uploads = await direct.$queryRaw<{ name: string }[]>`
          SELECT name FROM storage.objects
          WHERE bucket_id = 'product-images' AND name LIKE 'products/%'
            AND right(name, length(${fileName})) = ${fileName}
        `;
        const paths = uploads.map(({ name }) => name);
        if (paths.length) {
          const { error } = await bucket.remove(paths);
          if (error) throw new Error('Local image cleanup failed');
        }
      } finally {
        await Promise.all([db.$disconnect(), direct.$disconnect()]);
      }
    }
  },
});

async function login(page: Page, account: Account, admin = false) {
  await page.goto(admin ? '/admin/login' : '/login?redirect=%2Fcheckout');
  await page.locator('input[name=email]').fill(account.email);
  await page.locator('input[name=password]').fill(account.password);
  await exact(page, 'button', 'Giriş Yap').click();
  await expect(page).toHaveURL(admin ? /\/admin$/ : /\/checkout$/);
}

async function addToCart(page: Page, productId: string, size = 'M') {
  await page.goto(`/products/${productId}`);
  await exact(page, 'button', size).first().click();
  await exact(page, 'button', 'Sepete Ekle').first().click();
  await expect(page.getByRole('dialog', { name: 'Alışveriş Sepeti' })).toBeVisible();
}

async function rememberGuest(page: Page, shop: Fixture) {
  const session = (await page.context().cookies()).find((cookie) => cookie.name === 'sb_cart_session');
  expect(session).toBeDefined();
  shop.guestSessions.add(session!.value);
  return session!.value;
}

async function submitCheckout(page: Page) {
  const submit = exact(page, 'button', 'Demo ödemeye geç');
  await expect(submit).toBeDisabled();
  await page.locator('#acceptAgreements').check();
  await submit.click();
  await expect(page).toHaveURL(/\/checkout\/simulate\?orderId=/);
  await expect(exact(page, 'heading', 'Ödeme bekleniyor')).toBeVisible();
  expect(await page.locator('main input').count()).toBe(0);
  return new URL(page.url()).searchParams.get('orderId')!;
}

async function assertDialogFocus(page: Page, trigger: Locator, dialog: Locator) {
  await trigger.click();
  await expect(dialog).toBeVisible();
  for (const key of ['Tab', 'Shift+Tab', 'Shift+Tab', 'Tab', 'Tab']) {
    await expect.poll(() => dialog.evaluate((element) => element.contains(document.activeElement))).toBe(true);
    await page.keyboard.press(key);
  }
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
}

test('cart drawer persists 1→2→1→0, recovers failed mutations and merges on login', async ({ page, shop }) => {
  await page.setViewportSize(viewport);
  await addToCart(page, shop.productId);
  const sessionId = await rememberGuest(page, shop);
  const quantity = async () => (await shop.db.cart.findUniqueOrThrow({ where: { sessionId }, include: { items: true } })).items[0]?.quantity ?? 0;
  const drawer = page.getByRole('dialog', { name: 'Alışveriş Sepeti' });
  await expect(drawer.getByText('Lacivert / M', { exact: true })).toBeVisible();
  await expect(drawer.getByText('#253551', { exact: false })).toHaveCount(0);
  const plus = drawer.getByRole('button', { name: 'Miktarı Artır' });
  const minus = drawer.getByRole('button', { name: 'Miktarı Azalt' });
  await expect.poll(quantity).toBe(1);
  await plus.click();
  await expect.poll(quantity).toBe(2);
  await minus.click();
  await expect.poll(quantity).toBe(1);
  await shop.db.inventory.update({ where: { variantId: shop.variantId }, data: { quantity: 1 } });
  await plus.click();
  await expect(drawer.getByRole('alert')).toContainText(/stok/i);
  await expect.poll(quantity).toBe(1);
  await drawer.getByRole('button', { name: 'Ürünü Sepetten Çıkar' }).click();
  await expect.poll(quantity).toBe(0);
  await expect(drawer.getByText(shop.productName)).toHaveCount(0);
  await shop.db.inventory.update({ where: { variantId: shop.variantId }, data: { quantity: 15 } });
  await addToCart(page, shop.productId);
  await login(page, shop.customer);
  await expect(page.getByText(shop.productName, { exact: true }).first()).toBeVisible();
  const merged = await shop.db.cart.findUniqueOrThrow({ where: { userId: shop.customer.id }, include: { items: true } });
  expect(merged.items[0]?.quantity).toBe(1);
});

async function compareResult(payment: Page, admin: Page, id: string, label: string) {
  await expect(exact(payment, 'heading', label)).toBeVisible();
  await payment.reload();
  await expect(exact(payment, 'heading', label)).toBeVisible();
  const history = await payment.context().newPage();
  try {
    await history.goto('/account/orders');
    const card = history.getByText(id, { exact: true }).locator('xpath=../../..');
    await expect(card.getByText(`Demo · ${label}`, { exact: true })).toBeVisible();
    await card.getByRole('button', { name: 'Sipariş Detayı & Fatura' }).click();
    await admin.goto('/admin/orders');
    const row = admin.getByRole('row').filter({ hasText: id });
    await expect(row.getByText(`Demo · ${label}`, { exact: true })).toBeVisible();
    await row.getByRole('button', { name: 'İncele & Yazdır' }).click();
    for (const detail of [history.getByRole('dialog'), admin.getByRole('dialog')]) {
      await expect(detail.getByText(`Demo · ${label}`, { exact: true })).toBeVisible();
      await expect(detail.getByText('Ekspres · ₺59,90', { exact: true })).toBeVisible();
      await expect(detail.getByText(/₺26,00/)).toBeVisible();
      await expect(detail.getByText('₺293,90', { exact: true })).toBeVisible();
      await expect(detail.getByText(/Tahsil Edildi|Stripe/)).toHaveCount(0);
    }
    await admin.keyboard.press('Escape');
    await expect(row.getByRole('button', { name: 'İncele & Yazdır' })).toBeFocused();
  } finally {
    await history.close();
  }
}

test('saved payment details, server expiry and checkout retry stay consistent with the cart', async ({ page, browser, shop }, testInfo) => {
  test.setTimeout(150_000);
  const hydration = hydrationErrors(page);
  await page.setViewportSize(viewport);
  const admin = await browser.newPage({ viewport, baseURL: 'http://localhost:3000' });
  try {
    await Promise.all([login(admin, shop.admin, true), addToCart(page, shop.productId)]);
    await rememberGuest(page, shop);
    await login(page, shop.customer);
    const submit = exact(page, 'button', 'Demo ödemeye geç');
    const requiredPages = [
      ['on-bilgilendirme-formu', 'Demo Ön Bilgilendirme Formu'],
      ['mesafeli-satis-sozlesmesi', 'Demo Mesafeli Satış Koşulları'],
    ] as const;
    for (const [slug, title] of requiredPages) {
      const link = page.locator(`main a[href="/pages/${slug}"]`);
      const [document] = await Promise.all([page.waitForEvent('popup'), link.click()]);
      await expect(exact(document, 'heading', title)).toBeVisible();
      await expect(document.locator('main')).toContainText(/demo/i);
      await document.close();
    }
    await page.locator('input[value=custom]').check();
    for (const [id, value] of Object.entries({
      fullName: 'Test Alıcı', phone: '0000000000', city: 'İstanbul', district: 'Kadıköy', postalCode: '34000', addressLine: address,
    })) await page.locator(`#${id}`).fill(value);
    await page.locator('input[value=express]').check();
    const coupon = page.getByRole('textbox', { name: 'İndirim kodu / kupon' });
    await coupon.fill('GECERSIZ-DEMO-KUPON');
    await exact(page, 'button', 'Uygula').click();
    await expect(coupon).toHaveAttribute('aria-invalid', 'true');
    await expect(page.locator('main').getByRole('alert')).toContainText(/kupon/i);
    await expect(coupon).toHaveAttribute('aria-describedby', 'checkout-coupon-error');
    await coupon.fill(shop.code);
    await exact(page, 'button', 'Uygula').click();
    await expect(page.getByText(`✓ ${shop.code}`, { exact: true })).toBeVisible();

    const declined = await submitCheckout(page);
    await exact(page, 'button', 'Ödemeyi reddet').click();
    await compareResult(page, admin, declined, 'Ödeme reddedildi');
    await exact(page, 'link', 'Yeniden dene').click();
    await expect(page.locator('#addressLine')).toHaveValue(address);
    await expect(page.locator('input[value=express]')).toBeChecked();
    await expect(page.getByText(`✓ ${shop.code}`, { exact: true })).toBeVisible();
    await expect(submit).toBeDisabled();

    const expired = await submitCheckout(page);
    await exact(page, 'button', 'Ödemeyi yarıda bırak').click();
    await expect(page.getByText(/Sipariş beklemede/)).toBeVisible();
    await shop.db.payment.update({ where: { orderId: expired }, data: { expiresAt: new Date(0) } });
    const payments = new DemoCheckoutService(new PrismaTransactionManager(shop.db), new SimulatedPaymentProvider());
    expect(await payments.expire(expired)).toBe(true);
    await compareResult(page, admin, expired, 'Ödeme süresi doldu');
    await exact(page, 'link', 'Yeniden dene').click();
    await expect(page.getByText(`✓ ${shop.code}`, { exact: true })).toBeVisible();

    const paid = await submitCheckout(page);
    await expect(exact(page, 'button', 'Sepeti Aç')).toContainText('1');
    const otherTab = await page.context().newPage();
    try {
      await addToCart(otherTab, shop.productId, 'S');
    } finally {
      await otherTab.close();
    }
    await exact(page, 'button', 'Başarılı ödeme').click();
    await expect(exact(page, 'heading', 'Ödeme başarılı')).toBeVisible();
    await exact(page, 'button', 'Sepeti Aç').click();
    const drawer = page.getByRole('dialog', { name: 'Alışveriş Sepeti' });
    await expect(drawer.getByText('Lacivert / M', { exact: true })).toHaveCount(0);
    await expect(drawer.getByText('Lacivert / S', { exact: true })).toBeVisible();
    await page.keyboard.press('Escape');
    await compareResult(page, admin, paid, 'Ödeme başarılı');
    admin.once('dialog', async (confirm) => {
      expect(confirm.message()).toMatch(/demo iadesi/);
      await confirm.accept();
    });
    await admin.getByRole('row').filter({ hasText: paid }).getByRole('button', { name: 'Demo İadesi' }).click();
    await expect(admin.getByRole('row').filter({ hasText: paid })).toContainText('Ödeme iade edildi');
    await page.reload();
    await compareResult(page, admin, paid, 'Ödeme iade edildi');
    await page.screenshot({ path: testInfo.outputPath('demo-refund-375.png'), animations: 'disabled' });

    await page.goto('/checkout');
    await submitCheckout(page);
    await exact(page, 'button', 'Başarılı ödeme').click();
    await expect(exact(page, 'heading', 'Ödeme başarılı')).toBeVisible();
    await expect(exact(page, 'button', 'Sepeti Aç')).toHaveText('');
    await exact(page, 'button', 'Sepeti Aç').click();
    await expect(page.getByRole('dialog', { name: 'Alışveriş Sepeti' }).getByText(shop.productName)).toHaveCount(0);
    expect(hydration).toEqual([]);
  } finally {
    await admin.context().close();
  }
});

test('mobile filter submits both ways and dialogs restore focus', async ({ page }) => {
  const hydration = hydrationErrors(page);
  await page.setViewportSize({ width: 320, height: 850 });
  for (const method of ['button', 'enter']) {
    await page.goto('/products');
    await page.getByRole('button', { name: /Filtrele/ }).first().click();
    const filters = page.getByRole('dialog', { name: 'Filtrele & Sırala' });
    const price = filters.getByRole('spinbutton', { name: 'Maksimum fiyat' });
    await price.fill('1');
    if (method === 'enter') await price.press('Enter');
    else await filters.getByRole('button', { name: 'Uygula', exact: true }).click();
    await expect(page).toHaveURL(/maxPrice=1/);
    await expect(exact(page, 'heading', 'Aradığınız kriterlere uygun ürün bulunamadı')).toBeVisible();
  }
  await assertDialogFocus(page, exact(page, 'button', 'Menüyü Aç'), page.getByRole('dialog', { name: 'Mağaza menüsü' }));
  await page.goto('/products/seed-kusakli-trenckot');
  await assertDialogFocus(page, exact(page, 'button', 'Tam Ekran Büyüt'), page.getByRole('dialog', { name: 'Ürün Görseli Önizleme' }));
  await assertDialogFocus(page, page.getByRole('button', { name: /Beden Rehberi/i }), page.getByRole('dialog', { name: /Beden Tablosu/ }));
  await page.setViewportSize({ width: 1440, height: 850 });
  const search = exact(page, 'button', 'Arama Yap');
  await search.click();
  await expect(page.getByRole('textbox', { name: 'Ürün veya kategori ara' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(search).toBeFocused();
  expect(hydration).toEqual([]);
  await page.setViewportSize({ width: 320, height: 850 });
  await page.goto('/admin/login');
  const note = page.getByText(/Bu alan yalnızca yetkili yöneticiler içindir/);
  await expect(note).toBeVisible();
  expect(await contrastRatio(note)).toBeGreaterThanOrEqual(4.5);
});

test('cookie policy opens, preference controls are named and the banner stays behind the cart', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 850 });
  await page.goto('/');
  const close = page.getByRole('button', { name: 'Çerez bildirimini kapat' });
  const rectangle = await close.boundingBox();
  expect(rectangle?.width).toBeGreaterThanOrEqual(24);
  expect(rectangle?.height).toBeGreaterThanOrEqual(24);
  await exact(page, 'button', 'Ayarlar').click();
  for (const name of ['Zorunlu çerezler', 'Analitik çerezler', 'Pazarlama ve reklam çerezleri']) {
    await expect(page.getByRole('checkbox', { name, exact: true })).toBeVisible();
  }
  await exact(page, 'button', 'Sepeti Aç').click();
  await expect(close).toBeHidden();
  await page.keyboard.press('Escape');
  await page.getByRole('link', { name: 'Gizlilik ve Çerez Politikamızı' }).click();
  await expect(exact(page, 'heading', 'Gizlilik ve Çerez Politikası')).toBeVisible();
  await expect(page.locator('main')).toContainText(/misafir sepeti/);
  await page.goto('/pages/frontend-test-missing');
  await expect(exact(page, 'heading', 'Aradığınız Parça Bulunamadı')).toBeVisible();
});

test('authenticated pages fit 320px and admin uploads and previews a local PNG', async ({ page, browser, shop }) => {
  test.setTimeout(120_000);
  const mobile = await browser.newPage({ isMobile: true, hasTouch: true, viewport: { width: 320, height: 850 }, baseURL: 'http://localhost:3000' });
  try {
    await Promise.all([login(page, shop.admin, true), addToCart(mobile, shop.productId)]);
    await rememberGuest(mobile, shop);
    await login(mobile, shop.customer);
    const id = await submitCheckout(mobile);
    for (const route of ['/account', '/account/addresses', '/account/orders', '/cart', '/checkout', `/checkout/simulate?orderId=${id}`]) {
      await mobile.goto(route);
      await expect.poll(() => mobile.evaluate(() => document.documentElement.scrollWidth), { message: route }).toBe(320);
      const menu = await exact(mobile, 'button', 'Menüyü Aç').boundingBox();
      expect((menu?.x ?? 320) + (menu?.width ?? 1), route).toBeLessThanOrEqual(320);
    }
    await page.goto('/admin/orders');
    for (const width of [320, 375, 768, 1440]) {
      await page.setViewportSize({ width, height: 850 });
      const row = page.getByRole('row').filter({ hasText: id });
      await expect(row.getByText(id, { exact: true })).toBeInViewport();
      await expect(row.getByText(/Ödeme bekleniyor/)).toBeInViewport();
      await expect(row.getByText('₺299,90', { exact: true })).toBeInViewport();
      await expect(row.getByRole('button', { name: 'İncele & Yazdır' })).toBeInViewport();
    }
    await page.goto(`/admin/products/${shop.productId}/edit`);
    const upload = page.getByLabel('Ürün görsellerini yükle');
    await expect(upload).toBeEnabled();
    await upload.setInputFiles({ name: shop.fileName, mimeType: 'image/png', buffer: png });
    const preview = page.locator(`img[src*="${shop.fileName}"]`);
    await expect(preview).toBeVisible();
    await expect.poll(() => preview.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
  } finally {
    await mobile.context().close();
  }
});
