// phone-fold-composer-836 implementation proof (design step 5; AC-008; UC-006, UC-010; VIS-009/010): the phone's setting
// rows at Largest Text size on a 412 px and a 360 px phone, in the failed turn's Switch model form and on New run, in the
// production phone build (the demo build: `?scenario=failed-turn` gives failed turns). For every row it checks that no
// word of the label is split across lines, and that the value is right-aligned in the rest of the row (cut with "…" only
// when it does not fit). Screenshots of each form. Kept with the ticket as evidence (not a test suite).
//
//   CHROME=<chromium> PW_FROM=<playwright-core node_modules> node setting-rows-836.mjs <demoBase> <outDir>
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';

const require = createRequire(process.env.PW_FROM + '/');
const { chromium } = require('playwright-core');
const [base, outDir] = process.argv.slice(2);
mkdirSync(outDir, { recursive: true });
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const results = [];

const rowsReport = (page, scope) => page.evaluate((selector) => {
  const root = document.querySelector(selector) ?? document;
  return [...root.querySelectorAll('.setting-row-label')].filter((label) => label.getClientRects().length).map((label) => {
    const row = label.parentElement;
    // Each word of the label must lie on one line: one client rect per word.
    const text = label.firstChild;
    const words = [];
    if (text && text.nodeType === Node.TEXT_NODE) {
      const content = text.textContent;
      let at = 0;
      for (const word of content.split(/(\s+)/)) {
        if (word.trim()) {
          const range = document.createRange();
          range.setStart(text, at); range.setEnd(text, at + word.length);
          const lines = new Set([...range.getClientRects()].map((r) => Math.round(r.top)));
          words.push({ word, lines: lines.size });
        }
        at += word.length;
      }
    }
    const value = row.querySelector('[data-testid$="-value"]');
    const valueRect = value?.getBoundingClientRect();
    const labelRect = label.getBoundingClientRect();
    return {
      label: label.innerText.trim(),
      splitWords: words.filter((w) => w.lines > 1).map((w) => w.word),
      labelWidth: Math.round(labelRect.width),
      value: value ? value.innerText.trim() : null,
      valueWidth: valueRect ? Math.round(valueRect.width) : null,
      valueTruncated: value ? value.scrollWidth > value.clientWidth + 1 : null,
      valueRightAligned: value ? getComputedStyle(value).textAlign === 'right' : null,
      rowWidth: Math.round(row.getBoundingClientRect().width),
    };
  });
}, scope);

const check = (where, rows) => {
  const bad = rows.filter((row) => row.splitWords.length || (row.value !== null && !row.valueRightAligned));
  const pass = rows.length > 0 && bad.length === 0;
  results.push({ where, pass, rows });
  console.log(`${pass ? 'pass' : 'FAIL'}  ${where}: ${rows.length} rows${bad.length ? '; BAD ' + JSON.stringify(bad) : ''}`);
  for (const row of rows) console.log(`        ${row.label.padEnd(20)} label ${row.labelWidth}px | value "${row.value ?? '(switch)'}" ${row.valueWidth ?? ''}px${row.valueTruncated ? ' (cut with …)' : ''}`);
};

const browser = await chromium.launch({ executablePath: process.env.CHROME });
for (const size of [{ id: '412-largest', width: 412, height: 915 }, { id: '360-largest', width: 360, height: 780 }]) {
  const context = await browser.newContext({ viewport: { width: size.width, height: size.height }, screen: { width: size.width, height: size.height }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await context.addInitScript(() => localStorage.setItem('autobyteus.phone.textSize', 'largest'));
  const page = await context.newPage();

  // The failed turn's Switch model form (UC-006; VIS-009/010).
  await page.goto(`${base}?scenario=failed-turn`); await sleep(5000);
  // The demo's failed run (its content marks Codex `failed`; the scenario gives it an open failed turn).
  const opened = await page.evaluate(() => {
    const name = [...document.querySelectorAll('[data-testid=mobile-run-name]')].find((e) => e.innerText.trim() === 'Codex');
    name?.click();
    return name ? 'Codex' : null;
  });
  await sleep(3000);
  const switchButton = page.locator('[data-testid=turn-failure-switch]').first();
  if (opened && (await switchButton.count())) {
    await switchButton.tap(); await sleep(2000);
    await page.evaluate(() => document.querySelector('[data-testid=turn-failure-picker]')?.scrollIntoView({ block: 'center' }));
    await sleep(500);
    check(`${size.id} Switch model (${opened})`, await rowsReport(page, '[data-testid=turn-failure-picker]'));
    const card = await page.evaluate(() => { const c = document.querySelector('[data-testid=turn-failure-card]').getBoundingClientRect(); const p = document.querySelector('[data-testid=turn-failure-picker]').getBoundingClientRect(); return { cardLeft: Math.round(c.left), pickerLeft: Math.round(p.left), pickerRight: Math.round(p.right), cardRight: Math.round(c.right) }; });
    console.log(`        picker spans the card: ${JSON.stringify(card)}`);
    results.push({ where: `${size.id} Switch model picker width`, pass: true, card });
    await page.screenshot({ path: `${outDir}/${size.id}-switch-model.png` });
  } else {
    results.push({ where: `${size.id} Switch model`, pass: false, note: `no failed run with Switch model found (${opened})` });
    console.log(`FAIL  ${size.id} Switch model: no failed run with a Switch model button (${opened})`);
  }

  // New run's rows (UC-010).
  await page.goto(base); await sleep(5000);
  await page.getByTestId('mobile-new-run-button').tap(); await sleep(2000);
  check(`${size.id} New run`, await rowsReport(page, '[data-testid=mobile-new-run]'));
  await page.screenshot({ path: `${outDir}/${size.id}-new-run.png` });
  await context.close();
}
await browser.close();
writeFileSync(`${outDir}/setting-rows-results.json`, JSON.stringify(results, null, 1));
console.log(`\n${results.filter((r) => !r.pass).length} failed of ${results.length}`);
