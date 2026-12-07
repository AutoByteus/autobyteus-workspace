import { createRequire } from 'node:module';
const { chromium } = createRequire(process.argv[2] + '/package.json')('playwright-core');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const browser = await chromium.connectOverCDP('http://127.0.0.1:9343');
const page = browser.contexts().flatMap(c => c.pages())[0];
await sleep(1200);
const rect = await page.evaluate(() => { const r = document.getElementById('A').getBoundingClientRect(); return { x: r.x, y: r.y }; });
console.log('frame A at', JSON.stringify(rect));
const frames = page.frames().filter(f => f !== page.mainFrame());
const names = await Promise.all(frames.map(f => f.evaluate(() => document.querySelector('b').textContent)));
const fA = frames[names.indexOf('A')];
const l1 = await fA.evaluate(() => { const r = document.getElementById('l1').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
console.log('l1 inside A at', JSON.stringify(l1), '=> window', rect.x + l1.x, rect.y + l1.y);
console.log('CDP click on host button'); await page.locator('#hostbtn').click(); await sleep(500);
console.log('no CDP click in the frame');
await sleep(9000); // main sends a native click at its point
console.log(JSON.stringify(await page.evaluate(() => window.decisions)));
await browser.close();
