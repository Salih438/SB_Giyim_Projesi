import { chromium } from 'playwright';
import path from 'path';
import { prismaAdmin } from '../src/lib/db';

const ARTIFACTS_DIR = path.resolve('C:\\Users\\Salih\\.gemini\\antigravity-ide\\brain\\21013e36-ebfc-4f37-b3e8-64e39a6e4e15');

async function main() {
  const latestOrder = await prismaAdmin.order.findFirst({
    orderBy: { createdAt: 'desc' },
  });

  const browser = await chromium.launch({
    channel: 'msedge',
    headless: true,
  });

  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
  });

  const page = await context.newPage();

  if (latestOrder) {
    console.log(`📸 1. Capturing Checkout Success Page (Order #${latestOrder.id})...`);
    await page.goto(`http://localhost:3000/checkout/success?orderId=${latestOrder.id}`, {
      waitUntil: 'networkidle',
    });
    await page.screenshot({
      path: path.join(ARTIFACTS_DIR, 'checkout_success.png'),
      fullPage: false,
    });

    console.log(`📸 2. Capturing Checkout Cancel Page (Order #${latestOrder.id})...`);
    await page.goto(`http://localhost:3000/checkout/cancel?orderId=${latestOrder.id}`, {
      waitUntil: 'networkidle',
    });
    await page.screenshot({
      path: path.join(ARTIFACTS_DIR, 'checkout_cancel.png'),
      fullPage: false,
    });
  }

  await browser.close();
  console.log('✅ All Checkout Screenshots Captured successfully!');
}

main().catch((err) => {
  console.error('Screenshot capture failed:', err);
  process.exit(1);
}).finally(async () => {
  await prismaAdmin.$disconnect();
});
