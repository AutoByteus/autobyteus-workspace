// autobyteus-940 API/E2E: drive the isolated desktop instance built from the commit under test, over its own loopback
// control endpoint. AB940_INSTANCE names the file holding `isolated-app start`'s JSON; AB940_EVIDENCE the folder for
// screenshots and logs. The window's owner credential is held in memory only and never written or printed.
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const probes = path.dirname(fileURLToPath(import.meta.url));
export const worktree = path.resolve(probes, '../../../../../..');
export const evidence = process.env.AB940_EVIDENCE ?? path.dirname(probes);
const { chromium } = createRequire(path.join(worktree, 'autobyteus-web/package.json'))('playwright-core');

export const redact = (value) => String(typeof value === 'string' ? value : JSON.stringify(value))
  .replace(/(own|phn|abps)_[A-Za-z0-9_-]{8,}/g, '$1_<redacted>').replace(/access_token=[^&\s"]+/g, 'access_token=<redacted>');
export const log = (...parts) => console.log(redact(parts.map((part) => (typeof part === 'string' ? part : JSON.stringify(part))).join(' ')));
export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
export const until = async (label, check, ms = 60_000, step = 150) => {
  const end = Date.now() + ms;
  for (;;) {
    const value = await check().catch?.(() => null) ?? null;
    if (value) return value;
    if (Date.now() > end) throw new Error(`Timed out waiting for ${label}`);
    await sleep(step);
  }
};
export const check = (condition, label, detail) => {
  if (!condition) throw new Error(`ASSERT FAILED: ${label}${detail === undefined ? '' : ` | observed: ${redact(detail)}`}`);
  log('  ok:', label);
};

export const instance = () => JSON.parse(fs.readFileSync(process.env.AB940_INSTANCE, 'utf8')).result;
export const attach = async () => {
  const info = instance();
  const browser = await chromium.connectOverCDP(info.controlEndpoint);
  const context = browser.contexts()[0];
  return { info, browser, context };
};
const appPages = (context) => context.pages().filter((item) => !item.url().startsWith('devtools://'));
/** The window bound to the given node entry (the embedded one is `embedded-local`). */
export const windowOf = async (context, predicate) => until('the node window', async () => {
  for (const page of appPages(context)) {
    const entry = await page.evaluate(() => window.electronAPI?.getWindowContext?.()).catch(() => null);
    if (entry && predicate(entry)) { page.setDefaultTimeout(60_000); return page; }
  }
  return null;
}, 90_000);

/** GraphQL and REST of a node with the owner credential its own window sends (held in memory only). */
export const ownerApi = async (page, baseUrl) => {
  let credential = null;
  const listener = async (request) => {
    if (credential || !request.url().startsWith(baseUrl)) return;
    const value = (await request.allHeaders().catch(() => ({}))).authorization;
    if (value?.startsWith('Bearer own_')) credential = value.slice('Bearer '.length);
  };
  page.on('request', listener);
  await page.reload({ waitUntil: 'load' });
  await until('a window request carrying the owner credential', async () => credential, 90_000);
  page.off('request', listener);
  const headers = { authorization: `Bearer ${credential}` };
  return {
    credential: () => credential,
    gql: async (query, variables = {}) => {
      const response = await fetch(`${baseUrl}/graphql`, { method: 'POST', headers: { ...headers, 'content-type': 'application/json' }, body: JSON.stringify({ query, variables }) });
      return { status: response.status, ...(await response.json()) };
    },
    rest: async (method, route, init = {}) => {
      const response = await fetch(`${baseUrl}${route}`, { method, headers: { ...headers, ...init.headers }, body: init.body });
      return { status: response.status, text: (await response.text()).slice(0, 400) };
    },
  };
};

export const t = (id) => `[data-testid="${id}"]`;
export const shot = async (page, name) => { await page.screenshot({ path: path.join(evidence, `${name}.png`) }); log('  screenshot:', `${name}.png`); };
export const textOf = async (page, id) => (await page.locator(t(id)).first().innerText()).replace(/\s+/g, ' ').trim();

export const openApplications = async (page) => {
  if (!(await page.locator(t('applications-install-your-own')).isVisible().catch(() => false))) {
    await page.getByRole('link', { name: /^Applications$/ }).or(page.getByRole('button', { name: /^Applications$/ })).first().click();
  }
  await page.locator(t('applications-install-your-own')).waitFor();
};
export const openDialog = async (page) => {
  await openApplications(page);
  await page.locator(t('applications-install-your-own')).click();
  await page.locator(t('application-install-dialog')).waitFor();
};
export const dialogShape = async (page) => page.locator(t('application-install-dialog')).evaluate((dialog) => ({
  label: dialog.querySelector('label')?.innerText.trim() ?? null,
  inputs: [...dialog.querySelectorAll('input')].map((item) => item.type),
  buttons: [...dialog.querySelectorAll('button')].map((item) => item.innerText.trim() || `[${item.getAttribute('aria-label')}]`),
  placeholder: dialog.querySelector('input')?.getAttribute('placeholder') ?? null,
}));
export const submitPath = async (page, value) => {
  await page.locator(t('application-path-input')).fill(value);
  await page.locator(t('application-path-input')).press('Enter');
};
/** Submits a path the node refuses; returns the reason shown and checks the path stays and nothing else changed. */
export const refusalFor = async (page, value) => {
  await submitPath(page, value);
  await page.locator(t('application-install-error')).waitFor();
  await until('the field enabled again', async () => page.locator(t('application-path-input')).isEnabled());
  check(await page.locator(t('application-path-input')).inputValue() === value, 'the path stays in the field', value);
  return textOf(page, 'application-install-error');
};
export const cardOf = (page, name) => page.locator(t('application-card')).filter({ has: page.getByRole('heading', { name, exact: true }) });
/** Whether a frame is on screen: kept pages of other applications stay in the document, only hidden. */
const onScreen = async (frame) => {
  for (let item = frame; item.parentFrame(); item = item.parentFrame()) {
    if (!(await (await item.frameElement()).isVisible())) return false;
  }
  return true;
};
/** The marker the application on screen draws. */
export const buildMarker = async (page) => until('the application page', async () => {
  for (const frame of page.frames()) {
    const text = await frame.locator('#build-marker').innerText({ timeout: 500 }).catch(() => null);
    if (text && await onScreen(frame).catch(() => false)) return text;
  }
  return null;
}, 90_000);
/** From the Applications page: the card, then the application's own page with its settings. */
export const openApplicationPage = async (page, name) => {
  await openApplications(page);
  await cardOf(page, name).getByRole('button', { name: new RegExp(name) }).first().click();
  await page.locator(t('application-page-header')).waitFor();
};
/** From the application's page: Enter (full mode) and read what the application shows. */
export const enterAndRead = async (page) => {
  await page.locator(t('application-page-enter')).click();
  await page.locator(t('application-full-mode')).waitFor();
  return buildMarker(page);
};
