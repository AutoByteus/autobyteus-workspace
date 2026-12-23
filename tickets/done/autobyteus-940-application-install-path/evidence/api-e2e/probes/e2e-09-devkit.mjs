// E2E-09: the published `autobyteus-app dev --host studio` against the desktop app's own node: it imports the built folder
// by path and reloads it after a source edit. The published command sends no credential (FU-002 of
// application-configuration-follow-ups), so: first run directly (expected 401), then through a loopback proxy in this
// process that adds the owner credential (memory only). AB940_INSTANCE, AB940_WORK.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { attach, check, enterAndRead, log, openApplicationPage, openApplications, ownerApi, buildMarker, shot, t, until, windowOf } from './desktop.mjs';

const work = process.env.AB940_WORK;
const project = path.join(work, 'dk/work/rolefolder');
const cli = path.join(work, 'dk/tool/node_modules/.bin/autobyteus-app');
const env = { PATH: process.env.PATH, HOME: path.join(work, 'dk/home'), TMPDIR: work };
const source = path.join(project, 'src/frontend/app.ts');
const setMarker = (text) => fs.writeFileSync(source, fs.readFileSync(source, 'utf8').replace(/<p id="build-marker">[^<]*<\/p>/, `<p id="build-marker">${text}</p>`));

const { browser, context } = await attach();
const page = await windowOf(context, (entry) => entry.entryId === 'embedded-local');
const registry = await page.evaluate(() => window.electronAPI.getNodeRegistrySnapshot());
const base = registry.nodes.find((node) => node.id === 'embedded-local').baseUrl.replace(/\/$/, '');
const api = await ownerApi(page, base);

const run = (studioUrl) => {
  const child = spawn(cli, ['dev', '--host', 'studio', '--studio-url', studioUrl], { cwd: project, env });
  const out = { text: '' };
  for (const stream of [child.stdout, child.stderr]) stream.on('data', (chunk) => { out.text += chunk; process.stdout.write(`  devkit| ${chunk}`); });
  const exited = new Promise((resolve) => child.on('exit', resolve));
  return { child, out, exited };
};

setMarker('Dev build one');
const direct = run(base);
await Promise.race([direct.exited, until('the direct run to report', async () => /401|Unauthorized|ready|Error/i.test(direct.out.text), 180_000)]).catch(() => null);
direct.child.kill('SIGINT');
await direct.exited;
check(!direct.out.text.includes('Studio package ready'), 'without a credential the published command does not import', direct.out.text.slice(-300));
log('direct run ends with:', direct.out.text.trim().split('\n').slice(-3).join(' / '));

const seen = [];
const proxy = http.createServer((request, response) => {
  const target = new URL(request.url, base);
  const upstream = http.request(target, { method: request.method, headers: { ...request.headers, host: target.host, authorization: `Bearer ${api.credential()}` } }, (answer) => {
    seen.push(`${request.method} ${target.pathname} ${answer.statusCode}`);
    response.writeHead(answer.statusCode, answer.headers);
    answer.pipe(response);
  });
  upstream.on('error', (error) => { response.writeHead(502); response.end(String(error.message)); });
  request.pipe(upstream);
});
await new Promise((resolve) => proxy.listen(0, '127.0.0.1', resolve));
const dev = run(`http://127.0.0.1:${proxy.address().port}`);
try {
  await until('the package to be imported', async () => /Studio package ready: (\S+)/.test(dev.out.text), 240_000);
  const packageId = dev.out.text.match(/Studio package ready: (\S+)/)[1];
  log('imported as', packageId);
  await page.reload({ waitUntil: 'load' });
  await openApplicationPage(page, 'Role Folder');
  check(await enterAndRead(page) === 'Dev build one', 'the developer\'s folder application opens in the desktop app');
  await shot(page, 'E2E-09-dev-imported');

  setMarker('Dev build two');
  await until('the reload to finish', async () => dev.out.text.includes('Studio package reload complete'), 240_000);
  await openApplications(page);
  await openApplicationPage(page, 'Role Folder');
  await page.locator(t('application-page-enter')).click();
  await page.locator(t('application-full-mode')).waitFor();
  await page.locator(t('application-controls-menu-button-row')).or(page.locator(t('application-controls-menu-button-strip'))).first().click();
  await page.locator(t('application-controls-reload')).click();
  await until('the new build on screen', async () => (await buildMarker(page)) === 'Dev build two', 90_000, 1000);
  await shot(page, 'E2E-09-dev-reloaded');
  log('requests the developer command made:', [...new Set(seen)]);
  log('E2E-09 | Pass');
} finally {
  dev.child.kill('SIGINT');
  await dev.exited;
  proxy.close();
  await openApplications(page).catch(() => null);
  await browser.close();
}
