import { createRequire } from 'node:module';
const { chromium } = createRequire(process.argv[2] + '/package.json')('playwright-core');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const browser = await chromium.connectOverCDP('http://127.0.0.1:9345');
const page = browser.contexts().flatMap(c => c.pages())[0];
await sleep(1200);
const fA = page.frames().find(f => f !== page.mainFrame());
const post = (m) => page.evaluate((m) => document.getElementById('A').contentWindow.postMessage(m, '*'), m);
const step = async (label, fn, wait = 400) => { await fn(); await sleep(wait); console.log(label); };
// Real routing: page.mouse moves/clicks go through Input.dispatchMouseEvent to the window's input router.
await step('1 move into frame, click l1', async () => { await fA.locator('#l1').click(); });
await step('2 timer request right after (same click)', async () => { await post('timer'); });
await step('3 click l2 (new click, 1.2s later)', async () => { await sleep(1200); await fA.locator('#l2').click(); });
await step('4 click host button, then page self-focuses and posts', async () => { await sleep(1200); await page.locator('#hostbtn').click(); await post('selffocus'); });
await step('5 click no-focus control, then timer', async () => { await sleep(1200); await fA.locator('#inp').click(); await sleep(1200); await page.locator('#nofocus').click(); await post('timer'); });
await step('6 click toast over the frame, then timer', async () => { await sleep(1200); await fA.locator('#inp').click(); await sleep(1200); await page.locator('#toast').click(); await post('timer'); });
await step('7 pointer resting over frame, frame focused, click 1.2 s ago in frame, timer', async () => { await fA.locator('#inp').click(); await sleep(1200); await post('timer'); });
console.log(JSON.stringify(await page.evaluate(() => window.decisions), null, 1));
await browser.close();
