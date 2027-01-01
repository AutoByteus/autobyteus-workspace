// phone-fold-composer-836 implementation proof (design step 7a): Product's round-2 sweep (`round-2-sweep/sweep.mjs` in the
// design repository's ticket), adapted to the PRODUCTION phone build: every run on the phone's run list, at Standard and
// Largest Text size, on a 412 px and a 360 px phone. Kept with the ticket as evidence (not a test suite).
// Changes from Product's script: the app's path is APP_PATH (default '/mobile'; '/' for the demo build, which is the
// production phone code with its sample world in the page); the run list comes from that build, not the reference's
// fixtures; the browser is CHROME when set (the Chromium build of the worktree's playwright-core); a failed "draft kept"
// check notes what the box holds; nothing else.
//
// Run (the demo build served by tests/e2e/fixtures/demo-build-server.mjs, or any /mobile):
//   APP_PATH=/ PW_FROM=<worktree>/node_modules/.pnpm/playwright-core@<v>/node_modules node sweep-836.mjs <base> <outDir> [onlyConfig]
// onlyConfig: 412-standard | 412-largest | 360-standard | 360-largest (default: all four).
// Output: <outDir>/sweep-results.jsonl (one line per run and config), <outDir>/sweep-summary.txt, and a screenshot of each
// run folded at the bottom (<config>-<run>-folded.png).
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync, appendFileSync } from 'node:fs';
const require = createRequire(process.env.PW_FROM + '/');
const { chromium } = require('playwright-core');
const [base, outDir, only] = process.argv.slice(2);
const appPath = process.env.APP_PATH ?? '/mobile';
mkdirSync(outDir, { recursive: true });
const exe = process.env.CHROME ?? process.env.HOME + '/Library/Caches/ms-playwright/chromium-1234/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing';
const CONFIGS = [
  { id: '412-standard', w: 412, h: 915, size: 'standard' },
  { id: '412-largest', w: 412, h: 915, size: 'largest' },
  { id: '360-standard', w: 360, h: 780, size: 'standard' },
  { id: '360-largest', w: 360, h: 780, size: 'largest' },
].filter((c) => !only || c.id === only);
// The same list of "acts on a tap" as composables/agentInput/usePhoneComposerFold.ts.
const ACTS = 'a,button,input,textarea,select,summary,label,video,audio,img,iframe,[role="button"],[role="link"],[role="switch"],[role="tab"],[role="menuitem"],[role="checkbox"],[role="option"],[tabindex]:not([tabindex="-1"]),[contenteditable="true"],.cursor-pointer,[data-no-fold]';
const results = `${outDir}/sweep-results.jsonl`;
writeFileSync(results, '');
const summary = [];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await chromium.launch({ executablePath: exe });
for (const cfg of CONFIGS) {
  const ctx = await browser.newContext({ viewport: { width: cfg.w, height: cfg.h }, screen: { width: cfg.w, height: cfg.h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, timezoneId: 'UTC', reducedMotion: 'reduce' });
  await ctx.addInitScript((s) => { localStorage.setItem('autobyteus.phone.textSize', s); }, cfg.size);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message.slice(0, 160)));
  const cdp = await ctx.newCDPSession(page);
  const st = () => page.evaluate(() => {
    const btn = document.querySelector('[data-testid=phone-folded-composer-open]');
    return {
      monitor: !!document.querySelector('.phone-conversation'),
      box: !!document.querySelector('[data-testid=agent-event-monitor-composer]')?.offsetHeight,
      folded: !!btn,
      dot: !!document.querySelector('[data-testid=phone-folded-composer-waiting]'),
      stop: !!document.querySelector('[data-testid=phone-folded-composer-stop]'),
      stopping: document.querySelector('[data-testid=phone-folded-composer-stop]')?.getAttribute('aria-busy') === 'true',
      focus: document.activeElement?.tagName === 'TEXTAREA',
      status: document.querySelector('[data-testid=mobile-run-screen] header, header')?.innerText?.split('\n').slice(-1)[0] ?? '',
    };
  });
  /** Something (a sheet, a dialog, a picture shown full screen) lies over the conversation. */
  const covered = () => page.evaluate(() => {
    const feed = document.querySelector('.conv-feed');
    if (!feed) return false;
    const f = feed.getBoundingClientRect();
    const hit = document.elementFromPoint(f.left + f.width / 2, f.top + Math.min(f.height / 2, 120));
    if (!hit || hit.closest('[data-testid=phone-folded-composer]')) return false;
    if (!feed.contains(hit)) return true;
    // A full-screen picture viewer renders inside the conversation, in a fixed layer.
    for (let a = hit; a && a !== feed; a = a.parentElement) if (getComputedStyle(a).position === 'fixed') return true;
    return false;
  });
  const toList = async () => {
    for (let i = 0; i < 4 && !(await page.getByTestId('mobile-run-list').isVisible()); i++) {
      if (await page.getByTestId('mobile-run-back').count()) await page.getByTestId('mobile-run-back').tap().catch(() => {});
      else await page.keyboard.press('Escape');
      await sleep(700);
    }
    if (!(await page.getByTestId('mobile-run-list').isVisible())) { await page.goto(base + appPath); await sleep(4000); }
    // Show every run: older ones and every Team / delegated child.
    for (let round = 0; round < 6; round++) {
      let changed = false;
      const older = page.getByTestId('mobile-run-list-show-older');
      if (await older.count() && /Show older/i.test(await older.innerText())) { await older.tap(); changed = true; await sleep(400); }
      const toggles = page.locator('[data-testid=mobile-run-toggle][aria-expanded=false]');
      const n = await toggles.count();
      for (let i = 0; i < n; i++) { await toggles.nth(0).tap().catch(() => {}); changed = true; await sleep(300); }
      if (!changed) break;
    }
  };
  /** A point on plain conversation text (nothing that acts on a tap), inside the visible feed. */
  const plainPoint = () => page.evaluate((acts) => {
    const feed = document.querySelector('.conv-feed');
    if (!feed) return null;
    const f = feed.getBoundingClientRect();
    const fold = document.querySelector('[data-testid=phone-folded-composer]')?.getBoundingClientRect();
    const walker = document.createTreeWalker(feed, NodeFilter.SHOW_TEXT);
    const pts = [];
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      if (!n.textContent.trim() || n.parentElement.closest(acts)) continue;
      const range = document.createRange(); range.selectNodeContents(n);
      for (const r of range.getClientRects()) {
        if (r.width < 12 || r.top < f.top + 8 || r.bottom > f.bottom - 8) continue;
        const x = r.left + Math.min(r.width / 2, 40), y = r.top + r.height / 2;
        if (fold && y > fold.top - 4 && x > fold.left - 4) continue;
        // A fingertip, not a pixel: nothing that acts on a tap within 12 px (Chrome moves a touch onto a nearby link).
        const near = [[0, 0], [-12, 0], [12, 0], [0, -12], [0, 12]].map(([dx, dy]) => document.elementFromPoint(x + dx, y + dy));
        if (near.every((hit) => hit && feed.contains(hit) && !hit.closest(acts))) pts.push({ x, y });
      }
    }
    return pts.length ? pts[Math.floor(pts.length / 2)] : null;
  }, ACTS);
  /** Empty space at the end of the feed when it is not full, else null. */
  let lastPlain = '';
  const tapPlain = async () => {
    let p = await plainPoint();
    // A screen full of cards and media: look for plain text further down or up the conversation.
    for (const at of [1, 0.5, 0]) {
      if (p) break;
      await page.evaluate((f) => { const feed = document.querySelector('.conv-feed'); feed.scrollTop = (feed.scrollHeight - feed.clientHeight) * f; }, at);
      await sleep(400);
      p = await plainPoint();
    }
    if (!p) { lastPlain = 'no plain text found'; return false; }
    lastPlain = await page.evaluate(({ x, y }) => { const h = document.elementFromPoint(x, y); return `${Math.round(x)},${Math.round(y)} on ${h?.tagName.toLowerCase()}.${[...(h?.classList ?? [])].slice(0, 3).join('.')} "${(h?.innerText ?? '').trim().slice(0, 30)}"`; }, p);
    await page.evaluate(() => { window.__sweepClick = ''; document.addEventListener('click', (e) => { window.__sweepClick = `${e.target.tagName.toLowerCase()} "${(e.target.innerText ?? '').trim().slice(0, 20)}"`; }, { capture: true, once: true }); });
    await page.touchscreen.tap(p.x, p.y); await sleep(350);
    lastPlain += `, click reached ${await page.evaluate(() => window.__sweepClick || 'nothing')}`;
    return true;
  };
  const openRow = async (key) => {
    await toList();
    const row = page.getByTestId(`mobile-run-row-${key}`).getByTestId('mobile-run-open').first();
    if (!(await row.count())) return false;
    // A run on a node that does not answer is marked "Not reachable" on its row, and its Team's members get a grey
    // "offline" dot; tapping them does not open a run screen.
    const unreachable = await page.getByTestId(`mobile-run-row-${key}`).first().locator('[data-testid=mobile-run-unreachable], [data-testid=mobile-run-status-dot][data-status=offline]').first().isVisible().catch(() => false);
    await row.scrollIntoViewIfNeeded(); await row.tap();
    for (let i = 0; i < (unreachable ? 6 : 20); i++) {
      await sleep(400);
      if ((await st()).monitor) { await sleep(1200); return true; }
    }
    return unreachable ? 'unreachable' : false;
  };

  await page.goto(base + appPath, { waitUntil: 'load' }); await sleep(5000);
  if (!(await page.getByTestId('mobile-run-list').count())) { await page.reload(); await sleep(6000); }
  await toList();
  const rows = await page.evaluate(() => [...document.querySelectorAll('[data-testid^=mobile-run-row-]')].map((r) => ({
    key: r.dataset.testid.replace('mobile-run-row-', ''),
    name: r.querySelector('[data-testid=mobile-run-name]')?.innerText ?? '',
    title: r.querySelector('[data-testid=mobile-run-title]')?.innerText ?? '',
  })));
  console.log(cfg.id, rows.length, 'runs');

  for (const run of rows.filter((x) => !process.env.ONLY_RUN || `${x.name} ${x.title}`.includes(process.env.ONLY_RUN))) {
    const r = { config: cfg.id, run: `${run.name}${run.title ? ' — ' + run.title : ''}`, key: run.key, checks: {}, notes: [] };
    const ok = (name, pass, note) => { r.checks[name] = pass; if (note) r.notes.push(`${name}: ${note}`); };
    const opened = await openRow(run.key);
    if (opened === 'unreachable') {
      // A run on a node that does not answer: the screen says so and has no conversation or box, so no button.
      ok('not reachable: no button', !(await st()).folded, 'the run\'s node is not reachable (the row says so, or a member\'s grey offline dot): no run screen, no box');
      appendFileSync(results, JSON.stringify(r) + '\n'); console.log(cfg.id, r.run, JSON.stringify(r.checks)); continue;
    }
    if (!opened) { ok('opens', false, 'run screen did not open'); appendFileSync(results, JSON.stringify(r) + '\n'); continue; }
    let s = await st();
    ok('opens with box open (or no box)', !s.folded);
    if (!s.box) {
      // A read-only run, an application's run or a run that cannot be reached: no box, so no button and no fold.
      await tapPlain(); s = await st();
      ok('no box: no button after a tap', !s.folded);
      r.notes.push('no box on this run');
      appendFileSync(results, JSON.stringify(r) + '\n'); console.log(cfg.id, r.run, JSON.stringify(r.checks)); continue;
    }
    // The box is today's form (round 2: unchanged): its Context Files row (local runs) or text only (another node's).
    const form = await page.evaluate(() => {
      const box = document.querySelector('[data-testid=agent-event-monitor-composer]');
      return { h: Math.round(box.getBoundingClientRect().height), files: /Context Files/.test(box.innerText) };
    });
    r.notes.push(`box ${form.h}px, ${form.files ? 'with Context Files row' : 'text only (run on another node)'}`);

    // Scrolling never folds (touch swipe up and down in the feed).
    const fr = await page.evaluate(() => { const b = document.querySelector('.conv-feed').getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2, h: b.height }; });
    await cdp.send('Input.synthesizeScrollGesture', { x: Math.round(fr.x), y: Math.round(fr.y), yDistance: Math.round(fr.h / 3), gestureSourceType: 'touch', speed: 1200 });
    await sleep(300);
    await cdp.send('Input.synthesizeScrollGesture', { x: Math.round(fr.x), y: Math.round(fr.y), yDistance: -Math.round(fr.h / 3), gestureSourceType: 'touch', speed: 1200 });
    await sleep(400);
    ok('scrolling does not fold', !(await st()).folded);

    // Every control in the conversation: a tap never folds. Walk the feed from top to bottom.
    const controlCount = await page.evaluate((acts) => {
      const feed = document.querySelector('.conv-feed');
      feed.scrollTop = 0;
      const els = [...feed.querySelectorAll(acts)].filter((e) => e.getClientRects().length && !e.closest('[data-testid=phone-folded-composer]'));
      els.forEach((e, i) => e.setAttribute('data-sweep-control', String(i)));
      return els.length;
    }, ACTS);
    let tapped = 0, foldedBy = [], recovered = 0, unhittable = 0, missed = 0;
    for (let i = 0; i < controlCount; i++) {
      const el = page.locator(`[data-sweep-control="${i}"]`).first();
      if (!(await el.count())) continue;
      const desc = await el.evaluate((e) => `${e.tagName.toLowerCase()}${e.getAttribute('data-testid') ? '#' + e.getAttribute('data-testid') : ''} "${(e.innerText || e.getAttribute('aria-label') || '').trim().slice(0, 30)}"`).catch(() => '?');
      const aim = () => el.evaluate((e) => {
        e.scrollIntoView({ block: 'center' });
        const feed = document.querySelector('.conv-feed').getBoundingClientRect();
        for (const r of e.getClientRects()) {
          const x = Math.min(Math.max(r.left + Math.min(r.width / 2, 30), feed.left + 2), feed.right - 2);
          const y = Math.min(Math.max(r.top + r.height / 2, feed.top + 2), feed.bottom - 2);
          const hit = document.elementFromPoint(x, y);
          if (hit && (hit === e || e.contains(hit) || hit.contains(e))) return { x, y };
        }
        return null;
      }).catch(() => null);
      // Tap the control; report what the tap reached (on a busy machine the conversation can still move after scrolling).
      const tapControl = async () => {
        await aim(); await sleep(250);
        const pt = await aim();
        if (!pt) return 'unaimed';
        await page.evaluate((i) => { window.__sweepHit = null; document.addEventListener('click', (ev) => { window.__sweepHit = !!ev.target.closest?.(`[data-sweep-control="${i}"]`) || !!document.querySelector(`[data-sweep-control="${i}"]`)?.contains(ev.target); }, { capture: true, once: true }); }, i);
        await page.touchscreen.tap(pt.x, pt.y); await sleep(350);
        return page.evaluate(() => window.__sweepHit);
      };
      let reached = await tapControl();
      if (reached === 'unaimed') { unhittable++; continue; }
      tapped++;
      s = await st();
      if (s.folded && reached === false) {
        // The tap reached something else (the screen moved): unfold and tap the control again.
        await page.getByTestId('phone-folded-composer-open').tap(); await sleep(300);
        await page.evaluate(() => document.activeElement?.blur());
        reached = await tapControl(); s = await st();
        if (reached === false) missed++;
      }
      if (s.folded && reached !== false) { foldedBy.push(desc); }
      if (s.folded) { await page.getByTestId('phone-folded-composer-open').tap(); await sleep(300); }
      // Back to the conversation if the control opened a view, a sheet, a dialog or a full-screen viewer (a picture).
      if (!s.monitor || (await covered())) {
        await page.keyboard.press('Escape'); await sleep(400);
        if ((await st()).monitor && (await covered())) { await page.touchscreen.tap(4, cfg.h - 4); await sleep(400); }
        if (!(await st()).monitor || (await covered())) { await page.goBack().catch(() => {}); await sleep(800); }
        if (!(await st()).monitor) { await openRow(run.key); }
        recovered++;
      }
      if ((await st()).focus) { await page.evaluate(() => document.activeElement.blur()); }
    }
    ok('no control folds', foldedBy.length === 0, `${tapped} controls tapped${unhittable ? `, ${unhittable} hidden behind others` : ''}${recovered ? `, ${recovered} opened a view or sheet (closed again)` : ''}${missed ? `, ${missed} taps reached something else twice (not counted)` : ''}${foldedBy.length ? '; FOLDED BY ' + foldedBy.join(', ') : ''}`);

    // A plain tap folds; the button unfolds with the cursor in the field.
    if (!(await tapPlain())) { ok('plain tap folds', false, 'no plain text on screen'); await page.screenshot({ path: `${outDir}/${cfg.id}-${run.key.replace(/[^a-z0-9_-]/gi, '_').slice(0, 40)}-noplain.png` }); }
    else {
      s = await st(); ok('plain tap folds', s.folded);
      await page.getByTestId('phone-folded-composer-open').tap(); await sleep(300);
      s = await st(); ok('button unfolds with the field focused', !s.folded && s.focus);
      // Draft. Headless Chrome shows no on-screen keyboard: the field has focus but no keyboard, the case of a keyboard
      // put away with Back on Android (the founder's first-tap bug): the first tap folds, and the dot shows the draft.
      // The keyboard-up path (first tap closes it, second folds) is checked on the Android emulator (emulator-walk.mjs).
      await page.keyboard.type('A draft from the sweep');
      await tapPlain(); s = await st(); ok('field focused, no keyboard: first tap folds, dot shows the draft', s.folded && s.dot && !s.focus);
      await page.getByTestId('phone-folded-composer-open').tap(); await sleep(300);
      const keptDraft = await page.locator('[data-testid=agent-event-monitor-composer] textarea').inputValue();
      ok('draft kept', keptDraft === 'A draft from the sweep', keptDraft === 'A draft from the sweep' ? '' : `the box holds ${JSON.stringify(keptDraft)}`);
      await page.locator('[data-testid=agent-event-monitor-composer] textarea').fill('');
      // The last message clears the button: folded, at the bottom.
      await page.evaluate(() => document.activeElement.blur());
      await tapPlain();
      await page.evaluate(() => { const f = document.querySelector('.conv-feed'); f.scrollTop = f.scrollHeight; }); await sleep(500);
      const clear = await page.evaluate(() => {
        const btns = document.querySelector('[data-testid=phone-folded-composer]');
        if (!btns) return null;
        const top = Math.min(...[...btns.children].map((c) => c.getBoundingClientRect().top));
        const feed = document.querySelector('.conv-feed');
        const rows = feed.querySelectorAll('.conv-row');
        const last = rows[rows.length - 1];
        let bottom = 0, by = '';
        const name = (e) => `${e.tagName.toLowerCase()}.${[...e.classList].slice(0, 3).join('.')} "${(e.innerText || '').trim().slice(0, 30)}"`;
        const walker = document.createTreeWalker(last ?? feed, NodeFilter.SHOW_TEXT);
        // What shows: text clipped by its own scroll box (a long runtime message scrolls inside its box).
        const clipOf = (el) => { let limit = Infinity; for (let a = el; a && a !== feed; a = a.parentElement) { const o = getComputedStyle(a); if (/(auto|scroll|hidden|clip)/.test(o.overflowY)) limit = Math.min(limit, a.getBoundingClientRect().bottom); } return limit; };
        for (let n = walker.nextNode(); n; n = walker.nextNode()) {
          // Only text that shows: not screen-reader-only labels (1 px, clipped).
          if (!n.textContent.trim() || n.parentElement.closest('.sr-only')) continue;
          const range = document.createRange(); range.selectNodeContents(n);
          const limit = clipOf(n.parentElement);
          for (const r of range.getClientRects()) { const b = Math.min(r.bottom, limit); if (b > bottom) { bottom = b; by = name(n.parentElement); } }
        }
        for (const e of (last ?? feed).querySelectorAll('img,button,video,svg')) { const r = e.getBoundingClientRect(); if (r.height && r.bottom > bottom) { bottom = r.bottom; by = name(e); } }
        return { lastBottom: Math.round(bottom), buttonTop: Math.round(top), by, feedBottom: Math.round(feed.getBoundingClientRect().bottom), atEnd: Math.round(feed.scrollHeight - feed.clientHeight - feed.scrollTop) };
      });
      ok('last message clears the button', !!clear && clear.lastBottom <= clear.buttonTop, clear ? `last content ends at ${clear.lastBottom}, button top ${clear.buttonTop}${clear.lastBottom > clear.buttonTop ? ` (${clear.by}; feed bottom ${clear.feedBottom}, ${clear.atEnd}px from the end)` : ''}` : 'not folded');
      await page.screenshot({ path: `${outDir}/${cfg.id}-${run.key.replace(/[^a-z0-9_-]/gi, '_').slice(0, 40)}-folded.png` });
      // Stop while folded: send, fold, Stop, then it goes.
      await page.getByTestId('phone-folded-composer-open').tap(); await sleep(300);
      await page.keyboard.type('Sweep: please start'); await page.keyboard.press('Enter'); await sleep(1500);
      const afterSend = [];
      for (let i = 0; i < 2; i++) { await tapPlain(); s = await st(); afterSend.push(`tap ${i + 1}: ${lastPlain} -> folded ${s.folded}, focus ${s.focus}, monitor ${s.monitor}`); }
      if (!s.folded) { ok('Stop while folded', false, `did not fold after sending (${afterSend.join('; ')}; selection ${await page.evaluate(() => String(getSelection()).length)} chars)`); await page.screenshot({ path: `${outDir}/${cfg.id}-${run.key.replace(/[^a-z0-9_-]/gi, '_').slice(0, 40)}-nofold-after-send.png` }); }
      else if (!s.stop) r.notes.push('Stop while folded: n/a (this run did not start working on the sent message)');
      else {
        await page.getByTestId('phone-folded-composer-stop').tap(); await sleep(250);
        const during = await st();
        let gone = false;
        for (let i = 0; i < 12 && !gone; i++) { await sleep(500); gone = !(await st()).stop; }
        ok('Stop while folded', during.folded && (during.stopping || !during.stop) && gone, `stopping shown: ${during.stopping}, gone after stop: ${gone}`);
      }
    }
    if (errors.length) { r.notes.push('page errors: ' + errors.splice(0).join(' | ')); }
    appendFileSync(results, JSON.stringify(r) + '\n');
    console.log(cfg.id, r.run, JSON.stringify(r.checks));
  }
  await ctx.close();
}
await browser.close();

// Summary.
const lines = (await import('node:fs')).readFileSync(results, 'utf8').trim().split('\n').map((l) => JSON.parse(l));
let fails = 0;
for (const l of lines) {
  const failed = Object.entries(l.checks).filter(([, v]) => v === false).map(([k]) => k);
  fails += failed.length;
  summary.push(`${failed.length ? 'FAIL' : 'pass'}  ${l.config.padEnd(13)} ${l.run}${failed.length ? '  -> ' + failed.join('; ') : ''}`);
  for (const n of l.notes) summary.push(`        ${n}`);
}
summary.unshift(`${lines.length} run screens, ${fails} failed checks`);
writeFileSync(`${outDir}/sweep-summary.txt`, summary.join('\n') + '\n');
console.log(summary.join('\n'));
