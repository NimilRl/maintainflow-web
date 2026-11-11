import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';

const BASE_URL = 'https://eliteserver.tail46b86c.ts.net';
const SCREENSHOT_DIR = path.resolve(process.cwd(), 'tests/screenshots/qa');

async function testWork() {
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

  console.log('--- Logging in as Admin for Work Suite ---');
  await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle' });
  await page.fill('input[type="email"]', 'admin@demo.com');
  await page.fill('input[type="password"]', 'Admin@1234');
  await page.click('button[type="submit"]');
  await page.waitForTimeout(2000);

  // 1. Work Orders Listing
  console.log('--- Testing /work-orders ---');
  await page.goto(`${BASE_URL}/work-orders`, { waitUntil: 'networkidle' });
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'wo_01_listing.png') });

  // Check search & filters
  const searchInput = page.locator('input[placeholder*="search" i], input[type="search"]').first();
  if (await searchInput.isVisible()) {
    await searchInput.fill('pump');
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'wo_02_search_filter.png') });
    await searchInput.fill('');
  }

  // Open Create Work Order
  const createWoBtn = page.locator('button:has-text("Create Work Order"), button:has-text("New Work Order"), button:has-text("Create")').first();
  if (await createWoBtn.isVisible()) {
    console.log('Clicking Create Work Order button...');
    await createWoBtn.click();
    await page.waitForTimeout(800);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'wo_03_create_form_empty.png') });

    // Test empty submit
    const submitWoBtn = page.locator('button:has-text("Create"), button:has-text("Save"), button[type="submit"]').last();
    if (await submitWoBtn.isVisible()) {
      await submitWoBtn.click();
      await page.waitForTimeout(500);
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'wo_04_create_form_validation.png') });
    }

    // Fill realistic industrial work order
    const titleInput = page.locator('input[name="title"], input[placeholder*="title" i], input[id*="title" i]').first();
    if (await titleInput.isVisible()) {
      await titleInput.fill('QA-TEST-WO: Centrifugal Pump P-101 Severe Vibration & Bearing Replacement');
    }

    const descInput = page.locator('textarea[name="description"], textarea[placeholder*="description" i], textarea[id*="description" i]').first();
    if (await descInput.isVisible()) {
      await descInput.fill('Vibration velocity exceeded 7.1 mm/s RMS on drive-end bearing housing. Check alignment, coupling, lubrication, and replace 6310-2RS bearing.');
    }

    // Priority selector if any
    const prioritySelect = page.locator('button:has-text("Priority"), [data-testid="priority-select"], select[name="priority"]').first();
    if (await prioritySelect.isVisible()) {
      await prioritySelect.click();
      await page.waitForTimeout(300);
      const highOption = page.locator('[role="option"]:has-text("High"), [role="option"]:has-text("HIGH")').first();
      if (await highOption.isVisible()) await highOption.click();
    }

    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'wo_05_create_form_filled.png') });

    // Submit work order
    console.log('Submitting Work Order...');
    if (await submitWoBtn.isVisible()) {
      await submitWoBtn.click();
      await page.waitForTimeout(1500);
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'wo_06_after_submission.png') });
    }
  }

  // View first Work Order details
  console.log('--- Inspecting Work Order Details ---');
  const firstWoRow = page.locator('table tbody tr, [data-testid="work-order-row"]').first();
  if (await firstWoRow.isVisible()) {
    const firstLink = firstWoRow.locator('a').first();
    if (await firstLink.isVisible()) {
      await firstLink.click();
    } else {
      await firstWoRow.click();
    }
    await page.waitForTimeout(1000);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'wo_07_details_page.png') });

    // Inspect status change actions
    const statusBtn = page.locator('button:has-text("Start"), button:has-text("In Progress"), button:has-text("Status"), button:has-text("Complete")').first();
    console.log('Status action button visible:', await statusBtn.isVisible().catch(() => false));
    if (await statusBtn.isVisible()) {
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'wo_08_details_status_action.png') });
    }

    // Check tabs: Tasks, Parts, Labor/Time, Activity/Comments
    const tabs = page.locator('[role="tab"], button[data-state]');
    const tabCount = await tabs.count();
    console.log(`Found ${tabCount} tabs on WO details.`);
    for (let i = 0; i < tabCount; i++) {
      const tabText = await tabs.nth(i).innerText();
      console.log(`WO Tab ${i}: ${tabText}`);
    }
  }

  // 2. Requests (/requests)
  console.log('--- Testing /requests ---');
  await page.goto(`${BASE_URL}/requests`, { waitUntil: 'networkidle' });
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'req_01_listing.png') });

  const createReqBtn = page.locator('button:has-text("Submit Request"), button:has-text("New Request"), button:has-text("Create Request")').first();
  if (await createReqBtn.isVisible()) {
    await createReqBtn.click();
    await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'req_02_create_modal.png') });

    // Empty validation test
    const submitReqBtn = page.locator('div[role="dialog"] button:has-text("Submit"), div[role="dialog"] button:has-text("Create")').last();
    if (await submitReqBtn.isVisible()) {
      await submitReqBtn.click();
      await page.waitForTimeout(400);
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'req_03_validation.png') });
    }

    // Fill request
    const reqTitle = page.locator('div[role="dialog"] input[name="title"], div[role="dialog"] input[placeholder*="title" i]').first();
    if (await reqTitle.isVisible()) {
      await reqTitle.fill('QA-TEST-REQ: High vibration and oil weep on Boiler Feed Pump 2');
    }
    const reqDesc = page.locator('div[role="dialog"] textarea[name="description"], div[role="dialog"] textarea[placeholder*="description" i]').first();
    if (await reqDesc.isVisible()) {
      await reqDesc.fill('Operator reports excessive noise and oil leaking from outboard bearing cap during night shift.');
    }
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'req_04_filled.png') });

    if (await submitReqBtn.isVisible()) {
      await submitReqBtn.click();
      await page.waitForTimeout(1500);
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'req_05_submitted.png') });
    }
  }

  // 3. Planned Maintenance (/plans)
  console.log('--- Testing /plans ---');
  await page.goto(`${BASE_URL}/plans`, { waitUntil: 'networkidle' });
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'plans_01_listing.png') });

  const createPlanBtn = page.locator('button:has-text("Create Plan"), button:has-text("New Plan"), button:has-text("Create Schedule")').first();
  if (await createPlanBtn.isVisible()) {
    await createPlanBtn.click();
    await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'plans_02_create_modal.png') });

    const planTitle = page.locator('input[name="title"], input[placeholder*="title" i]').first();
    if (await planTitle.isVisible()) {
      await planTitle.fill('QA-TEST-PM: Air Compressor AC-101 Monthly Inspection');
    }
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'plans_03_filled.png') });

    const cancelPlanBtn = page.locator('button:has-text("Cancel"), button[aria-label="Close"]').first();
    if (await cancelPlanBtn.isVisible()) await cancelPlanBtn.click();
  }

  // 4. WO Templates (/work-orders/templates)
  console.log('--- Testing /work-orders/templates ---');
  await page.goto(`${BASE_URL}/work-orders/templates`, { waitUntil: 'networkidle' });
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'wo_templates_01.png') });

  // 5. Messages (/messages)
  console.log('--- Testing /messages ---');
  await page.goto(`${BASE_URL}/messages`, { waitUntil: 'networkidle' });
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'messages_01.png') });

  console.log('Work Suite finished.');
  console.log('Work Network Errors:', networkErrors);
  console.log('Work Console Errors:', logs.filter(l => l.includes('error') || l.includes('ERROR')));

  await browser.close();
}

testWork().catch(err => {
  console.error('Fatal in testWork:', err);
  process.exit(1);
});

