// Does a focused button that becomes disabled (and enabled again) keep focus, and does Escape still reach its container?
import { createRequire } from 'node:module';
const require = createRequire('/private/tmp/api749/wt/autobyteus-web/package.json');
const { chromium } = require('playwright-core');
const browser = await chromium.launch();
const page = await browser.newPage();
await page.setContent(`<aside id="panel" tabindex="-1"><button id="sw">switch</button></aside>
<script>
  window.escapes = 0;
  document.getElementById('panel').addEventListener('keydown', (e) => { if (e.key === 'Escape') window.escapes++; });
  document.getElementById('sw').addEventListener('click', async (e) => {
    const b = e.currentTarget; b.disabled = true; await new Promise(r => setTimeout(r, 200)); b.disabled = false;
  });
</script>`);
await page.click('#sw');
const during = await page.evaluate(() => document.activeElement?.id || document.activeElement?.tagName);
await page.waitForTimeout(400);
const after = await page.evaluate(() => document.activeElement?.id || document.activeElement?.tagName);
await page.keyboard.press('Escape');
const escapes = await page.evaluate(() => window.escapes);
console.log(JSON.stringify({ chromium: browser.version(), focusWhileDisabled: during, focusAfterSave: after, escapesReachingPanel: escapes }));
await browser.close();
