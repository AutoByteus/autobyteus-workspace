// phone-fold-composer-836 IMP-06 (the founder's question): in the Android app, does the run screen show a blank screen
// above the box, or lose its header, when the open box is tapped and the keyboard comes up? Run once on the page served
// with the base viewport and once with `interactive-widget=resizes-content`; nothing else differs. Every tap is a real
// touch (`adb shell input tap`); the page is read through the WebView's DevTools socket. Kept with the ticket as evidence.
//
//   SERIAL=emulator-5584 PW_FROM=<playwright-core node_modules> node app-keyboard-check-836.mjs <devtoolsPort> <runName> <outPrefix>
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';

const require = createRequire(process.env.PW_FROM + '/');
const { chromium } = require('playwright-core');
const [devtoolsPort, runName, out] = process.argv.slice(2);
const serial = process.env.SERIAL ?? 'emulator-5584';
const adb = (...args) => execFileSync('adb', ['-s', serial, ...args]);
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const shot = (name) => writeFileSync(`${out}-${name}.png`, adb('exec-out', 'screencap', '-p'));

const browser = await chromium.connectOverCDP(`http://127.0.0.1:${devtoolsPort}`);
const page = browser.contexts()[0].pages()[0];

// Where the page starts on the screen: one swallowed calibration touch (Product's emulator walk).
const contentTop = async () => {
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
  await sleep(1200);
  return Math.round(1200 - clientY * dpr);
};

const measure = () => page.evaluate(() => {
  const header = document.querySelector('[data-testid=mobile-run-screen] header') ?? document.querySelector('header');
  const box = document.querySelector('[data-testid=agent-event-monitor-composer]');
  const feed = document.querySelector('.conv-feed');
  const rect = (element) => (element ? element.getBoundingClientRect() : null);
  return {
    viewport: document.querySelector('meta[name=viewport]')?.content,
    innerHeight,
    visualViewportHeight: Math.round(visualViewport.height),
    visualViewportOffsetTop: Math.round(visualViewport.offsetTop),
    scrollY: Math.round(scrollY),
    focus: document.activeElement?.tagName.toLowerCase(),
    headerTop: rect(header) ? Math.round(rect(header).top) : null,
    headerShown: rect(header) ? rect(header).bottom > visualViewport.offsetTop && rect(header).top < visualViewport.offsetTop + visualViewport.height : null,
    boxTop: rect(box) ? Math.round(rect(box).top) : null,
    boxBottom: rect(box) ? Math.round(rect(box).bottom) : null,
    feedTop: rect(feed) ? Math.round(rect(feed).top) : null,
    feedBottom: rect(feed) ? Math.round(rect(feed).bottom) : null,
    conversationScrolls: feed ? feed.scrollHeight > feed.clientHeight + 1 : null,
  };
});

adb('shell', 'input', 'keyevent', '111');
await page.evaluate((name) => { [...document.querySelectorAll('[data-testid=mobile-run-name]')].find((e) => e.innerText.trim() === name)?.click(); }, runName);
await sleep(3500);
const top = await contentTop();
const before = await measure();
shot('1-open');
// Tap the open box's field, as a person does.
const field = await page.evaluate(() => { const t = document.querySelector('[data-testid=agent-event-monitor-composer] textarea'); const r = t.getBoundingClientRect(); return { x: r.left + 40, y: r.top + r.height / 2 }; });
const dpr = await page.evaluate(() => devicePixelRatio);
adb('shell', 'input', 'tap', String(Math.round(field.x * dpr)), String(Math.round(top + field.y * dpr)));
await sleep(2500);
const keyboardUp = await measure();
shot('2-box-tapped-keyboard-up');
adb('shell', 'input', 'keyevent', '4');
await sleep(1000);

const result = { runName, before, keyboardUp };
writeFileSync(`${out}.json`, JSON.stringify(result, null, 1));
console.log(JSON.stringify(result, null, 1));
await browser.close();
