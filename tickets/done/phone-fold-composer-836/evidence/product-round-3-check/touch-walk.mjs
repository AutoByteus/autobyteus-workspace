import pw from '/Users/normy/autobyteus_org/autobyteus-web-design/node_modules/playwright-core/index.js';
const { chromium, devices } = pw;
const b = await chromium.launch({ channel: 'chrome' });
const ctx = await b.newContext({ ...devices['Pixel 7'] });
const p = await ctx.newPage();
const errs = []; p.on('pageerror', e => errs.push(e.message.slice(0,160)));
await p.goto('http://127.0.0.1:3836/', { waitUntil: 'load' });
await p.waitForTimeout(4000);
await p.screenshot({ path: 'start.png' });
console.log('start page text:', (await p.locator('body').innerText()).replace(/\s+/g,' ').slice(0,400));
for (const name of ['Keyboard','Pencil']) {
  await p.goto('http://127.0.0.1:3836/', { waitUntil: 'load' });
  await p.getByRole('button', { name: new RegExp(name,'i') }).or(p.getByRole('link', { name: new RegExp(name,'i') })).first().tap();
  await p.waitForTimeout(9000);
  const box = p.locator('textarea').first();
  const icon = p.locator('[data-testid="phone-folded-composer-open"]');
  const st = async l => console.log(name, '|', l, '| box', await box.isVisible().catch(()=>false), '| icon', await icon.isVisible().catch(()=>false), '| focus', await p.evaluate(()=>document.activeElement?.tagName));
  await st('opened'); await p.screenshot({ path: `${name}-1-open.png` });
  await p.touchscreen.tap(200, 400); await p.waitForTimeout(700); await st('tap on main area'); await p.screenshot({ path: `${name}-2-folded.png` });
  if (await icon.isVisible().catch(()=>false)) { await icon.tap(); await p.waitForTimeout(800); }
  await st('tap on icon'); await p.screenshot({ path: `${name}-3-back.png` });
  await box.fill('half a sentence'); await p.evaluate(()=>document.activeElement.blur());
  await p.touchscreen.tap(200, 400); await p.waitForTimeout(700); await st('draft, tap'); await p.screenshot({ path: `${name}-4-draft.png` });
  // double tap on the icon with a draft
  const r = await icon.boundingBox().catch(()=>null);
  if (r) { const x=r.x+r.width/2,y=r.y+r.height/2; await p.touchscreen.tap(x,y); await p.waitForTimeout(120); await p.touchscreen.tap(x,y); await p.waitForTimeout(900); await st('double tap on icon'); console.log('   draft after double tap:', JSON.stringify(await box.inputValue())); }
  console.log('   form text:', (await p.locator('[data-testid="agent-event-monitor-composer"]').innerText().catch(()=>'?')).replace(/\s+/g,' '));
}
console.log('page errors', errs);
await b.close();
