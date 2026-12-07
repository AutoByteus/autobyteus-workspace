import { createRequire } from 'node:module';
const { chromium } = createRequire(process.argv[2] + '/package.json')('playwright-core');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const browser = await chromium.connectOverCDP('http://127.0.0.1:9347');
const out = {};
for (const page of browser.contexts().flatMap(c => c.pages())) {
  const name = new URL(page.url()).hash.slice(1);
  await sleep(800);
  const fA = page.frames().find(f => f !== page.mainFrame());
  const post = (m) => page.evaluate((m) => document.getElementById('A').contentWindow.postMessage(m, '*'), m);
  const r = {};
  // (a) host click, then the frame tries to focus itself.
  await page.locator('#hostbtn').click(); await sleep(200);
  await post('selffocus'); await sleep(400);
  r.afterHostClickSelfFocus = { frameFocusedInHost: await page.evaluate(() => document.activeElement === document.getElementById('A')) };
  // (b) a click in the frame, then the host "consumes" with a denied window.open; then the frame reports.
  await page.locator('#hostbtn').focus(); await sleep(6000); // let the earlier activation expire
  await fA.locator('#inp').click(); await sleep(200);
  r.consume = await page.evaluate(() => window.consume());
  await post('report'); await sleep(300);
  // (c) after consumption, the frame tries to focus itself (it was blurred by the host first).
  await page.evaluate(() => document.activeElement.blur()); await sleep(100);
  await post('selffocus'); await sleep(400);
  r.afterConsumeSelfFocus = { frameFocusedInHost: await page.evaluate(() => document.activeElement === document.getElementById('A')) };
  r.reports = await page.evaluate(() => window.reports);
  out[name] = r;
}
console.log(JSON.stringify(out, null, 1));
await browser.close();
