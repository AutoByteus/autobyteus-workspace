// API-18: the notice and the pinned Save/Cancel rows at narrow widths (1200, 1024, 800, 640, 390 px), English and Chinese,
// on a real node with a really signed-out Codex: the command variant (node cannot open a browser) and the button variant.
import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { createWorld, writeResult, test, waitFor, sleep, serverDir, ROOT, portFree } from './harness.mjs';

const { buildConfigurationProbePackage } = await import(pathToFileURL(path.join(serverDir, 'tests/fixtures/application-configuration/build-package.mjs')).href);
const outputDir = path.resolve(process.argv[2]);
const result = { startedAt: new Date().toISOString(), variants: {}, problems: [], errors: [] };
const WIDTHS = [1200, 1024, 800, 640, 390];
const HEIGHT = 760;

/** Everything of the notice and of the two Save/Cancel rows that sticks out of the window or of its box, or is cut off. */
const measure = (page) => page.evaluate(() => {
  const problems = [];
  const width = window.innerWidth;
  const scroller = document.querySelector('[data-testid="application-setup-phase"]');
  const overflow = { document: document.documentElement.scrollWidth - document.documentElement.clientWidth, setup: scroller ? scroller.scrollWidth - scroller.clientWidth : null };
  const named = ['application-launch-readiness-notice', 'application-launch-readiness-check-again', 'application-sign-in-button', 'application-sign-in-command', 'application-sign-in-copy', 'application-sign-in-problem',
    'application-launch-setup-slot-actions', 'application-configuration-actions', 'application-page-enter', 'application-page-entry-reason'];
  const boxes = {};
  for (const id of named) {
    const element = document.querySelector(`[data-testid="${id}"]`);
    if (!element) continue;
    const box = element.getBoundingClientRect();
    boxes[id] = { left: Math.round(box.left), right: Math.round(box.right), width: Math.round(box.width), height: Math.round(box.height) };
    if (box.left < -1 || box.right > width + 1) problems.push(`${id} is outside the window: ${Math.round(box.left)}..${Math.round(box.right)} of ${width}`);
    if (element.scrollWidth > element.clientWidth + 1 && getComputedStyle(element).overflowX !== 'visible') problems.push(`${id} cuts off content: ${element.scrollWidth} in ${element.clientWidth}`);
  }
  const notice = document.querySelector('[data-testid="application-launch-readiness-notice"]');
  if (notice) {
    const outer = notice.getBoundingClientRect();
    for (const child of notice.querySelectorAll('button, code, a, p, li, span')) {
      const box = child.getBoundingClientRect();
      if (box.width && (box.right > outer.right + 1 || box.left < outer.left - 1)) problems.push(`a ${child.tagName.toLowerCase()} sticks out of the notice: "${child.textContent.trim().slice(0, 40)}" ${Math.round(box.left)}..${Math.round(box.right)} of ${Math.round(outer.left)}..${Math.round(outer.right)}`);
    }
  }
  for (const id of ['application-launch-setup-slot-actions', 'application-configuration-actions']) {
    for (const button of document.querySelectorAll(`[data-testid="${id}"] button`)) {
      const box = button.getBoundingClientRect();
      if (box.left < -1 || box.right > width + 1) problems.push(`${id} button "${button.textContent.trim()}" is outside the window`);
      if (button.scrollWidth > button.clientWidth + 1) problems.push(`${id} button "${button.textContent.trim()}" is cut off`);
    }
  }
  return { width, overflow, boxes, problems };
});
const scanRows = (page) => page.evaluate(async () => {
  const scroller = document.querySelector('[data-testid="application-setup-phase"]');
  const parts = [['agent', 'application-launch-setup-slot', 'application-launch-setup-slot-actions'], ['settings', 'application-configuration-section', 'application-configuration-actions']];
  const max = scroller.scrollHeight - scroller.clientHeight;
  const problems = [];
  const edges = [];
  for (let top = 0; ; top += 80) {
    scroller.scrollTop = Math.min(top, max);
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const view = scroller.getBoundingClientRect();
    const rows = [];
    for (const [name, partId, rowId] of parts) {
      const part = document.querySelector(`[data-testid="${partId}"]`)?.getBoundingClientRect();
      const row = document.querySelector(`[data-testid="${rowId}"]`)?.getBoundingClientRect();
      if (!part || !row) continue;
      rows.push({ name, row });
      if (row.top < part.top - 1 || row.bottom > part.bottom + 1) problems.push(`the ${name} row leaves its part at scroll ${scroller.scrollTop}`);
      const onScreen = part.bottom > view.top && part.top < Math.min(view.bottom, window.innerHeight);
      const room = part.top + row.height <= Math.min(view.bottom, window.innerHeight);
      // A sticky row cannot rise above the content of the element that holds it: only flag it when that element leaves room.
      const rowElement = document.querySelector(`[data-testid="${rowId}"]`);
      const holder = rowElement.parentElement;
      const style = getComputedStyle(holder);
      const floor = holder.getBoundingClientRect().top + parseFloat(style.borderTopWidth) + parseFloat(style.paddingTop) + parseFloat(getComputedStyle(rowElement).marginTop);
      const viewBottom = Math.min(view.bottom, window.innerHeight);
      const below = row.bottom - viewBottom;
      if (onScreen && room && below > 1) {
        const note = `the ${name} row ends ${Math.round(below)}px below the view at scroll ${scroller.scrollTop}; ${Math.round(viewBottom - part.top)}px of its section is visible; the row sits ${Math.round(row.top - floor)}px below the highest place its holder allows`;
        if (floor + row.height <= viewBottom - 1) problems.push(note); else edges.push(note);
      }
    }
    if (rows.length === 2 && rows[0].row.top < rows[1].row.bottom - 1 && rows[1].row.top < rows[0].row.bottom - 1) problems.push(`the two rows overlap at scroll ${scroller.scrollTop}`);
    if (top >= max) break;
  }
  scroller.scrollTop = 0;
  return { scrollable: max > 0, problems: [...new Set(problems)], sectionJustEntering: [...new Set(edges)] };
});

const world = await createWorld('narrow', outputDir, { browser: false });
try {
  await world.startBackend();
  const built = buildConfigurationProbePackage({ destination: path.join(world.owned, 'package-narrow'), applicationId: 'narrow-probe', runtimeKind: 'codex_app_server', model: 'gpt-5.6-luna',
    fields: [{ key: 'note', label: 'Note', kind: 'text', required: false, maxLength: 80 }, { key: 'sites', label: 'Sites to search', kind: 'multiChoice', default: [], options: [{ value: 'reddit', label: 'Reddit' }, { value: 'hn', label: 'Hacker News' }] }] });
  const manifest = JSON.parse(await fs.readFile(built.manifestPath, 'utf8'));
  manifest.name = 'Brief Studio';
  manifest.executionResourceSlots[0].required = true;
  manifest.executionResourceSlots[0].name = 'Brief Studio team';
  await fs.writeFile(built.manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
  await world.importPackage(built.packageRoot);
  const id = (await world.applications()).find((app) => app.localApplicationId === 'narrow-probe').id;
  await world.startFrontend();

  const sweep = async (variant) => {
    for (const locale of ['en', 'zh-CN']) {
      const page = await world.openStudio({ locale, width: 1200, height: HEIGHT });
      await world.openApplication(page, id);
      await page.locator(test(variant === 'command' ? 'application-sign-in-command' : 'application-sign-in-button')).waitFor({ timeout: 90000 });
      for (const width of WIDTHS) {
        await page.setViewportSize({ width, height: HEIGHT });
        await sleep(500);
        await page.evaluate(() => { document.querySelector('[data-testid="application-setup-phase"]').scrollTop = 0; });
        await page.locator(test('application-launch-readiness-notice')).scrollIntoViewIfNeeded();
        const measured = await measure(page);
        result.variants[`${variant}-${locale}-${width}`] = measured;
        for (const problem of measured.problems) result.problems.push(`${variant} ${locale} ${width}px: ${problem}`);
        await page.screenshot({ path: path.join(outputDir, `API-18-${variant}-${locale}-${width}.png`) });
      }
      // unsaved changes in both parts, then the same widths: the pinned rows
      await page.setViewportSize({ width: 1200, height: HEIGHT });
      const runtime = page.locator(`${test('application-launch-setup-slot')} select`).first();
      await runtime.selectOption('claude_agent_sdk');
      await page.locator(`${test('application-configuration-field-sites')} input[type="checkbox"]`).first().click();
      await page.locator(test('application-launch-setup-slot-actions')).waitFor({ timeout: 60000 });
      await page.locator(test('application-configuration-actions')).waitFor({ timeout: 60000 });
      for (const width of WIDTHS) {
        await page.setViewportSize({ width, height: HEIGHT });
        await sleep(500);
        const rows = await scanRows(page);
        const measured = await measure(page);
        result.variants[`${variant}-${locale}-${width}-unsaved`] = { rows, overflow: measured.overflow, problems: measured.problems };
        for (const problem of [...rows.problems, ...measured.problems]) result.problems.push(`${variant} ${locale} ${width}px unsaved: ${problem}`);
        await page.evaluate(() => { document.querySelector('[data-testid="application-setup-phase"]').scrollTop = 220; });
        await sleep(300);
        await page.screenshot({ path: path.join(outputDir, `API-18-${variant}-${locale}-${width}-unsaved-rows.png`) });
      }
      result.variants[`${variant}-${locale}-pageErrors`] = page.pageErrors;
      await page.context().close();
    }
  };
  await sweep('command');
  await world.stopBackend();
  world.backendEnv.BROWSER = '/bin/true';
  await world.startBackend();
  await sweep('button');

  // Round 2 (SR-010): the two lines the notice can add under the sign-in button, at the same widths.
  await world.stopBackend();
  world.backendEnv.BROWSER = path.join(world.owned, 'browser-recorder'); // keeps the sign-in URL, to decline it
  await world.startBackend();
  const openAt = async (locale) => {
    const page = await world.openStudio({ locale, width: 1200, height: HEIGHT });
    await world.openApplication(page, id);
    await page.locator(test('application-sign-in-button')).waitFor({ timeout: 90000 });
    return page;
  };
  const widthsOf = async (variant, locale, page) => {
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: HEIGHT });
      await sleep(500);
      await page.locator(test('application-sign-in-problem')).scrollIntoViewIfNeeded();
      const measured = await measure(page);
      measured.said = await page.locator(test('application-sign-in-problem')).innerText();
      measured.command = await page.locator(test('application-sign-in-command')).allInnerTexts();
      result.variants[`${variant}-${locale}-${width}`] = measured;
      for (const problem of measured.problems) result.problems.push(`${variant} ${locale} ${width}px: ${problem}`);
      await page.screenshot({ path: path.join(outputDir, `API-18-${variant}-${locale}-${width}.png`) });
    }
    result.variants[`${variant}-${locale}-pageErrors`] = page.pageErrors;
  };
  const first = await openAt('en');
  await first.locator(test('application-sign-in-button')).click();
  const url = new URL(await waitFor('the CLI opening its sign-in page', async () => (await fs.readFile(world.browserRecord, 'utf8').catch(() => '')).split('\n').filter(Boolean)[0] ?? null, 30000));
  const callback = new URL(url.searchParams.get('redirect_uri')); // used for the decline only, never recorded
  callback.searchParams.set('error', 'access_denied');
  callback.searchParams.set('state', url.searchParams.get('state'));
  await fetch(callback, { redirect: 'manual' });
  await first.locator(test('application-sign-in-problem')).waitFor({ timeout: 40000 });
  await waitFor('the sign-in port is free again', () => portFree(1455), 20000);
  await widthsOf('did-not-finish', 'en', first);
  const zh = await openAt('zh-CN');
  await zh.locator(test('application-sign-in-problem')).waitFor({ timeout: 40000 });
  await widthsOf('did-not-finish', 'zh-CN', zh);
  await first.context().close();
  await zh.context().close();
  // the node stops with the pages open; the press cannot start
  const pages = [['en', await openAt('en')], ['zh-CN', await openAt('zh-CN')]];
  await world.stopBackend();
  for (const [locale, page] of pages) {
    await page.setViewportSize({ width: 1200, height: HEIGHT });
    await page.locator(test('application-sign-in-button')).click();
    await page.locator(test('application-sign-in-command')).waitFor({ timeout: 60000 });
    await widthsOf('not-started', locale, page);
    await page.context().close();
  }
} catch (error) {
  result.errors.push({ error: error.stack ?? String(error) });
} finally {
  await world.close();
}
result.finishedAt = new Date().toISOString();
await writeResult(path.join(outputDir, 'narrow.json'), result);
console.log(JSON.stringify({ errors: result.errors.map((e) => e.error.split('\n')[0]), problems: result.problems.length, file: path.join(outputDir, 'narrow.json') }));
process.exit(result.errors.length ? 1 : 0);
