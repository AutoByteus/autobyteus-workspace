// The phone's Computers with the computers agents make (autobyteus-996), on the phone's production bundle. Cases of
// `pnpm -C autobyteus-web test:e2e:mobile-shell`, run by `mobile-shell-probe.mjs`
// (`--cases=MSP-996-1,…,MSP-996-5` runs only these; 2 to 5 use what 1 opens).
//
// Stack (owned by these cases, removed at their end, inside the probe's temp root):
// - computers996, one more node from this worktree's `autobyteus-server-ts/dist/app.js` with no desktop of its own,
//   started with the server test fixture `tests/fixtures/computers/probe-computers-hook.mjs`: stand-in computers, one
//   temporary computer of a run of the node and two the user keeps, that the node lists, starts and shows. No Computer
//   Engine and no model; the run's agent (scripted Antigravity) streams its `create_computer` call.
// - The computers' screen: the RFB server of `../helpers/rfb-screen.mjs`.
// - The phone: headless Chrome mapping 192.168.77.32 to 127.0.0.1, paired through Phone Access (390×844, touch).
//
// Cases:
//   MSP-1016-5 autobyteus-1016 AC-002, AC-004  Show opens the named computer or reports its removal. Done works in
//              both cases and without a computer. Runs first on this stack, leaving the run list and computers as they were.
//   MSP-996-1 AC-001 (UC-001)  On a node without a desktop, the ⋮ of a run whose agent made a computer offers Computers;
//             the list shows the run's computer by name and the ones the user keeps, each with its state, and no node
//             desktop.
//   MSP-996-2 AC-003 (UC-005)  The card of the call reads Open (named "Open computer"); a tap opens that computer's viewer
//             over one stream; ← returns to the conversation.
//   MSP-996-3 AC-002 (UC-004)  From the list: View reaches nothing; in Control a tap arrives once at its place and typed
//             text arrives; from full screen Back leaves full screen first; ← gives the list, with no stream left, and ←
//             again the run.
//   MSP-996-4 AC-004 (UC-002)  Start on a stopped computer: Starting… with its download, then Running, and a tap opens it;
//             with four running, the desktop's message.
//   MSP-996-5 (UC-006)  A kept computer that stops while viewed gives the list, with Start. A temporary computer removed
//             while viewed keeps its viewer under its name; Connect says it was removed; ← gives the list without it.
//   MSP-996-7 (UC-002)  A computer's viewer in full screen opened with no history under it, as Android reopens the page of
//             an app it ended in the background: Show controls gives the viewer, ← the list, ← the run, each once.
//             (MSP-996-6 is in the 986 module.) Uses only the paired phone and the run.
import { storedWindowEntries } from '../helpers/history-entries.mjs';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { FIELD_MIDDLE, SCREEN, pressesOf, startScreen, typedText } from '../helpers/rfb-screen.mjs';

const webDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const hook = path.join(path.dirname(webDir), 'autobyteus-server-ts/tests/fixtures/computers/probe-computers-hook.mjs');
const PHONE_HOST = '192.168.77.32';
const AGENT_COMPUTER = 'cmp_probe996_agent';
const BOOKS = 'cmp_probe996_books';
const TRAVEL = 'cmp_probe996_travel';
const AGENT_TITLE = 'Researcher\'s computer';
export const MOBILE_COMPUTERS_996_CASE_IDS = ['MSP-1016-5', 'MSP-996-1', 'MSP-996-2', 'MSP-996-3', 'MSP-996-4', 'MSP-996-5', 'MSP-996-7'];
const sel = id => `[data-testid="${id}"]`;

/**
 * @param probe the probe's helpers: `runCase`, `serverAt`, `freePort`, `chromium`, `executablePath`, `outputDir`, `evidence`,
 *   `selected`, `sleep`, `waitFor`, `assert`, `redact`.
 */
export const runMobileComputers996Cases = async (probe) => {
  const { runCase, serverAt, freePort, chromium, executablePath, outputDir, evidence, sleep, waitFor, assert, redact } = probe;
  if (probe.selected && !MOBILE_COMPUTERS_996_CASE_IDS.some(id => probe.selected.has(id))) return;
  const screen = await startScreen();
  const ownDir = await fs.mkdtemp(path.join(os.tmpdir(), 'computers996-'));
  const computersFile = path.join(ownDir, 'computers.json');
  let node = null;
  let browser = null;
  let currentCase = 'computers996-setup';
  try {
    // ---- the node, a run of it and the computers ------------------------------------------------------------------
    await fs.writeFile(computersFile, '[]');
    node = await serverAt('computers996', await freePort(), { NODE_OPTIONS: `--import ${pathToFileURL(hook).href}`, COMPUTERS_PROBE_FILE: computersFile,
      // Start asks the extensions catalog about the engine: nothing outside this computer.
      AUTOBYTEUS_EXTENSIONS_CATALOG_URL: 'http://127.0.0.1:9/extensions-catalog.json' });
    const workspaceRootPath = path.join(ownDir, 'workspace');
    await fs.mkdir(workspaceRootPath, { recursive: true });
    const definition = (await node.gql('mutation($i:CreateAgentDefinitionInput!){createAgentDefinition(input:$i){id}}', { i: {
      name: 'Researcher', role: 'assistant', description: 'uses computers', instructions: 'Use the computer.', category: 'test', toolNames: ['request_user_action'], skillNames: [] } })).createAgentDefinition.id;
    const run = (await node.gql('mutation($i:CreateAgentRunInput!){createAgentRun(input:$i){success message runId}}', { i: {
      agentDefinitionId: definition, workspaceRootPath, llmModelIdentifier: 'gemini-3.8-flash-low', autoExecuteTools: true, runtimeKind: 'antigravity_cli', llmConfig: null } })).createAgentRun;
    assert(run.success, 'computers996: a run', run.message);
    const writeComputers = computers => fs.writeFile(computersFile, JSON.stringify(computers));
    const readComputers = async () => JSON.parse(await fs.readFile(computersFile, 'utf8'));
    const setState = async (computerId, state) => writeComputers((await readComputers())
      .map(computer => (computer.computerId === computerId ? { ...computer, state } : computer)));
    await writeComputers([
      { computerId: AGENT_COMPUTER, state: 'ready', owner: { kind: 'run', runId: run.runId, agentName: 'Researcher' }, port: screen.port },
      { computerId: BOOKS, state: 'stopped', owner: { kind: 'user', name: 'Books' }, port: screen.port },
      { computerId: TRAVEL, state: 'stopped', owner: { kind: 'user', name: 'Travel' }, port: screen.port,
        refuseStart: { code: 'COMPUTER_LIMIT_REACHED', message: 'Four computers are running.' } },
    ]);

    // ---- the phone ------------------------------------------------------------------------------------------------
    const phoneOrigin = `http://${PHONE_HOST}:${node.port}`;
    browser = await chromium.launch({ headless: true, executablePath, args: ['--no-sandbox', '--disable-dev-shm-usage', `--host-resolver-rules=MAP ${PHONE_HOST} 127.0.0.1`] });
    const settings = await node.rest('PUT', '/remote-access/settings', { phoneAccessEnabled: true });
    assert(settings.status === 200, 'computers996 Phone Access on', settings.status);
    const pairing = await node.rest('POST', '/remote-access/pairing-sessions', { connectionWay: 'local_network', serverBaseUrl: phoneOrigin, serverName: 'Computers Node 996', trustedPrivateHttpAcknowledged: true });
    assert(pairing.status === 201 && pairing.body.mobileUrl, 'computers996 pairing session', pairing.status);
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, locale: 'en-US', timezoneId: 'UTC' });
    const page = await context.newPage();
    page.setDefaultTimeout(30_000);
    const causeOf = (text, pathname) => {
      if (/noVNC requires a secure context/.test(text)) return 'noVNC\'s own line on an http address (the home network), as on the Computers screen';
      if (/status of 401 \(Unauthorized\)/.test(text) && pathname === '/favicon.ico') return 'the browser\'s favicon request at the origin root (no credential)';
      if (currentCase === 'MSP-996-4' && /status of 409/.test(text) && pathname.endsWith(`/computers/${TRAVEL}/start`)) return 'Start refused with four running, on purpose';
      if (['MSP-996-5', 'MSP-1016-5'].includes(currentCase) && /code: 4404, reason: COMPUTER_DESKTOP_UNAVAILABLE/.test(text)) return 'Connect to the removed computer, on purpose';
      return null;
    };
    const browserError = (line, cause) => evidence.browserErrors.push({ case: currentCase, line: redact(`computers996 ${line}`), known: Boolean(cause), ...(cause ? { cause } : {}) });
    const watch = (target) => {
      target.on('console', (message) => {
        if (message.type() !== 'error') return;
        const url = message.location()?.url ?? '';
        const pathname = url.startsWith('http') ? new URL(url).pathname : '';
        browserError(`phone console: ${message.text()} (${pathname})`, causeOf(message.text(), pathname));
      });
      target.on('pageerror', error => browserError(`pageerror ${error.message}`));
    };
    watch(page);
    const cdp = await context.newCDPSession(page);
    const touch = (type, points) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points });
    const tapAt = async (point) => { await touch('touchStart', [{ ...point, id: 0 }]); await sleep(40); await touch('touchEnd', []); };

    await page.goto(pairing.body.mobileUrl, { waitUntil: 'domcontentloaded', timeout: 120_000 });
    await page.locator(sel('mobile-pair-button')).click({ timeout: 60_000 });
    await page.locator(sel('mobile-run-list')).waitFor({ timeout: 60_000 });

    const shot = name => page.screenshot({ path: path.join(outputDir, `${name}.png`) }).catch(() => undefined);
    const query = () => Object.fromEntries([...new URL(page.url()).searchParams].filter(([key]) => ['screen', 'computerId', 'nodeDesktop', 'full'].includes(key)));
    const conversation = page.locator(sel('mobile-run-conversation'));
    const viewer = page.locator(sel('mobile-desktop-viewer'));
    const list = page.locator(sel('mobile-computers'));
    const rowOf = computerId => list.locator(`${sel('mobile-computer-row')}[data-computer="${computerId}"]`);
    const stateOf = computerId => rowOf(computerId).locator(sel('mobile-computer-row-state')).textContent({ timeout: 2_000 }).then(text => text.trim()).catch(() => null);
    const listFacts = () => list.locator(sel('mobile-computer-row')).evaluateAll(rows => rows.map(row => ({
      computer: row.getAttribute('data-computer'), text: row.innerText.replace(/\s+/g, ' ').trim(), opens: row.tagName === 'BUTTON',
      height: Math.round(row.getBoundingClientRect().height), starts: Boolean(row.querySelector('[data-testid="mobile-computer-row-start"]')),
    })));
    const openComputers = async () => {
      await page.locator(sel('mobile-run-menu-button')).click();
      await page.locator(sel('mobile-run-menu-desktop')).click();
      await list.locator(sel('mobile-computers-list')).waitFor();
    };
    const backToRun = async () => {
      await list.locator(sel('mobile-screen-back')).click();
      await conversation.waitFor();
    };
    const canvasRect = () => page.evaluate(() => {
      const box = document.querySelector('[data-testid="mobile-desktop-viewer"] canvas')?.getBoundingClientRect();
      return box ? { x: box.x, y: box.y, width: box.width, height: box.height } : null;
    });
    const connected = async () => {
      await waitFor('the viewer\'s picture', async () => ((await canvasRect())?.width ?? 0) > 100, 30_000);
      await sleep(300);
    };
    const viewerFacts = async () => ({ title: await viewer.locator(sel('mobile-screen-title')).textContent().then(text => text.trim()),
      mode: await viewer.getAttribute('data-mode'), status: await viewer.locator(sel('mobile-desktop-viewer-status')).textContent().then(text => text.trim()), query: query() });
    const openStreams = async (count, label) => {
      await waitFor(`${label}: ${count} stream(s)`, async () => screen.open().length === count, 20_000).catch(() => undefined);
      return screen.open().length;
    };

    await runCase('MSP-1016-5', async () => {
      currentCase = 'MSP-1016-5';
      const saved = await readComputers();
      await page.getByTestId('mobile-run-row-agent:' + run.runId).getByTestId('mobile-run-open').click();
      const card = conversation.getByTestId('user-request-card');
      const show = card.getByTestId('user-request-show');
      const ask = async (action_name, computer_id) => {
        await conversation.locator('textarea').last().fill('ASK_USER_STEPS:' + JSON.stringify([{ action: 'other', action_name, computer_id }]));
        await conversation.getByRole('button', { name: 'Send message', exact: true }).last().click();
        await card.waitFor();
      };
      const done = async label => {
        const input = '[Answers to your request_user_action]\n> ' + label + '\nDone';
        await card.getByRole('button', { name: 'Done', exact: true }).click();
        await card.waitFor({ state: 'detached' });
        await waitFor('Done followed by next agent turn', async () => {
          const entries = await storedWindowEntries(node.gql, run.runId);
          return entries.at(-2)?.content === input && entries.at(-1)?.content === 'OK';
        });
        return input;
      };
      const back = async () => {
        await viewer.locator(sel('mobile-screen-back')).click();
        await card.waitFor();
        assert(await openStreams(0, 'return') === 0, 'stream closed on Back');
      };
      try {
        await ask('Check the page', AGENT_COMPUTER);
        await show.tap();
        await connected();
        const opened = { ...(await viewerFacts()), streams: await openStreams(1, 'Show') };
        assert(opened.query.computerId === AGENT_COMPUTER && opened.streams === 1, 'named desktop', opened);
        await shot('MSP-1016-5-show');
        await back();
        const first = await done('Check the page');
        await ask('Check again', AGENT_COMPUTER);
        await writeComputers(saved.filter(c => c.computerId !== AGENT_COMPUTER));
        await show.tap();
        await waitFor('told about removal', async () => (await viewerFacts()).status.includes('removed'), 20_000);
        const gone = await viewerFacts();
        await shot('MSP-1016-5-gone');
        await back();
        const second = await done('Check again');
        await ask('Check phone');
        assert(await show.count() === 0, 'no Show without computer');
        const third = await done('Check phone');
        return { opened, gone, first, second, third };
      } finally {
        await writeComputers(saved);
        await page.goBack();
        await page.getByTestId('mobile-run-list').waitFor();
      }
    });

    await runCase('MSP-996-1', async () => {
      currentCase = 'MSP-996-1';
      await page.locator(`[data-testid="mobile-run-row-agent:${run.runId}"] ${sel('mobile-run-open')}`).click({ timeout: 60_000 });
      const box = conversation.locator('textarea').last();
      const send = conversation.locator('button[aria-label="Send message"]').last();
      await waitFor('Send enabled', async () => {
        if (!(await box.inputValue().catch(() => ''))) await box.fill(`CREATED_COMPUTER:${AGENT_COMPUTER}`).catch(() => undefined);
        return (await send.count()) > 0 && await send.isEnabled();
      }, 60_000);
      await send.click();
      await waitFor('the agent\'s answer', async () => (await conversation.innerText()).includes('COMPUTER_CREATED'), 60_000);
      const desktop = await node.rest('GET', '/node-desktop');
      await openComputers();
      await waitFor('the run\'s computer in the list', async () => (await rowOf(AGENT_COMPUTER).count()) === 1, 20_000);
      const rows = await listFacts();
      const facts = { nodeDesktop: desktop.body, title: await list.locator(sel('mobile-screen-title')).textContent().then(text => text.trim()), rows, query: query() };
      await shot('MSP-996-1-list');
      await backToRun();
      facts.afterBack = query();
      assert(desktop.body?.available === false, 'AC-001 the node has no desktop of its own', facts);
      assert(facts.title === 'Computers' && facts.query.screen === 'desktop' && !facts.query.computerId, 'AC-001 ⋮ → Computers is the list', facts);
      assert(rows.map(row => row.computer).join() === [AGENT_COMPUTER, BOOKS, TRAVEL].join(), 'AC-001 the run\'s computer and the kept ones, no node desktop', facts);
      assert(rows[0].text.startsWith(AGENT_TITLE) && rows[0].text.includes('Running · Temporary') && rows[0].opens && !rows[0].starts, 'AC-001 the run\'s computer by name, running and temporary', facts);
      assert(rows.slice(1).every(row => row.text.includes('Stopped') && row.starts && !row.opens), 'UC-002 a stopped kept computer offers Start and does not open', facts);
      assert(rows.every(row => row.height >= 48), 'every row is at least 48 px high', facts);
      assert(facts.afterBack.screen === 'run', 'one ← from the list reaches the run', facts);
      return facts;
    });

    await runCase('MSP-996-2', async () => {
      currentCase = 'MSP-996-2';
      const open = conversation.locator(sel('tool-card-open-computer'));
      await open.waitFor();
      const card = { text: (await open.textContent()).trim(), name: await open.getAttribute('aria-label') };
      await shot('MSP-996-2-card');
      await open.click();
      await viewer.waitFor();
      await connected();
      const opened = { ...(await viewerFacts()), streams: await openStreams(1, 'the card\'s computer') };
      await shot('MSP-996-2-viewer');
      await viewer.locator(sel('mobile-screen-back')).click();
      await conversation.waitFor();
      const facts = { card, opened, back: { query: query(), viewers: await viewer.count(), streams: await openStreams(0, 'after ←') } };
      assert(card.text === 'Open' && card.name === 'Open computer', 'AC-003 the card\'s button reads Open and is named Open computer', facts);
      assert(opened.query.computerId === AGENT_COMPUTER && opened.title === AGENT_TITLE && opened.mode === 'view' && opened.streams === 1, 'AC-003 it opens that computer\'s viewer', facts);
      assert(facts.back.query.screen === 'run' && facts.back.viewers === 0 && facts.back.streams === 0, '← returns to the conversation and closes the stream', facts);
      return facts;
    });

    await runCase('MSP-996-3', async () => {
      currentCase = 'MSP-996-3';
      await openComputers();
      await rowOf(AGENT_COMPUTER).click();
      await viewer.waitFor();
      await connected();
      const pointOf = (computer, rect) => ({ x: rect.x + (computer.x / SCREEN.width) * rect.width, y: rect.y + (computer.y / SCREEN.height) * rect.height });
      const tapField = async () => {
        const rect = await canvasRect();
        const from = screen.inputs.length;
        await tapAt(pointOf(FIELD_MIDDLE, rect));
        await sleep(800);
        const tolerance = (3 * SCREEN.width) / rect.width;
        const presses = pressesOf(screen.inputs.slice(from)).map(({ x, y }) => ({ x, y }));
        return { presses, atPlace: presses.length === 1 && Math.abs(presses[0].x - FIELD_MIDDLE.x) <= tolerance && Math.abs(presses[0].y - FIELD_MIDDLE.y) <= tolerance };
      };
      const view = { ...(await viewerFacts()), tap: await tapField() };
      await viewer.locator(sel('mobile-desktop-viewer-mode')).click();
      await viewer.locator(sel('mobile-desktop-viewer-keyboard')).waitFor();
      await connected();
      const control = { ...(await viewerFacts()), streams: await openStreams(1, 'Control'), tap: await tapField() };
      await viewer.locator(sel('mobile-desktop-viewer-keyboard')).click();
      const from = screen.inputs.length;
      await page.locator(sel('mobile-desktop-viewer-keyboard-input')).pressSequentially('sign996', { delay: 30 });
      await waitFor('the typed text', async () => typedText(screen.inputs.slice(from)) === 'sign996', 10_000).catch(() => undefined);
      const typed = typedText(screen.inputs.slice(from));
      await shot('MSP-996-3-control');
      await viewer.locator(sel('mobile-desktop-viewer-full-screen')).click();
      await waitFor('full screen', async () => query().full === '1', 10_000);
      await page.goBack();
      await waitFor('out of full screen', async () => (await viewer.getAttribute('data-full-screen')) === 'false', 10_000);
      const afterFullScreen = { query: query(), viewers: await viewer.count() };
      await viewer.locator(sel('mobile-screen-back')).click();
      await list.locator(sel('mobile-computers-list')).waitFor();
      const onList = { query: query(), streams: await openStreams(0, 'on the list') };
      await backToRun();
      const facts = { view, control, typed, afterFullScreen, onList, onRun: query() };
      assert(view.mode === 'view' && view.tap.presses.length === 0, 'View reaches nothing', facts);
      assert(control.mode === 'control' && control.streams === 1 && control.tap.atPlace, 'AC-002 in Control a tap arrives once at its place', facts);
      assert(typed === 'sign996', 'AC-002 typed text arrives', facts);
      assert(afterFullScreen.viewers === 1 && afterFullScreen.query.computerId === AGENT_COMPUTER && !afterFullScreen.query.full, 'from full screen, Back leaves full screen first', facts);
      assert(!onList.query.computerId && onList.query.screen === 'desktop' && onList.streams === 0, 'AC-002 ← gives the list and no stream is left', facts);
      assert(facts.onRun.screen === 'run', '← from the list reaches the run', facts);
      return facts;
    });

    await runCase('MSP-996-4', async () => {
      currentCase = 'MSP-996-4';
      await openComputers();
      await waitFor('Books stopped', async () => (await stateOf(BOOKS)) === 'Stopped', 20_000);
      await rowOf(BOOKS).locator(sel('mobile-computer-row-start')).click();
      await waitFor('Books starting', async () => (await stateOf(BOOKS)) === 'Starting…', 20_000);
      const starting = { state: await stateOf(BOOKS), download: await rowOf(BOOKS).locator(sel('mobile-computer-row-download')).innerText(),
        rows: await listFacts(), server: (await readComputers()).find(computer => computer.computerId === BOOKS).state };
      await shot('MSP-996-4-starting');
      await setState(BOOKS, 'ready');
      await waitFor('Books running', async () => (await stateOf(BOOKS)) === 'Running', 20_000);
      await rowOf(TRAVEL).locator(sel('mobile-computer-row-start')).click();
      const note = rowOf(TRAVEL).locator(sel('mobile-computer-row-note'));
      await note.waitFor();
      const refused = { note: (await note.textContent()).trim(), state: await stateOf(TRAVEL) };
      await shot('MSP-996-4-running-and-refused');
      await rowOf(BOOKS).click();
      await viewer.waitFor();
      await connected();
      const opened = { ...(await viewerFacts()), streams: await openStreams(1, 'the started computer') };
      await viewer.locator(sel('mobile-screen-back')).click();
      await list.locator(sel('mobile-computers-list')).waitFor();
      const facts = { starting, refused, opened };
      assert(starting.server === 'starting' && starting.download.length > 0, 'AC-004 Start reaches the node; the row says Starting… with its download', facts);
      assert(/4|four/i.test(refused.note) && refused.state === 'Stopped', 'AC-004 with four running, the desktop\'s message', facts);
      assert(opened.title === 'Books' && opened.query.computerId === BOOKS && opened.streams === 1, 'AC-004 once Running, a tap opens it', facts);
      return facts;
    });

    await runCase('MSP-996-5', async () => {
      currentCase = 'MSP-996-5';
      const cut = () => screen.open().forEach(connection => connection.socket.destroy());
      // On the list since MSP-996-4. A kept computer stops while viewed.
      await rowOf(BOOKS).click();
      await viewer.waitFor();
      await connected();
      await setState(BOOKS, 'stopped');
      cut();
      await viewer.waitFor({ state: 'detached', timeout: 30_000 });
      await list.locator(sel('mobile-computers-list')).waitFor();
      const stopped = { query: query(), state: await stateOf(BOOKS), start: await rowOf(BOOKS).locator(sel('mobile-computer-row-start')).count() };
      // A temporary computer is removed while viewed.
      await rowOf(AGENT_COMPUTER).click();
      await viewer.waitFor();
      await connected();
      await writeComputers((await readComputers()).filter(computer => computer.computerId !== AGENT_COMPUTER));
      cut();
      const status = viewer.locator(sel('mobile-desktop-viewer-status'));
      await viewer.locator(sel('mobile-desktop-viewer-connect')).waitFor({ timeout: 30_000 });
      const atCut = (await status.textContent()).trim();
      await sleep(3_000);
      const kept = await viewerFacts();
      await viewer.locator(sel('mobile-desktop-viewer-connect')).click();
      await waitFor('it says it was removed', async () => (await status.textContent()).includes('removed'), 20_000).catch(() => undefined);
      const again = await viewerFacts();
      await shot('MSP-996-5-removed');
      await viewer.locator(sel('mobile-screen-back')).click();
      await list.locator(sel('mobile-computers-list')).waitFor();
      const after = { query: query(), computers: (await listFacts()).map(row => row.computer), streams: await openStreams(0, 'at the end') };
      await backToRun();
      const facts = { stopped, atCut, kept, again, after };
      assert(!stopped.query.computerId && stopped.state === 'Stopped' && stopped.start === 1, 'UC-006 a kept computer that stopped while viewed gives the list, with Start', facts);
      assert(kept.query.computerId === AGENT_COMPUTER && kept.title === AGENT_TITLE, 'UC-006 a removed computer keeps its viewer under its name', facts);
      assert(again.status === 'This computer was removed', 'UC-006 Connect says it was removed', facts);
      assert(after.computers.join() === [BOOKS, TRAVEL].join() && after.streams === 0, 'UC-006 ← gives the list without it', facts);
      return facts;
    });

    await runCase('MSP-996-7', async () => {
      currentCase = 'MSP-996-7';
      await setState(BOOKS, 'ready');
      if (!(await conversation.isVisible())) await page.locator(`[data-testid="mobile-run-row-agent:${run.runId}"] ${sel('mobile-run-open')}`).click({ timeout: 60_000 });
      await conversation.waitFor();
      // The address the Android shell saves and reopens in a new web view: the viewer, with no history under it.
      const address = new URL(page.url());
      for (const [key, value] of Object.entries({ screen: 'desktop', computerId: BOOKS, full: '1' })) address.searchParams.set(key, value);
      const restored = await context.newPage();
      restored.setDefaultTimeout(30_000);
      watch(restored);
      try {
        await restored.goto(address.href, { waitUntil: 'domcontentloaded', timeout: 120_000 });
        const at = () => Object.fromEntries([...new URL(restored.url()).searchParams].filter(([key]) => ['screen', 'computerId', 'nodeDesktop', 'full'].includes(key)));
        const view = restored.locator(sel('mobile-desktop-viewer'));
        const computers = restored.locator(sel('mobile-computers'));
        await view.waitFor({ timeout: 60_000 });
        await waitFor('the restored picture', () => restored.evaluate(() => (document.querySelector('[data-testid="mobile-desktop-viewer"] canvas')?.getBoundingClientRect().width ?? 0) > 100), 30_000);
        const full = { query: at(), fullScreen: await view.getAttribute('data-full-screen'), streams: await openStreams(1, 'reopened in full screen') };
        await restored.screenshot({ path: path.join(outputDir, 'MSP-996-7-reopened.png') }).catch(() => undefined);
        await view.locator(sel('mobile-desktop-viewer-handle')).click();
        await waitFor('out of full screen', async () => (await view.getAttribute('data-full-screen')) === 'false', 10_000);
        const viewerStep = { query: at(), title: (await view.locator(sel('mobile-screen-title')).textContent()).trim(), streams: await openStreams(1, 'the viewer') };
        await view.locator(sel('mobile-screen-back')).click();
        await computers.locator(sel('mobile-computers-list')).waitFor();
        const listStep = { query: at(), streams: await openStreams(0, 'on the list') };
        await computers.locator(sel('mobile-screen-back')).click();
        await restored.locator(sel('mobile-run-conversation')).waitFor();
        const runStep = { query: at(), computersScreens: await restored.locator(sel('mobile-computers')).count() };
        const facts = { full, viewerStep, listStep, runStep };
        assert(full.query.computerId === BOOKS && full.query.full === '1' && full.fullScreen === 'true' && full.streams === 1, 'the reopened page shows the computer in full screen', facts);
        assert(viewerStep.query.computerId === BOOKS && !viewerStep.query.full && viewerStep.title === 'Books' && viewerStep.streams === 1, 'Show controls gives that computer\'s viewer', facts);
        assert(listStep.query.screen === 'desktop' && !listStep.query.computerId && listStep.streams === 0, '← gives the list and no stream is left', facts);
        assert(runStep.query.screen === 'run' && runStep.computersScreens === 0, 'one ← from that list reaches the run', facts);
        return facts;
      } finally {
        await restored.close().catch(() => undefined);
      }
    });
  } finally {
    await browser?.close().catch(() => undefined);
    await node?.stop().catch(() => undefined);
    await screen.close().catch(() => undefined);
    await fs.rm(ownDir, { recursive: true, force: true }).catch(() => undefined);
  }
};
