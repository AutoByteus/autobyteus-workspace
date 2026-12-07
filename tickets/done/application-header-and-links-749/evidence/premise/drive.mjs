import { createRequire } from 'node:module';
const { chromium } = createRequire(process.argv[2] + '/package.json')('playwright-core');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const browser = await chromium.connectOverCDP('http://127.0.0.1:' + process.argv[3]);
const page = browser.contexts().flatMap(c => c.pages())[0];
await sleep(3000); // let the timer popup fire
const frame = page.frames().find(f => f !== page.mainFrame());
for (const id of ['blank', 'http', 'js', 'file', 'data', 'btn']) {
  console.log('CLICK', id);
  await frame.locator('#' + id).click();
  await sleep(700);
  console.log('HOST_ACTIVATION_AFTER_CLICK', id, await page.evaluate(() => window.hostActivation()));
}
console.log('POSTMESSAGE-without-gesture');
await page.evaluate(() => document.getElementById('f').contentWindow.postMessage('open-now', '*'));
await sleep(800);
console.log('CLICK plain');
await frame.locator('#plain').click();
await sleep(1500);
await browser.close();
