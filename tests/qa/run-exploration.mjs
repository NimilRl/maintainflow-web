import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';

const BASE_URL = 'https://eliteserver.tail46b86c.ts.net';
const SCREENSHOT_DIR = path.resolve(process.cwd(), 'tests/screenshots/qa');

if (!fs.existsSync(SCREENSHOT_DIR)) {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
}

async function run() {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    ignoreHTTPSErrors: true
  });
  const page = await context.newPage();

  const consoleLogs = [];
  page.on('console', msg => consoleLogs.push(`[${msg.type()}] ${msg.text()}`));
  page.on('pageerror', err => consoleLogs.push(`[PAGE ERROR] ${err.message}`));

  console.log('Navigating to login...');
  await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle' });
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '01_login_page.png') });

  // Test empty login
  console.log('Testing empty login submit...');
  const submitBtn = page.locator('button[type="submit"]');
  await submitBtn.click();
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '02_login_empty_validation.png') });

  // Test invalid login
  console.log('Testing invalid credentials...');
  await page.fill('input[type="email"], input[name="email"], input[id="email"]', 'wrong@example.com');
  await page.fill('input[type="password"], input[name="password"], input[id="password"]', 'wrongpass');
  await submitBtn.click();
  await page.waitForTimeout(1000);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '03_login_invalid_credentials.png') });

  // Perform valid admin login
  console.log('Logging in as admin@demo.com...');
  await page.fill('input[type="email"], input[name="email"], input[id="email"]', 'admin@demo.com');
  await page.fill('input[type="password"], input[name="password"], input[id="password"]', 'Admin@1234');
  await submitBtn.click();
  
  try {
    await page.waitForNavigation({ timeout: 10000 });
  } catch (e) {
    console.log('Navigation wait timeout or fast client redirect:', e.message);
  }
  await page.waitForTimeout(2000);
  console.log('Current URL after login:', page.url());
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '04_dashboard_admin.png') });

  // Discover navigation links from sidebar
  const links = await page.evaluate(() => {
    const navElements = Array.from(document.querySelectorAll('nav a, aside a, [role="navigation"] a'));
    return navElements.map(el => ({
      text: el.innerText.trim(),
      href: el.getAttribute('href')
    })).filter(item => item.href);
  });

  console.log('Discovered Sidebar Nav Links:', JSON.stringify(links, null, 2));

  await browser.close();
}

run().catch(err => {
  console.error('Error in run-exploration:', err);
  process.exit(1);
});
