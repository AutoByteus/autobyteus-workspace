// A failed turn on the phone (autobyteus-83): the card, the Error status, Continue and Switch and continue on the production
// phone bundle against a real node. Cases of `pnpm -C autobyteus-web test:e2e:mobile-shell`, run by `mobile-shell-probe.mjs`
// after its own cases (`--cases=MSP-83-1,MSP-83-2,...` runs only these).
//
// Stack (owned by the case, removed at its end, inside the probe's temp root):
// - foxtrot, one more node from this worktree's `autobyteus-server-ts/dist/app.js`. Its Codex is the scripted app server
//   (`tests/fixtures/codex-usage-limit-app-server.mjs`; a state file says whether a turn reaches the usage limit or answers:
//   no model, no credentials) and its LM Studio provider is a scripted model of the case (the one other model that can run:
//   Switch and continue goes to it; the case can take it away). The scripted Antigravity CLI is switched off here, so the
//   picker offers exactly the model the case controls.
// - The phone: a headless Chrome that maps 192.168.77.21 to 127.0.0.1 and loads the production phone bundle foxtrot serves at
//   /mobile from `http://192.168.77.21:<port>`, paired through Phone Access. 390×844, locale en-US, time zone Europe/Berlin
//   (the viewer's zone; the node keeps UTC). A second phone (MSP-83-5) is a second paired browser context on the same node.
//
// Cases:
//   MSP-83-1 AC-001, AC-002, AC-005  A standalone Codex run whose first turn reached the usage limit, opened on the phone: ONE
//                  card at the turn (title, reset time in the viewer's zone, guidance, Continue and Switch model, the runtime's
//                  message behind a disclosure), no separate error row, the list dot and the header read Error; the same after
//                  a reload and after the node restarted (the run stopped); Continue (the state file now answers): the notice
//                  row, the answer, the card loses its buttons and the run leaves Error.
//   MSP-83-2 AC-003, AC-012 (b), AC-013, AC-016 (a)  A Team's lead fails on the limit: the Team's header reads Error; the Team is
//                  stopped and the node restarted: the lead's row (under the unfolded Team row) and the header read Error; "Switch model", keeping the suggested model, "Switch and continue": the
//                  marker row, the notice row with "Show the full message" (the hand-over, a blank line, the sentence), the
//                  answer on the new model, the card loses its buttons.
//   MSP-83-3 AC-002, AC-003, AC-013  An Org's direct unit fails on the limit; the Org is stopped: the unit's row reads Error on
//                  the phone (REQ-004), also after the node restarted; DEC-021: the Org's own row reads Error too (live, stopped,
//                  after the restart, collapsed and unfolded) and leaves Error once the unit is continued; Continue on the unit's
//                  card starts the unit and continues it once.
//   MSP-83-4 AC-012, TR-008, VIS-014  A refused switch: the model the picker offered stops being offered before the click; the
//                  refusal line shows, the form stays open with the button enabled, nothing changed (Continue is still
//                  offered, no marker row); the model is back, the same form switches and continues.
//   MSP-83-5 AC-008, AC-015  Two phones on one failed run: one clicks "Switch and continue" while the other clicks Continue, in
//                  both orders (two failures): exactly one continue turn each time; the loser receives a refusal and neither card
//                  keeps its buttons.
//   MSP-83-6 AC-014  No other model can run now: "Switch model" says "No other model can run now; continue after the reset.",
//                  only Cancel is in the form and Continue is still offered.
import { createServer } from 'node:http';
import path from 'node:path';
import { existsSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const PHONE_HOST = '192.168.77.21';
const MODEL_KEY = 'turn-failure-fixture';
const CODEX_MODEL = 'gpt-e2e';
const ZONE = 'Europe/Berlin';
const CONTINUE_TEXT = 'Continue the task where it was left off.';
const webDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const serverDir = path.join(path.dirname(webDir), 'autobyteus-server-ts');
const codexFake = path.join(serverDir, 'tests', 'fixtures', 'codex-usage-limit-app-server.mjs');

/** An LM Studio-compatible model: every request with tools is answered `NATIVE_CONTINUED`; `down` takes the model from its list. */
const scriptedModel = () => {
  const requests = [];
  const state = { down: false };
  const textOf = content => typeof content === 'string' ? content : Array.isArray(content) ? content.map(part => part?.text ?? '').join('\n') : JSON.stringify(content ?? '');
  const server = createServer(async (req, res) => {
    if (req.method === 'GET') {
      res.setHeader('content-type', 'application/json');
      res.end(JSON.stringify({ models: state.down ? [] : [{ key: MODEL_KEY, max_context_length: 65536, loaded_instances: [{ config: { context_length: 65536 } }] }] }));
      return;
    }
    let raw = '';
    for await (const chunk of req) raw += chunk;
    const body = JSON.parse(raw);
    const messages = Array.isArray(body.messages) ? body.messages : [];
    const hasTools = Array.isArray(body.tools) && body.tools.length > 0;
    if (hasTools) requests.push({ at: Date.now(), lastUser: textOf([...messages].reverse().find(message => message.role === 'user')?.content ?? ''), all: messages.map(message => textOf(message.content)).join('\n') });
    const chunk = (value, finish) => ({ id: `fixture-${requests.length}`, object: 'chat.completion.chunk', created: 1, model: MODEL_KEY, choices: [{ index: 0, delta: value, finish_reason: finish }] });
    res.writeHead(200, { 'content-type': 'text/event-stream' });
    res.end(`data: ${JSON.stringify(chunk({ role: 'assistant', content: 'NATIVE_CONTINUED' }, null))}\n\ndata: ${JSON.stringify(chunk({}, 'stop'))}\n\ndata: [DONE]\n\n`);
  });
  return {
    requests, state,
    listen: () => new Promise(resolve => server.listen(0, '127.0.0.1', () => resolve(`http://127.0.0.1:${server.address().port}`))),
    close: () => { server.closeAllConnections(); return new Promise(resolve => server.close(() => resolve())); },
  };
};

/** The reset time as the card words it: `localTime` of the web (hour and minute, with the day when it is not today), in the viewer's zone. */
const expectedReset = (iso) => {
  const at = new Date(iso);
  const day = date => new Intl.DateTimeFormat('en-US', { timeZone: ZONE, year: 'numeric', month: 'numeric', day: 'numeric' }).format(date);
  const time = { timeZone: ZONE, hour: '2-digit', minute: '2-digit' };
  return day(at) === day(new Date())
    ? new Intl.DateTimeFormat('en-US', time).format(at)
    : new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', ...time }).format(at);
};

/**
 * @param probe the probe's helpers: `runCase`, `serverAt`, `freePort`, `chromium`, `executablePath`, `outputDir`, `evidence`,
 *   `selected`, `sleep`, `waitFor`, `assert`, `redact`.
 */
export const runTurnFailureCases = async (probe) => {
  const { runCase, serverAt, freePort, chromium, executablePath, outputDir, evidence, sleep, waitFor, assert, redact } = probe;
  const ids = ['MSP-83-1', 'MSP-83-2', 'MSP-83-3', 'MSP-83-4', 'MSP-83-5', 'MSP-83-6'];
  if (probe.selected && !ids.some(id => probe.selected.has(id))) return;
  const model = scriptedModel();
  const modelOrigin = await model.listen();
  const resetAt = new Date(Math.ceil((Date.now() + 3 * 3_600_000) / 60_000) * 60_000).toISOString();
  const stateFile = path.join(outputDir, `turn-failure-codex-state-${randomUUID().slice(0, 6)}.json`);
  const turnLog = path.join(outputDir, `turn-failure-codex-turns-${randomUUID().slice(0, 6)}.jsonl`);
  const setCodex = mode => fs.writeFile(stateFile, JSON.stringify({ mode }));
  const codexTurns = async () => existsSync(turnLog) ? (await fs.readFile(turnLog, 'utf8')).split('\n').filter(Boolean).map(line => JSON.parse(line)) : [];
  await setCodex('limit');
  const foxtrot = await serverAt('foxtrot', await freePort(), { LMSTUDIO_HOSTS: modelOrigin, CODEX_APP_SERVER_COMMAND: codexFake, CODEX_FAKE_STATE: stateFile,
    CODEX_FAKE_LOG: turnLog, CODEX_FAKE_MODEL: CODEX_MODEL, CODEX_FAKE_RESET_AT: resetAt, ANTIGRAVITY_CLI_COMMAND: path.join(outputDir, 'no-such-antigravity-cli') });
  const phoneOrigin = `http://${PHONE_HOST}:${foxtrot.port}`;
  const browsers = [];
  let currentCase = 'turn-failure-setup';
  let downUntil = 0;
  const restartNode = async () => {
    downUntil = Number.POSITIVE_INFINITY;
    await foxtrot.stop();
    await foxtrot.start();
    downUntil = Date.now() + 20_000;
  };
  try {
    const models = (await foxtrot.gql('mutation{reloadProviderModelCatalog(providerId:"LMSTUDIO",runtimeKind:"autobyteus"){llmModels{modelIdentifier}}}'))
      .reloadProviderModelCatalog.llmModels.map(entry => entry.modelIdentifier);
    const nativeModel = models.find(id => id.startsWith(MODEL_KEY));
    assert(nativeModel, 'foxtrot lists the scripted LM Studio model', { models });
    const reloadCatalog = () => foxtrot.gql('mutation{reloadProviderModelCatalog(providerId:"LMSTUDIO",runtimeKind:"autobyteus"){llmModels{modelIdentifier}}}');
    const workspace = path.join(foxtrot.dataDir, '..', 'workspace');
    await fs.mkdir(workspace, { recursive: true });
    const codex = { workspaceRootPath: workspace, llmModelIdentifier: CODEX_MODEL, llmConfig: null, autoExecuteTools: true, runtimeKind: 'codex_app_server' };
    const definition = async (name) => (await foxtrot.gql('mutation($i:CreateAgentDefinitionInput!){createAgentDefinition(input:$i){id}}', { i: { name,
      role: 'engineer', description: 'turn failure (phone probe)', instructions: 'Help.', toolNames: [], skillNames: [] } })).createAgentDefinition.id;

    const settings = await foxtrot.rest('PUT', '/remote-access/settings', { phoneAccessEnabled: true });
    assert(settings.status === 200, 'foxtrot Phone Access on', settings);

    /** A paired phone: its own browser context (390×844, Europe/Berlin) on foxtrot's phone bundle. */
    const pairedPhone = async (label) => {
      const browser = await chromium.launch({ headless: true, executablePath, args: ['--no-sandbox', '--disable-dev-shm-usage', `--host-resolver-rules=MAP ${PHONE_HOST} 127.0.0.1`] });
      browsers.push(browser);
      const pairing = await foxtrot.rest('POST', '/remote-access/pairing-sessions', { connectionWay: 'local_network', serverBaseUrl: phoneOrigin, serverName: 'Foxtrot Test Node', trustedPrivateHttpAcknowledged: true });
      assert(pairing.status === 201 && pairing.body.mobileUrl, `foxtrot pairing session for ${label}`, pairing.status);
      const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, locale: 'en-US', timezoneId: ZONE });
      const page = await context.newPage();
      const browserError = (text, sourceUrl = '') => {
        const line = redact(`phone-${label} console: ${text}`);
        const cause = Date.now() <= downUntil ? 'foxtrot restarted on purpose; the phone reconnects'
          : /status of 401 \(Unauthorized\)$/.test(line) && sourceUrl.startsWith(phoneOrigin) && new URL(sourceUrl).pathname === '/favicon.ico'
            ? 'the browser\'s favicon request at the origin root (401 /favicon.ico, no credential)' : null;
        evidence.browserErrors.push({ case: currentCase, line, known: Boolean(cause), ...(cause ? { cause } : {}) });
      };
      page.on('console', message => { if (message.type() === 'error') browserError(message.text(), message.location()?.url ?? ''); });
      page.on('pageerror', error => browserError(`pageerror ${error.message}`));
      await page.goto(pairing.body.mobileUrl, { waitUntil: 'domcontentloaded', timeout: 120_000 });
      await page.locator('[data-testid="mobile-pair-button"]').click({ timeout: 60_000 });
      await page.locator('[data-testid="mobile-pair-button"]').waitFor({ state: 'detached', timeout: 60_000 });
      return { page, label };
    };

    /** What a phone can do on foxtrot's runs. */
    const driver = ({ page, label }) => {
      const screen = () => page.evaluate(() => {
        const node = document.querySelector('[data-testid="mobile-run-screen"]');
        return { state: node?.getAttribute('data-state') ?? null, query: location.search };
      });
      const rowOpen = key => `[data-testid="mobile-run-row-${key}"] [data-testid="mobile-run-open"]`;
      const openRun = async (key, runId) => {
        await sleep(1_500);
        const now = await screen();
        if (now.state === 'open' && now.query.includes(runId)) return;
        if (now.state === 'open' || !(await page.locator('[data-testid="mobile-run-tree"]:visible').count())) {
          await page.goto(`${phoneOrigin}/mobile/`, { waitUntil: 'domcontentloaded', timeout: 60_000 });
        }
        await page.locator('[data-testid="mobile-run-tree"]').waitFor({ timeout: 60_000 });
        await waitFor(`row ${key} in ${label}'s list`, async () => (await page.locator(rowOpen(key)).count()) > 0, 60_000);
        await page.locator(rowOpen(key)).click();
        await waitFor(`the run screen of ${key}`, async () => (await screen()).state === 'open', 30_000);
      };
      /** The list's dot of a row, as the phone shows it: its status word (`error`, `idle`, `offline`, …). */
      const dotOf = async key => page.locator(`[data-testid="mobile-run-row-${key}"] [data-testid="mobile-run-status-dot"]`).first().getAttribute('data-status').catch(() => null);
      /** The list's dot of a row after a fresh load: the run-status feed answers after the list, so it is read until it says `error` (at most 20 s), then as it stands. */
      const listDot = async (key, want = 'error') => {
        await page.goto(`${phoneOrigin}/mobile/`, { waitUntil: 'domcontentloaded', timeout: 60_000 });
        await page.locator('[data-testid="mobile-run-tree"]').waitFor({ timeout: 60_000 });
        await waitFor(`row ${key} in ${label}'s list`, async () => (await page.locator(rowOpen(key)).count()) > 0, 60_000);
        await waitFor(`${key}'s dot reads ${want}`, async () => (await dotOf(key)) === want, 20_000).catch(() => undefined);
        return dotOf(key);
      };
      /** Every row's dot as the list shows it now: `{row key: status}`, for what a failed assertion should show. */
      const allDots = () => page.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-testid^="mobile-run-row-"]')]
        .map(row => [row.getAttribute('data-testid').replace('mobile-run-row-', ''), row.querySelector('[data-testid="mobile-run-status-dot"]')?.getAttribute('data-status') ?? null])));
      /**
       * A Team's or an Org's member row after a fresh load (REQ-004: "team member rows"): the root row stays the run's own liveness
       * (`offline` when it is stopped); the member's or unit's row carries Error. Unfolds the root, reads the member row until it says
       * `error` (at most 20 s), then as it stands. Returns the root's dot, the member's key and dot, and every row's dot.
       */
      const memberDot = async (rootKey, memberName) => {
        await page.goto(`${phoneOrigin}/mobile/`, { waitUntil: 'domcontentloaded', timeout: 60_000 });
        await page.locator('[data-testid="mobile-run-tree"]').waitFor({ timeout: 60_000 });
        await waitFor(`row ${rootKey} in ${label}'s list`, async () => (await page.locator(rowOpen(rootKey)).count()) > 0, 60_000);
        const root = page.locator(`[data-testid="mobile-run-row-${rootKey}"]`);
        if ((await root.getAttribute('aria-expanded')) === 'false') await root.locator('[data-testid="mobile-run-toggle"]').click();
        await waitFor(`${rootKey} unfolded`, async () => (await root.getAttribute('aria-expanded')) === 'true', 10_000);
        const read = () => page.evaluate(({ rootKey: top, memberName: name }) => {
          const rows = [...document.querySelectorAll('[data-test="mobile-run-row"]')].map(li => ({ key: li.getAttribute('data-testid').replace('mobile-run-row-', ''),
            depth: Number(li.getAttribute('data-depth')), name: li.querySelector('[data-testid="mobile-run-name"]')?.textContent?.trim() ?? '',
            dot: li.querySelector('[data-testid="mobile-run-status-dot"]')?.getAttribute('data-status') ?? null }));
          const start = rows.findIndex(row => row.key === top);
          const members = [];
          for (let at = start + 1; start >= 0 && at < rows.length && rows[at].depth > rows[start].depth; at += 1) members.push(rows[at]);
          const member = members.find(row => row.name.toLowerCase() === name.toLowerCase()) ?? null;
          return { rootDot: start >= 0 ? rows[start].dot : null, member, members, rows: Object.fromEntries(rows.map(row => [row.key, row.dot])) };
        }, { rootKey, memberName });
        await waitFor(`${memberName}'s row under ${rootKey} reads error`, async () => (await read()).member?.dot === 'error', 20_000).catch(() => undefined);
        return read();
      };
      const subtitle = () => page.locator('[data-testid="mobile-run-subtitle"]').first().innerText().then(text => text.replace(/\s+/g, ' ').trim()).catch(() => null);
      const conversation = () => page.evaluate(() => document.querySelector('[data-testid="mobile-run-conversation"]')?.innerText ?? '');
      const count = async needle => (await conversation()).split(needle).length - 1;
      const send = async (text) => {
        const box = page.locator('[data-testid="mobile-run-conversation"] textarea').last();
        const button = page.locator('[data-testid="mobile-run-conversation"] button[aria-label="Send message"]').last();
        await waitFor(`Send enabled for "${text}"`, async () => {
          if (!(await box.inputValue().catch(() => ''))) await box.fill(text).catch(() => undefined);
          return (await button.count()) > 0 && await button.isEnabled();
        }, 60_000);
        await button.click();
      };
      const cards = () => page.locator('[data-testid="mobile-run-conversation"] [data-testid="turn-failure-card"]');
      const cardFacts = () => cards().evaluateAll(list => list.map(card => ({
        turnId: card.getAttribute('data-turn-id'), open: card.getAttribute('data-open'),
        title: card.querySelector('[data-testid="turn-failure-title"]')?.textContent.trim(),
        reset: card.querySelector('[data-testid="turn-failure-reset"]')?.textContent.trim() ?? null,
        guidance: card.querySelector('[data-testid="turn-failure-guidance"]')?.textContent.trim(),
        continueButton: Boolean(card.querySelector('[data-testid="turn-failure-continue"]')),
        switchButton: Boolean(card.querySelector('[data-testid="turn-failure-switch"]')),
        runtimeMessage: card.querySelector('details pre')?.textContent.trim() ?? null,
        refusal: card.querySelector('[data-testid="turn-failure-refusal"]')?.textContent.trim() ?? null,
        picker: Boolean(card.querySelector('[data-testid="turn-failure-picker"]')),
      })));
      const shot = name => page.screenshot({ path: path.join(outputDir, `${name}.png`) }).catch(() => undefined);
      const reload = async (key, runId) => { await page.reload({ waitUntil: 'domcontentloaded' }); await openRun(key, runId); };
      return { page, label, openRun, listDot, dotOf, memberDot, allDots, subtitle, conversation, count, send, cards, cardFacts, shot, reload };
    };

    const phoneA = driver(await pairedPhone('a'));
    const { page } = phoneA;

    // The node has one alternative. Verify both phone sheets and the preselection before continuing.
    const holdScriptedModel = async (phone, picker) => {
      const row = id => picker.getByTestId('mobile-run-' + id + '-select');
      const runtime = row('runtime');
      const modelRow = row('model');
      await modelRow.getByTestId('mobile-run-model-select-help').filter({ hasText: /^Suggested$/ }).waitFor({ timeout: 30_000 });
      const shown = await modelRow.getByTestId('mobile-run-model-select-value').innerText();
      assert(shown.includes(MODEL_KEY), 'the scripted model is preselected', shown);
      for (const [name, control, label] of [['runtime', runtime, /AutoByteus/i], ['model', modelRow, MODEL_KEY]]) {
        const id = 'mobile-run-' + name + '-select';
        await control.getByTestId(id + '-toggle').click();
        const sheet = phone.page.getByTestId(id + '-sheet');
        const options = sheet.getByTestId(id + '-option');
        const selected = options.filter({ hasText: label });
        await selected.waitFor({ timeout: 30_000 });
        assert(await options.count() === 1 && await selected.getAttribute('aria-current') === 'true',
          'only the runnable ' + name + ' is offered, already selected', await options.allInnerTexts());
        if (name === 'model') await sheet.getByText('Suggested', { exact: true }).waitFor();
        await selected.click();
        await sheet.waitFor({ state: 'hidden' });
      }
      return { suggested: true, shown };
    };

    const standalone = async (name) => {
      const created = (await foxtrot.gql('mutation($i:CreateAgentRunInput!){createAgentRun(input:$i){success message runId}}', { i: { agentDefinitionId: await definition(name), ...codex } })).createAgentRun;
      assert(created.success, created.message);
      return created.runId;
    };
    const stopNode = async () => { await restartNode(); };

    /** The one card of a failed first turn, and what the person reads around it: used by MSP-83-1 and the others. */
    const assertFailedCard = async (phone, runId, key, label) => {
      await waitFor(`${label}: the card`, async () => (await phone.cards().count()) >= 1, 60_000);
      // The card reads its reset time from the node after it is mounted: wait for that line, not for a fixed time.
      await waitFor(`${label}: the reset time`, async () => Boolean((await phone.cardFacts())[0]?.reset), 30_000).catch(() => undefined);
      const facts = await phone.cardFacts();
      const text = await phone.conversation();
      assert(facts.length === 1, `${label}: one card for the one failed turn`, facts);
      assert(facts[0].title === 'Codex App Server usage limit reached', `${label}: the usage-limit title`, facts[0]);
      assert(facts[0].reset === `Resets at ${expectedReset(resetAt)}`, `${label}: the reset time in the viewer's zone (${ZONE})`, { facts: facts[0], expected: expectedReset(resetAt) });
      assert(facts[0].continueButton && facts[0].switchButton && facts[0].open === 'true', `${label}: Continue and Switch model on the latest failed turn`, facts[0]);
      assert(/usage limit/i.test(facts[0].runtimeMessage ?? ''), `${label}: the runtime's own message behind the disclosure`, facts[0]);
      assert(!/Error:|error occurred/i.test(text.replace(facts[0].title, '').replace(facts[0].guidance, '')), `${label}: no separate error row`, text.slice(0, 600));
      return facts[0];
    };

    // ---- MSP-83-1: a standalone run ------------------------------------------------------------------------------------
    currentCase = 'MSP-83-1';
    await runCase('MSP-83-1', async () => {
      await setCodex('limit');
      const runId = await standalone('Failing Coder');
      const key = `agent:${runId}`;
      await phoneA.openRun(key, runId);
      await phoneA.send('CASE:MSP-83-1 Please run the build and fix what breaks.');
      const card = await assertFailedCard(phoneA, runId, key, 'live');
      await waitFor('the header reads Error', async () => /error/i.test(await phoneA.subtitle() ?? ''), 30_000);
      const header = await phoneA.subtitle();
      await phoneA.shot('MSP-83-1-failed-card');
      assert(await phoneA.count('Please run the build and fix what breaks.') === 1, "the person's message once");
      await phoneA.reload(key, runId);
      await assertFailedCard(phoneA, runId, key, 'after a reload');
      const dotLive = await phoneA.listDot(key);
      assert(dotLive === 'error', 'the list dot reads Error', { dotLive });
      // The node restarts: the run is stopped; its latest turn failed, so it still reads Error (not Stopped), the card stays.
      await restartNode();
      const dotStopped = await phoneA.listDot(key);
      await phoneA.openRun(key, runId);
      await assertFailedCard(phoneA, runId, key, 'after the node restarted');
      const headerStopped = await phoneA.subtitle();
      await phoneA.shot('MSP-83-1-after-restart');
      assert(dotStopped === 'error', 'a stopped run whose latest turn failed reads Error in the list', { dotStopped });
      assert(/error/i.test(headerStopped ?? ''), 'and in the header', { headerStopped });
      // Continue (the limit is over): one turn with the continue text, the notice row, the answer, no buttons, out of Error.
      await setCodex('ok');
      const turnsBefore = (await codexTurns()).length;
      await phoneA.cards().last().locator('[data-testid="turn-failure-continue"]').click();
      await waitFor('the continue turn answered', async () => (await phoneA.conversation()).includes('CODEX_OK'), 90_000);
      await sleep(1_500);
      const turns = await codexTurns();
      const facts = await phoneA.cardFacts();
      const text = await phoneA.conversation();
      await phoneA.shot('MSP-83-1-after-continue');
      assert(turns.length === turnsBefore + 1 && turns.at(-1).text.includes(CONTINUE_TEXT), 'exactly one new turn, with the continue text', turns.slice(-2));
      assert(text.includes('Continued after an error') && !/You\s+Continue the task where it was left off/.test(text), 'the notice row, not a "You" message', text.slice(0, 600));
      assert(facts.length === 1 && !facts[0].continueButton && !facts[0].switchButton && facts[0].open === 'false', 'the card keeps its text and loses its buttons', facts);
      await waitFor('the run leaves Error', async () => (await phoneA.listDot(key)) !== 'error', 30_000);
      return { runId, card, header, dotLive, dotStopped, headerStopped, turns: turns.length };
    });

    // ---- MSP-83-2: a Team's lead, stopped and restarted, Switch and continue ---------------------------------------------
    currentCase = 'MSP-83-2';
    await runCase('MSP-83-2', async () => {
      await setCodex('limit');
      const lead = await definition('Failing Lead');
      const mate = await definition('Quiet Mate');
      const teamDef = (await foxtrot.gql('mutation($i:CreateAgentTeamDefinitionInput!){createAgentTeamDefinition(input:$i){id}}', { i: { name: 'Failing Team',
        description: 'turn failure (phone probe)', instructions: 'Work together.', coordinatorMemberName: 'lead',
        nodes: [{ memberName: 'lead', ref: lead, refScope: 'SHARED' }, { memberName: 'mate', ref: mate, refScope: 'SHARED' }] } })).createAgentTeamDefinition.id;
      const team = (await foxtrot.gql('mutation($i:CreateAgentTeamRunInput!){createAgentTeamRun(input:$i){success message teamRunId}}', { i: { teamDefinitionId: teamDef,
        teamConfigs: [{ teamAddress: '/', ...codex }], memberConfigs: [{ memberAddress: '/lead', agentDefinitionId: lead, ...codex }, { memberAddress: '/mate', agentDefinitionId: mate, ...codex }] } })).createAgentTeamRun;
      assert(team.success, team.message);
      const key = `team:${team.teamRunId}`;
      // Before any failure: what the collapsed row of a live, idle Team reads (recorded: the baseline of the Team row's own status).
      const collapsedIdle = await phoneA.listDot(key, 'idle');
      await phoneA.openRun(key, team.teamRunId);
      await phoneA.send('CASE:MSP-83-2 Book the flight.');
      await assertFailedCard(phoneA, team.teamRunId, key, 'live');
      await waitFor('the Team header reads Error', async () => /error/i.test(await phoneA.subtitle() ?? ''), 30_000);
      const headerLive = await phoneA.subtitle();
      await phoneA.shot('MSP-83-2-failed-team-lead');
      // SR-008 (VIS-016, UXJ-001): the Team's own row, collapsed, follows the Team rule over its members: Error while a member's failure is open.
      // Checked at the end, so the rest of the case (the Switch and the full message) is proven either way.
      const deferred = [];
      const collapsedLive = await phoneA.listDot(key);
      if (collapsedLive !== 'error') deferred.push({ at: 'live, the lead failed', collapsedIdle, collapsedLive, rows: await phoneA.allDots() });
      // The Team is stopped, and the node restarted: the rows keep the failure.
      await foxtrot.gql('mutation($id:String!){terminateAgentTeamRun(teamRunId:$id){success}}', { id: team.teamRunId });
      await restartNode();
      const collapsedStopped = await phoneA.listDot(key);
      if (collapsedStopped !== 'error') deferred.push({ at: 'stopped and the node restarted', collapsedStopped, rows: await phoneA.allDots() });
      // REQ-004 / AC-003: the member's row reads Error, with the Team row unfolded.
      const stopped = await phoneA.memberDot(key, 'lead');
      assert(stopped.member?.dot === 'error', "a stopped Team's lead row reads Error in the list", stopped);
      const dotStopped = stopped.member.dot;
      await phoneA.openRun(key, team.teamRunId);
      await assertFailedCard(phoneA, team.teamRunId, key, 'after the stop and the restart');
      await waitFor('the Team header reads Error after the restart', async () => /error/i.test(await phoneA.subtitle() ?? ''), 30_000);
      const headerStopped = await phoneA.subtitle();
      // Switch model: keep the suggestion, Switch and continue.
      const nativeBefore = model.requests.length;
      const turnsBefore = (await codexTurns()).length;
      await phoneA.cards().last().locator('[data-testid="turn-failure-switch"]').click();
      const picker = phoneA.cards().last().locator('[data-testid="turn-failure-picker"]');
      await picker.locator('[data-testid="turn-failure-picker-submit"]').waitFor({ timeout: 30_000 });
      const held = await holdScriptedModel(phoneA, picker);
      await phoneA.shot('MSP-83-2-picker');
      await picker.locator('[data-testid="turn-failure-picker-submit"]').click();
      await waitFor('the answer on the new model', async () => (await phoneA.conversation()).includes('NATIVE_CONTINUED'), 120_000);
      await sleep(1_500);
      const text = await phoneA.conversation();
      const facts = await phoneA.cardFacts();
      const request = model.requests.slice(nativeBefore).find(entry => entry.lastUser.includes(CONTINUE_TEXT));
      await phoneA.shot('MSP-83-2-after-switch');
      assert(text.includes('Agent runtime changed from Codex App Server'), 'the marker row', text.slice(-700));
      assert(request && /^\[System: runtime hand-over\][\s\S]*\n\nContinue the task where it was left off\.$/.test(request.lastUser), 'the new runtime read the hand-over and the continue sentence', request);
      assert((await codexTurns()).length === turnsBefore, 'no Codex turn for the continue');
      assert(facts.length === 1 && !facts[0].continueButton && !facts[0].switchButton && !facts[0].picker, 'no buttons and no form left', facts);
      // REQ-011: the continue row carries the hand-over under "Show the full message", collapsed; expanded: the hand-over, a blank line, the sentence.
      const toggles = page.locator('[data-testid="mobile-run-conversation"] [data-testid="full-message"]');
      assert(await toggles.count() === 1, 'one row offers the full message', await toggles.count());
      assert(await toggles.first().getAttribute('open') === null, 'the full message starts collapsed');
      await toggles.first().locator('[data-testid="full-message-toggle"]').click();
      const full = await toggles.first().locator('[data-testid="full-message-text"]').innerText();
      assert(full.startsWith('[System: runtime hand-over]') && full.endsWith(`\n\n${CONTINUE_TEXT}`), 'the full message is the hand-over, a blank line, the continue sentence', full.slice(0, 200));
      await phoneA.reload(key, team.teamRunId);
      await waitFor('the reloaded conversation', async () => (await phoneA.conversation()).includes('NATIVE_CONTINUED'), 60_000);
      assert(await page.locator('[data-testid="mobile-run-conversation"] [data-testid="full-message"]').count() === 1, 'the full message is still there after a reload');
      assert(deferred.length === 0, "the Team's own row, collapsed, reads Error while a member's failure is open (SR-008 walk 1, VIS-016, UXJ-001); everything else in this case held", deferred);
      return { teamRunId: team.teamRunId, headerLive, headerStopped, collapsedIdle, collapsedLive, collapsedStopped, dotStopped, teamRowDot: stopped.rootDot, memberRows: stopped.members, picker: held, full: full.slice(0, 160) };
    });

    // ---- MSP-83-3: a stopped Org's unit ----------------------------------------------------------------------------------
    currentCase = 'MSP-83-3';
    await runCase('MSP-83-3', async () => {
      await setCodex('limit');
      const worker = await definition('Failing Worker');
      const orgDef = (await foxtrot.gql('mutation($i:CreateAgentOrgDefinitionInput!){createAgentOrgDefinition(input:$i){id}}', { i: { name: 'Failing Org', description: 'turn failure (phone probe)',
        instructions: 'Deliver.', handoffs: [], members: [{ memberName: 'worker', ref: worker, refType: 'AGENT', refScope: 'SHARED' }] } })).createAgentOrgDefinition.id;
      const org = (await foxtrot.gql('mutation($i:CreateAgentOrgRunInput!){createAgentOrgRun(input:$i){success message agentOrgRunId}}',
        { i: { agentOrgDefinitionId: orgDef, rootConfiguration: codex, agentOverrides: [], teamOverrides: [] } })).createAgentOrgRun;
      assert(org.success, org.message);
      const key = `org:${org.agentOrgRunId}`;
      await phoneA.openRun(key, org.agentOrgRunId);
      await phoneA.send('CASE:MSP-83-3 Ship it.');
      await assertFailedCard(phoneA, org.agentOrgRunId, key, 'live');
      // DEC-021 (SR-015): the Org's own row follows the fold of its units, as a Team's does: Error while a unit's failure is open and
      // no unit is working, live or stopped, collapsed or unfolded. Checked at the end, so the rest of the case is proven either way.
      const deferred = [];
      const expectOrgRowError = (at, got) => { if (got !== 'error') deferred.push({ at, orgRow: got }); };
      const orgRowCollapsedLive = await phoneA.listDot(key);
      expectOrgRowError('live, the unit failed (collapsed)', orgRowCollapsedLive);
      await foxtrot.gql('mutation($id:String!){terminateAgentOrgRun(agentOrgRunId:$id){success}}', { id: org.agentOrgRunId });
      const orgRowCollapsedStopped = await phoneA.listDot(key);
      expectOrgRowError('stopped (collapsed)', orgRowCollapsedStopped);
      // REQ-004: the unit's row reads Error while the Org is stopped, and again after the node restarted.
      const stopped = await phoneA.memberDot(key, 'worker');
      assert(stopped.member?.dot === 'error', "a stopped Org's unit row reads Error in the list (REQ-004)", stopped);
      const dotStopped = stopped.member.dot;
      expectOrgRowError('stopped (unfolded)', stopped.rootDot);
      await restartNode();
      const orgRowCollapsedRestarted = await phoneA.listDot(key);
      expectOrgRowError('stopped and the node restarted (collapsed)', orgRowCollapsedRestarted);
      const restarted = await phoneA.memberDot(key, 'worker');
      assert(restarted.member?.dot === 'error', 'and after the node restarted', restarted);
      const dotRestarted = restarted.member.dot;
      expectOrgRowError('stopped and the node restarted (unfolded)', restarted.rootDot);
      await phoneA.openRun(key, org.agentOrgRunId);
      await assertFailedCard(phoneA, org.agentOrgRunId, key, 'after the stop and the restart');
      await phoneA.shot('MSP-83-3-stopped-org-card');
      await setCodex('ok');
      const turnsBefore = (await codexTurns()).length;
      await phoneA.cards().last().locator('[data-testid="turn-failure-continue"]').click();
      await waitFor('the continue turn answered', async () => (await phoneA.conversation()).includes('CODEX_OK'), 120_000);
      await sleep(1_500);
      const turns = await codexTurns();
      const facts = await phoneA.cardFacts();
      await phoneA.shot('MSP-83-3-after-continue');
      assert(turns.length === turnsBefore + 1 && turns.at(-1).text.includes(CONTINUE_TEXT), 'exactly one new turn, with the continue text', turns.slice(-2));
      // The diagnostic a failed check needs: what the phone shows, and what the node's stored history holds for the unit (its frames, by type).
      const unitId = restarted.member.key.split(':').at(-1);
      const stored = (await foxtrot.gql('query($id:String!,$root:AgentRunHistoryRoot){page: agentRunHistoryPage(agentRunId:$id, root:$root){frames}}',
        { id: unitId, root: { kind: 'agent_org', runId: org.agentOrgRunId } })).page.frames ?? [];
      const storedTypes = stored.map(frame => `${frame.type}${frame.payload?.turn_id ? `@${String(frame.payload.turn_id).slice(-12)}` : ''}${frame.payload?.content ?? frame.payload?.delta ?? frame.payload?.message ? `:${String(frame.payload.content ?? frame.payload.delta ?? frame.payload.message).slice(0, 40)}` : ''}`);
      const shown = (await phoneA.conversation()).slice(0, 700);
      assert(facts.length === 1 && !facts[0].continueButton && facts[0].open === 'false', 'the card keeps its text and loses its buttons', { facts, shown, storedTypes, cardsStored: storedTypes.filter(type => type.startsWith('TURN_FAILED')).length });
      // The failure is settled by the Continue: the Org row leaves Error (the unit is continued, so no failure is open).
      await waitFor('the Org row leaves Error once the unit is continued', async () => (await phoneA.listDot(key, 'idle')) !== 'error', 40_000);
      const orgRowAfterContinue = await phoneA.dotOf(key);
      assert(orgRowAfterContinue !== 'error', 'the Org row leaves Error after the Continue', { orgRowAfterContinue, rows: await phoneA.allDots() });
      assert(deferred.length === 0, "the Org's own row reads Error while a unit's failure is open and no unit is working (DEC-021); everything else in this case held", { deferred, rows: await phoneA.allDots() });
      return { orgRunId: org.agentOrgRunId, dotStopped, dotRestarted, orgRowCollapsedLive, orgRowCollapsedStopped, orgRowCollapsedRestarted, orgRowUnfoldedStopped: stopped.rootDot, orgRowUnfoldedRestarted: restarted.rootDot, orgRowAfterContinue, unitRows: restarted.members, turns: turns.length, shownAfterContinue: shown, storedFrames: storedTypes };
    });

    // ---- MSP-83-4: a refused switch ----------------------------------------------------------------------------------------
    currentCase = 'MSP-83-4';
    await runCase('MSP-83-4', async () => {
      await setCodex('limit');
      const runId = await standalone('Refused Switcher');
      const key = `agent:${runId}`;
      await phoneA.openRun(key, runId);
      await phoneA.send('CASE:MSP-83-4 Draft the release note.');
      await assertFailedCard(phoneA, runId, key, 'live');
      const card = () => phoneA.cards().last();
      const codexBefore = (await codexTurns()).length;
      await card().locator('[data-testid="turn-failure-switch"]').click();
      const picker = card().locator('[data-testid="turn-failure-picker"]');
      const held = await holdScriptedModel(phoneA, picker);
      // The model the form offered stops being offered before the click.
      model.state.down = true;
      await reloadCatalog();
      const nativeBefore = model.requests.length;
      let refused;
      try {
        await picker.locator('[data-testid="turn-failure-picker-submit"]').click();
        await waitFor('the refusal line', async () => (await phoneA.cardFacts()).at(-1)?.refusal, 60_000);
        await sleep(500);
        refused = (await phoneA.cardFacts()).at(-1);
        const textAfterRefusal = await phoneA.conversation();
        await phoneA.shot('MSP-83-4-refused');
        assert(refused.picker && refused.continueButton && refused.switchButton && refused.open === 'true', 'the form stays open and the card keeps its buttons', refused);
        assert(await picker.locator('[data-testid="turn-failure-picker-submit"]').isEnabled(), 'the form\'s button is enabled again');
        assert(!textAfterRefusal.includes('Agent runtime changed from') && model.requests.length === nativeBefore && (await codexTurns()).length === codexBefore,
          'nothing changed: no marker row, no turn on either runtime', { turns: (await codexTurns()).length - codexBefore, nativeRequests: model.requests.length - nativeBefore });
      } finally {
        // The model is back for the form's second pick, and for the cases after this one.
        model.state.down = false;
        await reloadCatalog();
      }
      await picker.locator('[data-testid="turn-failure-picker-submit"]').click();
      await waitFor('the answer on the new model', async () => (await phoneA.conversation()).includes('NATIVE_CONTINUED'), 120_000);
      await sleep(1_000);
      const facts = await phoneA.cardFacts();
      assert(facts.length === 1 && !facts[0].continueButton && !facts[0].picker, 'the card loses its buttons and the form closes', facts);
      return { runId, picker: held, refusal: refused.refusal };
    });

    // ---- MSP-83-5: two phones on one failed run ----------------------------------------------------------------------------
    currentCase = 'MSP-83-5';
    await runCase('MSP-83-5', async () => {
      const phoneB = driver(await pairedPhone('b'));
      const results = [];
      for (const phone of [phoneA, phoneB]) {
        phone.page.on('websocket', socket => socket.on('framereceived', ({ payload }) => {
          if (typeof payload !== 'string' || !payload.includes('CONTINUE_TURN_RESULT')) return;
          const frame = JSON.parse(payload);
          if (frame.type === 'CONTINUE_TURN_RESULT') results.push({ phone: phone.label, ...frame.payload });
        }));
      }
      // Promise.all(clicks) races Playwright's actionability checks: one accepted Continue can remove the
      // other phone's button before that click lands. Hold the two real outgoing frames until both clicks
      // land, then send them unchanged over the original sockets. Never hold a server response.
      const holdContinue = (phone, runId, turnId) => phone.page.evaluateHandle(({ run, id }) => {
        const send = WebSocket.prototype.send;
        const pending = [];
        WebSocket.prototype.send = function (data) {
          if (typeof data === 'string' && data.includes('CONTINUE_TURN') && new URL(this.url).pathname === '/ws/agent/' + run) {
            const frame = JSON.parse(data);
            if (frame.type === 'CONTINUE_TURN' && frame.payload.turn_id === id) {
              pending.push({ switching: !!frame.payload.switch_to, send: () => send.call(this, data) });
              return;
            }
          }
          return send.call(this, data);
        };
        return {
          ready() { return pending.length > 0; },
          check(switching) {
            if (pending.length !== 1) throw new Error(`Expected one Continue from this phone, got ${pending.length}`);
            if (pending[0].switching !== switching) throw new Error('Unexpected Continue or Switch command');
          },
          release() { pending[0].send(); },
          restore() { WebSocket.prototype.send = send; },
        };
      }, { run: runId, id: turnId });
      const outcomes = [];
      for (const order of ['continue-first', 'switch-first']) {
        await setCodex('limit');
        const runId = await standalone(`Two Phones ${order}`);
        const key = `agent:${runId}`;
        await phoneA.openRun(key, runId);
        await phoneA.send(`CASE:MSP-83-5 ${order}: draft the plan.`);
        await assertFailedCard(phoneA, runId, key, `${order} on phone A`);
        await phoneB.openRun(key, runId);
        await assertFailedCard(phoneB, runId, key, `${order} on phone B`);
        await setCodex('ok');
        const nativeBefore = model.requests.length;
        const turnsBefore = (await codexTurns()).length;
        // B's picker is open with the suggested model before the clicks.
        await phoneB.cards().last().locator('[data-testid="turn-failure-switch"]').click();
        const pickerB = phoneB.cards().last().locator('[data-testid="turn-failure-picker"]');
        await holdScriptedModel(phoneB, pickerB);
        const clickContinue = () => phoneA.cards().last().locator('[data-testid="turn-failure-continue"]').click();
        const clickSwitch = () => pickerB.locator('[data-testid="turn-failure-picker-submit"]').click();
        const [{ turnId }] = await phoneA.cardFacts();
        const phones = order === 'continue-first' ? [phoneA, phoneB] : [phoneB, phoneA];
        const gates = await Promise.all(phones.map(phone => holdContinue(phone, runId, turnId)));
        try {
          await Promise.all([clickContinue(), clickSwitch()]);
          await Promise.all(gates.map(async (gate, i) => {
            await phones[i].page.waitForFunction(control => control.ready(), gate);
            await gate.evaluate((control, switching) => control.check(switching), phones[i] === phoneB);
          }));
          for (const gate of gates) await gate.evaluate(control => control.release());
        } finally {
          for (const gate of gates) {
            await gate.evaluate(control => control.restore());
            await gate.dispose();
          }
        }
        await waitFor('one continue turn answered', async () => (await codexTurns()).length > turnsBefore || model.requests.length > nativeBefore, 120_000);
        const replies = () => results.filter(frame => frame.turn_id === turnId);
        await waitFor('both Continue results', async () => replies().length >= 2, 60_000);
        await sleep(4_000);
        const continued = (await codexTurns()).slice(turnsBefore).filter(turn => turn.text.includes(CONTINUE_TEXT)).length
          + model.requests.slice(nativeBefore).filter(entry => entry.lastUser.includes(CONTINUE_TEXT)).length;
        const [a, b] = [await phoneA.cardFacts(), await phoneB.cardFacts()];
        await phoneA.shot(`MSP-83-5-${order}-phone-a`);
        await phoneB.shot(`MSP-83-5-${order}-phone-b`);
        assert(continued === 1, `${order}: exactly one continue turn in all`, { continued });
        const answered = replies().map(({ phone, outcome }) => ({ phone, outcome }));
        assert(answered.length === 2 && new Set(answered.map(entry => entry.phone)).size === 2
          && answered.some(entry => entry.outcome === 'accepted') && answered.some(entry => entry.outcome === 'already_continued'),
        `${order}: one accepted and the other refused`, answered);
        assert(a.length === 1 && b.length === 1 && !a[0].continueButton && !b[0].continueButton && !a[0].switchButton && !b[0].switchButton, `${order}: neither card keeps its buttons`, { a, b });
        outcomes.push({ order, continued, answered, a: a[0].refusal, b: b[0].refusal });
      }
      return { outcomes };
    });

    // ---- MSP-83-6: no other model can run now --------------------------------------------------------------------------------
    currentCase = 'MSP-83-6';
    await runCase('MSP-83-6', async () => {
      await setCodex('limit');
      const runId = await standalone('Nothing To Switch To');
      const key = `agent:${runId}`;
      await phoneA.openRun(key, runId);
      await phoneA.send('CASE:MSP-83-6 Summarize the report.');
      await assertFailedCard(phoneA, runId, key, 'live');
      model.state.down = true;
      await reloadCatalog();
      try {
        await phoneA.cards().last().locator('[data-testid="turn-failure-switch"]').click();
        const picker = phoneA.cards().last().locator('[data-testid="turn-failure-picker"]');
        await picker.locator('[data-testid="turn-failure-picker-empty"]').waitFor({ timeout: 60_000 });
        await phoneA.shot('MSP-83-6-empty-picker');
        const text = (await picker.locator('[data-testid="turn-failure-picker-empty"]').innerText()).trim();
        const facts = (await phoneA.cardFacts()).at(-1);
        assert(text === 'No other model can run now; continue after the reset.', 'the empty picker says so', text);
        assert(await picker.getByRole('button').count() === 1 && await picker.getByRole('button', { name: 'Cancel' }).isEnabled(),
          'only Cancel is in the form');
        assert(facts.continueButton, 'Continue is still offered', facts);
        return { runId, text };
      } finally {
        model.state.down = false;
        await reloadCatalog();
      }
    });
  } finally {
    for (const browser of browsers) await browser.close().catch(() => undefined);
    await foxtrot.stop();
    await model.close();
  }
};
