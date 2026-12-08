import { expect, test } from '@playwright/test';
import sharp from 'sharp';

test('storefront advertises the generated SB icon and handles malformed filters', async ({ page, request }) => {
  const response = await page.goto('/products?search=a&search=b&sortBy=bad&minPrice=99999999&page=999999');
  expect(response?.status()).toBe(200);
  await expect(page.getByRole('heading', { name: 'Tüm Koleksiyon' })).toBeVisible();
  await expect(page.getByRole('banner').locator('[data-sb-monogram]')).toBeVisible();
  const icon = await page.locator('link[rel="icon"]').getAttribute('href');
  expect(icon).toMatch(/^\/icon(?:\?|$)/);
  const iconResponse = await request.get(icon!);
  expect(iconResponse.ok()).toBe(true);
  expect(iconResponse.headers()['content-type']).toContain('image/png');
  const { data, info } = await sharp(await iconResponse.body()).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  expect(info).toMatchObject({ width: 48, height: 48, channels: 3 });
  const brightPixels = data.filter((value, index) => index % 3 === 0 && value > 180).length;
  expect(brightPixels).toBeGreaterThan(50);
  expect(brightPixels).toBeLessThan(1000);
  expect((await request.get('/favicon.ico')).status()).toBe(404);
});

test('home navigation reaches the product catalogue', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Koleksiyonu Keşfet' }).click();

  await expect(page).toHaveURL(/\/products$/);
  await expect(page.getByRole('heading', { name: 'Tüm Koleksiyon' })).toBeVisible();
});

test('mobile navigation opens and closes with Escape', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/products');
  await page.getByRole('button', { name: 'Menüyü Aç' }).click();

  const mobileNavigation = page.locator('#mobile-navigation');
  await expect(mobileNavigation).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(mobileNavigation).toBeHidden();
});

test('search dialog closes with Escape and restores focus', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/');
  const searchButton = page.getByRole('button', { name: 'Arama Yap' });
  await searchButton.click();

  const searchDialog = page.getByRole('dialog');
  await expect(searchDialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(searchDialog).toBeHidden();
  await expect(searchButton).toBeFocused();
});

test('product size selection updates the selected variant', async ({ page }) => {
  await page.goto('/products/seed-kusakli-trenckot');
  await page.getByRole('button', { name: 'M', exact: true }).click();

  await expect(page.getByText('Beden: M')).toBeVisible();
});

test('cart drawer can be opened and dismissed without submitting an order', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Sepeti Aç' }).click();

  const cartDialog = page.getByRole('dialog');
  await expect(cartDialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(cartDialog).toBeHidden();
});

test('invalid login email remains blocked by browser validation', async ({ page }) => {
  await page.goto('/login');
  const emailInput = page.getByRole('textbox', { name: 'E-posta Adresi', exact: true });
  await emailInput.fill('invalid-email');
  await page.getByRole('button', { name: 'Giriş Yap' }).click();

  await expect(emailInput).toHaveJSProperty('validity.valid', false);
  await expect(page).toHaveURL(/\/login$/);
});

test('catalog category navigation and sorting update the displayed route state', async ({ page }) => {
  await page.goto('/products');
  await page.locator('main').getByRole('link', { name: 'Erkek', exact: true }).first().click();
  await expect(page).toHaveURL(/\/category\/erkek$/);

  await page.goto('/products');
  await page.getByRole('combobox').first().selectOption('price-asc');
  await expect(page).toHaveURL(/sortBy=price-asc/);
});

test('search suggestions return matching catalogue items', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Arama Yap' }).click();

  const searchDialog = page.getByRole('dialog');
  await searchDialog.getByPlaceholder('Ürün veya kategori ara...').fill('trençkot');
  await expect(searchDialog.getByRole('link', { name: /Kuşaklı Trençkot/ })).toBeVisible({
    timeout: 10_000,
  });
});

test('mobile filter drawer opens and closes without changing catalogue data', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/products');
  await page.getByRole('button', { name: /Filtrele/ }).first().click();

  await expect(page.getByRole('heading', { name: /Filtrele & Sırala/ })).toBeVisible();
  await page.getByRole('button', { name: 'Filtre Kapat' }).click();
  await expect(page.getByRole('heading', { name: /Filtrele & Sırala/ })).toBeHidden();
});

test('empty cart displays the catalogue recovery link', async ({ page }) => {
  await page.goto('/cart');

  await expect(page.getByRole('heading', { name: 'Alışveriş Sepetiniz Boş' })).toBeVisible();
  await expect(page.getByRole('link', { name: /Koleksiyonu İncele/ })).toHaveAttribute(
    'href',
    '/products',
  );
});

test('storefront key screens do not overflow narrow mobile viewports', async ({ page }) => {
  const routes = ['/', '/products', '/products/seed-kusakli-trenckot', '/cart'];

  for (const width of [320, 360, 390]) {
    await page.setViewportSize({ width, height: 812 });

    for (const route of routes) {
      await page.goto(route);
      const documentWidth = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(documentWidth, `${route} at ${width}px`).toBeLessThanOrEqual(width);
    }
  }
});

test('app routes stay usable on mobile and desktop without server errors', async ({ page }) => {
  test.setTimeout(240_000);

  const routes = [
    '/',
    '/products',
    '/category/cocuk',
    '/category/erkek',
    '/category/kadin',
    '/products/seed-kusakli-trenckot',
    '/pages/hakkimizda',
    '/pages/iade-ve-degisim',
    '/cart',
    '/favorites',
    '/checkout',
    '/checkout/simulate',
    '/checkout/success',
    '/checkout/cancel',
    '/login',
    '/register',
    '/forgot-password',
    '/reset-password',
    '/verify-email',
    '/account',
    '/account/addresses',
    '/account/orders',
    '/account/privacy',
    '/account/profile',
    '/account/reset-password',
    '/admin/login',
    '/admin',
    '/admin/categories',
    '/admin/coupons',
    '/admin/inventory',
    '/admin/orders',
    '/admin/pages',
    '/admin/pages/new',
    '/admin/pages/test-id/edit',
    '/admin/products',
    '/admin/products/new',
    '/admin/products/test-id/edit',
    '/admin/reviews',
    '/admin/settings',
    '/not-a-real-route',
  ];

  for (const viewport of [
    { width: 360, height: 800 },
    { width: 1440, height: 900 },
  ]) {
    await page.setViewportSize(viewport);

    for (const route of routes) {
      const response = await page.goto(route, { waitUntil: 'domcontentloaded' });
      expect(response?.status() ?? 200, `${route} at ${viewport.width}px`).toBeLessThan(500);

      if (route.startsWith('/admin/') && route !== '/admin/login' || route === '/admin') {
        await expect(page).toHaveURL(/\/admin\/login(?:\?|$)/);
      } else if (
        route.startsWith('/account') ||
        ['/checkout', '/checkout/success', '/checkout/cancel'].includes(route)
      ) {
        await expect(page).toHaveURL(/\/login(?:\?|$)/);
      }
      await page.waitForTimeout(100);

      const documentWidth = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(documentWidth, `${route} overflows at ${viewport.width}px`).toBeLessThanOrEqual(
        viewport.width,
      );
    }
  }
});
