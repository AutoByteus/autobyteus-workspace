// Any file type as a context file, on the phone (autobyteus-101). Cases of `pnpm -C autobyteus-web test:e2e:mobile-shell`,
// run by `mobile-shell-probe.mjs` after its other cases (`--cases=MSP-101-1,MSP-101-2,MSP-101-3,MSP-101-4` runs only these;
// MSP-101-4, the desktop window, runs on alpha with the other desktop cases).
//
// Stack (owned by these cases, removed at their end, inside the probe's temp root):
// - `anytype101`, one more node from this worktree's `autobyteus-server-ts/dist/app.js` with the probe's owner credential and the
//   scripted AGY CLI's `context_files` case: it records each raw user input and opens every absolute path listed under
//   `Reference files:` with view_file, answering `sha256:<hex>` of the whole file. One "Any Type Reader" run.
// - A phone on the production phone bundle anytype101 serves at /mobile, in a headless Chrome of its own that maps 192.168.77.40 to
//   127.0.0.1, paired through Phone Access, 390×844, en-US.
//
// Cases:
//   MSP-101-1 AC-001, AC-003, AC-006 (phone)  The founder's case: the phone attaches `app.log`, `x.zip`, `x.patch` and
//                  `NOTES` (no extension) in the composer: no refusal line, each item shows its name, one upload each answered
//                  200. Sent: each final file on the node keeps its own name (`__app.log`, `__x.zip`, `__x.patch`, `__NOTES`),
//                  the agent's input lists the four absolute paths under `Reference files:`, and the agent opened each whole
//                  file (its SHA-256 in the conversation).
//   MSP-101-2 AC-004, REQ-005, SR-003 (phone browser)  The sent `app.log` opens in the phone viewer with its text; the sent
//                  `x.zip` shows "This file can’t be shown on the phone." with Download, and Download saves the zip's bytes.
//   MSP-101-3 SR-003 (phone apps)  With the app's shell bridge present (`window.AutoByteusShell`, a stub that records what
//                  the page posts), the sent `x.zip` shows the same line and no Download; a sent PDF keeps Download, and its
//                  Download posts `saveFile` with `application/pdf`.
import fs from 'node:fs/promises';
import path from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { ownerSocketUrl } from '../fixtures/probe-node-access.mjs';
import { historyEntriesOfFrames } from '../helpers/history-entries.mjs';

const PHONE_HOST = '192.168.77.40';
const MODEL = 'gemini-3.8-flash-low';
const IDS = ['MSP-101-1', 'MSP-101-2', 'MSP-101-3'];
const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');

/** A one-page PDF with `text` (the same shape as mobile-file-open-cases.mjs). */
const pdf = (text) => {
  const stream = `BT /F1 18 Tf 20 100 Td (${text}) Tj ET`;
  const objects = ['<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 144] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'];
  let out = '%PDF-1.4\n';
  const offsets = objects.map((object, index) => { const at = out.length; out += `${index + 1} 0 obj\n${object}\nendobj\n`; return at; });
  const xref = out.length;
  out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.map(at => `${String(at).padStart(10, '0')} 00000 n \n`).join('')}`;
  out += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(out, 'latin1');
};

/** Every regular file under `dir`. */
const filesUnder = async (dir) => {
  const found = [];
  const walk = async (current) => {
    let entries = [];
    try { entries = await fs.readdir(current, { withFileTypes: true }); } catch { return; }
    for (const entry of entries) {
      const full = path.join(current, entry.name);
      if (entry.isDirectory()) await walk(full); else found.push(full);
    }
  };
  await walk(dir);
  return found;
};

export const runAnyTypeContextFileCases = async (probe) => {
  const { runCase, serverAt, freePort, chromium, executablePath, outputDir, evidence, selected, sleep, waitFor, assert, redact } = probe;
  const wants = id => !selected || selected.has(id);
  if (!IDS.some(wants)) return;
  const shot = (page, name) => page.screenshot({ path: path.join(outputDir, `${name}.png`) }).catch(() => undefined);
  const agentInputLog = path.join(outputDir, 'anytype101-agent-input.log');
  const theta = await serverAt('anytype101', await freePort(), { AGY_FAKE_CASE: 'context_files', AGY_FAKE_INPUT_LOG: agentInputLog });
  const phoneOrigin = `http://${PHONE_HOST}:${theta.port}`;
  const draftDir = path.join(theta.dataDir, 'draft_context_files');
  let phoneBrowser = null;
  let currentCase = 'any-type-setup';
  try {
    // ---- data ---------------------------------------------------------------------------------------------------------
    const agy = { runtimeKind: 'antigravity_cli', llmModelIdentifier: MODEL, llmConfig: null };
    const definition = (await theta.gql('mutation($i:CreateAgentDefinitionInput!){createAgentDefinition(input:$i){id}}',
      { i: { name: 'Any Type Reader', role: 'assistant', description: 'any-type context file probe', instructions: 'Read the files.', toolNames: [], defaultLaunchConfig: agy } })).createAgentDefinition.id;
    const workspace = path.join(theta.dataDir, '..', 'workspace');
    await fs.mkdir(workspace, { recursive: true });
    await theta.gql('mutation($input:CreateWorkspaceInput!){createWorkspace(input:$input){workspaceId}}', { input: { rootPath: workspace } }).catch(() => undefined);
    const created = (await theta.gql('mutation($i:CreateAgentRunInput!){createAgentRun(input:$i){success message runId}}', { i: { agentDefinitionId: definition, workspaceRootPath: workspace, autoExecuteTools: true, ...agy } })).createAgentRun;
    assert(created.success, created.message);
    const run = created.runId;
    const conversationOf = async () => JSON.stringify(historyEntriesOfFrames((await theta.gql('query($id:String!){getRunProjection: agentRunHistoryPage(agentRunId: $id) { conversation: frames }}', { id: run })).getRunProjection?.conversation ?? []) ?? []);
    {
      const socket = new WebSocket(ownerSocketUrl(`${theta.baseUrl.replace(/^http/, 'ws')}/ws/agent/${run}`));
      await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
      await sleep(300);
      socket.send(JSON.stringify({ type: 'SEND_MESSAGE', payload: { message_id: randomUUID(), dedupe_key: `agent_run_input:probe:${randomUUID()}`, context_file_paths: [], image_urls: [], agent_run_id: run, content: 'ANY-TYPE-READY-101 ready' } }));
      await sleep(600);
      socket.close();
    }
    await waitFor('the first echo', async () => (await conversationOf()).includes('ANY-TYPE-READY-101'), 60_000);
    const dir = path.join(outputDir, 'msp-101-files');
    await fs.mkdir(dir, { recursive: true });
    const sources = {
      'app.log': Buffer.from('2026-12-08T09:00:00Z INFO LOG-MARKER-101 node started\n2026-12-08T09:00:01Z ERROR boom\n'),
      'x.zip': Buffer.concat([Buffer.from('PK\u0003\u0004'), Buffer.from(randomUUID().repeat(64))]),
      'x.patch': Buffer.from('diff --git a/x b/x\n--- a/x\n+++ b/x\n@@ -1 +1 @@\n-old\n+PATCH-MARKER-101\n'),
      NOTES: Buffer.from('NOTES-MARKER-101: a file with no extension.\n'),
      'spec-101.pdf': pdf('PDF-MARKER-101'),
    };
    const filePaths = {};
    for (const [name, bytes] of Object.entries(sources)) { filePaths[name] = path.join(dir, name); await fs.writeFile(filePaths[name], bytes); }

    // ---- the phone ----------------------------------------------------------------------------------------------------
    phoneBrowser = await chromium.launch({ headless: true, executablePath, args: ['--no-sandbox', '--disable-dev-shm-usage', `--host-resolver-rules=MAP ${PHONE_HOST} 127.0.0.1`] });
    assert((await theta.rest('PUT', '/remote-access/settings', { phoneAccessEnabled: true })).status === 200, 'theta Phone Access on');
    const pairing = await theta.rest('POST', '/remote-access/pairing-sessions', { connectionWay: 'local_network', serverBaseUrl: phoneOrigin, serverName: 'Theta Test Node', trustedPrivateHttpAcknowledged: true });
    assert(pairing.status === 201 && pairing.body.mobileUrl, 'theta pairing session', pairing.status);
    const context = await phoneBrowser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, locale: 'en-US', timezoneId: 'UTC', acceptDownloads: true });
    const page = await context.newPage();
    page.on('console', (message) => {
      if (message.type() !== 'error') return;
      const line = redact(`phone-theta console: ${message.text()}`);
      const sourceUrl = message.location()?.url ?? '';
      const pathname = sourceUrl.startsWith(phoneOrigin) ? new URL(sourceUrl).pathname : '';
      const favicon = /status of 40[14] \((Unauthorized|Not Found)\)$/.test(line) && pathname === '/favicon.ico';
      evidence.browserErrors.push({ case: currentCase, line, known: favicon, ...(favicon ? { cause: 'the browser\'s own favicon request at the origin root (/favicon.ico)' } : {}) });
    });
    page.on('pageerror', error => evidence.browserErrors.push({ case: currentCase, line: redact(`phone-theta pageerror ${error.message}`), known: false }));
    const net = [];
    context.on('request', (request) => { if (request.url().startsWith(phoneOrigin)) net.push({ at: Date.now(), method: request.method(), path: new URL(request.url()).pathname, status: null, request }); });
    context.on('response', (response) => { const entry = net.find(e => e.request === response.request()); if (entry) entry.status = response.status(); });
    await page.goto(pairing.body.mobileUrl, { waitUntil: 'domcontentloaded', timeout: 120_000 });
    await page.locator('[data-testid="mobile-pair-button"]').click({ timeout: 60_000 });
    await page.locator('[data-testid="mobile-run-tree"]').waitFor({ timeout: 60_000 });
    const conv = page.locator('[data-testid="mobile-run-conversation"]');
    const viewer = page.locator('[data-testid="mobile-file-viewer"]');
    const key = `agent:${run}`;
    await waitFor(`row ${key}`, async () => (await page.locator(`[data-testid="mobile-run-row-${key}"] [data-testid="mobile-run-open"]`).count()) > 0, 30_000);
    await page.locator(`[data-testid="mobile-run-row-${key}"] [data-testid="mobile-run-open"]`).click();
    await waitFor('the run screen', async () => (await page.evaluate(() => document.querySelector('[data-testid="mobile-run-screen"]')?.getAttribute('data-state'))) === 'open', 30_000);
    await waitFor('the conversation', async () => (await conv.innerText().catch(() => '')).includes('ANY-TYPE-READY-101'), 30_000);
    const input = conv.locator('input[type="file"]').first();
    const errorLines = async () => (await conv.locator('[data-testid="context-file-error-line"]').allInnerTexts()).map(t => t.trim()).filter(Boolean);
    const sendButton = conv.locator('button[aria-label="Send message"]').last();
    const chip = (name) => conv.locator(`button.message-attachment-chip[title="Open ${name}"]`).last();
    /** What the viewer shows now. */
    const viewerShows = async () => viewer.evaluate((el) => ({
      title: el.querySelector('[data-testid="mobile-screen-title"]')?.textContent?.trim() ?? null,
      text: el.innerText.replace(/\s+/g, ' ').slice(0, 300),
      unsupported: el.querySelector('[data-testid="mobile-file-preview-unsupported"]')?.textContent?.trim() ?? null,
      error: el.querySelector('[data-testid="mobile-file-preview-error"]')?.textContent?.trim() ?? null,
      download: Boolean(el.querySelector('[data-testid="mobile-file-download"]')),
      pdfCanvases: el.querySelectorAll('canvas').length,
    }));
    /** Taps the chip and waits until the viewer shows `ready`; leaves the viewer open. */
    const openChip = async (name, ready) => {
      await chip(name).scrollIntoViewIfNeeded();
      await chip(name).tap();
      let shown = null;
      try { await waitFor(`${name} in the viewer`, async () => (await viewer.count()) > 0 && ready(shown = await viewerShows()), 20_000); }
      catch { shown = (await viewer.count()) ? await viewerShows() : null; }
      return shown;
    };
    const back = async () => {
      await page.goBack();
      await waitFor('back to the conversation', async () => (await viewer.count()) === 0 && await conv.isVisible(), 10_000).catch(() => undefined);
    };
    const sentNames = ['app.log', 'x.zip', 'x.patch', 'NOTES', 'spec-101.pdf'];

    await runCase('MSP-101-1', async () => {
      currentCase = 'MSP-101-1';
      const from = Date.now();
      await input.setInputFiles(sentNames.map((name) => filePaths[name]));
      await waitFor('the five items attached', async () => {
        for (const name of sentNames) if (!(await conv.locator(`button[title="${name}"]`).count())) return false;
        return (await conv.locator('[data-testid="context-file-upload-progress"]').count()) === 0;
      }, 60_000);
      const lines = await errorLines();
      await shot(page, 'MSP-101-1-composer-items');
      const uploads = net.filter(e => e.at >= from && e.method === 'POST' && e.path === '/rest/context-files/upload');
      const pickedTypes = await input.evaluate(el => [...(el.files ?? [])].map(f => [f.name, f.type])).catch(() => null);
      await conv.locator('textarea').last().fill('SENT-ANY-TYPE-101 five files');
      await waitFor('Send enabled', async () => await sendButton.isEnabled().catch(() => false), 30_000);
      await sendButton.click();
      await waitFor('the sent message', async () => (await conversationOf()).includes('SENT-ANY-TYPE-101'), 60_000);
      const finals = (await filesUnder(theta.dataDir)).filter(p => !p.startsWith(draftDir) && /ctx_[a-f0-9]+__/.test(path.basename(p)));
      const finalOf = (name) => finals.find(p => path.basename(p).replace(/^ctx_[a-f0-9]+__/, '').replace(/\.bin$/, '') === name);
      const opened = {};
      for (const name of sentNames) {
        const want = `sha256:${sha256(sources[name])}`;
        opened[name] = await waitFor(`the agent opened ${name}`, async () => (await conversationOf()).includes(want), 60_000).then(() => true).catch(() => false);
      }
      const inputs = (await fs.readFile(agentInputLog, 'utf8')).split('\n').filter(Boolean).map(l => JSON.parse(l));
      const received = String(inputs.find(i => String(i.line?.message?.content ?? '').includes('SENT-ANY-TYPE-101'))?.line?.message?.content ?? '');
      const listed = [...received.matchAll(/^- (\/.*)$/gm)].map(m => m[1]);
      await shot(page, 'MSP-101-1-sent');
      const details = { pickedTypes, errorLines: lines, uploadStatuses: uploads.map(u => u.status),
        finalNames: finals.map(p => path.basename(p).replace(/^ctx_[a-f0-9]+__/, 'ctx_…__')).sort(),
        listed: listed.map(p => p.replace(theta.dataDir, '<theta data dir>')), agentOpenedWholeFile: opened };
      assert(lines.length === 0, 'no refusal line for any type (AC-001)', details);
      assert(uploads.length === sentNames.length && uploads.every(u => u.status === 200), 'one upload per file, each answered 200', details);
      for (const name of ['app.log', 'x.zip', 'x.patch']) assert(finals.some(p => p.endsWith(`__${name}`)), `the final ${name} keeps its own name (REQ-002)`, details);
      assert(finalOf('NOTES'), 'the final NOTES is kept (no extension)', details);
      assert(listed.length === sentNames.length && listed.every(p => path.isAbsolute(p) && finals.includes(p)), 'the agent\'s input lists every final file by its absolute path (AC-003, AC-006)', details);
      assert(Object.values(opened).every(Boolean), 'the agent opened each whole file (SHA-256 equal)', details);
      return details;
    });

    await runCase('MSP-101-2', async () => {
      currentCase = 'MSP-101-2';
      const log = await openChip('app.log', s => s.text.includes('LOG-MARKER-101'));
      await shot(page, 'MSP-101-2-app-log-viewer');
      await back();
      const patch = await openChip('x.patch', s => s.text.includes('PATCH-MARKER-101'));
      await back();
      const zip = await openChip('x.zip', s => Boolean(s.unsupported));
      await shot(page, 'MSP-101-2-zip-viewer');
      let downloaded = null;
      if (zip?.download) {
        const [download] = await Promise.all([page.waitForEvent('download', { timeout: 20_000 }).catch(() => null), viewer.locator('[data-testid="mobile-file-download"]').tap()]);
        if (download) {
          const saved = path.join(outputDir, 'msp-101-2-download.bin');
          await download.saveAs(saved);
          const bytes = await fs.readFile(saved);
          downloaded = { suggestedFilename: download.suggestedFilename(), size: bytes.length, equal: sha256(bytes) === sha256(sources['x.zip']) };
          await fs.rm(saved, { force: true });
        }
      }
      await back();
      const details = { log, patch, zip, downloaded };
      assert(log && log.text.includes('LOG-MARKER-101') && !log.error, 'the sent app.log opens in the viewer with its text (AC-004)', details);
      assert(patch && patch.text.includes('PATCH-MARKER-101'), 'the sent x.patch opens in the viewer with its text', details);
      assert(zip?.unsupported && !zip.error, 'the sent x.zip says it can’t be shown, with no broken preview (REQ-005)', details);
      assert(zip.download, 'in a phone browser, the x.zip viewer offers Download (SR-003)', details);
      assert(downloaded?.equal, 'Download saves the zip\'s bytes', details);
      return details;
    });

    await runCase('MSP-101-3', async () => {
      currentCase = 'MSP-101-3';
      // The phone apps' bridge: present from now on; it records what the page posts (types and names, never the bytes).
      await page.evaluate(() => {
        const posted = [];
        window.__api101Posted = posted;
        window.AutoByteusShell = {
          postMessage: (text) => { try { const m = JSON.parse(text); posted.push({ type: m.type, fileName: m.fileName ?? null, mimeType: m.mimeType ?? null, hasBytes: typeof m.base64 === 'string' && m.base64.length > 0 }); } catch { posted.push({ type: 'unparsed' }); } },
          addEventListener: () => {}, removeEventListener: () => {},
        };
      });
      const zip = await openChip('x.zip', s => Boolean(s.unsupported));
      await shot(page, 'MSP-101-3-zip-in-app');
      await back();
      const pdfShown = await openChip('spec-101.pdf', s => s.pdfCanvases > 0);
      let saved = [];
      if (pdfShown?.download) {
        await viewer.locator('[data-testid="mobile-file-download"]').tap();
        await waitFor('saveFile posted', async () => (saved = await page.evaluate(() => window.__api101Posted.filter(m => m.type === 'saveFile'))).length > 0, 15_000).catch(() => undefined);
      }
      await shot(page, 'MSP-101-3-pdf-in-app');
      await back();
      await page.evaluate(() => { delete window.AutoByteusShell; delete window.__api101Posted; });
      const details = { zip, pdf: pdfShown, saveFilePosts: saved };
      assert(zip?.unsupported && !zip.download, 'in the apps, the x.zip viewer says it can’t be shown and offers no Download (SR-003)', details);
      assert(pdfShown?.download, 'in the apps, a PDF keeps Download', details);
      assert(saved.length === 1 && saved[0].mimeType === 'application/pdf' && saved[0].hasBytes, 'the PDF\'s Download posts saveFile with application/pdf', details);
      return details;
    });
  } finally {
    if (phoneBrowser) await phoneBrowser.close().catch(() => undefined);
    await theta.stop();
  }
};

/**
 * MSP-101-4 SR-002, AC-004 (desktop window)  A desktop window (`nuxt dev` against alpha, the owner credential on its
 * requests as the desktop app attaches it): `app.log`, `x.patch` and `x.zip` attached in a run's composer and sent; the
 * sent `app.log` and `x.patch` open in the Files panel with their text, read-only; the sent `x.zip` downloads under the
 * name it was sent with, with its bytes, and opens no viewer tab.
 */
export const runAnyTypeContextFileDesktopCases = async (probe) => {
  const { runCase, outputDir, evidence, selected, sleep, waitFor, assert, redact, browser, alpha, stack, desktopRunsView } = probe;
  if (selected && !selected.has('MSP-101-4')) return;
  const { attachToBrowserContext } = await import('../fixtures/probe-node-access.mjs');
  const { waitForDevServerReady } = await import('../fixtures/dev-server-ready.mjs');
  await runCase('MSP-101-4', async () => {
    const dir = path.join(outputDir, 'msp-101-4-files');
    await fs.mkdir(dir, { recursive: true });
    const sources = {
      'app.log': Buffer.from('2026-12-08T09:00:00Z INFO DESKTOP-LOG-101 started\n'),
      'x.patch': Buffer.from('diff --git a/y b/y\n--- a/y\n+++ b/y\n@@ -1 +1 @@\n-old\n+DESKTOP-PATCH-101\n'),
      'x.zip': Buffer.concat([Buffer.from('PK\u0003\u0004'), Buffer.from(randomUUID().repeat(32))]),
    };
    const files = Object.keys(sources).map((name) => path.join(dir, name));
    for (const [name, bytes] of Object.entries(sources)) await fs.writeFile(path.join(dir, name), bytes);
    const created = (await alpha.gql('mutation($i:CreateAgentRunInput!){createAgentRun(input:$i){success message runId}}', { i: { agentDefinitionId: stack.ids.checker, ...stack.runConfig } })).createAgentRun;
    assert(created.success, created.message);
    const run = created.runId;
    await stack.agentSay(run, 'ECHO_INPUT ANY-TYPE-DESKTOP-READY-101');
    await waitFor('the first echo', async () => (await stack.projection(run)).includes('ANY-TYPE-DESKTOP-READY-101'), 60_000);
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: 'en-US', timezoneId: 'UTC', acceptDownloads: true });
    await attachToBrowserContext(context);
    await context.addInitScript(() => localStorage.setItem('autobyteus.localization.preference-mode', 'en'));
    const page = await context.newPage();
    // While the case warms `nuxt dev` (TESTING.md § Browser probes: a cold dev server re-optimizes its dependencies and
    // reloads; with `--cases` this can be the run's first desktop page), only those reload lines are known; after it, none.
    let warming = true;
    const coldDevServer = /: (Failed to load resource: the server responded with a status of 504 \(Outdated Optimize Dep\)|TypeError: Failed to fetch dynamically imported module: |\[nuxt\] error caught during app initialization H3Error: Failed to fetch dynamically imported module: )/;
    page.on('console', (message) => {
      if (message.type() !== 'error') return;
      const sourceUrl = message.location()?.url ?? '';
      const line = redact(`desktop console: ${message.text()}`);
      const favicon = /status of 40[14] \((Unauthorized|Not Found)\)$/.test(line) && sourceUrl.startsWith(stack.frontendUrl) && new URL(sourceUrl).pathname === '/favicon.ico';
      const cold = warming && coldDevServer.test(line);
      evidence.browserErrors.push({ case: 'MSP-101-4', line, known: favicon || cold,
        ...(favicon ? { cause: 'the browser\'s favicon request at the origin root (/favicon.ico)' } : cold ? { cause: 'the cold nuxt dev server re-optimizing while the case warms it' } : {}) });
    });
    page.on('pageerror', error => evidence.browserErrors.push({ case: 'MSP-101-4', line: redact(`desktop pageerror ${error.message}`), known: false }));
    try {
      await waitForDevServerReady(stack.frontendUrl, { timeoutMs: 120_000 });
      await page.goto(stack.frontendUrl, { waitUntil: 'networkidle', timeout: 240_000 }).catch(() => undefined);
      await sleep(3_000);
      await page.goto(stack.frontendUrl, { waitUntil: 'domcontentloaded', timeout: 240_000 });
      await desktopRunsView(page);
      warming = false;
      const showOlder = page.locator('[data-test="run-list-show-older"]');
      if (await showOlder.count() && (await showOlder.innerText()).startsWith('Show older')) await showOlder.click();
      await page.locator(`[data-test="run-list-row"][data-run-id="${run}"] [data-test="workspace-agent-run-row"]`).first().click({ timeout: 60_000 });
      const textarea = page.locator('textarea.composer-text').last();
      await textarea.waitFor({ timeout: 120_000 });
      const composer = textarea.locator('xpath=ancestor::*[.//input[@type="file"]][1]');
      await composer.locator('input[type="file"]').first().setInputFiles(files);
      await waitFor('the three items attached', async () => {
        for (const name of Object.keys(sources)) if (!(await composer.locator(`button[title="${name}"], [title="${name}"]`).count())) return false;
        return (await composer.locator('[data-testid="context-file-upload-progress"]').count()) === 0;
      }, 60_000);
      const lines = (await composer.locator('[data-testid="context-file-error-line"]').allInnerTexts()).map(t => t.trim()).filter(Boolean);
      await textarea.fill('ECHO_INPUT SENT-DESKTOP-101 three files');
      const send = page.getByRole('button', { name: 'Send message' }).last();
      await waitFor('Send enabled', async () => await send.isEnabled().catch(() => false), 30_000);
      await send.click();
      const chip = name => page.locator(`button.message-attachment-chip[title="Open ${name}"]`).last();
      await waitFor('the sent chips', async () => (await chip('x.zip').count()) > 0, 60_000);
      await page.screenshot({ path: path.join(outputDir, 'MSP-101-4-sent.png') }).catch(() => undefined);
      const viewer = page.locator('#contentViewer:visible').first();
      const open = async (name, marker) => {
        await chip(name).scrollIntoViewIfNeeded();
        await chip(name).click();
        const shown = await waitFor(`${name} in the Files panel`, async () => (await viewer.innerText().catch(() => '')).includes(marker), 20_000).then(() => true).catch(() => false);
        await sleep(500);
        const facts = { shown, text: (await viewer.innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 300),
          editControls: await viewer.getByRole('button', { name: /^(Edit|Save)$/ }).count() + await viewer.locator('[title="Edit Mode"]:visible').count() };
        await page.screenshot({ path: path.join(outputDir, `MSP-101-4-${name}.png`) }).catch(() => undefined);
        return facts;
      };
      const log = await open('app.log', 'DESKTOP-LOG-101');
      const patch = await open('x.patch', 'DESKTOP-PATCH-101');
      const tabsBefore = await page.locator('#contentViewer [role="tab"], [data-test="file-tab"]').count().catch(() => -1);
      const [download] = await Promise.all([page.waitForEvent('download', { timeout: 20_000 }).catch(() => null), chip('x.zip').click()]);
      let downloaded = null;
      if (download) {
        const saved = path.join(outputDir, 'msp-101-4-download.bin');
        await download.saveAs(saved);
        const bytes = await fs.readFile(saved);
        downloaded = { suggestedFilename: download.suggestedFilename(), size: bytes.length, equal: sha256(bytes) === sha256(sources['x.zip']) };
        await fs.rm(saved, { force: true });
      }
      await sleep(1_000);
      const tabsAfter = await page.locator('#contentViewer [role="tab"], [data-test="file-tab"]').count().catch(() => -1);
      const details = { errorLines: lines, log, patch, downloaded, viewerTabs: { before: tabsBefore, after: tabsAfter } };
      assert(lines.length === 0, 'no refusal line on the desktop composer (AC-001)', details);
      assert(log.shown && log.editControls === 0, 'the sent app.log opens in the Files panel with its text, read-only (SR-002)', details);
      assert(patch.shown && patch.editControls === 0, 'the sent x.patch opens in the Files panel with its text, read-only (SR-002)', details);
      assert(downloaded?.equal && downloaded.suggestedFilename === 'x.zip', 'the sent x.zip downloads under its sent name with its bytes (SR-002)', details);
      assert(tabsAfter === tabsBefore, 'the x.zip opens no viewer tab', details);
      return details;
    } finally {
      await context.close().catch(() => undefined);
    }
  });
};
