import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';

const BASE_URL = 'https://eliteserver.tail46b86c.ts.net';
const SCREENSHOT_DIR = path.resolve(process.cwd(), 'tests/screenshots/qa');

async function testSupply() {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    ignoreHTTPSErrors: true
  });
  const page = await context.newPage();

  const logs = [];
  const networkErrors = [];
  page.on('console', msg => logs.push(`[${msg.type()}] ${msg.text()}`));
  page.on('pageerror', err => logs.push(`[PAGE ERROR] ${err.message}`));
  page.on('response', resp => {
    if (resp.status() >= 400 && !resp.url().includes('/favicon')) {
      networkErrors.push(`${resp.status()} ${resp.request().method()} ${resp.url()}`);
    }
  });

  console.log('--- Logging in as Admin for Supply Suite ---');
  await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle' });
  await page.fill('input[type="email"]', 'admin@demo.com');
  await page.fill('input[type="password"]', 'Admin@1234');
  await page.click('button[type="submit"]');
  await page.waitForTimeout(2000);

  // 1. Parts (/parts)
  console.log('--- Testing /parts ---');
  await page.goto(`${BASE_URL}/parts`, { waitUntil: 'networkidle' });
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'parts_01_listing.png') });

  const createPartBtn = page.locator('button:has-text("Add Part"), button:has-text("New Part"), button:has-text("Create Part")').first();
  if (await createPartBtn.isVisible()) {
    await createPartBtn.click();
    await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'parts_02_create_modal.png') });

    // Empty validation
    const submitPartBtn = page.locator('div[role="dialog"] button:has-text("Create"), div[role="dialog"] button:has-text("Save")').last();
    if (await submitPartBtn.isVisible()) {
      await submitPartBtn.click();
      await page.waitForTimeout(400);
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'parts_03_validation.png') });
    }

    const partName = page.locator('div[role="dialog"] input[name="name"], div[role="dialog"] input[placeholder*="name" i]').first();
    if (await partName.isVisible()) {
      await partName.fill('QA-TEST-PART: SKF 6310-2RS Deep Groove Ball Bearing');
    }
    const partSku = page.locator('div[role="dialog"] input[name="sku"], div[role="dialog"] input[placeholder*="sku" i], div[role="dialog"] input[placeholder*="number" i]').first();
    if (await partSku.isVisible()) {
      await partSku.fill('SKF-6310-2RS-C3');
    }
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'parts_04_filled.png') });

    const cancelPartBtn = page.locator('div[role="dialog"] button:has-text("Cancel"), div[role="dialog"] button[aria-label="Close"]').first();
    if (await cancelPartBtn.isVisible()) await cancelPartBtn.click();
  }

  // 2. Vendors (/vendors)
  console.log('--- Testing /vendors ---');
  await page.goto(`${BASE_URL}/vendors`, { waitUntil: 'networkidle' });
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'vendors_01_listing.png') });

  const createVndBtn = page.locator('button:has-text("Add Vendor"), button:has-text("New Vendor"), button:has-text("Create Vendor")').first();
  if (await createVndBtn.isVisible()) {
    await createVndBtn.click();
    await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'vendors_02_modal.png') });

    const vndName = page.locator('div[role="dialog"] input[name="name"], div[role="dialog"] input[placeholder*="name" i]').first();
    if (await vndName.isVisible()) {
      await vndName.fill('QA-TEST-VND: Industrial Bearing & Supply Co');
    }
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'vendors_03_filled.png') });

    const cancelVndBtn = page.locator('div[role="dialog"] button:has-text("Cancel"), div[role="dialog"] button[aria-label="Close"]').first();
    if (await cancelVndBtn.isVisible()) await cancelVndBtn.click();
  }

  // 3. Purchase Orders (/purchase-orders)
  console.log('--- Testing /purchase-orders ---');
  await page.goto(`${BASE_URL}/purchase-orders`, { waitUntil: 'networkidle' });
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'po_01_listing.png') });

  const createPoBtn = page.locator('button:has-text("Create PO"), button:has-text("New Purchase Order"), button:has-text("Add Purchase Order")').first();
  if (await createPoBtn.isVisible()) {
    await createPoBtn.click();
    await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'po_02_modal.png') });
    const cancelPoBtn = page.locator('button:has-text("Cancel"), button[aria-label="Close"]').first();
    if (await cancelPoBtn.isVisible()) await cancelPoBtn.click();
  }

  // 4. Reporting (/reporting)
  console.log('--- Testing /reporting ---');
  await page.goto(`${BASE_URL}/reporting`, { waitUntil: 'networkidle' });
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'reporting_01_dashboard.png') });

  console.log('Supply & Insights Suite finished.');
  console.log('Supply Network Errors:', networkErrors);
  console.log('Supply Console Errors:', logs.filter(l => l.includes('error') || l.includes('ERROR')));

  await browser.close();
}

testSupply().catch(err => {
  console.error('Fatal in testSupply:', err);
  process.exit(1);
});

