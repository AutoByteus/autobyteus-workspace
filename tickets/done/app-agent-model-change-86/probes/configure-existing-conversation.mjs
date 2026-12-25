#!/usr/bin/env node
// TICKET PROBE (autobyteus-86, Solution Designer): what Configure changes for an application that keeps one conversation.
// Real built node + Nuxt dev web app + Chrome; the fixture application (build-package.mjs) with a page that mounts the
// SDK's ready-made chat on its one conversation, as an app with one agent chat does; the scripted Antigravity CLI with two
// models, wrapped so that its model list can be made slow. No model, account or key is used.
//   C1 a message on model A   C2 Configure: choose model B, Save (what the page says before and after)
//   C3 the next message: which model runs it, what the chat and the run view show
//   C4 the chat header's picker: how long it looks for models, switch to B, the next message
//   C5 a new conversation   C6 the picker while the runtime's model list takes 6 s
// Implementation added checks (evidence.checks; the exit code is 1 when one fails): Configure's sentence (REQ-001) once,
// above the first agent, visible and unmoved on the application page, in the panel untouched, changed, after Save and
// opened again (AC-001, AC-002), no "new work" note for an agent (AC-003), in Chinese (AC-005); C3-C5's models (AC-007).
// Run: env -i PATH=… HOME=<temp> TMPDIR=<dir> node <this> --output-dir=<new folder>
import { createWriteStream } from 'node:fs';
import fs from 'node:fs/promises';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const webDir = path.join(root, 'autobyteus-web'), serverDir = path.join(root, 'autobyteus-server-ts');
const { attachToBrowserContext, attachToProbeProcess, ownerHeaders, probeNodeEnvironment, withNodeCredential, redactCredentials } =
  await import(pathToFileURL(path.join(webDir, 'tests/e2e/fixtures/probe-node-access.mjs')).href);
attachToProbeProcess();
const { chromium } = createRequire(path.join(webDir, 'package.json'))('playwright-core');
const esbuild = createRequire(path.join(root, 'autobyteus-application-devkit/package.json'))('esbuild');
const { buildConfigurationProbePackage } = await import(pathToFileURL(path.join(serverDir, 'tests/fixtures/application-configuration/build-package.mjs')).href);
const arg = (name, fallback) => process.argv.find(item => item.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const outputDir = path.resolve(arg('output-dir'));
const A = 'gemini-3.8-flash-low', B = 'second-test-model';
const SENTENCE = 'New conversations start with the model and folder set here. Conversations you already have keep theirs. If a chat shows its model at the top, you can change it there.';
const SENTENCE_ZH = '新对话使用此处设置的模型和文件夹。已有的对话保持各自的设置。如果聊天顶部显示了模型，可以在那里更改。';
const evidence = { startedAt: new Date().toISOString(), cases: {}, checks: [], browserErrors: [], error: null };
const check = (name, ok, found) => evidence.checks.push({ name, result: ok ? 'Pass' : 'Fail', ...(ok ? {} : { found }) });
/** What Configure shows about new and existing conversations, read from the page. */
const sentenceFacts = target => target.evaluate(() => {
  const notes = [...document.querySelectorAll('[data-testid="application-new-conversations-note"]')];
  const section = document.querySelector('[data-testid="application-agents-section"]');
  const slot = section?.querySelector('[data-testid="application-launch-setup-slot"]');
  const note = notes[0];
  return { count: notes.length, text: note ? note.innerText.replace(/\s+/g, ' ').trim() : null,
    visible: Boolean(note?.checkVisibility()),
    aboveFirstAgent: Boolean(note && slot && (note.compareDocumentPosition(slot) & Node.DOCUMENT_POSITION_FOLLOWING)),
    offsetInSection: note && section ? Math.round(note.getBoundingClientRect().top - section.getBoundingClientRect().top) : null,
    newWorkNotes: document.querySelectorAll('[data-testid="application-running-changes-note"]').length };
});
const sentenceShown = (name, facts, expected = SENTENCE) => check(name, facts.count === 1 && facts.text === expected && facts.visible && facts.aboveFirstAgent && facts.newWorkNotes === 0, facts);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const waitFor = async (label, fn, ms = 60000) => { const end = Date.now() + ms; let last; while (Date.now() < end) { try { const v = await fn(); if (v) return v; } catch (e) { last = e; } await sleep(100); } throw new Error(`Timed out: ${label}${last ? `: ${last.message}` : ''}`); };
const choosePort = () => new Promise((ok, no) => { const s = net.createServer(); s.once('error', no); s.listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => ok(port)); }); });
const exited = c => c.exitCode !== null || c.signalCode !== null;
const start = (cmd, args, cwd, env, log) => { const out = createWriteStream(log); const c = spawn(cmd, args, { cwd, env, detached: true, stdio: ['ignore', 'pipe', 'pipe'] }); c.stdout.pipe(out); c.stderr.pipe(out); return c; };
const stop = async c => { if (!c || exited(c)) return 'stopped'; try { process.kill(-c.pid, 'SIGTERM'); } catch {} for (let i = 0; i < 80 && !exited(c); i += 1) await sleep(100); if (!exited(c)) { try { process.kill(-c.pid, 'SIGKILL'); } catch {} await sleep(1000); } return exited(c) ? 'stopped' : `STILL RUNNING ${c.pid}`; };

const PAGE = `
import { startApplication } from "@autobyteus/application-frontend-sdk";
import { mountAgentChat } from "@autobyteus/application-frontend-sdk/agent-chat";
startApplication({ rootElement: document.getElementById("app"), onBootstrapped: async ({ rootElement, applicationClient }) => {
  rootElement.innerHTML = '<h1 style="font:600 20px system-ui;padding:24px">Garden notes</h1>';
  const { bindingId } = await applicationClient.backend.query("theConversation", {});
  mountAgentChat({ client: applicationClient, agentName: "Helper", conversation: { address: { bindingId, memberAddress: null } } });
  document.body.dataset.ready = "1";
} });`;
const ENTRY = `
import base from "./one-conversation-base.mjs";
export default { ...base, queries: { ...base.queries, theConversation: async (_input, context) => {
  const [own] = (await context.agentExecution.list()).filter((b) => b.launchRequestId.startsWith("only-") && b.status !== "ORPHANED");
  if (own) return { bindingId: own.bindingId };
  return base.queries.launchProbeAgentRun({ launchRequestId: "only-" + Date.now(), deferInput: true }, context);
} } };`;

// A model takes time to answer. A scripted turn that ends at once can finish before the node's "input accepted" reaches the
// page, and the SDK chat then stays on "Working": so each turn's result is written a little later.
const PACE = `const write = process.stdout.write.bind(process.stdout);
process.stdout.write = (chunk, ...rest) => { if (!String(chunk).includes('"event":"result"')) return write(chunk, ...rest); setTimeout(() => write(chunk, ...rest), 700); return true; };`;

let owned, backend, frontend, browser;
await fs.mkdir(outputDir, { recursive: true });
try {
  owned = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), 'ab86-')));
  const data = path.join(owned, 'server-data');
  for (const f of ['logs', 'memory', 'temp_workspace']) await fs.mkdir(path.join(data, f), { recursive: true });
  const slowFile = path.join(owned, 'slow-models'), argvLog = path.join(owned, 'argv.jsonl');
  const cli = path.join(owned, 'agy.mjs');
  await fs.writeFile(cli, `#!/usr/bin/env node\nimport { existsSync, readFileSync } from 'node:fs';\nif (process.argv[2] === 'models' && existsSync(${JSON.stringify(slowFile)})) await new Promise(r => setTimeout(r, Number(readFileSync(${JSON.stringify(slowFile)}, 'utf8'))));\n${PACE}\nawait import(${JSON.stringify(path.join(serverDir, 'tests/fixtures/agy-failure-cli.mjs'))});\n`, { mode: 0o755 });
  const [bp, fp] = [await choosePort(), await choosePort()];
  const backendUrl = `http://127.0.0.1:${bp}`, frontendUrl = `http://127.0.0.1:${fp}`;
  await fs.writeFile(path.join(data, '.env'), `APP_ENV=development\nAUTOBYTEUS_SERVER_HOST=${backendUrl}\n`);
  const pkg = buildConfigurationProbePackage({ destination: path.join(owned, 'package'), agent: true });
  const manifest = JSON.parse(await fs.readFile(pkg.manifestPath, 'utf8'));
  await fs.writeFile(pkg.manifestPath, JSON.stringify({ ...manifest, name: 'Garden Notes' }, null, 2));
  const distDir = path.join(pkg.applicationRoot, 'backend/dist');
  await fs.rename(path.join(distDir, 'entry.mjs'), path.join(distDir, 'one-conversation-base.mjs'));
  await fs.writeFile(path.join(distDir, 'entry.mjs'), ENTRY);
  await fs.writeFile(path.join(owned, 'page.mjs'), PAGE);
  await esbuild.build({ entryPoints: [path.join(owned, 'page.mjs')], bundle: true, format: 'esm', outfile: path.join(pkg.applicationRoot, 'ui/app.js'), tsconfigRaw: {}, logLevel: 'error',
    nodePaths: [path.join(root, 'autobyteus-application-devkit/node_modules'), path.join(root, 'node_modules')], alias: { '@autobyteus/application-frontend-sdk': path.join(root, 'autobyteus-application-frontend-sdk/src') } });
  await fs.writeFile(path.join(pkg.applicationRoot, 'ui/index.html'), '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head><body style="margin:0"><main id="app"></main><script type="module" src="./app.js"></script></body></html>');

  backend = start(process.execPath, [path.join(serverDir, 'dist/app.js'), '--host', '127.0.0.1', '--port', String(bp), '--data-dir', data], serverDir,
    withNodeCredential({ ...process.env, APP_ENV: 'development', AUTOBYTEUS_SERVER_HOST: backendUrl, AUTOBYTEUS_ALLOWED_ORIGINS: frontendUrl, AUTOBYTEUS_TEMP_WORKSPACE_DIR: path.join(data, 'temp_workspace'),
      ANTIGRAVITY_CLI_COMMAND: cli, RUN_AGY_FAILURE_E2E: '1', AGY_FAKE_CASE: 'linked_skills', AGY_FAKE_EXTRA_MODELS: B, AGY_FAKE_ARGV_LOG: argvLog, OLLAMA_HOSTS: 'http://127.0.0.1:9', LMSTUDIO_HOSTS: 'http://127.0.0.1:9' }), path.join(outputDir, 'backend.log'));
  await waitFor('backend', async () => { if (exited(backend)) throw new Error('backend exited'); return (await fetch(`${backendUrl}/rest/health`)).ok; }, 240000);
  const graphql = async (query, variables) => { const b = await (await fetch(`${backendUrl}/graphql`, { method: 'POST', headers: ownerHeaders({ 'content-type': 'application/json' }), body: JSON.stringify({ query, variables }) })).json(); if (b.errors?.length) throw new Error(JSON.stringify(b.errors)); return b.data; };
  await graphql('mutation($input: ImportApplicationPackageInput!) { importApplicationPackage(input: $input) { packageId } }', { input: { sourceKind: 'LOCAL_PATH', source: pkg.packageRoot } });
  const applicationId = (await graphql('{ listApplications { id } }')).listApplications[0].id, encoded = encodeURIComponent(applicationId);
  frontend = start('corepack', ['pnpm', 'dev', '--host', '127.0.0.1', '--port', String(fp)], webDir, { ...process.env, NODE_ENV: 'development', BACKEND_NODE_BASE_URL: backendUrl,
    AUTOBYTEUS_DEVELOPMENT_OWNER_CREDENTIAL: probeNodeEnvironment().AUTOBYTEUS_LAUNCH_OWNER_CREDENTIAL, AUTOBYTEUS_DEVELOPMENT_FRONTEND_URL: frontendUrl }, path.join(outputDir, 'frontend.log'));
  await waitFor('frontend', async () => { if (exited(frontend)) throw new Error('frontend exited'); return (await fetch(`${frontendUrl}/applications`)).ok; }, 300000);
  browser = await chromium.launch({ headless: true, executablePath: arg('browser-executable', '/usr/bin/google-chrome'), args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'en-US', timezoneId: 'UTC' });
  await attachToBrowserContext(context);
  await context.addInitScript(() => { if (window === window.top) localStorage.setItem('autobyteus.localization.preference-mode', 'en'); });
  const page = await context.newPage();
  page.on('pageerror', e => evidence.browserErrors.push(e.message));
  for (const r of ['/applications', '/workspace', `/applications/${encoded}`]) { await page.goto(`${frontendUrl}${r}`, { waitUntil: 'networkidle', timeout: 120000 }).catch(() => undefined); await sleep(1500); }

  const shot = name => page.screenshot({ path: path.join(outputDir, `${name}.png`) });
  const models = async () => (await fs.readFile(argvLog, 'utf8').catch(() => '')).trim().split('\n').filter(Boolean).map(l => { const { argv } = JSON.parse(l); return argv[argv.indexOf('--model') + 1]; });
  let frame; const chat = id => frame.locator(`[data-testid="${id}"]`);
  const enter = async () => {
    await page.goto(`${frontendUrl}/applications/${encoded}`, { waitUntil: 'domcontentloaded' });
    await waitFor('enter', async () => { const b = page.getByRole('button', { name: 'Enter', exact: true }); if (await b.isVisible() && await b.isEnabled()) await b.click(); frame = page.frames().find(f => f.url().includes('/application-pages/')); return frame && frame.evaluate(() => document.body.dataset.ready === '1'); }, 120000);
    await chat('agent-chat-launcher').click(); await chat('agent-chat-input').waitFor();
  };
  const say = async text => { const before = (await models()).length; await chat('agent-chat-input').fill(text); await chat('agent-chat-input').press('Enter'); await sleep(2500);
    await waitFor('the turn ended', async () => (await chat('agent-chat-model').getAttribute('class')) && !(await chat('agent-chat-model').getAttribute('class')).includes('static'), 60000);
    return { launchesSince: (await models()).slice(before), allLaunches: await models(), header: await header() }; };
  const header = async () => (await chat('agent-chat-model').innerText()).replace(/\s+/g, ' ');
  const configure = async () => { await page.locator('[data-testid="application-controls-menu-button-row"]').first().click(); await page.locator('[data-testid="application-controls-configure"]').click(); await page.locator('[data-testid="application-launch-setup-panel"]').waitFor(); await waitFor('agent card', () => page.locator('[data-testid="application-agents-section"]').isVisible()); await sleep(800); };
  const slot = () => page.locator('[data-testid="application-launch-setup-slot"]').last();
  const text = async l => (await l.innerText()).replace(/\s+/g, ' ');
  const openPicker = async () => { const t = Date.now(); await chat('agent-chat-model').click(); await sleep(60); const first = await text(chat('agent-chat-picker')); if (first.startsWith('Looking')) await shot(`picker-looking-${Object.keys(evidence.cases).length}`); await chat('agent-chat-picker-model').waitFor({ timeout: 60000 }); return { first, readyAfterMs: Date.now() - t }; };
  const saved = async () => (await (await fetch(`${backendUrl}/rest/applications/${encoded}/execution-resource-configurations`, { headers: ownerHeaders({}) })).json()).slots.map(s => ({ slot: s.slot.slotKey, saved: s.savedOverride?.launchOverride ?? null }));

  await page.goto(`${frontendUrl}/applications/${encoded}`, { waitUntil: 'domcontentloaded' });
  await waitFor('agents on the application page', () => page.locator('[data-testid="application-launch-setup-slot"]').first().isVisible(), 120000); await sleep(800);
  evidence.cases.C2 = { applicationPage: await sentenceFacts(page) }; await shot('C2-application-page');
  sentenceShown('AC-001 application page, not running, unchanged', evidence.cases.C2.applicationPage);
  await enter();
  evidence.cases.C1 = await say('First question.'); await shot('C1-chat');
  await configure();
  evidence.cases.C2.untouched = await sentenceFacts(page); await shot('C2-untouched');
  sentenceShown('AC-002 panel, untouched', evidence.cases.C2.untouched);
  const card = slot(); await card.locator('[data-test="chat-model-trigger"]').first().click();
  await page.locator('[data-test="chat-model-menu"]').first().waitFor(); await sleep(500);
  await page.locator('[data-test="chat-runtime-antigravity_cli"]').first().click({ timeout: 10000 }).catch(() => undefined);
  await page.locator(`[data-test="chat-model-option-${B}"]`).first().click({ timeout: 10000 }); await sleep(500);
  evidence.cases.C2.beforeSave = await text(slot()); await shot('C2-before-save');
  evidence.cases.C2.sentenceBeforeSave = await sentenceFacts(page);
  sentenceShown('AC-002, AC-003 panel, a model changed and not saved', evidence.cases.C2.sentenceBeforeSave);
  await page.locator('[data-testid^="application-launch-setup-save-probeAgent"]').click(); await waitFor('saved', async () => (await text(slot())).includes('Saved.')); await shot('C2-after-save');
  evidence.cases.C2.afterSave = await text(slot());
  evidence.cases.C2.sentenceAfterSave = await sentenceFacts(page);
  sentenceShown('AC-002 panel, after Save', evidence.cases.C2.sentenceAfterSave);
  await page.keyboard.press('Escape'); await sleep(500); await configure();
  evidence.cases.C2.openedAgain = await text(slot()); await shot('C2-opened-again'); evidence.cases.C2.node = await saved();
  evidence.cases.C2.sentenceOpenedAgain = await sentenceFacts(page);
  sentenceShown('AC-002 panel, opened again', evidence.cases.C2.sentenceOpenedAgain);
  const offsets = ['untouched', 'sentenceBeforeSave', 'sentenceAfterSave', 'sentenceOpenedAgain'].map(key => evidence.cases.C2[key].offsetInSection);
  check('AC-002 the sentence does not move', offsets.every(offset => offset !== null && offset === offsets[0]), offsets);
  check('the node holds the model Configure saved', JSON.stringify(evidence.cases.C2.node).includes(B), evidence.cases.C2.node);
  await page.keyboard.press('Escape'); await sleep(500);
  evidence.cases.C3 = await say('Second question, after Configure.'); await shot('C3-chat');
  await enter(); evidence.cases.C3.headerAfterReload = await header();
  check('AC-007 C3 the existing conversation keeps its model', evidence.cases.C3.launchesSince.length === 0 && evidence.cases.C3.allLaunches.join() === A && evidence.cases.C3.headerAfterReload.includes('Gemini test'), evidence.cases.C3);
  evidence.cases.C4 = { picker: await openPicker() };
  await chat('agent-chat-picker-model').click(); await chat('agent-chat-picker-models').getByText('Retiring test model').click();
  await chat('agent-chat-picker-submit').click(); await waitFor('switched', async () => (await header()).includes('Retiring')); evidence.cases.C4.headerAfterSwitch = await header(); await shot('C4-switched');
  Object.assign(evidence.cases.C4, await say('Third question, after the switch in the chat.')); await shot('C4-chat');
  check('AC-007 C4 the picked model runs the next message', evidence.cases.C4.launchesSince.join() === B, evidence.cases.C4);
  const before = (await models()).length;
  await frame.evaluate(() => 0);
  const pagePath = (await (await fetch(`${backendUrl}/rest/applications/${encoded}/page`, { headers: ownerHeaders({}) })).json()).pagePath;
  await fetch(`${backendUrl}/rest${pagePath}/backend/queries/launchProbeAgentRun`, { method: 'POST', headers: ownerHeaders({ 'content-type': 'application/json' }), body: JSON.stringify({ input: { launchRequestId: 'new-1', text: 'A new conversation.' } }) });
  await waitFor('new run', async () => (await models()).length > before); evidence.cases.C5 = { newConversationModel: (await models()).slice(before) };
  check('AC-007 C5 a new conversation starts on Configure\'s model', evidence.cases.C5.newConversationModel.join() === B, evidence.cases.C5);
  await fs.writeFile(slowFile, '6000'); evidence.cases.C6 = await openPicker(); await shot('C6-picker');
  await fs.rm(slowFile, { force: true });
  const zh = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'zh-CN', timezoneId: 'UTC' });
  await attachToBrowserContext(zh);
  await zh.addInitScript(() => { if (window === window.top) localStorage.setItem('autobyteus.localization.preference-mode', 'zh-CN'); });
  const zhPage = await zh.newPage();
  zhPage.on('pageerror', e => evidence.browserErrors.push(e.message));
  await zhPage.goto(`${frontendUrl}/applications/${encoded}`, { waitUntil: 'domcontentloaded' });
  await waitFor('agents on the Chinese page', () => zhPage.locator('[data-testid="application-launch-setup-slot"]').first().isVisible(), 120000); await sleep(1500);
  evidence.cases.C7 = { chinese: await sentenceFacts(zhPage) }; await zhPage.screenshot({ path: path.join(outputDir, 'C7-application-page-zh.png') });
  sentenceShown('AC-005 application page in Simplified Chinese', evidence.cases.C7.chinese, SENTENCE_ZH);
} catch (e) { evidence.error = e.stack; console.error(e); for (const p of browser?.contexts().flatMap(c => c.pages()) ?? []) await p.screenshot({ path: path.join(outputDir, 'error.png') }).catch(() => undefined); }
finally {
  await browser?.close().catch(() => undefined);
  evidence.cleanup = { frontend: await stop(frontend), backend: await stop(backend) };
  if (owned) await fs.rm(owned, { recursive: true, force: true });
  await fs.writeFile(path.join(outputDir, 'result.json'), redactCredentials(JSON.stringify(evidence, null, 1)).split(os.homedir()).join('~'));
  console.log(JSON.stringify(evidence, null, 1));
  const failed = evidence.checks.filter(entry => entry.result === 'Fail');
  console.log(`checks: ${evidence.checks.length - failed.length} passed, ${failed.length} failed${failed.length ? `: ${failed.map(entry => entry.name).join('; ')}` : ''}`);
  if (failed.length || evidence.error) process.exitCode = 1;
}
