// Mockup only (autobyteus-749): rearranges the isolated instance's DOM to show the header recommendation. Not product code.
import { createRequire } from 'node:module';
import path from 'node:path';
const [root, endpoint, out] = process.argv.slice(2);
const { chromium } = createRequire(path.join(root, 'autobyteus-web/package.json'))('playwright-core');
const browser = await chromium.connectOverCDP(endpoint);
const page = browser.contexts().flatMap(c => c.pages()).find(p => p.url().includes('/renderer/index.html'));
// Back to the entered app (the plain-link click replaced its page: Reload page first).
const info = await page.evaluate(() => ({ hash: location.hash, row: !!document.querySelector('[data-test="running-application-row"]') }));
console.log(JSON.stringify(info));
await page.locator('[data-test="running-application-row"]').first().click();
await page.waitForTimeout(1500);
// Reload page through the bar menu, to restore the app's page.
const bar = page.locator('[data-testid="application-full-mode-bar"]');
await bar.locator('button').last().click();
await page.waitForTimeout(500);
await page.getByText('Reload page', { exact: true }).first().click();
await page.waitForTimeout(3000);
await page.evaluate(() => {
  const bar = document.querySelector('[data-testid="application-full-mode-bar"]');
  const row = document.querySelector('[data-test="running-application-row"]');
  const buttons = [...bar.querySelectorAll('button')].slice(-2);
  const cluster = document.createElement('span');
  cluster.style.cssText = 'margin-left:auto;display:inline-flex;gap:2px;align-items:center';
  const count = document.createElement('span');
  count.textContent = '2 working';
  count.style.cssText = 'font-size:12px;color:#047857;margin-right:6px;font-weight:500';
  cluster.append(count, ...buttons.map(b => { b.style.transform = 'scale(0.85)'; return b; }));
  row.style.display = 'flex'; row.style.alignItems = 'center'; row.style.width = '100%';
  row.append(cluster);
  bar.style.display = 'none';
});
await page.waitForTimeout(500);
await page.screenshot({ path: out });
await browser.close();
