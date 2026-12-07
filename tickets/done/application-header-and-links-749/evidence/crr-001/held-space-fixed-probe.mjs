// CR-002 recheck: the reviewer's held-space-probe.mjs with ApplicationLinkConfirm's fixed key handling copied in
// (keys pressed here; unseen repeat keydowns and keyups are prevented). Case A: Space held from before the box (must not
// click). Case B: Space pressed while the box is shown, after the 500 ms guard (must click once: the button keeps its press).
import { createRequire } from 'node:module';
const require = createRequire('/Users/normy/autobyteus_org/autobyteus-worktrees/application-header-and-links-749/node_modules/.pnpm/playwright-core@1.58.2/node_modules/playwright-core/');
const { chromium } = require('playwright-core');
const browser = await chromium.launch();
const page = await browser.newPage();
await page.setContent(`<body><div id="host"></div><script>
window.clicks=0; window.shownAt=0;
function showBox(){ document.getElementById('host').innerHTML=''; window.clicks=0; window.early=0;
  const b=document.createElement('button'); b.id='open'; b.textContent='Open';
  b.addEventListener('click',()=>{ if(performance.now()-window.shownAt>=500) window.clicks++; else window.early++; });
  const seen=new Set(); const keyOf=(e)=>e.code||e.key;
  const box=document.createElement('div');
  box.addEventListener('keydown',(e)=>{ if(!e.repeat) seen.add(keyOf(e)); else if(!seen.has(keyOf(e))){ e.preventDefault(); return; }
    if(e.key==='Enter'){e.preventDefault(); if(!e.repeat) b.click();} });
  box.addEventListener('keyup',(e)=>{ if(!seen.delete(keyOf(e))) e.preventDefault(); });
  box.appendChild(b); document.getElementById('host').appendChild(box); window.shownAt=performance.now(); b.focus(); }
</script></body>`);
const cdp = await page.context().newCDPSession(page);
const key = (type, autoRepeat=false) => cdp.send('Input.dispatchKeyEvent', { type, key: ' ', code: 'Space', windowsVirtualKeyCode: 32, text: type==='keyDown'?' ':undefined, autoRepeat });
const wait = (ms) => new Promise(r => setTimeout(r, ms));
const counts = () => page.evaluate(() => ({ clicks: window.clicks, early: window.early }));
// A: held from before.
await key('keyDown');
await page.evaluate(() => showBox());
for (let i = 0; i < 20; i++) { await wait(40); await key('keyDown', true); }
await key('keyUp'); await wait(100);
const heldFromBefore = await counts();
// B: pressed in the box after the guard.
await page.evaluate(() => showBox()); await wait(600);
await key('keyDown'); await wait(40); await key('keyUp'); await wait(100);
const pressedInBox = await counts();
const result = { heldFromBefore, pressedInBox, pass: heldFromBefore.clicks === 0 && heldFromBefore.early === 0 && pressedInBox.clicks === 1 };
console.log(JSON.stringify(result));
await browser.close();
