// Helper for the isolated-instance journeys (API-07, API-08): connect over CDP to the instance's control port and
// return its main page. Never call browser.close() (it would close the app); end with process.exit.
// Usage: node inst.mjs <controlPort> <step-module.mjs> [args...]
import { createRequire } from 'node:module';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const require = createRequire('/private/tmp/ab810-api/clone/autobyteus-web/package.json');
const { chromium } = require('playwright-core');
const [controlPort, stepFile, ...args] = process.argv.slice(2);
const browser = await chromium.connectOverCDP(`http://127.0.0.1:${controlPort}`);
const pages = browser.contexts().flatMap((c) => c.pages());
const page = pages.find((p) => !p.url().startsWith('devtools:')) ?? pages[0];
const errors = [];
page.on('pageerror', (e) => errors.push(`pageerror: ${e}`));
page.on('console', (m) => { if (m.type() === 'error') errors.push(`console.error: ${m.text()}`); });
page.on('response', async (r) => { if (r.status() >= 400) { let body = ''; try { body = (await r.text()).slice(0, 300); } catch {} errors.push(`HTTP ${r.status()} ${r.request().method()} ${r.url().replace(/^https?:\/\/[^/]+/, '').slice(0, 160)} ${body}`); } });
const step = await import(pathToFileURL(path.resolve(stepFile)).href);
let code = 0;
try {
  const out = await step.default({ browser, page, args, errors });
  console.log(JSON.stringify({ ok: true, out, errors }, null, 2));
} catch (error) {
  code = 1;
  console.log(JSON.stringify({ ok: false, error: String(error?.stack ?? error), errors }, null, 2));
}
process.exit(code);
