import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';

const BASE_URL = 'https://eliteserver.tail46b86c.ts.net';
const SCREENSHOT_DIR = path.resolve(process.cwd(), 'tests/screenshots/qa');

async function testCompleteEquipment() {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    ignoreHTTPSErrors: true
  });
  const page = await context.newPage();

  console.log('--- Logging in for Equipment & Core Features ---');
  await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle' });
  await page.fill('input[type="email"]', 'admin@demo.com');
  await page.fill('input[type="password"]', 'Admin@1234');
  await page.click('button[type="submit"]');
  await page.waitForTimeout(2000);

  // 1. Assets Creation with Required Asset Tag
  console.log('--- Creating Asset with Required Asset Tag ---');
  await page.goto(`${BASE_URL}/assets`, { waitUntil: 'networkidle' });

  const addAssetBtn = page.locator('button:has-text("Add asset"), button:has-text("New asset")').first();
  if (await addAssetBtn.isVisible()) {
    await addAssetBtn.click();
    await page.waitForTimeout(600);

    // Fill all fields including assetTag
    const nameInput = page.locator('div[role="dialog"] input[name="name"], div[role="dialog"] input#name').first();
    const tagInput = page.locator('div[role="dialog"] input[name="assetTag"], div[role="dialog"] input#asset-tag').first();
    const modelInput = page.locator('div[role="dialog"] input[name="model"], div[role="dialog"] input#model').first();
    const serialInput = page.locator('div[role="dialog"] input[name="serialNumber"], div[role="dialog"] input#serial-number').first();

    if (await nameInput.isVisible()) await nameInput.fill('QA-TEST: Warman 6/4 Slurry Pump');
    if (await tagInput.isVisible()) await tagInput.fill(`QA-AST-${Date.now().toString().slice(-4)}`);
    if (await modelInput.isVisible()) await modelInput.fill('6/4 D-AH Heavy Duty');
    if (await serialInput.isVisible()) await serialInput.fill('SN-WM-99018');

    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'assets_create_fully_valid.png') });

    const createBtn = page.locator('div[role="dialog"] button:has-text("Create"), div[role="dialog"] button:has-text("Save")').last();
    if (await createBtn.isVisible()) {
      await createBtn.click();
      await page.waitForTimeout(1500);
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'assets_created_success.png') });
    }
  }

  // 2. Locations
  console.log('--- Testing /locations ---');
  await page.goto(`${BASE_URL}/locations`, { waitUntil: 'networkidle' });
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'loc_01_listing.png') });

  const addLocBtn = page.locator('button:has-text("Add location"), button:has-text("New location")').first();
  if (await addLocBtn.isVisible()) {
    await addLocBtn.click();
    await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'loc_02_modal.png') });

    const locName = page.locator('div[role="dialog"] input[name="name"], div[role="dialog"] input#name').first();
    if (await locName.isVisible()) await locName.fill('QA-TEST-LOC: Slurry Processing Bay 4');

    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'loc_03_filled.png') });
    const cancelLoc = page.locator('div[role="dialog"] button:has-text("Cancel"), div[role="dialog"] button[aria-label="Close"]').first();
    if (await cancelLoc.isVisible()) await cancelLoc.click();
  }

  // 3. Meters
  console.log('--- Testing /meters ---');
  await page.goto(`${BASE_URL}/meters`, { waitUntil: 'networkidle' });
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'meters_01_listing.png') });

  const addMtrBtn = page.locator('button:has-text("Add meter"), button:has-text("New meter")').first();
  if (await addMtrBtn.isVisible()) {
    await addMtrBtn.click();
    await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'meters_02_modal.png') });

    const mtrName = page.locator('div[role="dialog"] input[name="name"], div[role="dialog"] input#name').first();
    if (await mtrName.isVisible()) await mtrName.fill('QA-TEST-MTR: Pump P-101 Running Hours');

    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'meters_03_filled.png') });
    const cancelMtr = page.locator('div[role="dialog"] button:has-text("Cancel"), div[role="dialog"] button[aria-label="Close"]').first();
    if (await cancelMtr.isVisible()) await cancelMtr.click();
  }

  // 4. Asset Collections
  console.log('--- Testing /asset-collections ---');
  await page.goto(`${BASE_URL}/asset-collections`, { waitUntil: 'networkidle' });
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'collections_01_listing.png') });

  const addColBtn = page.locator('button:has-text("Add collection"), button:has-text("New collection")').first();
  if (await addColBtn.isVisible()) {
    await addColBtn.click();
    await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'collections_02_modal.png') });

    const colName = page.locator('div[role="dialog"] input[name="name"], div[role="dialog"] input#name').first();
    if (await colName.isVisible()) await colName.fill('QA-TEST-COL: Critical Production Equipment');

    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'collections_03_filled.png') });
    const cancelCol = page.locator('div[role="dialog"] button:has-text("Cancel"), div[role="dialog"] button[aria-label="Close"]').first();
    if (await cancelCol.isVisible()) await cancelCol.click();
  }

  // 5. Work Order Templates
  console.log('--- Testing /work-orders/templates ---');
  await page.goto(`${BASE_URL}/work-orders/templates`, { waitUntil: 'networkidle' });
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'wo_templates_01.png') });

  const addTplBtn = page.locator('button:has-text("New template"), button:has-text("Create template"), button:has-text("Add template")').first();
  if (await addTplBtn.isVisible()) {
    await addTplBtn.click();
    await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'wo_templates_02_modal.png') });
    const cancelTpl = page.locator('button:has-text("Cancel"), button[aria-label="Close"]').first();
    if (await cancelTpl.isVisible()) await cancelTpl.click();
  }

  // 6. Messages
  console.log('--- Testing /messages ---');
  await page.goto(`${BASE_URL}/messages`, { waitUntil: 'networkidle' });
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'messages_01.png') });

  console.log('Complete Equipment & Core Features suite finished.');
  await browser.close();
}

testCompleteEquipment().catch(err => {
  console.error('Fatal in testCompleteEquipment:', err);
  process.exit(1);
});

