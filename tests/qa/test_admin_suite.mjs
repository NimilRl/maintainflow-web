import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';

const BASE_URL = 'https://eliteserver.tail46b86c.ts.net';
const SCREENSHOT_DIR = path.resolve(process.cwd(), 'tests/screenshots/qa');

async function testAdmin() {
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

  console.log('--- Logging in as Admin ---');
  await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle' });
  await page.fill('input[type="email"]', 'admin@demo.com');
  await page.fill('input[type="password"]', 'Admin@1234');
  await page.click('button[type="submit"]');
  await page.waitForTimeout(2000);

  // 1. People / Users (/users)
  console.log('--- Testing /users (People) ---');
  await page.goto(`${BASE_URL}/users`, { waitUntil: 'networkidle' });
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'admin_users_list.png') });

  // Check for Add/Invite User button
  const addUserBtn = page.locator('button:has-text("Add"), button:has-text("Invite"), button:has-text("New User")').first();
  const hasAddUser = await addUserBtn.isVisible().catch(() => false);
  console.log('Has Add User button:', hasAddUser);

  if (hasAddUser) {
    await addUserBtn.click();
    await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'admin_users_create_modal.png') });

    // Try submitting empty
    const saveUserBtn = page.locator('div[role="dialog"] button:has-text("Save"), div[role="dialog"] button:has-text("Invite"), div[role="dialog"] button:has-text("Create"), div[role="dialog"] button[type="submit"]').last();
    if (await saveUserBtn.isVisible()) {
      await saveUserBtn.click();
      await page.waitForTimeout(500);
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'admin_users_create_validation.png') });
    }

    // Fill valid user
    console.log('Filling QA User...');
    const emailInput = page.locator('div[role="dialog"] input[type="email"], div[role="dialog"] input[name="email"]').first();
    const nameInput = page.locator('div[role="dialog"] input[name="name"], div[role="dialog"] input[placeholder*="Name"]').first();
    if (await nameInput.isVisible()) await nameInput.fill('QA Test Technician');
    if (await emailInput.isVisible()) await emailInput.fill(`qa-tech-${Date.now()}@example.com`);

    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'admin_users_create_filled.png') });

    // Cancel / Close
    const cancelBtn = page.locator('div[role="dialog"] button:has-text("Cancel"), div[role="dialog"] button[aria-label="Close"]').first();
    if (await cancelBtn.isVisible()) {
      await cancelBtn.click();
      await page.waitForTimeout(500);
    }
  }

  // 2. Teams (/teams)
  console.log('--- Testing /teams ---');
  await page.goto(`${BASE_URL}/teams`, { waitUntil: 'networkidle' });
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'admin_teams_list.png') });

  const addTeamBtn = page.locator('button:has-text("Add Team"), button:has-text("New Team"), button:has-text("Create Team")').first();
  if (await addTeamBtn.isVisible().catch(() => false)) {
    await addTeamBtn.click();
    await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'admin_teams_create_modal.png') });

    // Test empty
    const saveTeamBtn = page.locator('div[role="dialog"] button:has-text("Save"), div[role="dialog"] button:has-text("Create")').last();
    if (await saveTeamBtn.isVisible()) {
      await saveTeamBtn.click();
      await page.waitForTimeout(500);
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'admin_teams_validation.png') });
    }

    // Fill valid team
    const teamNameInput = page.locator('div[role="dialog"] input[name="name"], div[role="dialog"] input[placeholder*="name" i]').first();
    if (await teamNameInput.isVisible()) {
      await teamNameInput.fill('QA Mechanical Reliability Team');
    }
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'admin_teams_filled.png') });

    const cancelTeamBtn = page.locator('div[role="dialog"] button:has-text("Cancel"), div[role="dialog"] button[aria-label="Close"]').first();
    if (await cancelTeamBtn.isVisible()) await cancelTeamBtn.click();
  }

  // 3. Categories (/categories)
  console.log('--- Testing /categories ---');
  await page.goto(`${BASE_URL}/categories`, { waitUntil: 'networkidle' });
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'admin_categories_list.png') });

  const addCatBtn = page.locator('button:has-text("Add Category"), button:has-text("New Category"), button:has-text("Create")').first();
  if (await addCatBtn.isVisible().catch(() => false)) {
    await addCatBtn.click();
    await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'admin_categories_modal.png') });
    const cancelCatBtn = page.locator('div[role="dialog"] button:has-text("Cancel"), div[role="dialog"] button[aria-label="Close"]').first();
    if (await cancelCatBtn.isVisible()) await cancelCatBtn.click();
  }

  // 4. Roles (/roles)
  console.log('--- Testing /roles ---');
  await page.goto(`${BASE_URL}/roles`, { waitUntil: 'networkidle' });
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'admin_roles_list.png') });

  // 5. Security (/security)
  console.log('--- Testing /security ---');
  await page.goto(`${BASE_URL}/security`, { waitUntil: 'networkidle' });
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'admin_security_page.png') });

  // 6. Audit Log (/audit-log)
  console.log('--- Testing /audit-log ---');
  await page.goto(`${BASE_URL}/audit-log`, { waitUntil: 'networkidle' });
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'admin_audit_log_page.png') });

  // 7. Company Settings (/company-settings)
  console.log('--- Testing /company-settings ---');
  await page.goto(`${BASE_URL}/company-settings`, { waitUntil: 'networkidle' });
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'admin_company_settings.png') });

  // 8. Webhooks (/webhooks)
  console.log('--- Testing /webhooks ---');
  await page.goto(`${BASE_URL}/webhooks`, { waitUntil: 'networkidle' });
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'admin_webhooks_page.png') });

  const addWebhookBtn = page.locator('button:has-text("Add Webhook"), button:has-text("New Webhook"), button:has-text("Create")').first();
  if (await addWebhookBtn.isVisible().catch(() => false)) {
    await addWebhookBtn.click();
    await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'admin_webhooks_modal.png') });
    const cancelWbBtn = page.locator('div[role="dialog"] button:has-text("Cancel"), div[role="dialog"] button[aria-label="Close"]').first();
    if (await cancelWbBtn.isVisible()) await cancelWbBtn.click();
  }

  // 9. Escalations (/escalation-rules)
  console.log('--- Testing /escalation-rules ---');
  await page.goto(`${BASE_URL}/escalation-rules`, { waitUntil: 'networkidle' });
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'admin_escalations_page.png') });

  const addEscBtn = page.locator('button:has-text("Add Rule"), button:has-text("New Rule"), button:has-text("Create")').first();
  if (await addEscBtn.isVisible().catch(() => false)) {
    await addEscBtn.click();
    await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'admin_escalations_modal.png') });
    const cancelEscBtn = page.locator('div[role="dialog"] button:has-text("Cancel"), div[role="dialog"] button[aria-label="Close"]').first();
    if (await cancelEscBtn.isVisible()) await cancelEscBtn.click();
  }

  // 10. Settings (/settings)
  console.log('--- Testing /settings ---');
  await page.goto(`${BASE_URL}/settings`, { waitUntil: 'networkidle' });
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'admin_settings_page.png') });

  console.log('Admin test run completed.');
  console.log('Network errors encountered:', networkErrors);
  console.log('Console errors encountered:', logs.filter(l => l.includes('error') || l.includes('ERROR')));

  await browser.close();
}

testAdmin().catch(err => {
  console.error('Fatal in testAdmin:', err);
  process.exit(1);
});

