import { createRequire } from 'node:module';
const require = createRequire('/Users/normy/autobyteus_org/autobyteus-worktrees/application-header-and-links-749/node_modules/.pnpm/playwright-core@1.58.2/node_modules/playwright-core/');
const { chromium } = require('playwright-core');
const browser = await chromium.launch();
const page = await browser.newPage();
await page.setContent(`<body><div id="host"></div><script>
window.clicks=0; window.shownAt=0;
function showBox(){ const b=document.createElement('button'); b.id='open'; b.textContent='Open';
  b.addEventListener('click',()=>{ if(performance.now()-window.shownAt>=500) window.clicks++; else window.early=(window.early||0)+1; });
  const box=document.createElement('div'); box.addEventListener('keydown',(e)=>{ if(e.key==='Enter'){e.preventDefault(); if(!e.repeat) b.click();} });
  box.appendChild(b); document.getElementById('host').appendChild(box); window.shownAt=performance.now(); b.focus(); }
</script></body>`);
const cdp = await page.context().newCDPSession(page);
const key = (type, autoRepeat=false) => cdp.send('Input.dispatchKeyEvent', { type, key: ' ', code: 'Space', windowsVirtualKeyCode: 32, text: type==='keyDown'?' ':undefined, autoRepeat });
await key('keyDown');            // pressed before the box
await page.evaluate(() => showBox());
for (let i = 0; i < 20; i++) { await new Promise(r => setTimeout(r, 40)); await key('keyDown', true); } // held ~800 ms
await key('keyUp');
await new Promise(r => setTimeout(r, 100));
console.log(JSON.stringify(await page.evaluate(() => ({ clicks: window.clicks, early: window.early||0 }))));
await browser.close();
