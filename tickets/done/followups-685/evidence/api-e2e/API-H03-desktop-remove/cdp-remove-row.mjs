// api685: remove the node row named argv[3] in the desktop window and record each step's status as it runs.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire('/tmp/api685/clone-e/autobyteus-web/package.json');
const { chromium } = require('playwright-core');
const [port, name, out] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await chromium.connectOverCDP(`http://127.0.0.1:${port}`, { timeout: 30000 });
const page = b.contexts().flatMap((c) => c.pages())[0];
page.setDefaultTimeout(30_000);
const row = page.locator('[data-testid^="node-row-"]', { hasText: name }).first();
await row.locator('[data-testid^="node-remove-"]').first().click();
const dialog = page.locator('[data-testid^="node-change-dialog-"]');
await dialog.waitFor();
const before = (await dialog.innerText()).replace(/\s+/g, ' ');
await page.screenshot({ path: path.join(out, 'remove-dialog.png') });
const readSteps = () => page.evaluate(() => [...document.querySelectorAll('[data-testid^="node-change-step-"]')].map((li) => ({
  id: li.getAttribute('data-testid').replace('node-change-step-', ''), status: li.querySelector('[aria-label]')?.getAttribute('aria-label') ?? null,
  text: (li.innerText ?? '').replace(/\s+/g, ' ').trim() })));
await page.locator('[data-testid="node-change-confirm"]').click();
const t0 = Date.now(); const timeline = []; let last = ''; let summary = null;
while (Date.now() - t0 < 90_000) {
  if (!(await dialog.count())) break;
  const steps = await readSteps().catch(() => []); const key = JSON.stringify(steps);
  if (key !== last) { timeline.push({ at: Date.now() - t0, steps }); last = key; }
  if (await page.locator('[data-testid="node-change-partial"]').count()) { summary = (await dialog.innerText()).replace(/\s+/g, ' '); await page.screenshot({ path: path.join(out, 'remove-result.png') }); break; }
  await sleep(50);
}
const result = { name, before, timeline, summary, closedAfterMs: Date.now() - t0, rowStillListed: (await page.locator('[data-testid^="node-row-"]', { hasText: name }).count()) > 0 };
fs.writeFileSync(path.join(out, 'remove.json'), JSON.stringify(result, null, 1));
if (summary) await page.locator('[data-testid="node-change-close"]').click().catch(() => undefined);
console.log(JSON.stringify({ summary, last: timeline.at(-1), rowStillListed: result.rowStillListed }, null, 1));
await b.close();
