import { chromium } from "playwright";

async function check() {
  const browser = await chromium.launch({ channel: "msedge", headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  
  const email = process.env.TEST_EMAIL || process.env.DEMO_EMAIL || "msg.f2f3+1793067324978@example.com";
  const password = process.env.TEST_PASSWORD || process.env.DEMO_PASSWORD;
  if (!password) {
    throw new Error("Missing TEST_PASSWORD or DEMO_PASSWORD environment variable.");
  }
  await page.fill("#email", email);
  await page.fill("#password", password);
  await page.click('button[type="submit"]');
  await page.waitForURL((u) => !u.pathname.includes("/login"));
  
  await page.goto("http://localhost:4000/work-orders");
  await page.waitForTimeout(1000);
  
  const msgItems = page.locator('[data-nav-item="messages"]');
  const count = await msgItems.count();
  console.log(`Found ${count} messages nav item(s)`);
  
  for (let i = 0; i < count; i++) {
    const item = msgItems.nth(i);
    const isVisible = await item.isVisible();
    const status = await item.getAttribute("data-status");
    const text = await item.textContent();
    console.log(`Item #${i} - visible: ${isVisible}, data-status: ${status}, text: "${text?.trim()}"`);
  }
  
  await browser.close();
}

check().catch(console.error);
