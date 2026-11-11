import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';

const BASE_URL = 'https://eliteserver.tail46b86c.ts.net';
const SCREENSHOT_DIR = path.resolve(process.cwd(), 'tests/screenshots/qa');

async function testEquipment() {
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

  console.log('--- Logging in as Admin for Equipment Suite ---');
  await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle' });
  await page.fill('input[type="email"]', 'admin@demo.com');
  await page.fill('input[type="password"]', 'Admin@1234');
  await page.click('button[type="submit"]');
  await page.waitForTimeout(2000);

  // 1. Assets (/assets)
  console.log('--- Testing /assets ---');
  await page.goto(`${BASE_URL}/assets`, { waitUntil: 'networkidle' });
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'assets_01_listing.png') });

  // Search
  const searchAsset = page.locator('input[placeholder*="search" i]').first();
  if (await searchAsset.isVisible()) {
    await searchAsset.fill('Pump');
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'assets_02_search.png') });
    await searchAsset.fill('');
  }

  // Create Asset
  const createAssetBtn = page.locator('button:has-text("Add Asset"), button:has-text("New Asset"), button:has-text("Create Asset")').first();
  if (await createAssetBtn.isVisible()) {
    await createAssetBtn.click();
    await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'assets_03_create_modal.png') });

    // Empty validation
    const submitAssetBtn = page.locator('div[role="dialog"] button:has-text("Create"), div[role="dialog"] button:has-text("Save")').last();
    if (await submitAssetBtn.isVisible()) {
      await submitAssetBtn.click();
      await page.waitForTimeout(400);
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'assets_04_validation.png') });
    }

    // Fill Asset fields
    const assetNameInput = page.locator('div[role="dialog"] input[name="name"], div[role="dialog"] input[placeholder*="name" i]').first();
    if (await assetNameInput.isVisible()) {
      await assetNameInput.fill('QA-TEST-ASSET: Slurry Feed Pump P-202');
    }
    const modelInput = page.locator('div[role="dialog"] input[name="model"], div[role="dialog"] input[placeholder*="model" i]').first();
    if (await modelInput.isVisible()) {
      await modelInput.fill('Warman 6/4 D-AH');
    }
    const serialInput = page.locator('div[role="dialog"] input[name="serialNumber"], div[role="dialog"] input[placeholder*="serial" i]').first();
    if (await serialInput.isVisible()) {
      await serialInput.fill('SN-2026-WM882');
    }
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'assets_05_filled.png') });

    if (await submitAssetBtn.isVisible()) {
      await submitAssetBtn.click();
      await page.waitForTimeout(1500);
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'assets_06_created.png') });
    }
  }

  // View first asset details
  const firstAssetRow = page.locator('table tbody tr').first();
  if (await firstAssetRow.isVisible()) {
    const link = firstAssetRow.locator('a').first();
    if (await link.isVisible()) {
      await link.click();
    } else {
      await firstAssetRow.click();
    }
    await page.waitForTimeout(1000);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'assets_07_details.png') });
  }

  // 2. Locations (/locations)
  console.log('--- Testing /locations ---');
  await page.goto(`${BASE_URL}/locations`, { waitUntil: 'networkidle' });
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'loc_01_listing.png') });

  const createLocBtn = page.locator('button:has-text("Add Location"), button:has-text("New Location"), button:has-text("Create Location")').first();
  if (await createLocBtn.isVisible()) {
    await createLocBtn.click();
    await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'loc_02_create_modal.png') });

    const locNameInput = page.locator('div[role="dialog"] input[name="name"], div[role="dialog"] input[placeholder*="name" i]').first();
    if (await locNameInput.isVisible()) {
      await locNameInput.fill('QA-TEST-LOC: Building C - Slurry Processing Bay');
    }
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'loc_03_filled.png') });

    const submitLocBtn = page.locator('div[role="dialog"] button:has-text("Create"), div[role="dialog"] button:has-text("Save")').last();
    if (await submitLocBtn.isVisible()) {
      await submitLocBtn.click();
      await page.waitForTimeout(1500);
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'loc_04_created.png') });
    }
  }

  // 3. Meters (/meters)
  console.log('--- Testing /meters ---');
  await page.goto(`${BASE_URL}/meters`, { waitUntil: 'networkidle' });
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'meters_01_listing.png') });

  const createMtrBtn = page.locator('button:has-text("Add Meter"), button:has-text("New Meter"), button:has-text("Create Meter")').first();
  if (await createMtrBtn.isVisible()) {
    await createMtrBtn.click();
    await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'meters_02_create_modal.png') });

    const mtrNameInput = page.locator('div[role="dialog"] input[name="name"], div[role="dialog"] input[placeholder*="name" i]').first();
    if (await mtrNameInput.isVisible()) {
      await mtrNameInput.fill('QA-TEST-MTR: Pump P-101 Running Hours');
    }
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'meters_03_filled.png') });

    const cancelMtrBtn = page.locator('div[role="dialog"] button:has-text("Cancel"), div[role="dialog"] button[aria-label="Close"]').first();
    if (await cancelMtrBtn.isVisible()) await cancelMtrBtn.click();
  }

  // 4. Asset Collections (/asset-collections)
  console.log('--- Testing /asset-collections ---');
  await page.goto(`${BASE_URL}/asset-collections`, { waitUntil: 'networkidle' });
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'collections_01_listing.png') });

  const createColBtn = page.locator('button:has-text("Add Collection"), button:has-text("New Collection"), button:has-text("Create")').first();
  if (await createColBtn.isVisible()) {
    await createColBtn.click();
    await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'collections_02_modal.png') });

    const colNameInput = page.locator('div[role="dialog"] input[name="name"], div[role="dialog"] input[placeholder*="name" i]').first();
    if (await colNameInput.isVisible()) {
      await colNameInput.fill('QA-TEST-COL: Critical Production Line 1 Equipment');
    }
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'collections_03_filled.png') });

    const cancelColBtn = page.locator('div[role="dialog"] button:has-text("Cancel"), div[role="dialog"] button[aria-label="Close"]').first();
    if (await cancelColBtn.isVisible()) await cancelColBtn.click();
  }

  console.log('Equipment Suite finished.');
  console.log('Equipment Network Errors:', networkErrors);
  console.log('Equipment Console Errors:', logs.filter(l => l.includes('error') || l.includes('ERROR')));

  await browser.close();
}

testEquipment().catch(err => {
  console.error('Fatal in testEquipment:', err);
  process.exit(1);
});

