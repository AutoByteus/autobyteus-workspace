// CR-003 recheck in Chromium: a focused switch inside an aside that closes on Esc, with a 300 ms save. Variant "disabled"
// (the old binding) and "aria-disabled" (the fix). Records focus while saving and after, and whether Esc reaches the aside.
import { createRequire } from 'node:module';
const require = createRequire('/Users/normy/autobyteus_org/autobyteus-worktrees/application-header-and-links-749/node_modules/.pnpm/playwright-core@1.58.2/node_modules/playwright-core/');
const { chromium } = require('playwright-core');
const browser = await chromium.launch();
const run = async (variant) => {
  const page = await browser.newPage();
  await page.setContent(`<body><aside id="panel"><button id="sw" role="switch" aria-checked="false">Ask</button></aside><script>
  window.escapes=0; window.saves=0; let saving=false; const sw=document.getElementById('sw');
  document.getElementById('panel').addEventListener('keydown',(e)=>{ if(e.key==='Escape') window.escapes++; });
  const busy=(on)=>{ if('${variant}'==='disabled') sw.disabled=on; else if(on) sw.setAttribute('aria-disabled','true'); else sw.removeAttribute('aria-disabled'); };
  sw.addEventListener('click',()=>{ if(saving) return; saving=true; window.saves++; busy(true);
    setTimeout(()=>{ saving=false; busy(false); sw.setAttribute('aria-checked','true'); },300); });
  </script></body>`);
  await page.focus('#sw');
  await page.keyboard.press('Space');
  await page.waitForTimeout(100);
  const focusWhileSaving = await page.evaluate(() => document.activeElement.tagName + (document.activeElement.id ? '#' + document.activeElement.id : ''));
  await page.keyboard.press('Space'); // a press during the save
  await page.waitForTimeout(400);
  const focusAfterSave = await page.evaluate(() => document.activeElement.tagName + (document.activeElement.id ? '#' + document.activeElement.id : ''));
  await page.keyboard.press('Escape');
  const r = await page.evaluate(() => ({ escapes: window.escapes, saves: window.saves }));
  await page.close();
  return { variant, focusWhileSaving, focusAfterSave, escapesReachingPanel: r.escapes, saves: r.saves };
};
const disabled = await run('disabled');
const fixed = await run('aria-disabled');
console.log(JSON.stringify({ disabled, fixed, pass: fixed.focusAfterSave === 'BUTTON#sw' && fixed.escapesReachingPanel === 1 && fixed.saves === 1 }));
await browser.close();
