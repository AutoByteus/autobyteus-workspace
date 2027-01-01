// phone-fold-composer-836 implementation proof (design step 7b; AC-002, AC-003, AC-004, AC-007; UC-011, 012, 014…016):
// the keyboard-taking phone screens on an Android emulator with its real on-screen keyboard (Gboard), in Chrome or in the
// Android app's WebView. Built on Product's round-2 emulator walk: every focusing tap is a real touch (`adb shell input
// tap`), so the browser's keyboard, focus and resize behave as on a phone; the page is read (state, positions) and
// navigated through DevTools. Kept with the ticket as evidence (not a test suite).
//
// For each screen with the keyboard up it records:
//   resized  the layout viewport shrank with the keyboard (innerHeight == visualViewport.height): the page resized for it
//            (interactive-widget=resizes-content), rather than panning (innerHeight stays, visualViewport shrinks);
//   keyboard the visible height is clearly reduced (a keyboard is up);
//   header   the screen's header (or the sheet's title) is inside the visible area;
//   field    the focused field is inside the visible area, above the keyboard.
//
//   SERIAL=emulator-5584 [RELAUNCH='<shell command that reopens the browser or app>'] PW_FROM=<playwright-core node_modules> \
//     node device-walk-836.mjs <devtoolsPort> <demoBase> <pairingBase> <outPrefix>
// demoBase: the demo build as the phone sees it (http://localhost:8836/ in Chrome; the app's node page in the app).
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';

const require = createRequire(process.env.PW_FROM + '/');
const { chromium } = require('playwright-core');
const [devtoolsPort, demoBase, pairingBase, out] = process.argv.slice(2);
const serial = process.env.SERIAL ?? 'emulator-5584';
const adb = (...args) => execFileSync('adb', ['-s', serial, ...args]);
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const results = [];

let browser;
let page;
let base = null;
/** The tab on screen, through DevTools; reconnects when the page or the browser went away (relaunched by the caller). */
const connect = async () => {
  browser = await chromium.connectOverCDP(`http://127.0.0.1:${devtoolsPort}`);
  const pages = browser.contexts()[0].pages();
  for (const extra of pages.slice(1)) await extra.close().catch(() => {});
  page = pages[0];
  await page.bringToFront().catch(() => {});
};
await connect();
const ensurePage = async () => {
  if (page && !page.isClosed()) return;
  console.log('note  the page went away; reopening the browser and reconnecting');
  if (process.env.RELAUNCH) execFileSync('sh', ['-c', process.env.RELAUNCH]);
  await sleep(8000);
  base = null;
  await connect();
};

// --- Touch mechanics (Product's emulator walk): where the page starts on the screen, by one swallowed calibration touch.
base = null;
const contentTop = async () => {
  if (base === null) {
    await page.evaluate(() => {
      window.__calib = null;
      const swallow = (event) => { event.preventDefault(); event.stopPropagation(); };
      addEventListener('touchstart', (event) => { window.__calib = event.touches[0].clientY; swallow(event); }, { capture: true, passive: false, once: true });
      for (const type of ['touchend', 'click', 'pointerdown', 'pointerup', 'mousedown', 'mouseup']) addEventListener(type, swallow, { capture: true, passive: false });
      setTimeout(() => { for (const type of ['touchend', 'click', 'pointerdown', 'pointerup', 'mousedown', 'mouseup']) removeEventListener(type, swallow, { capture: true }); }, 1500);
    });
    adb('shell', 'input', 'tap', '540', '1200');
    await sleep(700);
    const { clientY, dpr } = await page.evaluate(() => ({ clientY: window.__calib, dpr: devicePixelRatio }));
    base = Math.round(1200 - clientY * dpr);
    await sleep(1200);
  }
  return base;
};
const tapCss = async (x, y) => {
  const geometry = await page.evaluate(() => ({ dpr: devicePixelRatio, top: visualViewport.offsetTop }));
  const top = await contentTop();
  adb('shell', 'input', 'tap', String(Math.round(x * geometry.dpr)), String(Math.round(top + (y - geometry.top) * geometry.dpr)));
  await sleep(1200);
};
const tapEl = async (selector) => {
  const point = await page.evaluate((s) => {
    const element = document.querySelector(s);
    if (!element) return null;
    element.scrollIntoView({ block: 'center' });
    const box = element.getBoundingClientRect();
    return { x: box.left + Math.min(box.width / 2, 60), y: box.top + box.height / 2 };
  }, selector);
  if (!point) throw new Error(`no ${selector}`);
  await tapCss(point.x, point.y);
};
const click = async (selector) => {
  const found = await page.evaluate((s) => { const element = document.querySelector(s); if (!element) return false; element.click(); return true; }, selector);
  if (!found) throw new Error(`no ${selector}`);
  await sleep(1500);
};
const keyboardAway = async () => { adb('shell', 'input', 'keyevent', '111'); await sleep(500); await page.evaluate(() => document.activeElement?.blur()); await sleep(800); };
const shot = (name) => writeFileSync(`${out}-${name}.png`, adb('exec-out', 'screencap', '-p'));

// --- What the screen shows with the keyboard up.
let fullHeight = 0;
const state = (headerSelector) => page.evaluate((hs) => {
  const visible = visualViewport.height;
  const inView = (element) => { if (!element) return null; const r = element.getBoundingClientRect(); return r.top >= -1 && r.bottom <= visible + 1 && r.height > 0; };
  const active = document.activeElement;
  const header = hs ? document.querySelector(hs) : (document.querySelector('header') ?? null);
  return {
    innerHeight, visible: Math.round(visible), scrollY: Math.round(scrollY),
    focus: active ? `${active.tagName.toLowerCase()}${active.dataset?.testid ? '#' + active.dataset.testid : active.id ? '#' + active.id : ''}` : 'none',
    header: inView(header), headerTop: header ? Math.round(header.getBoundingClientRect().top) : null,
    field: active && active !== document.body ? inView(active) : null,
    fieldBottom: active && active !== document.body ? Math.round(active.getBoundingClientRect().bottom) : null,
    folded: !!document.querySelector('[data-testid=phone-folded-composer]'),
    dot: !!document.querySelector('[data-testid=phone-folded-composer-waiting]'),
    stop: document.querySelector('[data-testid=phone-folded-composer-stop]')?.getAttribute('aria-busy') === 'true' ? 'stopping' : document.querySelector('[data-testid=phone-folded-composer-stop]') ? 'shown' : 'none',
  };
}, headerSelector);
const record = async (step, headerSelector, expect = {}) => {
  await sleep(600);
  const s = await state(headerSelector);
  const checks = {};
  if (expect.keyboard) {
    checks.keyboard = s.visible < fullHeight - 150;
    checks.resized = Math.abs(s.innerHeight - s.visible) <= 2;
    checks.header = s.header === true;
    checks.field = s.field === true;
  }
  for (const [key, value] of Object.entries(expect)) if (key !== 'keyboard') checks[key] = s[key] === value;
  const pass = Object.values(checks).every(Boolean);
  results.push({ step, pass, checks, state: s });
  console.log(`${pass ? 'pass' : 'FAIL'}  ${step.padEnd(44)} ${JSON.stringify(checks)} ${JSON.stringify(s)}`);
  shot(String(results.length).padStart(2, '0') + '-' + step.replace(/[^a-z0-9]+/gi, '-').slice(0, 40));
  return s;
};
/** A point on plain conversation text, inside the visible feed (Product's walk). */
const plain = () => page.evaluate(() => {
  const acts = 'a,button,input,textarea,summary,label,img,video,[role="button"],[role="link"],[tabindex]:not([tabindex="-1"]),.cursor-pointer';
  const feed = document.querySelector('.conv-feed');
  const f = feed.getBoundingClientRect();
  const walker = document.createTreeWalker(feed, NodeFilter.SHOW_TEXT);
  const points = [];
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (!n.textContent.trim() || n.parentElement.closest(acts)) continue;
    const range = document.createRange(); range.selectNodeContents(n);
    for (const r of range.getClientRects()) if (r.width > 12 && r.top > f.top + 8 && r.bottom < Math.min(f.bottom, visualViewport.height) - 8) points.push({ x: r.left + Math.min(r.width / 2, 40), y: r.top + r.height / 2 });
  }
  return points[Math.floor(points.length / 2)] ?? null;
});
const tapPlain = async () => { const p = await plain(); if (!p) throw new Error('no plain text'); await tapCss(p.x, p.y); };

const toDemo = async () => {
  await ensurePage();
  await page.goto(demoBase); await sleep(6000);
  if (!(await page.getByTestId('mobile-run-list').count())) { await page.reload(); await sleep(8000); }
  fullHeight = await page.evaluate(() => visualViewport.height);
};
const openRun = async (name) => {
  await toDemo();
  await page.evaluate((n) => { [...document.querySelectorAll('[data-testid=mobile-run-name]')].find((e) => e.innerText.trim() === n)?.click(); }, name);
  await sleep(3000);
};
const runMenu = async (item) => { await click('[data-testid=mobile-run-menu-button]'); await click(`[data-testid=${item}]`); };

// ===== The run screen (UC-002; AC-002, AC-003, AC-004; VIS-007/008) =====
await keyboardAway();
await openRun('Daily Assistant');
console.log('page starts at screen px', await contentTop(), '| full visible height', fullHeight);
await record('run: opened, box open', '[data-testid=mobile-run-screen] header', { folded: false });
await tapPlain();
await record('run: plain tap folds', '[data-testid=mobile-run-screen] header', { folded: true });
await tapEl('[data-testid=phone-folded-composer-open]');
await record('run: keyboard button: box, cursor, keyboard', '[data-testid=mobile-run-screen] header', { keyboard: true, folded: false });
adb('shell', 'input', 'keyevent', '4'); await sleep(1500);
await tapPlain();
await record('run: after Back, first tap folds', '[data-testid=mobile-run-screen] header', { folded: true });
await tapEl('[data-testid=phone-folded-composer-open]');
adb('shell', 'input', 'text', 'Draft%sfrom%sthe%semulator'); await sleep(900);
await record('run: typed, keyboard up', '[data-testid=mobile-run-screen] header', { keyboard: true });
await tapPlain();
await record('run: first tap with keyboard closes it only', '[data-testid=mobile-run-screen] header', { folded: false });
await tapPlain();
await record('run: second tap folds, dot shows', '[data-testid=mobile-run-screen] header', { folded: true, dot: true });
await tapEl('[data-testid=phone-folded-composer-open]');
const draft = await page.evaluate(() => document.querySelector('[data-testid=agent-event-monitor-composer] textarea')?.value);
results.push({ step: 'run: draft kept after fold and unfold', pass: draft === 'Draft from the emulator', checks: { draft: draft === 'Draft from the emulator' }, state: { draft } });
console.log(`${draft === 'Draft from the emulator' ? 'pass' : 'FAIL'}  run: draft kept after fold and unfold        ${JSON.stringify({ draft })}`);
// Stop while folded: replace the draft, send, fold, Stop.
await page.evaluate(() => { const t = document.querySelector('[data-testid=agent-event-monitor-composer] textarea'); t.select(); });
adb('shell', 'input', 'keyevent', '67'); await sleep(400);
adb('shell', 'input', 'text', 'Please%sstart'); await sleep(600);
// Gboard's Enter adds a new line in the box; the send button sends (as Product's walk did).
await page.evaluate(() => { const button = [...document.querySelectorAll('[data-testid=agent-event-monitor-composer] button')].find((b) => b.classList.contains('bottom-2') && b.classList.contains('right-2')); button?.setAttribute('data-walk-send', '1'); });
await tapEl('[data-walk-send="1"]'); await sleep(1500);
for (let i = 0; i < 3 && !(await state()).folded; i++) await tapPlain();
const working = await record('run: folded while working, Stop shown', '[data-testid=mobile-run-screen] header', { folded: true, stop: 'shown' });
if (working.stop === 'shown') {
  await tapEl('[data-testid=phone-folded-composer-stop]'); await sleep(200);
  await record('run: Stop tapped', '[data-testid=mobile-run-screen] header', { folded: true });
  await sleep(4000);
  await record('run: Stop gone when stopped', '[data-testid=mobile-run-screen] header', { folded: true, stop: 'none' });
}
await keyboardAway();

// ===== New run and its sheets (UC-012) =====
await toDemo();
await click('[data-testid=mobile-new-run-button]');
await click('[data-testid=mobile-run-target-select-toggle]');
await tapEl('[data-testid=mobile-run-target-select-search]');
await record('new run: choice sheet search, keyboard up', '[data-testid=mobile-run-target-select-sheet] h2, [data-testid=mobile-run-target-select-sheet] header', { keyboard: true });
await keyboardAway(); await page.keyboard.press('Escape').catch(() => {}); await click('[data-testid=mobile-run-target-select-sheet] [data-testid=mobile-sheet-close]').catch(() => {});
await click('[data-testid=mobile-run-workspace-select-toggle]');
await tapEl('[data-testid=mobile-run-workspace-path-input]');
await record('new run: workspace path, keyboard up', '[data-testid=mobile-run-workspace-select-sheet] h2, [data-testid=mobile-run-workspace-select-sheet] header', { keyboard: true });
await keyboardAway(); await click('[data-testid=mobile-run-workspace-select-sheet] [data-testid=mobile-sheet-close]').catch(() => {});
// A text sheet: a model setting that takes a number or text, if the chosen model has one.
const textToggle = await page.evaluate(() => {
  const toggles = [...document.querySelectorAll('[data-testid$="-toggle"][aria-haspopup=dialog]')].filter((e) => /model-setting/.test(e.dataset.testid));
  return toggles[0]?.dataset.testid ?? null;
});
if (textToggle) {
  await click(`[data-testid="${textToggle}"]`);
  const input = await page.evaluate(() => [...document.querySelectorAll('[role=dialog] input:not([type=search])')].find((e) => e.getClientRects().length)?.id ?? null);
  if (input) { await tapEl(`#${input}`); await record(`new run: text sheet (${textToggle}), keyboard up`, '[role=dialog] h2', { keyboard: true }); }
  await keyboardAway(); await page.keyboard.press('Escape').catch(() => {});
} else {
  console.log('note  new run: no model setting with a text sheet on the chosen model');
}

// ===== A run's Settings: the same sheets (UC-012) =====
await openRun('Daily Assistant');
await runMenu('mobile-run-menu-settings');
await record('run settings: opened', null, {});

// ===== Files search (UC-014) =====
await openRun('Daily Assistant');
await runMenu('mobile-run-menu-files');
await click('[data-testid=mobile-files-search-open]');
await tapEl('[data-testid=mobile-files-search]');
await record('files: search, keyboard up', '[data-testid=mobile-files] header', { keyboard: true });
await keyboardAway();

// ===== Node desktop: Control and its keyboard (UC-015), and the tap point after the refit =====
await openRun('Daily Assistant');
await runMenu('mobile-run-menu-desktop');
await sleep(2500);
await click('[data-testid=mobile-node-desktop-mode]');
await sleep(1500);
// Record what noVNC sends (RFB PointerEvent: type 5, mask, x, y) and the remote desktop's size, through the page's socket.
await page.evaluate(() => {
  window.__pointers = [];
  // The demo's socket class defines send itself (noVNC requires it on the immediate prototype).
  const proto = window.WebSocket.prototype;
  const send = proto.send;
  proto.send = function patched(data) {
    try {
      const bytes = data instanceof ArrayBuffer ? new Uint8Array(data) : ArrayBuffer.isView(data) ? new Uint8Array(data.buffer, data.byteOffset, data.byteLength) : null;
      if (bytes && bytes[0] === 5 && bytes.length >= 6) window.__pointers.push({ mask: bytes[1], x: (bytes[2] << 8) | bytes[3], y: (bytes[4] << 8) | bytes[5] });
    } catch { /* recording only */ }
    return send.call(this, data);
  };
});
await tapEl('[data-testid=mobile-node-desktop-keyboard]');
const desktop = await record('node desktop: Control keyboard up', '[data-testid=mobile-node-desktop-status-bar]', { keyboard: true });
const picture = await page.evaluate(() => {
  const canvas = document.querySelector('[data-testid=mobile-node-desktop-picture] canvas') ?? document.querySelector('[data-testid=mobile-node-desktop-stage] canvas');
  if (!canvas) return null;
  const r = canvas.getBoundingClientRect();
  return { left: r.left, top: r.top, width: r.width, height: r.height, remoteWidth: canvas.width, remoteHeight: canvas.height, bottom: r.bottom, visible: visualViewport.height };
});
console.log('note  node desktop picture with the keyboard up', JSON.stringify(picture));
if (picture) {
  const fits = picture.bottom <= picture.visible + 1;
  // A known point: a quarter across and a third down the shown picture.
  const x = picture.left + picture.width / 4;
  const y = picture.top + picture.height / 3;
  await page.evaluate(() => { window.__pointers = []; });
  await tapCss(x, y);
  const sent = await page.evaluate(() => window.__pointers);
  const expected = { x: Math.round(picture.remoteWidth / 4), y: Math.round(picture.remoteHeight / 3) };
  const landed = sent.find((p) => p.mask & 1) ?? sent[0] ?? null;
  const close = landed && Math.abs(landed.x - expected.x) <= picture.remoteWidth * 0.02 && Math.abs(landed.y - expected.y) <= picture.remoteHeight * 0.03;
  results.push({ step: 'node desktop: picture refit whole above the keyboard; tap lands on the remote point', pass: fits && !!close, checks: { fits, tapLands: !!close }, state: { picture, expected, landed, sent: sent.slice(0, 4) } });
  console.log(`${fits && close ? 'pass' : 'FAIL'}  node desktop: refit and tap point ${JSON.stringify({ fits, expected, landed })}`);
  shot(String(results.length).padStart(2, '0') + '-node-desktop-tap-point');
  adb('shell', 'input', 'text', 'typed%son%sthe%snode'); await sleep(800);
  await record('node desktop: typing with keyboard up', '[data-testid=mobile-node-desktop-status-bar]', { keyboard: true });
}
await keyboardAway();

// ===== Node desktop clipboard paste (UC-016) =====
await click('[data-testid=mobile-node-desktop-clipboard-open]');
await sleep(800);
await tapEl('[data-testid=mobile-node-desktop-clipboard-paste-input]');
await record('node desktop: clipboard paste row, keyboard up', '[data-testid=mobile-node-desktop-clipboard] h2', { keyboard: true });
const sendVisible = await page.evaluate(() => { const b = document.querySelector('[data-testid=mobile-node-desktop-clipboard-send]'); if (!b) return null; const r = b.getBoundingClientRect(); return r.top >= 0 && r.bottom <= visualViewport.height + 1; });
results.push({ step: 'node desktop: clipboard Send in view', pass: sendVisible === true, checks: { send: sendVisible === true }, state: {} });
console.log(`${sendVisible ? 'pass' : 'FAIL'}  node desktop: clipboard Send in view`);
await keyboardAway();

// ===== Pairing paste (UC-011) =====
if (pairingBase) {
  await page.goto(pairingBase); await sleep(7000);
  fullHeight = await page.evaluate(() => visualViewport.height);
  const hasPaste = await page.evaluate(() => !!document.querySelector('[data-testid=mobile-pairing-text]'));
  if (!hasPaste) {
    await page.evaluate(() => [...document.querySelectorAll('button,summary,[role=button]')].find((e) => /paste/i.test(e.innerText))?.click());
    await sleep(1200);
  }
  await tapEl('[data-testid=mobile-pairing-text]');
  await record('pairing: paste field, keyboard up', 'h1', { keyboard: true });
  const connectVisible = await page.evaluate(() => { const b = document.querySelector('[data-testid=mobile-paste-connect]'); if (!b) return null; const r = b.getBoundingClientRect(); return r.top >= 0 && r.bottom <= visualViewport.height + 1; });
  results.push({ step: 'pairing: Connect button above the keyboard', pass: connectVisible === true, checks: { connect: connectVisible === true }, state: {} });
  console.log(`${connectVisible ? 'pass' : 'FAIL'}  pairing: Connect button above the keyboard`);
  await keyboardAway();
}

writeFileSync(`${out}-results.json`, JSON.stringify(results, null, 1));
const failed = results.filter((r) => !r.pass);
console.log(`\n${results.length} steps, ${failed.length} failed${failed.length ? ': ' + failed.map((r) => r.step).join('; ') : ''}`);
await browser.close();
