// How an application's page can learn the user's language (autobyteus-1003): real browsers, real SDK builds, a sandboxed
// frame as AutoByteus makes it. OLD = the published SDK 0.9.1; NEW = the prototype (probes/page-language-prototype.diff).
// Run: node page-language-probe.mjs <old sdk node_modules dir> <new frontend dist> <main checkout> [chromium|webkit]
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { createRequire } from 'node:module';
const [oldModules, newDist, checkout, engine = 'chromium'] = process.argv.slice(2);
const esbuild = createRequire(path.join(checkout, 'autobyteus-application-devkit/package.json'))('esbuild');
const playwright = createRequire(path.join(checkout, 'autobyteus-web/package.json'))('playwright-core');
const work = fs.mkdtempSync(path.join(os.tmpdir(), 'page-language-'));
const page = `
import { startApplication } from "@autobyteus/application-frontend-sdk";
const texts = { en: "Your beds", "zh-CN": "你的花圃" };
const out = { shown: [], loadId: Math.random() };
window.__out = out;
startApplication({ rootElement: document.getElementById("app"), onBootstrapped: ({ rootElement, language }) => {
  rootElement.innerHTML = '<h1></h1><input>';
  const show = (tag) => { out.shown.push(tag); document.documentElement.lang = tag; rootElement.querySelector("h1").textContent = texts[tag] ?? texts.en; };
  if (!language) { out.shown.push("no language in this SDK"); rootElement.querySelector("h1").textContent = texts.en; return; }
  show(language.current()); language.onChange(show);
} });`;
fs.writeFileSync(path.join(work, 'page.mjs'), page);
const bundle = async (name, dist, nodePaths) => esbuild.build({ entryPoints: [path.join(work, 'page.mjs')], bundle: true, format: 'esm', outfile: path.join(work, `${name}.js`), nodePaths, alias: { '@autobyteus/application-frontend-sdk': dist }, logLevel: 'error' });
await bundle('old', path.join(oldModules, '@autobyteus/application-frontend-sdk/dist/index.js'), [oldModules]);
await bundle('new', path.join(newDist, 'index.js'), []);
const host = `<!doctype html><meta charset="utf-8"><iframe id="f" sandbox="allow-scripts allow-forms allow-modals" style="width:600px;height:300px"></iframe><script>
const q = new URLSearchParams(location.search), sdk = q.get('sdk'), mode = q.get('mode'), APP = 'garden__pkg__garden', LAUNCH = 'launch-1';
const f = document.getElementById('f');
const send = (eventName, payload) => f.contentWindow.postMessage({ channel: 'autobyteus.application.host', contractVersion: '4', eventName, payload }, '*');
window.sendLanguage = (language, launch = LAUNCH) => send('autobyteus.application.host.language', { applicationId: APP, iframeLaunchId: launch, language });
addEventListener('message', (e) => { if (e.source !== f.contentWindow || e.data?.eventName !== 'autobyteus.application.ui.ready') return;
  if (mode === 'event') { sendLanguage('en', 'another-launch'); sendLanguage('zh-CN'); sendLanguage('en', 'another-launch'); }
  const payload = { host: { origin: location.origin }, application: { applicationId: APP, localApplicationId: 'garden', packageId: 'pkg', name: 'Garden Planner' }, iframeLaunchId: LAUNCH, requestContext: { applicationId: APP },
    transport: { backendBaseUrl: location.origin + '/p/backend', backendNotificationsUrl: null, backendWebSocketBaseUrl: null, agentCommunicationWebSocketBaseUrl: null } };
  if (mode === 'key') payload.language = 'zh-CN';
  send('autobyteus.application.host.bootstrap', payload); });
f.src = '/page/' + sdk + '?' + new URLSearchParams({ autobyteusContractVersion: '4', autobyteusApplicationId: APP, autobyteusIframeLaunchId: LAUNCH, autobyteusHostOrigin: location.origin });
</script>`;
const pageHtml = (sdk) => `<!doctype html><meta charset="utf-8"><main id="app"></main><script>
window.__texts = []; new MutationObserver(() => { const t = document.querySelector('#app h1')?.textContent; if (t && __texts.at(-1) !== t) __texts.push(t); }).observe(document, { childList: true, subtree: true, characterData: true });
</script><script type="module" src="/${sdk}.js"></script>`;
const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  const cors = { 'access-control-allow-origin': '*' };
  if (url.pathname === '/host') return res.writeHead(200, { 'content-type': 'text/html' }).end(host);
  if (url.pathname.startsWith('/page/')) return res.writeHead(200, { 'content-type': 'text/html' }).end(pageHtml(url.pathname.slice(6)));
  if (/^\/(old|new)\.js$/.test(url.pathname)) return res.writeHead(200, { 'content-type': 'text/javascript', ...cors }).end(fs.readFileSync(path.join(work, url.pathname)));
  if (url.pathname === '/_autobyteus/bootstrap') return res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({ contractVersion: '1', application: { applicationId: 'garden__pkg__garden', localApplicationId: 'garden', packageId: 'pkg', name: 'Garden Planner' }, transportPaths: { backendBasePath: '/_autobyteus/backend', backendNotificationsPath: null, backendWebSocketBasePath: null, agentCommunicationWebSocketBasePath: null } }));
  res.writeHead(404).end();
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const origin = `http://127.0.0.1:${server.address().port}`;
const browser = await playwright[engine].launch({ headless: true });
const results = [];
const read = async (frame) => frame.evaluate(() => ({ told: window.__out.shown, screens: window.__texts, htmlLang: document.documentElement.lang, input: document.querySelector('input')?.value ?? null, loadId: window.__out.loadId }));
const open = async (sdk, mode, locale) => {
  const context = await browser.newContext({ locale }); const tab = await context.newPage();
  await tab.goto(`${origin}/host?sdk=${sdk}&mode=${mode}`); await tab.waitForTimeout(700);
  return { tab, frame: tab.frames().find((f) => f.url().includes('/page/')), context };
};
const record = (id, ok, seen) => { results.push(ok); console.log(`${ok ? 'Pass' : 'FAIL'} ${id}\n     ${JSON.stringify(seen)}`); };
{ const { frame, context } = await open('old', 'key', 'en-US'); const r = await read(frame);
  record('P1 page of SDK 0.9.1, `language` added to the start message: the page does not start', r.screens[0] !== 'Your beds' && r.told.length === 0, { ...r, lastScreen: await frame.evaluate(() => document.querySelector('#app').innerText.slice(0, 160)) }); await context.close(); }
{ const { tab, frame, context } = await open('old', 'event', 'en-US'); await tab.evaluate(() => sendLanguage('en')); await tab.waitForTimeout(200); const r = await read(frame);
  record('P2 page of SDK 0.9.1, language as its own message: starts and works as before', r.screens.at(-1) === 'Your beds', r); await context.close(); }
{ const { tab, frame, context } = await open('new', 'event', 'en-US'); const first = await read(frame); await frame.fill('input', 'my note');
  await tab.evaluate(() => sendLanguage('en')); await tab.waitForTimeout(200); const then = await read(frame);
  record('P3 new SDK: first own screen Chinese (never English), then a switch without a reload; another launch\'s message ignored',
    JSON.stringify(first.told) === '["zh-CN"]' && !first.screens.includes('Your beds') && then.screens.at(-1) === 'Your beds' && then.input === 'my note' && then.loadId === first.loadId, { first, then }); await context.close(); }
{ const { frame, context } = await open('new', 'silent', 'zh-CN'); const r = await read(frame);
  record('P4 new SDK, an AutoByteus that says nothing: the browser\'s language', JSON.stringify(r.told) === '["zh-CN"]', r); await context.close(); }
{ const context = await browser.newContext({ locale: 'zh-CN' }); const tab = await context.newPage(); await tab.goto(`${origin}/page/new`); await tab.waitForTimeout(500); const r = await read(tab.mainFrame());
  record('P5 new SDK, standalone: the browser\'s language', JSON.stringify(r.told) === '["zh-CN"]' && r.screens.at(-1) === '你的花圃', r); await context.close(); }
console.log(`${engine} ${browser.version()}: ${results.filter(Boolean).length}/${results.length}`);
await browser.close(); server.close(); fs.rmSync(work, { recursive: true });
process.exitCode = results.every(Boolean) ? 0 : 1;
