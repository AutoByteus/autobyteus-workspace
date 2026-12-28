// The phone's Accounts screen (autobyteus-902): the production phone bundle against a real node whose four runtime programs
// are the scripted `autobyteus-server-ts/tests/fixtures/agent-runtimes-fake-cli.mjs`, with accounts signed in through the
// node's own sign-in terminal. No model, no real account, no credential: every email is `@example.test`. Cases of
// `pnpm -C autobyteus-web test:e2e:mobile-shell`, run by `mobile-shell-probe.mjs` (`--cases=MSP-902-1,...` for these only).
//
// Stack (inside the probe's temp root, removed at the end): one node `golf` with the stand-in programs, the vendors' newest
// versions answered by `fixtures/agent-runtimes-vendor-sources.mjs`; accounts: Codex own + two added, Claude own + one added
// with the same email in another organization, Grok and Antigravity their own only. The phone: headless Chrome that maps
// 192.168.77.31 to 127.0.0.1 and loads the bundle `golf` serves at /mobile, paired through Phone Access.
//
// Cases:
//   MSP-902-1  AC-001, AC-006, AC-010  The run list's menu (Applications, Accounts, Text size; three different "A"); Accounts
//              shows what the node says for every account; no Switch on the account in use, a signed-out or an unreadable
//              one, or a lone account; 360 px: nothing wider than the screen, targets at least 44 px; Back.
//   MSP-902-2  AC-002  Switch with one agent working and one idle: the question names runtime, account, node and both
//              agents; Cancel sends nothing; the desktop's words after; the idle agent's next message runs on the account.
//   MSP-902-3  AC-003  Refused: the account was signed out; can't be checked; the runtime is busy. The reason is shown, the
//              account in use stays and no agent stops.
//   MSP-902-4  AC-004  The answer is lost: before the node got the switch, after it acted, and while it still runs it; and the
//              node stays away. Neither success nor failure is claimed until the node answers.
//   MSP-902-5  AC-005  A chat at its limit: the card names no other account and offers no way to the accounts; after the
//              switch the run goes on by itself on the chosen account and the card asks for nothing (autobyteus-959).
//   MSP-902-6  AC-005 (UC-007)  A signed-out chat: the card says to sign in on the computer and offers Open Accounts (not
//              Open Agent Runtimes); ← returns to the chat; after the switch Continue runs on the other account.
//   MSP-902-7  AC-007  A switch on the computer while the screen is open, and after it was left: the phone shows it.
//   MSP-902-8  AC-009, AC-010  Tablet with two panes (the open screen's row is marked, no ←); Largest text; Chinese.
//   MSP-902-9  AC-001, AC-010  The node can't be reached: said so with Retry, the menu keeps both rows; Retry reads again.
//   MSP-902-10 AC-008  Everything the phone sent and received above: no sign-in, add or remove; no secret and no path.
//   MSP-902-11…14 AC-004: the network is taken away under real connections (`fixtures/network-loss-relay.mjs`), so requests
//              stay open with no answer, as on a phone whose Wi-Fi drops; they run before MSP-902-10, which reads their wire.
//   MSP-902-11 The line goes silent before the node gets the switch: nothing is claimed, each unanswered reading is given up
//              after 5 s, "Can't reach" with what isn't known; when the line is back, the node's account. When the dead
//              connection is closed at last (the browser may then send the switch again), the screen still shows the node's.
//   MSP-902-12 The node switches and only that answer never arrives: settled from readings, not claimed before them.
//   MSP-902-13 The node switches and the line goes silent with its answer: not claimed; when the line is back, settled.
//   MSP-902-14 The switch is held on the way and reaches the node after the phone settled (accepted risk K-1): the screen
//              follows the node again at its next reading.
//   MSP-902-15 AC-001, AC-006  A relayed node: each runtime says its sign-in only, no email, no Switch, no closing line.
import fs from 'node:fs/promises';
import http from 'node:http';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { startNetworkLossRelay } from '../fixtures/network-loss-relay.mjs';
import { ownerSocketUrl } from '../fixtures/probe-node-access.mjs';

const PHONE_HOST = '192.168.77.31';
const NODE_NAME = 'Golf Test Node';
const CODEX = 'codex_app_server';
const CLAUDE = 'claude_agent_sdk';
const GROK = 'grok_build';
const AGY = 'antigravity_cli';
const NAMES = { [CODEX]: 'Codex App Server', [CLAUDE]: 'Claude Agent SDK', [GROK]: 'Grok Build', [AGY]: 'Antigravity CLI' };
const CONTINUE_TEXT = 'Continue the task where it was left off.';
/** autobyteus-959: the first line of the notice that continues a stopped run, and what the phone says after a switch. */
const ACCOUNT_CHANGE_HEADER = '[Platform notice — account change]';
const switchedTo = who => `Agents now use ${who}. Those that were working or had reached the usage limit continue by themselves.`;
const webDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const serverDir = path.join(path.dirname(webDir), 'autobyteus-server-ts');
const fakeCli = path.join(serverDir, 'tests', 'fixtures', 'agent-runtimes-fake-cli.mjs');
const vendorStub = path.join(webDir, 'tests', 'e2e', 'fixtures', 'agent-runtimes-vendor-sources.mjs');
const NODE_ROWS = '{agentRuntimes{runtimeKind installed runningAgentCount accountChangeInProgress accounts{id active state email organization}}}';

export const runAccountsCases = async (probe) => {
  const { runCase, serverAt, freePort, chromium, executablePath, outputDir, evidence, sleep, waitFor, assert, redact, root } = probe;
  const ids = Array.from({ length: 15 }, (_, index) => `MSP-902-${index + 1}`);
  if (probe.selected && !ids.some(id => probe.selected.has(id))) return;

  // ---- stand-in programs ----------------------------------------------------------------------------------------------
  const fakeRoot = path.join(root, 'golf');
  const binDir = path.join(fakeRoot, 'bin');
  const stateDir = path.join(fakeRoot, 'state');
  for (const dir of [binDir, path.join(stateDir, 'claude-config'), path.join(fakeRoot, 'data'), path.join(fakeRoot, 'workspace')]) await fs.mkdir(dir, { recursive: true });
  for (const name of ['codex', 'claude', 'agy', 'grok']) await fs.symlink(fakeCli, path.join(binDir, name));
  const set = (file, value) => fs.writeFile(path.join(stateDir, file), value);
  const lines = async file => (await fs.readFile(path.join(stateDir, file), 'utf8').catch(() => '')).split('\n').filter(Boolean);
  const turns = async () => (await lines('turns.jsonl')).map(line => JSON.parse(line));
  /** Stops a stand-in by its recorded pid, only while that pid still runs one of this case's stand-in programs. */
  const stopStandIn = (pid) => {
    const command = spawnSync('ps', ['-o', 'command=', '-p', String(pid)], { encoding: 'utf8' }).stdout ?? '';
    if (command.includes(`${binDir}${path.sep}`)) { try { process.kill(pid, 'SIGKILL'); } catch { /* it ended meanwhile */ } }
  };
  for (const name of ['codex', 'claude', 'grok', 'agy']) {
    await set(`${name}-account`, 'signedIn');
    await set(`${name}-account-email`, `${name}-own@example.test`);
  }
  await set('claude-account-email', 'team@example.test');
  await set('claude-account-org', 'North');
  for (const file of ['claude-turn', 'grok-turn', 'agy-turn', 'codex-turn']) await set(file, 'complete');
  await set('codex-track-accounts', 'yes');
  await set('interactive', 'yes');
  await set('grok-latest', '99.0.0');
  const vendorAnswers = path.join(fakeRoot, 'vendor-sources.json');
  await fs.writeFile(vendorAnswers, JSON.stringify({ codex: { status: 200, body: 'rust-v99.0.0' }, claude: { status: 200, body: '99.0.0' },
    grok: { status: 200, body: '99.0.0' }, antigravity: { status: 200, body: JSON.stringify({ version: '99.0.0' }) } }));

  const port = await freePort();
  await fs.writeFile(path.join(fakeRoot, 'data', '.env'), `AUTOBYTEUS_SERVER_HOST=http://127.0.0.1:${port}\nAPP_ENV=test\nLOG_LEVEL=WARN\nENABLE_UPDATE_CHECKS=false\n`);
  const nodeEnv = {
    PATH: `${binDir}:${process.env.PATH}`, DISPLAY: ':42', CODEX_HOME: path.join(fakeRoot, 'codex-home'), CLAUDE_CONFIG_DIR: path.join(stateDir, 'claude-config'),
    FAKE_RUNTIME_STATE_DIR: stateDir, CODEX_APP_SERVER_COMMAND: path.join(binDir, 'codex'), CLAUDE_CODE_EXECUTABLE_PATH: path.join(binDir, 'claude'),
    ANTIGRAVITY_CLI_COMMAND: path.join(binDir, 'agy'), GROK_BUILD_COMMAND: path.join(binDir, 'grok'), DEEPSEEK_HARNESS_COMMAND: path.join(fakeRoot, 'missing', 'dsh'),
    NODE_OPTIONS: `--import ${pathToFileURL(vendorStub).href}`, FAKE_VENDOR_SOURCES_FILE: vendorAnswers, CHECKPOINT_DISABLE: '1',
    ENABLE_UPDATE_CHECKS: 'false', AUTOBYTEUS_EXTENSIONS_CATALOG_URL: 'http://127.0.0.1:1/catalog.json',
  };
  const golf = await serverAt('golf', port, nodeEnv);
  const origin = `http://${PHONE_HOST}:${port}`;
  const rows = async () => Object.fromEntries((await golf.gql(NODE_ROWS)).agentRuntimes.map(row => [row.runtimeKind, row]));
  const activeId = async kind => (await rows())[kind].accounts.find(account => account.active)?.id;
  const emailOf = async (kind, id) => (await rows())[kind].accounts.find(account => account.id === id)?.email;
  const useOnNode = async (kind, id) => (await golf.gql('mutation($k:String!,$a:String!){useAgentRuntimeAccount(runtimeKind:$k,accountId:$a){code}}', { k: kind, a: id })).useAgentRuntimeAccount;
  const recheck = async () => {
    await golf.gql('mutation{checkAgentRuntimes}');
    await waitFor('the node finished its check', async () => (await golf.gql('{agentRuntimes{checkInProgress}}')).agentRuntimes.every(row => !row.checkInProgress), 60_000);
  };

  /** Adds an account through the node's sign-in terminal, as a person at the computer does. */
  const addAccount = async (kind, cli, email, organization) => {
    const before = (await rows())[kind].accounts.map(account => account.id);
    const added = (await golf.gql('mutation($k:String!){addAgentRuntimeAccount(runtimeKind:$k){code}}', { k: kind })).addAgentRuntimeAccount;
    assert(added.code === null, `${kind}: the node starts adding an account`, added);
    const socket = new WebSocket(ownerSocketUrl(`ws://127.0.0.1:${port}/ws/agent-runtimes/${kind}/sign-in`));
    let text = '';
    socket.onmessage = (event) => {
      const frame = JSON.parse(String(event.data));
      if (frame.type === 'output') text += Buffer.from(frame.data, 'base64').toString();
    };
    await waitFor(`${kind}: the sign-in program asks`, () => text.includes('FAKE-SECRET-pty-prompt'), 30_000);
    socket.send(JSON.stringify({ type: 'input', data: Buffer.from('FAKE-SECRET-input\r').toString('base64') }));
    let id = null;
    await waitFor(`${kind}: the added account`, async () => (id = (await rows())[kind].accounts.find(account => !before.includes(account.id) && account.state === 'SIGNED_IN')?.id ?? null), 60_000);
    socket.close();
    await set(`${cli}-account-${id}-email`, email);
    if (organization) await set(`${cli}-account-${id}-org`, organization);
    // The node reads the new identity now: the stand-in's next sign-in reports the same first email, which would count as listed.
    await recheck();
    assert((await rows())[kind].accounts.some(account => account.id === id && account.email === email), `${kind}: the node lists ${email}`, (await rows())[kind].accounts);
    return id;
  };

  await recheck();
  const codexSecond = await addAccount(CODEX, 'codex', 'codex-second@example.test');
  const codexThird = await addAccount(CODEX, 'codex', 'codex-third@example.test');
  const claudeSecond = await addAccount(CLAUDE, 'claude', 'team@example.test', 'South');
  await recheck();
  assert((await golf.rest('PUT', '/remote-access/settings', { phoneAccessEnabled: true })).status === 200, 'golf Phone Access on');

  // ---- phones ----------------------------------------------------------------------------------------------------------
  const browsers = [];
  let currentCase = 'MSP-902-setup';
  let dropping = false;
  /** The network is deliberately taken away under a phone (MSP-902-11…14): its failed requests and streams are expected. */
  let cutting = false;
  let relay = null;
  /** Every GraphQL request a phone sent and answer it got (AC-008). */
  const wire = [];
  const pairedPhone = async (label, { viewport = { width: 390, height: 844 }, locale = 'en-US', node = golf, name = NODE_NAME, via = null } = {}) => {
    // `via`: the phone's connections to the node go through that local port (the network-loss relay).
    const hosts = [via ? `MAP ${PHONE_HOST}:${node.port} 127.0.0.1:${via}` : null, `MAP ${PHONE_HOST} 127.0.0.1`].filter(Boolean).join(', ');
    const browser = await chromium.launch({ headless: true, executablePath, args: ['--no-sandbox', '--disable-dev-shm-usage', `--host-resolver-rules=${hosts}`] });
    browsers.push(browser);
    const pairing = await node.rest('POST', '/remote-access/pairing-sessions', { connectionWay: 'local_network', serverBaseUrl: `http://${PHONE_HOST}:${node.port}`, serverName: name, trustedPrivateHttpAcknowledged: true });
    assert(pairing.status === 201 && pairing.body.mobileUrl, `${node.name} pairing session for ${label}`, pairing.status);
    const context = await browser.newContext({ viewport, isMobile: true, hasTouch: true, deviceScaleFactor: 2, locale });
    const page = await context.newPage();
    const browserError = (text) => {
      const line = redact(`phone-${label} console: ${text}`);
      const cause = dropping && /ERR_CONNECTION|Failed to fetch|Network error/i.test(line) ? 'the probe drops the connection on purpose'
        : cutting && /ERR_|WebSocket|Failed to fetch|Network error|abort/i.test(line) ? 'the probe takes the network away on purpose'
        : /status of 401 \(Unauthorized\)$/.test(line) ? 'the browser\'s favicon request at the origin root (401, no credential)' : null;
      evidence.browserErrors.push({ case: currentCase, line, known: Boolean(cause), ...(cause ? { cause } : {}) });
    };
    page.on('console', message => { if (message.type() === 'error') browserError(message.text()); });
    page.on('pageerror', error => browserError(`pageerror ${error.message}`));
    page.on('request', (request) => {
      if (request.method() === 'POST' && request.url().endsWith('/graphql')) wire.push({ case: currentCase, op: request.postDataJSON()?.operationName ?? '?', sent: request.postData() });
    });
    page.on('response', (response) => {
      if (response.request().method() !== 'POST' || !response.url().endsWith('/graphql')) return;
      void response.text().then(body => wire.push({ case: currentCase, op: response.request().postDataJSON()?.operationName ?? '?', received: body })).catch(() => undefined);
    });
    await page.goto(pairing.body.mobileUrl, { waitUntil: 'domcontentloaded', timeout: 120_000 });
    await page.locator('[data-testid="mobile-pair-button"]').click({ timeout: 60_000 });
    await page.locator('[data-testid="mobile-pair-button"]').waitFor({ state: 'detached', timeout: 60_000 });
    return page;
  };

  /** What a person does and reads on one phone. */
  const driver = (page, nodeOrigin = origin) => {
    const byId = id => page.locator(`[data-testid="${id}"]`);
    const textOf = async selector => (await page.locator(selector).first().innerText().catch(() => '')).replace(/\s+/g, ' ').trim();
    const shot = name => page.screenshot({ path: path.join(outputDir, `${name}.png`) }).catch(() => undefined);
    const toList = async () => {
      await page.goto(`${nodeOrigin}/mobile/`, { waitUntil: 'domcontentloaded', timeout: 60_000 });
      await byId('mobile-menu-button').waitFor({ timeout: 60_000 });
    };
    const openMenu = async () => {
      await byId('mobile-menu-button').click();
      await byId('mobile-menu').waitFor();
    };
    const openAccounts = async () => {
      await openMenu();
      await byId('mobile-menu-accounts').click();
      await byId('mobile-accounts-list').waitFor({ timeout: 60_000 });
      await waitFor('the check is over', async () => (await byId('mobile-accounts-check').getAttribute('aria-label')) === 'Check again', 60_000);
    };
    const section = kind => textOf(`[data-testid="mobile-accounts-${kind}"]`);
    // The user's own account is `default` in every runtime: a line is found inside its runtime.
    const lineOf = (kind, id) => byId(`mobile-accounts-${kind}`).locator(`[data-testid="mobile-account-${id}"]`);
    const line = async (kind, id) => (await lineOf(kind, id).innerText().catch(() => '')).replace(/\s+/g, ' ').trim();
    const isGreen = async (kind, id) => (await lineOf(kind, id).getAttribute('data-active')) === 'true';
    const note = kind => textOf(`[data-testid="mobile-accounts-note-${kind}"]`);
    const switchable = (kind, id) => lineOf(kind, id).locator('[data-testid="mobile-account-switch"]');
    const askSwitch = async (kind, id) => {
      await switchable(kind, id).click({ timeout: 30_000 });
      await byId('mobile-switch-confirm').waitFor();
    };
    const switchTo = async (kind, id) => { await askSwitch(kind, id); await byId('mobile-switch-yes').click(); };
    const expectNote = async (kind, expected) => {
      await waitFor(`${kind}: "${expected}"`, async () => (await note(kind)).includes(expected), 40_000)
        .catch(async error => { throw Object.assign(error, { details: { note: await note(kind), section: await section(kind) } }); });
      return note(kind);
    };
    const openRun = async (runId) => {
      const row = `[data-testid="mobile-run-row-agent:${runId}"] [data-testid="mobile-run-open"]`;
      await waitFor('the run in the list', async () => (await page.locator(row).count()) > 0, 60_000);
      await page.locator(row).click();
      await page.locator('[data-testid="mobile-run-conversation"]').waitFor({ timeout: 60_000 });
    };
    const card = () => page.locator('[data-testid="mobile-run-conversation"] [data-testid="turn-failure-card"]').last();
    const cardText = () => card().innerText().then(text => text.replace(/\s+/g, ' ').trim()).catch(() => '');
    const widths = () => page.evaluate(() => ({ viewport: window.innerWidth, scroll: document.documentElement.scrollWidth }));
    return { page, byId, textOf, shot, toList, openMenu, openAccounts, section, line, isGreen, note, switchable, askSwitch, switchTo, expectNote, openRun, card, cardText, widths };
  };

  // ---- runs on the node ------------------------------------------------------------------------------------------------
  const definition = async name => (await golf.gql('mutation($i:CreateAgentDefinitionInput!){createAgentDefinition(input:$i){id}}',
    { i: { name, role: 'assistant', description: 'accounts (phone probe)', instructions: 'Help.', toolNames: [], skillNames: [] } })).createAgentDefinition.id;
  const sockets = [];
  /** A Codex run of the node and a way to send it a message, as a window on the computer does. */
  const codexRun = async (name) => {
    const created = (await golf.gql('mutation($i:CreateAgentRunInput!){createAgentRun(input:$i){success message runId}}', { i: { agentDefinitionId: await definition(name),
      workspaceRootPath: path.join(fakeRoot, 'workspace'), llmModelIdentifier: 'gpt-5.6-luna', autoExecuteTools: true, runtimeKind: CODEX } })).createAgentRun;
    assert(created.success, created.message);
    const socket = new WebSocket(ownerSocketUrl(`ws://127.0.0.1:${port}/ws/agent/${created.runId}`));
    sockets.push(socket);
    const frames = [];
    socket.onmessage = event => frames.push(JSON.parse(String(event.data)));
    await waitFor(`${name}: connected`, () => frames.some(frame => frame.type === 'CONNECTED'), 30_000);
    const send = async (content) => {
      const message = randomUUID();
      socket.send(JSON.stringify({ type: 'SEND_MESSAGE', payload: { message_id: message, dedupe_key: `agent_run_input:probe:${message}`,
        context_file_paths: [], image_urls: [], agent_run_id: created.runId, content } }));
      await waitFor(`${name}: the turn arrives`, async () => (await turns()).some(turn => turn.text.includes(content)), 60_000);
    };
    return { runId: created.runId, send };
  };

  /** What the node answered to a switch the phone never heard of. A route handler records; the case asserts. */
  const nodeAnswers = [];
  /** The phone's own request reaching the node after all, with the phone's headers: its `Host` and origin stay. */
  const reachNode = (headers, body) => new Promise((resolve) => {
    const request = http.request({ host: '127.0.0.1', port, path: '/graphql', method: 'POST', headers }, (response) => {
      let text = '';
      response.setEncoding('utf8');
      response.on('data', chunk => { text += chunk; });
      response.on('end', () => resolve({ status: response.statusCode, body: text.slice(0, 400) }));
    });
    request.on('error', error => resolve({ error: error.message }));
    request.end(body);
  });
  /** Drops the phone's connection around a switch: `forward` says what the node gets before the phone's request fails. */
  const dropSwitch = async (page, forward) => {
    dropping = true;
    await page.route('**/graphql', async (route) => {
      const request = route.request();
      if (request.postDataJSON()?.operationName !== 'UseAgentRuntimeAccount') return route.fallback();
      if (forward !== 'never') {
        const headers = await request.allHeaders();
        for (const name of Object.keys(headers)) if (name.startsWith(':') || ['content-length', 'connection', 'accept-encoding'].includes(name)) delete headers[name];
        const sent = reachNode({ ...headers, host: new URL(request.url()).host }, request.postData());
        if (forward === 'answered') nodeAnswers.push(await sent);
      }
      await route.abort('connectionreset');
    });
  };
  const restore = async (page) => { await page.unroute('**/graphql'); await sleep(500); dropping = false; };
  const cutOff = async (page) => { dropping = true; await page.route('**/graphql', route => route.abort('connectionreset')); };
  /** Claude Code's sign-in check hangs, so a switch of its accounts stays in progress on the node until it is released. */
  const hangClaude = () => set('claude-auth', 'hang');
  const releaseClaude = async () => {
    await set('claude-auth', '');
    for (const entry of await lines('hung-pids.log')) stopStandIn(Number(entry.split(' ').at(-1)));
  };
  const settledClaude = () => waitFor('the node ended its account change', async () => !(await rows())[CLAUDE].accountChangeInProgress, 60_000);
  /** Every account signed in and the user's own in use, whatever an earlier case left. */
  const freshAccounts = async () => {
    await releaseClaude();
    await settledClaude();
    for (const file of ['codex-account', `codex-account-${codexSecond}`, `codex-account-${codexThird}`, 'claude-account', `claude-account-${claudeSecond}`]) await set(file, 'signedIn');
    await set('codex-turn', 'complete');
    await recheck();
    await useOnNode(CODEX, 'default');
    await useOnNode(CLAUDE, 'default');
  };

  try {
    const phone = driver(await pairedPhone('a'));
    const { page, byId } = phone;
    /** A case that stops half-way leaves no dropped connection and no hanging program to the next one. */
    const run = async (id, body) => {
      currentCase = id;
      await runCase(id, async () => {
        try { return await body(); } finally { await restore(page); await releaseClaude(); }
      });
    };

    await run('MSP-902-1', async () => {
      await freshAccounts();
      await set(`codex-account-${codexThird}`, 'error');
      await recheck();
      await phone.toList();
      await phone.openMenu();
      const menu = await phone.textOf('[data-testid="mobile-menu"]');
      assert(/^Applications Accounts Text size/.test(menu), 'Applications, Accounts, then Text size', menu);
      const letters = await page.locator('[data-testid^="mobile-text-size-"] >> text="A"').evaluateAll(list => list.map(node => getComputedStyle(node).fontSize));
      assert(new Set(letters).size === 3, 'the three "A" differ', letters);
      await phone.shot('MSP-902-1-menu');
      await page.keyboard.press('Escape');
      await phone.openAccounts();
      assert(page.url().includes('screen=accounts'), 'its own screen', page.url());
      assert(await phone.textOf('[data-testid="mobile-accounts-node"]') === NODE_NAME, 'the node\'s name under the title');
      const node = await rows();
      for (const kind of [CODEX, CLAUDE, GROK, AGY]) {
        const shown = await phone.section(kind);
        assert(shown.startsWith(NAMES[kind]), `${kind} is shown`, shown);
        for (const account of node[kind].accounts) {
          const text = await phone.line(kind, account.id);
          assert(text.includes(account.email), `${kind}: ${account.email} as the node says`, { text, account });
          assert(await phone.isGreen(kind, account.id) === (account.active && account.state === 'SIGNED_IN'), `${kind}: green only on the account in use`, { text, account });
          const offered = !account.active && account.state === 'SIGNED_IN' ? 1 : 0;
          assert(await phone.switchable(kind, account.id).count() === offered, `${kind}: Switch ${offered ? 'on' : 'not on'} ${account.email}`, { text, account });
        }
      }
      assert((await phone.line(CODEX, codexThird)).includes('Couldn\'t check'), 'an unreadable sign-in says so', await phone.line(CODEX, codexThird));
      assert((await phone.line(CLAUDE, 'default')).includes('team@example.test · North') && (await phone.line(CLAUDE, claudeSecond)).includes('team@example.test · South'), 'two equal emails show their organization', await phone.section(CLAUDE));
      assert(!(await phone.section(CODEX)).includes(' · '), 'no organization where the emails differ', await phone.section(CODEX));
      assert(!(await phone.section(GROK)).includes('Switch'), 'no Switch with a lone account');
      const list = await phone.textOf('[data-testid="mobile-accounts-list"]');
      assert(list.endsWith('Sign in and add accounts in AutoByteus on your computer.'), 'where to sign in', list.slice(-200));
      await phone.shot('MSP-902-1-accounts-390');
      await page.setViewportSize({ width: 360, height: 780 });
      const widths = await phone.widths();
      assert(widths.scroll <= widths.viewport, 'nothing wider than 360 px', widths);
      const small = await byId('mobile-accounts').locator('button:visible').evaluateAll(list => list.map(button => ({ text: button.innerText, height: button.getBoundingClientRect().height })).filter(one => one.height < 44));
      assert(small.length === 0, 'targets at least 44 px', small);
      await phone.shot('MSP-902-1-accounts-360');
      await page.setViewportSize({ width: 390, height: 844 });
      await byId('mobile-accounts').locator('[data-testid="mobile-screen-back"]').click();
      await byId('mobile-accounts').waitFor({ state: 'detached' });
      assert(await byId('mobile-menu-button').isVisible() && await byId('mobile-menu').count() === 0, '← shows the run list with the menu closed');
      return { accounts: Object.fromEntries(Object.entries(node).map(([kind, row]) => [kind, row.accounts.map(account => `${account.email}:${account.state}${account.active ? ':active' : ''}`)])) };
    });

    await run('MSP-902-2', async () => {
      await freshAccounts();
      await set('codex-turn', 'inProgress');
      const working = await codexRun('Busy Coder');
      await working.send('CASE:902-2 keep working');
      await set('codex-turn', 'complete');
      const idle = await codexRun('Idle Coder');
      await idle.send('CASE:902-2 one small job');
      await waitFor('two running agents', async () => (await rows())[CODEX].runningAgentCount === 2, 30_000);
      await phone.toList();
      await phone.openAccounts();
      await phone.askSwitch(CODEX, codexSecond);
      const question = await phone.textOf('[data-testid="mobile-switch-confirm"]');
      for (const part of ['Switch Codex App Server to codex-second@example.test?', `All its agents on ${NODE_NAME} will use it.`, '2 running agents will stop. Those that are working or reached the usage limit continue by themselves.']) {
        assert(question.includes(part), `the question says "${part}"`, question);
      }
      await phone.shot('MSP-902-2-question');
      await byId('mobile-switch-cancel').click();
      await byId('mobile-switch-confirm').waitFor({ state: 'detached' });
      await sleep(1000);
      assert(!wire.some(entry => entry.case === currentCase && entry.op === 'UseAgentRuntimeAccount'), 'Cancel sends nothing');
      await phone.switchTo(CODEX, codexSecond);
      const note = await phone.expectNote(CODEX, switchedTo('codex-second@example.test'));
      await waitFor('the chosen account is green', () => phone.isGreen(CODEX, codexSecond), 20_000);
      assert(await activeId(CODEX) === codexSecond, 'the node uses it');
      await phone.shot('MSP-902-2-switched');
      // autobyteus-959: the agent that was working goes on by itself on the chosen account; the idle one is left alone.
      const notices = async () => (await turns()).filter(turn => turn.account === codexSecond && turn.text.includes(ACCOUNT_CHANGE_HEADER));
      await waitFor('the working agent is continued', async () => (await notices()).length > 0, 60_000);
      await phone.toList();
      await phone.openRun(working.runId);
      const label = page.getByTestId('system-task-notification-segment').filter({ hasText: 'You were stopped for it and now continue.' });
      await waitFor('the chat shows the account change notice', async () => await label.count() === 1, 60_000);
      await phone.shot('MSP-902-2-continued');
      await idle.send('CASE:902-2 the next job');
      const last = (await turns()).find(turn => turn.text.includes('CASE:902-2 the next job'));
      assert(last.account === codexSecond, 'the next message of the old chat runs on the chosen account', last);
      assert((await notices()).length === 1, 'only the working agent was continued', await notices());
      return { question, note };
    });

    await run('MSP-902-3', async () => {
      await freshAccounts();
      const agent = await codexRun('Calm Coder');
      await agent.send('CASE:902-3 a job');
      const running = async () => (await rows())[CODEX].runningAgentCount;
      await waitFor('the agent runs', async () => (await running()) > 0, 30_000);
      const runningBefore = await running();
      await phone.toList();
      await phone.openAccounts();
      const unchanged = async (kind, id, what) => {
        assert(await activeId(kind) === id && await phone.isGreen(kind, id), `${what}: the account in use is unchanged`, await phone.section(kind));
        assert(await running() === runningBefore, `${what}: no agent was stopped`, { before: runningBefore, now: await running() });
      };
      // Signed out since the phone read it.
      await set(`codex-account-${codexSecond}`, 'signedOut');
      await phone.switchTo(CODEX, codexSecond);
      const ended = await phone.expectNote(CODEX, 'codex-second@example.test was signed out. Sign in on your computer to use it.');
      await unchanged(CODEX, 'default', 'signed out');
      await phone.shot('MSP-902-3-ended');
      // Can't be checked.
      await set(`codex-account-${codexThird}`, 'error');
      await phone.switchTo(CODEX, codexThird);
      const unread = await phone.expectNote(CODEX, 'Couldn\'t check codex-third@example.test. Agents still use codex-own@example.test.');
      await unchanged(CODEX, 'default', 'unreadable');
      // Busy: a switch made on the computer is still running.
      await useOnNode(CLAUDE, 'default');
      await hangClaude();
      const desktop = useOnNode(CLAUDE, claudeSecond).catch(error => ({ error: error.message }));
      await waitFor('the node is changing Claude\'s account', async () => (await rows())[CLAUDE].accountChangeInProgress, 30_000);
      await phone.switchTo(CLAUDE, claudeSecond);
      const busy = await phone.expectNote(CLAUDE, 'Claude Agent SDK is busy with another account change. Try again in a moment.');
      await unchanged(CLAUDE, 'default', 'busy');
      await phone.shot('MSP-902-3-busy');
      await releaseClaude();
      await desktop;
      return { ended, unread, busy };
    });

    await run('MSP-902-4', async () => {
      await freshAccounts();
      await phone.toList();
      await phone.openAccounts();
      // Before the node got it.
      await dropSwitch(page, 'never');
      await phone.switchTo(CODEX, codexSecond);
      const before = await phone.expectNote(CODEX, 'The connection was lost. Agents use codex-own@example.test now.');
      await restore(page);
      assert(await activeId(CODEX) === 'default' && await phone.isGreen(CODEX, 'default'), 'nothing switched');
      // After the node acted.
      await dropSwitch(page, 'answered');
      await phone.switchTo(CODEX, codexSecond);
      await waitFor('the node answered the switch', () => nodeAnswers.length > 0, 60_000);
      assert(nodeAnswers.at(-1).body?.includes('"code":null'), 'the node did the switch', nodeAnswers.at(-1));
      const after = await phone.expectNote(CODEX, switchedTo('codex-second@example.test'));
      await restore(page);
      assert(await activeId(CODEX) === codexSecond && await phone.isGreen(CODEX, codexSecond), 'the account the node uses now');
      // The node still runs the change: nothing is claimed.
      await hangClaude();
      await dropSwitch(page, 'sent');
      await phone.switchTo(CLAUDE, claudeSecond);
      await phone.expectNote(CLAUDE, 'The connection was lost. Checking which account is in use…');
      await sleep(8000);
      const unknown = await phone.section(CLAUDE);
      assert(unknown.includes('Checking which account is in use') && !unknown.includes('Switch') && !unknown.includes('continue by themselves')
        && !(await phone.isGreen(CLAUDE, 'default')) && !(await phone.isGreen(CLAUDE, claudeSecond)), 'while the change runs, no line says it is in use', unknown);
      assert((await rows())[CLAUDE].accountChangeInProgress, 'the node still runs the change');
      await phone.shot('MSP-902-4-unknown');
      // And the node stays away.
      await cutOff(page);
      await byId('mobile-accounts-unreachable').waitFor({ timeout: 40_000 });
      const away = await phone.textOf('[data-testid="mobile-accounts-unreachable"]');
      assert(away.includes(`Can’t reach ${NODE_NAME}.`) && away.includes(`It isn’t known yet whether Claude Agent SDK switched to team@example.test`) && away.includes('Retry'), 'it stays away: said so', away);
      await phone.shot('MSP-902-4-away');
      await restore(page);
      await releaseClaude();
      await settledClaude();
      await byId('mobile-accounts-list').waitFor({ timeout: 60_000 });
      // Switched or not: "Agents now use …" (switched) and "… Agents use … now." (lost) both say which account is in use.
      const settled = await phone.expectNote(CLAUDE, 'use team@example.test');
      const now = await activeId(CLAUDE);
      assert(await phone.isGreen(CLAUDE, now), 'the account the node uses now is shown', { now, section: await phone.section(CLAUDE) });
      return { before, after, unknown, away, settled, claudeNow: now === claudeSecond ? 'switched' : 'unchanged' };
    });

    await run('MSP-902-5', async () => {
      await freshAccounts();
      await set('codex-turn', 'holdLimit');
      await set('release-limit', 'wait');
      const chat = await codexRun('Limited Coder');
      await chat.send('CASE:902-5 build it');
      await set('release-limit', 'complete');
      await phone.toList();
      await phone.openRun(chat.runId);
      await waitFor('the limit card', async () => (await phone.cardText()).includes('usage limit reached'), 60_000);
      await waitFor('the card names its own account', async () => (await phone.cardText()).includes('codex-own@example.test'), 60_000);
      const before = await phone.cardText();
      assert(!before.includes('codex-second') && !before.includes('codex-third') && !before.includes('Open Accounts') && !before.includes('Agents now use'), 'before the switch the card names no other account', before);
      await phone.shot('MSP-902-5-limit');
      await phone.toList();
      await phone.openAccounts();
      await phone.switchTo(CODEX, codexSecond);
      await phone.expectNote(CODEX, switchedTo('codex-second@example.test'));
      // autobyteus-959: the run that stopped at the limit goes on by itself on the chosen account.
      await set('codex-turn', 'complete');
      const notices = async () => (await turns()).filter(turn => turn.text.includes(ACCOUNT_CHANGE_HEADER) && turn.account === codexSecond);
      const continuesBefore = (await notices()).length;
      await waitFor('the platform continues the run', async () => (await notices()).length > continuesBefore, 60_000);
      await byId('mobile-accounts').locator('[data-testid="mobile-screen-back"]').click();
      await phone.openRun(chat.runId);
      const label = page.getByTestId('system-task-notification-segment').filter({ hasText: 'Your previous turn did not finish' });
      await waitFor('the chat shows the account change notice', async () => await label.count() === 1, 60_000);
      assert(await phone.card().locator('[data-testid="turn-failure-continue"]').count() === 0, 'nothing left to continue');
      // The chat was opened again, so the card reads the accounts afresh: read what it says only once it has them.
      await waitFor('the card names its own account again', async () => (await phone.cardText()).includes('codex-own@example.test'), 60_000);
      const after = await phone.cardText();
      assert(!after.includes('continue later') && !after.includes('Agents now use'), 'the continued card asks for nothing', after);
      await phone.shot('MSP-902-5-after-switch');
      return { before, after };
    });

    await run('MSP-902-6', async () => {
      await freshAccounts();
      await set('codex-turn', 'expire');
      const chat = await codexRun('Signed Out Coder');
      await chat.send('CASE:902-6 check it');
      await set('codex-turn', 'complete');
      await phone.toList();
      await phone.openRun(chat.runId);
      await waitFor('the signed-out card', async () => (await phone.cardText()).includes('Sign in again on your computer, then continue.'), 60_000);
      const before = await phone.cardText();
      assert(before.includes('Open Accounts') && !before.includes('Open Agent Runtimes') && !before.includes('Open Key Vault'), 'the phone offers Accounts, not a page it has not', before);
      await phone.shot('MSP-902-6-signed-out');
      await phone.card().locator('[data-testid="turn-failure-open-accounts"]').click();
      await byId('mobile-accounts-list').waitFor({ timeout: 60_000 });
      await phone.switchTo(CODEX, codexSecond);
      await phone.expectNote(CODEX, switchedTo('codex-second@example.test'));
      await byId('mobile-accounts').locator('[data-testid="mobile-screen-back"]').click();
      await page.locator('[data-testid="mobile-run-conversation"]').waitFor({ timeout: 30_000 });
      assert(page.url().includes(chat.runId), '← returns to the same chat', page.url());
      await waitFor('the card names the account in use', async () => (await phone.cardText()).includes('Agents now use codex-second@example.test.'), 60_000);
      const after = await phone.cardText();
      assert(!after.includes('Open Accounts'), 'nothing left to open', after);
      await phone.shot('MSP-902-6-after-switch');
      const continuesBefore = (await turns()).filter(turn => turn.text.includes(CONTINUE_TEXT) && turn.account === codexSecond).length;
      await phone.card().locator('[data-testid="turn-failure-continue"]').click();
      await waitFor('this chat\'s Continue arrives', async () => (await turns()).filter(turn => turn.text.includes(CONTINUE_TEXT) && turn.account === codexSecond).length > continuesBefore, 60_000);
      return { before, after };
    });

    await run('MSP-902-7', async () => {
      await freshAccounts();
      await phone.toList();
      await phone.openAccounts();
      await phone.switchTo(CODEX, codexSecond);
      await phone.expectNote(CODEX, 'Agents now use codex-second@example.test');
      assert((await useOnNode(CODEX, codexThird)).code === null, 'switched on the computer');
      await waitFor('the screen shows the computer\'s switch', () => phone.isGreen(CODEX, codexThird), 20_000);
      assert(await phone.byId(`mobile-accounts-note-${CODEX}`).count() === 0, 'a note never contradicts the list', await phone.section(CODEX));
      await byId('mobile-accounts').locator('[data-testid="mobile-screen-back"]').click();
      await useOnNode(CODEX, 'default');
      await phone.openAccounts();
      assert(await phone.isGreen(CODEX, 'default') && !(await phone.isGreen(CODEX, codexThird)), 'reopened: the account in use now', await phone.section(CODEX));
      return {};
    });

    await run('MSP-902-8', async () => {
      await freshAccounts();
      const tablet = driver(await pairedPhone('tablet', { viewport: { width: 1024, height: 768 } }));
      await tablet.openMenu();
      await tablet.byId('mobile-menu-accounts').click();
      await tablet.byId('mobile-accounts-list').waitFor({ timeout: 60_000 });
      assert(await tablet.byId('mobile-accounts').locator('[data-testid="mobile-screen-back"]').count() === 0, 'no ← beside the run list');
      assert(await tablet.byId('mobile-menu-button').isVisible(), 'the run list stays on the left');
      await tablet.openMenu();
      assert(await tablet.byId('mobile-menu-accounts').getAttribute('aria-current') === 'page' && await tablet.byId('mobile-menu-applications').getAttribute('aria-current') === null, 'the open screen\'s row is marked');
      await tablet.shot('MSP-902-8-tablet-menu');
      await tablet.page.keyboard.press('Escape');
      await tablet.askSwitch(CODEX, codexSecond);
      await tablet.shot('MSP-902-8-tablet-question');
      await tablet.byId('mobile-switch-cancel').click();

      await page.setViewportSize({ width: 360, height: 780 });
      await phone.toList();
      await phone.openMenu();
      await byId('mobile-text-size-largest').click();
      await byId('mobile-menu-accounts').click();
      await byId('mobile-accounts-list').waitFor({ timeout: 60_000 });
      const widths = await phone.widths();
      assert(widths.scroll <= widths.viewport, 'Largest at 360 px: nothing wider than the screen', widths);
      const clipped = await byId('mobile-accounts-list').locator('li span.block').evaluateAll(list => list.filter(node => node.scrollWidth > node.clientWidth + 1).map(node => node.textContent));
      assert(clipped.length === 0, 'no email is cut', clipped);
      await phone.shot('MSP-902-8-largest-360');
      await phone.askSwitch(CODEX, codexSecond);
      await phone.shot('MSP-902-8-largest-question');
      await byId('mobile-switch-cancel').click();
      await byId('mobile-accounts').locator('[data-testid="mobile-screen-back"]').click();
      await phone.openMenu();
      await byId('mobile-text-size-standard').click();
      await page.keyboard.press('Escape');
      await page.setViewportSize({ width: 390, height: 844 });

      const chinese = driver(await pairedPhone('zh', { locale: 'zh-CN' }));
      await chinese.openMenu();
      await chinese.byId('mobile-menu-accounts').click();
      await chinese.byId('mobile-accounts-list').waitFor({ timeout: 60_000 });
      const heading = await chinese.textOf('[data-testid="mobile-accounts-heading"] h1');
      assert(heading === '账号', 'the screen in Chinese', heading);
      await chinese.shot('MSP-902-8-chinese');
      return {};
    });

    await run('MSP-902-9', async () => {
      await phone.toList();
      await cutOff(page);
      await phone.openMenu();
      assert(await byId('mobile-menu-accounts').count() === 1 && await byId('mobile-menu-applications').count() === 1, 'both rows stay while the node is away');
      await byId('mobile-menu-accounts').click();
      await byId('mobile-accounts-unreachable').waitFor({ timeout: 60_000 });
      const away = await phone.textOf('[data-testid="mobile-accounts-unreachable"]');
      assert(away.includes(`Can’t reach ${NODE_NAME}.`) && away.includes('Retry') && !away.includes('@'), 'said so, with Retry and no list from before', away);
      await phone.shot('MSP-902-9-unreachable');
      await restore(page);
      await byId('mobile-accounts-retry').click().catch(() => undefined);
      await byId('mobile-accounts-list').waitFor({ timeout: 60_000 });
      return { away };
    });

    // ---- the network itself goes away (AC-004) ----------------------------------------------------------------------
    let lossyPhone = null;
    /** A second phone whose connections go through the relay; the network is back after each case, whatever it did. */
    const runLossy = async (id, body) => {
      currentCase = id;
      await runCase(id, async () => {
        if (!lossyPhone) {
          relay = await startNetworkLossRelay({ targetPort: port });
          lossyPhone = driver(await pairedPhone('lossy', { via: relay.port }));
        }
        const from = Date.now();
        try {
          await freshAccounts();
          await lossyPhone.toList();
          await lossyPhone.openAccounts();
          return await body(lossyPhone);
        } finally {
          relay.restore();
          relay.dropDead();
          await sleep(1000);
          cutting = false;
          await fs.writeFile(path.join(outputDir, `${id}-relay.json`), JSON.stringify(relay.events.filter(entry => entry.at >= from)
            .map(entry => ({ ...entry, at: entry.at - from })), null, 1));
        }
      });
    };
    const SECOND = 'codex-second@example.test';
    const THIRD = 'codex-third@example.test';
    const unreachableText = async (lossy) => {
      await lossy.byId('mobile-accounts-unreachable').waitFor({ timeout: 40_000 });
      return lossy.textOf('[data-testid="mobile-accounts-unreachable"]');
    };
    const notKnown = who => `It isn’t known yet whether Codex App Server switched to ${who}. You’ll see it here when ${NODE_NAME} answers.`;
    // What the phone says once it can read the node again: the usual sentence when the node did switch, else what it uses.
    const lostThenUses = who => `The connection was lost. Agents use ${who} now.`;
    const switchRequests = since => relay.events.filter(entry => entry.at >= since && entry.event === 'request' && entry.what === 'UseAgentRuntimeAccount').length;

    await runLossy('MSP-902-11', async (lossy) => {
      const started = Date.now();
      cutting = true;
      const cut = relay.cutBefore('UseAgentRuntimeAccount');
      await lossy.switchTo(CODEX, codexSecond);
      await cut;
      const early = await lossy.section(CODEX);
      assert(early.includes('Switching…') && !early.includes('continue by themselves') && !(await lossy.isGreen(CODEX, codexSecond)), 'nothing is claimed while the line is silent', early);
      const away = await unreachableText(lossy);
      const saidAfterMs = Date.now() - started;
      assert(away.includes(`Can’t reach ${NODE_NAME}.`) && away.includes(notKnown(SECOND)) && !away.includes('continue by themselves'), 'the node is away and the switch not known', away);
      await lossy.shot('MSP-902-11-away');
      await sleep(15_000);
      assert((await lossy.textOf('[data-testid="mobile-accounts-unreachable"]')).includes(notKnown(SECOND)), 'it stays that way while the line is silent');
      const givenUp = relay.givenUp('AgentRuntimeAccounts', started);
      assert(givenUp.length >= 3 && givenUp.every(ms => ms >= 4_000 && ms <= 7_500), 'every unanswered reading is given up after 5 s', givenUp);
      // Two sockets a connection (phone's side and node's side), at most 6 connections a host and the live streams.
      const open = relay.openConnections();
      assert(open <= 20, 'unanswered connections do not pile up', open);
      assert(await activeId(CODEX) === 'default', 'the node never got the switch');
      relay.restore();
      const back = Date.now();
      await lossy.byId('mobile-accounts-list').waitFor({ timeout: 30_000 });
      const settled = await lossy.expectNote(CODEX, lostThenUses('codex-own@example.test'));
      const settledMs = Date.now() - back;
      assert(await lossy.isGreen(CODEX, 'default') && await lossy.switchable(CODEX, codexSecond).count() === 1 && await activeId(CODEX) === 'default',
        'the account in use is the one from before, and the switch can be made again', await lossy.section(CODEX));
      await lossy.shot('MSP-902-11-back');
      relay.dropDead();
      await sleep(8_000);
      const sentAgain = switchRequests(started) - 1;
      const nodeNow = await activeId(CODEX);
      assert(nodeNow === (sentAgain > 0 ? codexSecond : 'default'), 'the node has what reached it', { nodeNow, sentAgain });
      await waitFor('the screen shows the account the node uses', () => lossy.isGreen(CODEX, nodeNow), 12_000);
      const noteAfter = await lossy.byId(`mobile-accounts-note-${CODEX}`).count() ? await lossy.note(CODEX) : '';
      assert(nodeNow === 'default' || noteAfter === '', 'no sentence is left that the node has made untrue', noteAfter);
      return { away, saidAfterMs, givenUpMs: givenUp, openSockets: open, settled, settledMs, sentAgainByBrowser: sentAgain, nodeAfter: nodeNow === codexSecond ? 'switched' : 'unchanged' };
    });

    await runLossy('MSP-902-12', async (lossy) => {
      const started = Date.now();
      cutting = true;
      const lost = relay.loseAnswer('UseAgentRuntimeAccount');
      await lossy.switchTo(CODEX, codexSecond);
      await lost;
      await waitFor('the node switched', async () => await activeId(CODEX) === codexSecond, 30_000);
      const first = await lossy.section(CODEX);
      assert(!first.includes('continue by themselves'), 'no success is claimed without the answer', first);
      const settled = await lossy.expectNote(CODEX, switchedTo(SECOND));
      const settledMs = Date.now() - started;
      // Two readings that find no change running, then one begun after the answer counts as lost.
      assert(settledMs >= 5_000 && settledMs <= 25_000, 'settled from the readings, after two said that no change runs', settledMs);
      assert(await lossy.isGreen(CODEX, codexSecond) && !(await lossy.section(CODEX)).includes('Switching…'), 'the account the node uses now', await lossy.section(CODEX));
      assert(switchRequests(started) === 1, 'the switch was sent once', switchRequests(started));
      await lossy.shot('MSP-902-12-settled');
      return { first, settled, settledMs };
    });

    await runLossy('MSP-902-13', async (lossy) => {
      cutting = true;
      const cut = relay.cutAfter('UseAgentRuntimeAccount');
      await lossy.switchTo(CODEX, codexThird);
      await cut;
      await waitFor('the node switched', async () => await activeId(CODEX) === codexThird, 30_000);
      const away = await unreachableText(lossy);
      assert(away.includes(notKnown(THIRD)) && !away.includes('continue by themselves'), 'the node acted, and the phone claims nothing', away);
      await lossy.shot('MSP-902-13-away');
      relay.restore();
      await lossy.byId('mobile-accounts-list').waitFor({ timeout: 30_000 });
      const settled = await lossy.expectNote(CODEX, switchedTo(THIRD));
      assert(await lossy.isGreen(CODEX, codexThird), 'the account the node uses now', await lossy.section(CODEX));
      await lossy.shot('MSP-902-13-back');
      return { away, settled };
    });

    await runLossy('MSP-902-14', async (lossy) => {
      cutting = true;
      const held = relay.holdRequest('UseAgentRuntimeAccount');
      await lossy.switchTo(CODEX, codexSecond);
      const link = await held;
      const first = await lossy.expectNote(CODEX, lostThenUses('codex-own@example.test'));
      assert(await activeId(CODEX) === 'default' && await lossy.isGreen(CODEX, 'default'), 'the node has not switched', await lossy.section(CODEX));
      relay.deliver(link);
      await waitFor('the node switched late', async () => await activeId(CODEX) === codexSecond, 30_000);
      const late = Date.now();
      await waitFor('the screen follows the node, and the note that is no longer true goes', async () =>
        await lossy.isGreen(CODEX, codexSecond) && await lossy.byId(`mobile-accounts-note-${CODEX}`).count() === 0, 12_000);
      const followedMs = Date.now() - late;
      await lossy.shot('MSP-902-14-followed');
      return { first, followedMs, section: await lossy.section(CODEX) };
    });

    await run('MSP-902-15', async () => {
      // A relayed node: its runtimes sign in on the relay (here golf, which offers it nothing), so it has no accounts.
      const relayedState = path.join(fakeRoot, 'relayed-state');
      await fs.mkdir(path.join(relayedState, 'claude-config'), { recursive: true });
      for (const name of ['codex', 'claude', 'grok', 'agy']) {
        await fs.writeFile(path.join(relayedState, `${name}-account`), name === 'grok' ? 'signedOut' : 'signedIn');
        await fs.writeFile(path.join(relayedState, `${name}-account-email`), `${name}-relayed@example.test`);
      }
      const hotel = await serverAt('hotel', await freePort(), { ...nodeEnv, FAKE_RUNTIME_STATE_DIR: relayedState,
        CODEX_HOME: path.join(relayedState, 'codex-home'), CLAUDE_CONFIG_DIR: path.join(relayedState, 'claude-config'),
        AUTOBYTEUS_PROVIDER_RELAY_PEER: golf.nodeId, AUTOBYTEUS_PROVIDER_RELAYS: 'openai,anthropic', AUTOBYTEUS_PROVIDER_RELAY_LOGIN_TOKEN_RUNTIMES: 'claude_agent_sdk' });
      try {
        await hotel.gql('mutation{checkAgentRuntimes}');
        await waitFor('the relayed node finished its check', async () => (await hotel.gql('{agentRuntimes{checkInProgress}}')).agentRuntimes.every(row => !row.checkInProgress), 90_000);
        assert((await hotel.rest('PUT', '/remote-access/settings', { phoneAccessEnabled: true })).status === 200, 'hotel Phone Access on');
        const relayedRows = (await hotel.gql('{agentRuntimes{runtimeKind installed accountsMode accounts{email state}}}')).agentRuntimes;
        const guest = driver(await pairedPhone('relayed', { node: hotel, name: 'Hotel Relayed Node' }), `http://${PHONE_HOST}:${hotel.port}`);
        // Pairing leaves the phone on its run list: a reload here would cancel the first load's requests.
        await guest.byId('mobile-menu-button').waitFor({ timeout: 60_000 });
        await guest.openAccounts();
        const SAYS = { SIGNED_IN: ['signedIn', 'Signed in'], SIGNED_OUT: ['signedOut', 'Not signed in'] };
        const shown = {};
        for (const kind of [CODEX, CLAUDE, GROK, AGY]) {
          const row = relayedRows.find(entry => entry.runtimeKind === kind);
          assert(row?.accountsMode === 'STATE_ONLY', `${kind}: the node has no accounts of its own`, row);
          const [testId, words] = SAYS[row.accounts[0]?.state] ?? ['signInUnknown', 'Sign-in unknown'];
          const text = await guest.section(kind);
          shown[kind] = text;
          assert(text === `${NAMES[kind]} ${words}` && await guest.byId(`mobile-accounts-${kind}`).locator(`[data-testid="mobile-account-${testId}"]`).count() === 1,
            `${kind}: its sign-in only, as the node says`, { text, row });
        }
        const list = await guest.textOf('[data-testid="mobile-accounts-list"]');
        assert(!list.includes('@') && !list.includes('Switch') && !list.includes('Sign in and add accounts'), 'no email, no Switch, no closing line', list);
        await guest.shot('MSP-902-15-relayed');
        // Its page before its node, or it reports every stream the stopped node drops.
        await guest.page.context().browser().close();
        return { shown, states: Object.fromEntries(relayedRows.map(row => [row.runtimeKind, row.accounts[0]?.state ?? null])) };
      } finally {
        await hotel.stop();
      }
    });

    await run('MSP-902-10', async () => {
      await phone.toList();
      await phone.openAccounts();
      await sleep(4000);
      const sent = [...new Set(wire.map(entry => entry.op))].sort();
      // By the request's text, so one without an operation name counts too.
      const forbidden = wire.filter(entry => entry.sent && /(startAgentRuntimeSignIn|endAgentRuntimeSignIn|addAgentRuntimeAccount|removeAgentRuntimeAccount|updateAgentRuntime|switchAgentRuntimeChannel)\b/i.test(entry.sent));
      assert(forbidden.length === 0, 'no sign-in, add, remove, install or update', forbidden.map(entry => entry.op));
      const emitted = await lines('emitted-secrets.log');
      const secrets = emitted.filter(value => value.startsWith('FAKE-SECRET'));
      assert(secrets.length > 0, 'the stand-ins printed secrets, so the scan has something to find');
      const forbiddenText = [...secrets, 'agent-runtime-accounts', fakeRoot, 'auth.json'];
      const leaks = wire.filter(entry => entry.received).flatMap(entry => forbiddenText.filter(value => entry.received.includes(value)
        // A run's own workspace folder is the run list's to show.
        && !(value === fakeRoot && !/AgentRuntimes?|AgentRuntimeAccount/.test(entry.op))).map(value => ({ op: entry.op, case: entry.case, value })));
      assert(leaks.length === 0, 'no secret and no path in an answer', leaks.slice(0, 10));
      const answers = wire.filter(entry => entry.received && /AgentRuntimeAccounts|UseAgentRuntimeAccount|CheckAgentRuntimes/.test(entry.op));
      assert(answers.length > 20, 'the answers of these screens were recorded', answers.length);
      await fs.writeFile(path.join(outputDir, 'MSP-902-10-wire.json'), JSON.stringify({ operations: sent, answers: answers.slice(0, 12).map(entry => ({ op: entry.op, received: JSON.parse(entry.received) })) }, null, 1));
      return { operations: sent, answersRead: wire.filter(entry => entry.received).length };
    });
  } finally {
    for (const socket of sockets) socket.close();
    /** A step that doesn't end is named in the log and doesn't hold the probe. */
    const teardown = async (name, work) => {
      let limit;
      const ended = await Promise.race([work().then(() => true, () => true), new Promise(resolve => { limit = setTimeout(resolve, 20_000, false); })]);
      clearTimeout(limit);
      if (!ended) console.log(`[mobile-shell] MSP-902 teardown: ${name} did not end in 20 s`);
    };
    await teardown('release', releaseClaude);
    // The phones first: one still open when the relay closes retries, and its refused retries are browser errors.
    for (const [index, browser] of browsers.entries()) {
      for (const context of browser.contexts()) await teardown(`context ${index}`, () => context.close());
      await teardown(`browser ${index}`, () => browser.close());
    }
    if (relay) await teardown('relay', () => relay.close());
    await teardown('node', () => golf.stop());
    for (const pid of await lines('codex-app-server.pids')) stopStandIn(Number(pid));
  }
};
