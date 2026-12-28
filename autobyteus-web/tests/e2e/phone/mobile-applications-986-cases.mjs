// An application's computers on the phone's production bundle (autobyteus-986): the sample application Computer Desk's
// page lists and shows its computer, and the user takes it over in the phone's desktop viewer. Cases of
// `pnpm -C autobyteus-web test:e2e:mobile-shell`, run by `mobile-shell-probe.mjs` after its other modules
// (`--cases=MSP-986-1,…,MSP-986-8` runs only these).
//
// Stack (owned by these cases, removed at their end, inside the probe's temp root):
// - apps986, one more node from this worktree's `autobyteus-server-ts/dist/app.js`, started with the server test fixture
//   `tests/fixtures/application-computers/probe-screens-hook.mjs`: stand-in computers, one of Computer Desk's, one of
//   another application's and one of the user's own, each with a screen. No Computer Engine and no model.
// - A screen served by this module: an RFB server of 1920×1080 that draws a field and a button and records every key and
//   pointer message it gets (the node's input filter passes them in Control only).
// - `applications/computer-desk`, built here by its own `pnpm build`.
// - The phone: headless Chrome mapping 192.168.77.32 to 127.0.0.1, paired through Phone Access (390×844, touch). Two
//   fingers are CDP touch events. Headless Chrome has no soft keyboard: the window is made shorter while the keyboard
//   field has focus, as Android does. A hidden page is stood in for in the application's frame.
//
// Cases:
//   MSP-986-1 AC-001, AC-008 (UC-001, UC-012)  The page lists only Computer Desk's computer; Show draws its picture in the
//             page over one view-only stream. The cases after it need the application it opens.
//   MSP-986-2 AC-002, AC-003 (UC-002, UC-003, UC-005)  The page's Control opens the viewer over the application, titled
//             "Computer Desk", in Control, with one stream; a tap arrives once at its place; typed text arrives; with the
//             window shorter the picture keeps its size and the tapped place stays in view; from full screen Back leaves
//             full screen first; ← gives the picture back in the page in View.
//   MSP-986-3 AC-004 (UC-006)  A tap on the page's picture opens the viewer in View only; taps and two fingers there
//             reach nothing on the computer; Back returns to the page's picture.
//   MSP-986-4 AC-005 (UC-004)  In Control, two fingers on a fitted picture scroll the computer; ten pinches and two-finger
//             moves, each followed by one tap: every tap arrives once at its place, and there is no other press.
//   MSP-986-5 AC-013 (UC-013)  The page's picture closes while the page is hidden and comes back in View when it is shown.
//   MSP-986-8 AC-005, AC-012 (UC-004)  The phone on its side: in the viewer the picture stays fitted when Control connects
//             and when full screen is left; a tap arrives at its place; after two fingers zoom, Fit fits it again. It runs
//             before MSP-986-6, which removes the phone.
//   MSP-986-6 AC-007 (UC-007)  With the viewer open: the application stopped on the computer closes it; a reload of the
//             phone on the viewer's entry shows the application; Phone Access off ends the stream and the viewer says it is
//             not allowed; removing the phone ends the stream and the viewer: the phone is on its pairing screen.
//   MSP-986-7 AC-010  No console line holds the page pass, and the node's log holds neither the pass nor what was typed.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs/promises';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const webDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const root = path.dirname(webDir);
const hook = path.join(root, 'autobyteus-server-ts/tests/fixtures/application-computers/probe-screens-hook.mjs');
const appDir = path.join(root, 'applications/computer-desk');
const PHONE_HOST = '192.168.77.32';
const NODE_NAME = 'Computers Test Node';
const COMPUTER = 'cmp_probe986';
const SCREEN = { width: 1920, height: 1080 };
/** The field on the fake screen, and its middle. */
const FIELD = { x: 660, y: 500, width: 600, height: 80 };
const FIELD_MIDDLE = { x: FIELD.x + FIELD.width / 2, y: FIELD.y + FIELD.height / 2 };
export const MOBILE_APPLICATIONS_986_CASE_IDS = ['MSP-986-1', 'MSP-986-2', 'MSP-986-3', 'MSP-986-4', 'MSP-986-5', 'MSP-986-8', 'MSP-986-6', 'MSP-986-7'];
const sel = id => `[data-testid="${id}"]`;
const hidePass = text => String(text).replace(/pp\.device_[0-9a-f]+\.[A-Za-z0-9_-]+/g, 'pp.…');

// ---- the screen -----------------------------------------------------------------------------------------------------

const u16 = value => [(value >> 8) & 0xff, value & 0xff];
const u32 = value => [(value >>> 24) & 0xff, (value >>> 16) & 0xff, (value >>> 8) & 0xff, value & 0xff];
/** One framebuffer update: a background and rectangles (RRE encoding), in the pixel format noVNC asks for. */
const picture = () => {
  const pixel = ([r, g, b]) => [r, g, b, 0];
  const rects = [
    { color: [255, 255, 255], ...FIELD },
    { color: [91, 72, 232], x: 860, y: 660, width: 200, height: 90 },
    { color: [30, 40, 70], x: 0, y: 0, width: SCREEN.width, height: 60 },
  ];
  return Buffer.from([0, 0, ...u16(1), ...u16(0), ...u16(0), ...u16(SCREEN.width), ...u16(SCREEN.height), ...u32(2),
    ...u32(rects.length), ...pixel([150, 165, 190]),
    ...rects.flatMap(rect => [...pixel(rect.color), ...u16(rect.x), ...u16(rect.y), ...u16(rect.width), ...u16(rect.height)])]);
};
/** How long the viewer's message at the buffer's start is; null: not all there yet. */
const messageLength = (buffer) => {
  if (!buffer.length) return null;
  const need = length => (buffer.length >= length ? length : null);
  switch (buffer[0]) {
    case 0: return need(20); // SetPixelFormat
    case 2: return buffer.length >= 4 ? need(4 + 4 * buffer.readUInt16BE(2)) : null; // SetEncodings
    case 3: return need(10); // FramebufferUpdateRequest
    case 4: return need(8); // KeyEvent
    case 5: return need(6); // PointerEvent
    case 6: return buffer.length >= 8 ? need(8 + Math.abs(buffer.readInt32BE(4))) : null; // ClientCutText
    default: throw new Error(`the screen got an unknown message type ${buffer[0]}`);
  }
};

const startScreen = async () => {
  /** Every viewer connection, and every key and pointer message of all of them, in order. */
  const connections = [];
  const inputs = [];
  const problems = [];
  const server = net.createServer((socket) => {
    const connection = { id: connections.length + 1, openedAt: Date.now(), closedAt: null, socket };
    connections.push(connection);
    let step = 'version';
    let drawn = false;
    let buffer = Buffer.alloc(0);
    const take = (length) => { const out = buffer.subarray(0, length); buffer = buffer.subarray(length); return out; };
    socket.on('error', () => undefined);
    socket.on('close', () => { connection.closedAt = Date.now(); });
    socket.on('data', (data) => {
      buffer = Buffer.concat([buffer, data]);
      try {
        if (step === 'version' && buffer.length >= 12) { take(12); socket.write(Buffer.from([1, 1])); step = 'security'; }
        if (step === 'security' && buffer.length >= 1) { take(1); socket.write(Buffer.from(u32(0))); step = 'init'; }
        if (step === 'init' && buffer.length >= 1) {
          take(1);
          const name = Buffer.from('Probe computer');
          socket.write(Buffer.from([...u16(SCREEN.width), ...u16(SCREEN.height), 32, 24, 0, 1, ...u16(255), ...u16(255), ...u16(255), 0, 8, 16, 0, 0, 0, ...u32(name.length), ...name]));
          step = 'ready';
        }
        while (step === 'ready') {
          const length = messageLength(buffer);
          if (length === null) return;
          const message = take(length);
          if (message[0] === 3 && !drawn) { drawn = true; socket.write(picture()); }
          if (message[0] === 4) inputs.push({ at: Date.now(), connection: connection.id, type: 'key', down: message[1] === 1, keysym: message.readUInt32BE(4) });
          if (message[0] === 5) inputs.push({ at: Date.now(), connection: connection.id, type: 'pointer', mask: message[1], x: message.readUInt16BE(2), y: message.readUInt16BE(4) });
        }
      } catch (error) {
        problems.push(String(error.message));
        socket.destroy();
      }
    });
    socket.write('RFB 003.008\n');
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  return {
    port: server.address().port,
    connections,
    inputs,
    problems,
    open: () => connections.filter(connection => connection.closedAt === null),
    close: () => new Promise((resolve) => { connections.forEach(connection => connection.socket.destroy()); server.close(() => resolve()); }),
  };
};

/** The presses (a button going down) and the wheel steps among pointer messages. */
const pressesOf = (events) => {
  const masks = new Map();
  return events.filter((event) => {
    if (event.type !== 'pointer') return false;
    const before = masks.get(event.connection) ?? 0;
    masks.set(event.connection, event.mask);
    return (event.mask & ~before & 0x07) !== 0;
  });
};
const wheelsOf = events => events.filter(event => event.type === 'pointer' && (event.mask & 0x78) !== 0);
const typedText = events => events.filter(event => event.type === 'key' && event.down && event.keysym >= 32 && event.keysym < 127).map(event => String.fromCharCode(event.keysym)).join('');

// ---- the cases ------------------------------------------------------------------------------------------------------

/**
 * @param probe the probe's helpers: `runCase`, `serverAt`, `freePort`, `chromium`, `executablePath`, `outputDir`, `evidence`,
 *   `selected`, `sleep`, `waitFor`, `assert`, `redact`.
 */
export const runMobileApplications986Cases = async (probe) => {
  const { runCase, serverAt, freePort, chromium, executablePath, outputDir, evidence, sleep, waitFor, assert, redact } = probe;
  if (probe.selected && !MOBILE_APPLICATIONS_986_CASE_IDS.some(id => probe.selected.has(id))) return;
  const screen = await startScreen();
  const consoleLines = [];
  let node = null;
  let browser = null;
  let currentCase = 'apps986-setup';
  const ownDir = await fs.mkdtemp(path.join(os.tmpdir(), 'apps986-'));
  try {
    // ---- the node, the application and its computer ----------------------------------------------------------------
    const built = spawnSync('corepack', ['pnpm', 'run', 'build'], { cwd: appDir, encoding: 'utf8', timeout: 300_000 });
    assert(built.status === 0, 'apps986: Computer Desk builds', `${built.stdout}\n${built.stderr}`.slice(-2_000));
    const screensFile = path.join(ownDir, 'screens.json');
    await fs.writeFile(screensFile, '[]');
    node = await serverAt('apps986', await freePort(), { NODE_OPTIONS: `--import ${pathToFileURL(hook).href}`, APPLICATION_COMPUTER_PROBE_SCREENS: screensFile });
    const nodeRoot = path.dirname(node.dataDir);
    const packageRoot = path.join(nodeRoot, 'computer-desk-package');
    await fs.cp(path.join(appDir, 'dist/importable-package'), packageRoot, { recursive: true });
    await node.gql('mutation($input: ImportApplicationPackageInput!){importApplicationPackage(input:$input){packageId}}', { input: { sourceKind: 'LOCAL_PATH', source: packageRoot } });
    const applicationId = (await node.gql('query{listApplications{id localApplicationId}}')).listApplications.find(entry => entry.localApplicationId === 'computer-desk')?.id;
    assert(Boolean(applicationId), 'apps986: Computer Desk imported', applicationId);
    const base = `/applications/${encodeURIComponent(applicationId)}`;
    const configured = await node.rest('PUT', `${base}/execution-resource-configurations/deskAgent`,
      { launchOverride: { kind: 'AGENT', runtimeKind: 'antigravity_cli', llmModelIdentifier: 'gemini-3.8-flash-low', llmConfig: null } });
    assert(configured.status === 200, 'apps986: the agent has a runtime and model on this node', configured.body);
    await fs.writeFile(screensFile, JSON.stringify([
      { computerId: COMPUTER, applicationId, port: screen.port },
      { computerId: 'cmp_of_another_app', applicationId: 'another-application', port: screen.port },
      { computerId: 'cmp_of_the_user', applicationId: null, port: screen.port },
    ]));

    // ---- the phone ----------------------------------------------------------------------------------------------------
    const phoneOrigin = `http://${PHONE_HOST}:${node.port}`;
    browser = await chromium.launch({ headless: true, executablePath, args: ['--no-sandbox', '--disable-dev-shm-usage', `--host-resolver-rules=MAP ${PHONE_HOST} 127.0.0.1`] });
    const settings = await node.rest('PUT', '/remote-access/settings', { phoneAccessEnabled: true });
    assert(settings.status === 200, 'apps986 Phone Access on', settings.status);
    const pairing = await node.rest('POST', '/remote-access/pairing-sessions', { connectionWay: 'local_network', serverBaseUrl: phoneOrigin, serverName: NODE_NAME, trustedPrivateHttpAcknowledged: true });
    assert(pairing.status === 201 && pairing.body.mobileUrl, 'apps986 pairing session', pairing.status);
    const viewport = { width: 390, height: 844 };
    // Device scale 1: at 2, headless Chrome lays the sandboxed application frame out at half the stage's size.
    const context = await browser.newContext({ viewport, isMobile: true, hasTouch: true, deviceScaleFactor: 1, locale: 'en-US', timezoneId: 'UTC' });
    const page = await context.newPage();
    page.setDefaultTimeout(30_000);
    /** Every error line fails the probe, except the three whose cause is named here. */
    const browserError = (line, cause) => evidence.browserErrors.push({ case: currentCase, line: hidePass(redact(`apps986 ${line}`)), known: Boolean(cause), ...(cause ? { cause } : {}) });
    const causeOf = (text, pathname) => {
      if (/noVNC requires a secure context/.test(text)) return 'noVNC\'s own line on an http address (the home network), as on the Computers screen';
      if (/status of 401 \(Unauthorized\)/.test(text) && pathname === '/favicon.ico') return 'the browser\'s favicon request at the origin root (no credential)';
      if (currentCase === 'MSP-986-6' && /status of 40[13]/.test(text)) return 'Phone Access off and the removed phone, on purpose';
      return null;
    };
    page.on('console', (message) => {
      consoleLines.push({ case: currentCase, type: message.type(), text: message.text() });
      if (message.type() !== 'error') return;
      const url = message.location()?.url ?? '';
      const pathname = url.startsWith('http') ? new URL(url).pathname : '';
      browserError(`phone console: ${message.text()} (${pathname})`, causeOf(message.text(), pathname));
    });
    page.on('pageerror', error => browserError(`pageerror ${error.message} ${String(error.stack).split('\n').slice(1, 6).join(' | ')}`));
    const cdp = await context.newCDPSession(page);
    const touch = (type, points) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(point => ({ x: point.x, y: point.y, id: point.id ?? 0 })) });
    const tapAt = async (point) => { await touch('touchStart', [point]); await sleep(40); await touch('touchEnd', []); };
    /** Two fingers, one after the other, then both moving from `from` to `to`. */
    const twoFingers = async (from, to, steps = 8) => {
      await touch('touchStart', [{ ...from[0], id: 0 }]);
      await sleep(30);
      await touch('touchStart', [{ ...from[0], id: 0 }, { ...from[1], id: 1 }]);
      for (let step = 1; step <= steps; step += 1) {
        await touch('touchMove', from.map((start, id) => ({ x: start.x + ((to[id].x - start.x) * step) / steps, y: start.y + ((to[id].y - start.y) * step) / steps, id })));
        await sleep(16);
      }
      await touch('touchEnd', []);
    };

    await page.goto(pairing.body.mobileUrl, { waitUntil: 'domcontentloaded', timeout: 120_000 });
    await page.locator(sel('mobile-pair-button')).click({ timeout: 60_000 });
    await page.locator(sel('mobile-run-list')).waitFor({ timeout: 60_000 });

    const shot = name => page.screenshot({ path: path.join(outputDir, `${name}.png`) }).catch(() => undefined);
    const frameOf = async () => {
      let frame = null;
      await waitFor('the application\'s page', async () => {
        frame = page.frames().find(entry => entry.url().includes(`/application-pages/${encodeURIComponent(applicationId)}/`) && entry.url().includes('/assets/')) ?? null;
        return Boolean(frame) && (await frame.locator('[data-computers] li').count()) > 0;
      }, 90_000);
      return frame;
    };
    const openApplication = async () => {
      await page.locator(sel('mobile-menu-button')).click();
      await page.locator(sel('mobile-menu-applications')).click();
      await page.locator(sel(`mobile-application-row-${applicationId}`)).click();
      return frameOf();
    };
    /** Show in the page's list, unless its computer is shown already. */
    const showInPage = async (frame) => {
      const show = frame.locator('[data-computers] li button', { hasText: 'Show' });
      if (await show.isEnabled()) await show.click();
      await frame.locator('[data-screen] canvas').waitFor();
    };
    const inlineMode = frame => frame.locator('[data-mode][aria-pressed="true"]').getAttribute('data-mode');
    const viewer = page.locator(sel('mobile-desktop-viewer'));
    const viewerFacts = async () => ({ count: await viewer.count(), mode: await viewer.getAttribute('data-mode', { timeout: 1_000 }).catch(() => null),
      title: await viewer.locator(sel('mobile-screen-title')).textContent({ timeout: 1_000 }).catch(() => null),
      fullScreen: await viewer.getAttribute('data-full-screen', { timeout: 1_000 }).catch(() => null), query: new URL(page.url()).search });
    const oneStream = async (label) => {
      await waitFor(`${label}: one stream`, async () => screen.open().length === 1, 20_000).catch(() => undefined);
      return screen.open().length;
    };
    /** The picture in the viewer and the room it has, in CSS pixels. */
    const rectOf = selector => page.evaluate((query) => {
      const box = document.querySelector(query)?.getBoundingClientRect();
      return box ? { x: box.x, y: box.y, width: box.width, height: box.height } : null;
    }, selector);
    const canvasRect = () => rectOf(`${sel('mobile-desktop-viewer')} canvas`);
    const stageRect = () => rectOf(sel('mobile-desktop-viewer-stage'));
    const pointOf = (computer, rect) => ({ x: rect.x + (computer.x / SCREEN.width) * rect.width, y: rect.y + (computer.y / SCREEN.height) * rect.height });
    const computerOf = (point, rect) => ({ x: ((point.x - rect.x) / rect.width) * SCREEN.width, y: ((point.y - rect.y) / rect.height) * SCREEN.height });
    const near = (actual, expected, rect) => {
      const tolerance = (3 * SCREEN.width) / rect.width; // three CSS pixels
      return Boolean(actual) && Math.abs(actual.x - expected.x) <= tolerance && Math.abs(actual.y - expected.y) <= tolerance;
    };
    const inControl = () => page.locator(sel('mobile-desktop-viewer-keyboard')).waitFor({ timeout: 30_000 });
    const connected = async () => {
      await waitFor('the viewer\'s picture', async () => ((await canvasRect())?.width ?? 0) > 100, 30_000);
      await sleep(300);
    };
    /** One tap on a place of the computer; the presses it made. */
    const tapComputer = async (computer) => {
      const rect = await canvasRect();
      const from = screen.inputs.length;
      await tapAt(pointOf(computer, rect));
      await waitFor('the tap to arrive', async () => pressesOf(screen.inputs.slice(from)).length >= 1, 10_000).catch(() => undefined);
      await sleep(300);
      return { rect, presses: pressesOf(screen.inputs.slice(from)).map(({ x, y }) => ({ x, y })) };
    };

    let frame = null;
    await runCase('MSP-986-1', async () => {
      currentCase = 'MSP-986-1';
      frame = await openApplication();
      const listed = await frame.locator('[data-computers] li code').allTextContents();
      await showInPage(frame);
      await sleep(1_000);
      const streams = await oneStream('the picture in the page');
      const drawn = await frame.evaluate(() => {
        const canvas = document.querySelector('[data-screen] canvas');
        const [r, g, b] = canvas.getContext('2d').getImageData(Math.floor(canvas.width / 2), Math.floor(canvas.height / 2), 1, 1).data;
        return { width: canvas.width, height: canvas.height, middle: [r, g, b], shown: canvas.getBoundingClientRect().width,
          room: document.querySelector('[data-screen]').getBoundingClientRect().width, pageWidth: document.documentElement.scrollWidth, window: window.innerWidth };
      });
      await shot('MSP-986-1-page-picture');
      const facts = { listed, streams, drawn, mode: await inlineMode(frame) };
      assert(listed.join() === COMPUTER, 'AC-001, UC-012: the page lists its application\'s computer only', facts);
      assert(streams === 1 && drawn.width === SCREEN.width && drawn.middle.join() === '255,255,255', 'AC-001 the picture is live in the page over one stream', facts);
      assert(drawn.shown > 200 && drawn.shown <= drawn.room + 1 && drawn.pageWidth <= drawn.window, 'AC-001 the picture fits the page\'s width', facts);
      return facts;
    });

    await runCase('MSP-986-2', async () => {
      currentCase = 'MSP-986-2';
      frame = await frameOf();
      await showInPage(frame);
      await oneStream('before Control');
      const before = screen.connections.length;
      await frame.locator('[data-mode="control"]').click();
      await viewer.waitFor();
      await inControl();
      await connected();
      const opened = await viewerFacts();
      const streamsOpen = await oneStream('the viewer');
      await shot('MSP-986-2-viewer-control');
      const tap = await tapComputer(FIELD_MIDDLE);
      await page.locator(sel('mobile-desktop-viewer-keyboard')).click();
      const from = screen.inputs.length;
      await page.locator(sel('mobile-desktop-viewer-keyboard-input')).pressSequentially('hello986', { delay: 30 });
      await waitFor('the typed text', async () => typedText(screen.inputs.slice(from)) === 'hello986', 10_000).catch(() => undefined);
      const typed = typedText(screen.inputs.slice(from));
      // The keyboard takes room (Android: the window gets shorter): the picture keeps its size, the tapped place stays.
      const full = await canvasRect();
      await page.setViewportSize({ width: viewport.width, height: 360 });
      await sleep(600);
      const small = await canvasRect();
      const room = await stageRect();
      await shot('MSP-986-2-keyboard-open');
      const field = pointOf(FIELD_MIDDLE, small);
      await page.setViewportSize(viewport);
      await sleep(600);
      await page.locator(sel('mobile-desktop-viewer-full-screen')).click();
      await waitFor('full screen', async () => (await viewerFacts()).fullScreen === 'true', 10_000);
      await page.goBack();
      await waitFor('out of full screen', async () => (await viewerFacts()).fullScreen === 'false', 10_000);
      const afterFirstBack = await viewerFacts();
      await inControl();
      await viewer.locator(sel('mobile-screen-back')).click();
      await viewer.waitFor({ state: 'detached' });
      await waitFor('the picture back in the page', async () => (await frame.locator('[data-screen] canvas').count()) === 1, 20_000);
      await sleep(1_000);
      const back = { mode: await inlineMode(frame), streams: await oneStream('back in the page'), query: new URL(page.url()).search };
      await shot('MSP-986-2-back-in-page');
      const facts = { opened, streamsOpen, newStreams: screen.connections.length - before, tap, typed, keyboard: { full, small, room, field }, afterFirstBack, back };
      assert(opened.count === 1 && opened.mode === 'control' && opened.title === 'Computer Desk' && /computer=1/.test(opened.query), 'AC-002 Control opens the viewer over the application, titled with its name', facts);
      assert(streamsOpen === 1, 'AC-008 one stream while the viewer is open', facts);
      assert(tap.presses.length === 1 && near(tap.presses[0], FIELD_MIDDLE, tap.rect), 'AC-002 a tap arrives once at its place', facts);
      assert(typed === 'hello986', 'AC-002 typed text arrives', facts);
      assert(Math.abs(small.width - full.width) < 1 && field.y > room.y && field.y < room.y + room.height, 'AC-002 with the keyboard the picture keeps its size and the tapped place stays in view', facts);
      assert(afterFirstBack.count === 1 && /computer=1/.test(afterFirstBack.query), 'AC-003 from full screen, Back leaves full screen first', facts);
      assert(back.mode === 'view' && back.streams === 1 && !/computer=1/.test(back.query), 'AC-003 ← gives the picture back in the page in View, over one stream', facts);
      return facts;
    });

    await runCase('MSP-986-3', async () => {
      currentCase = 'MSP-986-3';
      frame = await frameOf();
      await showInPage(frame);
      await oneStream('before the tap');
      const from = screen.inputs.length;
      await frame.locator('[data-screen]').tap();
      await viewer.waitFor();
      await connected();
      const opened = await viewerFacts();
      const streamsOpen = await oneStream('the viewer in View only');
      const rect = await canvasRect();
      const middle = pointOf(FIELD_MIDDLE, rect);
      await tapAt(middle);
      await twoFingers([{ x: middle.x - 40, y: middle.y }, { x: middle.x + 40, y: middle.y }], [{ x: middle.x - 110, y: middle.y }, { x: middle.x + 110, y: middle.y }]);
      await sleep(800);
      const zoomed = await canvasRect();
      await shot('MSP-986-3-view-only');
      const reached = screen.inputs.slice(from).length;
      await page.goBack();
      await viewer.waitFor({ state: 'detached' });
      await waitFor('the picture back in the page', async () => (await frame.locator('[data-screen] canvas').count()) === 1, 20_000);
      const facts = { opened, streamsOpen, reached, zoomed: { from: rect.width, to: zoomed.width }, mode: await inlineMode(frame) };
      assert(opened.mode === 'view' && opened.count === 1, 'AC-004 a tap on the picture opens the viewer in View only', facts);
      assert(reached === 0, 'AC-004 nothing reaches the computer in View only', facts);
      assert(zoomed.width > rect.width * 1.5, 'two fingers zoom the picture in View only', facts);
      assert(facts.mode === 'view', 'the page\'s picture is back in View', facts);
      return facts;
    });

    await runCase('MSP-986-4', async () => {
      currentCase = 'MSP-986-4';
      frame = await frameOf();
      await showInPage(frame);
      await frame.locator('[data-mode="control"]').click();
      await viewer.waitFor();
      await inControl();
      await connected();
      const fitted = await canvasRect();
      const stage = await stageRect();
      const centre = { x: stage.x + stage.width / 2, y: stage.y + stage.height / 2 };
      // A fitted picture: two fingers moving together scroll the computer and leave the picture as it is.
      let from = screen.inputs.length;
      await twoFingers([{ x: centre.x - 40, y: centre.y + 80 }, { x: centre.x + 40, y: centre.y + 80 }], [{ x: centre.x - 40, y: centre.y - 80 }, { x: centre.x + 40, y: centre.y - 80 }]);
      await sleep(600);
      const scroll = { wheels: wheelsOf(screen.inputs.slice(from)).length, presses: pressesOf(screen.inputs.slice(from)).length, rect: await canvasRect() };
      const rounds = [];
      for (let round = 0; round < 10; round += 1) {
        from = screen.inputs.length;
        // Pinch out, move two fingers, pinch in: each followed by one tap.
        const spread = [30, 90];
        const moves = [
          [[{ x: centre.x - spread[0], y: centre.y }, { x: centre.x + spread[0], y: centre.y }], [{ x: centre.x - spread[1], y: centre.y }, { x: centre.x + spread[1], y: centre.y }]],
          [[{ x: centre.x - 40, y: centre.y }, { x: centre.x + 40, y: centre.y }], [{ x: centre.x - 10, y: centre.y + 30 }, { x: centre.x + 70, y: centre.y + 30 }]],
          [[{ x: centre.x - spread[1], y: centre.y }, { x: centre.x + spread[1], y: centre.y }], [{ x: centre.x - spread[0], y: centre.y }, { x: centre.x + spread[0], y: centre.y }]],
        ];
        const [start, end] = moves[round % 3];
        await twoFingers(start, end);
        await sleep(700);
        const gesturePresses = pressesOf(screen.inputs.slice(from)).length;
        // Longer apart than noVNC's double tap (1 s), which would move the second tap onto the first.
        await sleep(500);
        const rect = await canvasRect();
        const target = computerOf({ x: centre.x + ((round % 3) - 1) * 20, y: centre.y + 10 }, rect);
        const tap = await tapComputer(target);
        rounds.push({ round, width: Math.round(rect.width), gesturePresses, tapPresses: tap.presses.length, atPlace: near(tap.presses[0], target, rect) });
      }
      await shot('MSP-986-4-after-gestures');
      await viewer.locator(sel('mobile-screen-back')).click();
      await viewer.waitFor({ state: 'detached' });
      const facts = { fitted: Math.round(fitted.width), scroll, rounds };
      assert(scroll.wheels > 0 && scroll.presses === 0 && Math.abs(scroll.rect.width - fitted.width) < 1, 'two fingers on a fitted picture scroll the computer', facts);
      assert(rounds.every(entry => entry.gesturePresses === 0), 'AC-005 two fingers never press on the computer', facts);
      assert(rounds.every(entry => entry.tapPresses === 1 && entry.atPlace), 'AC-005 each tap after a two-finger gesture arrives once at its place', facts);
      assert(rounds.some(entry => entry.width > fitted.width * 1.5), 'the pinches zoomed the picture', facts);
      return facts;
    });

    await runCase('MSP-986-5', async () => {
      currentCase = 'MSP-986-5';
      frame = await frameOf();
      await showInPage(frame);
      const shown = await oneStream('before hiding');
      const setVisibility = state => frame.evaluate((value) => {
        Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => value });
        document.dispatchEvent(new Event('visibilitychange'));
      }, state);
      await setVisibility('hidden');
      await waitFor('no stream while hidden', async () => screen.open().length === 0, 20_000).catch(() => undefined);
      const hidden = { streams: screen.open().length, notice: await frame.locator('[data-screen-notice]').isVisible() };
      const before = screen.connections.length;
      await setVisibility('visible');
      await waitFor('the picture again', async () => (await frame.locator('[data-screen] canvas').count()) === 1, 20_000).catch(() => undefined);
      await sleep(1_000);
      const back = { streams: await oneStream('visible again'), newStreams: screen.connections.length - before, mode: await inlineMode(frame) };
      const facts = { shown, hidden, back };
      assert(shown === 1 && hidden.streams === 0 && !hidden.notice, 'AC-013 the picture closes while the page is hidden, with no error', facts);
      assert(back.streams === 1 && back.newStreams === 1 && back.mode === 'view', 'AC-013 the picture is back in View when the page is shown', facts);
      return facts;
    });

    await runCase('MSP-986-8', async () => {
      currentCase = 'MSP-986-8';
      await page.setViewportSize({ width: viewport.height, height: viewport.width });
      try {
        frame = await frameOf();
        await showInPage(frame);
        await frame.locator('[data-mode="control"]').click();
        await viewer.waitFor();
        await inControl();
        await connected();
        /** Whether the whole picture is inside its room, as large as one of the room's sides allows. */
        const fit = async () => {
          await sleep(600);
          const rect = await canvasRect();
          const room = await stageRect();
          const inside = rect.width <= room.width + 1 && rect.height <= room.height + 1;
          const fills = Math.abs(rect.width - room.width) < 2 || Math.abs(rect.height - room.height) < 2;
          return { rect, room, fitted: inside && fills, fitButton: await viewer.locator(sel('mobile-desktop-viewer-fit')).count() };
        };
        const atConnect = await fit();
        await shot('MSP-986-8-landscape-control');
        const tap = await tapComputer(FIELD_MIDDLE);
        await page.locator(sel('mobile-desktop-viewer-full-screen')).click();
        await waitFor('full screen', async () => (await viewerFacts()).fullScreen === 'true', 10_000);
        const full = await fit();
        await page.goBack();
        await waitFor('out of full screen', async () => (await viewerFacts()).fullScreen === 'false', 10_000);
        await inControl();
        const left = await fit();
        const { room } = left;
        const middle = { x: room.x + room.width / 2, y: room.y + room.height / 2 };
        await twoFingers([{ x: middle.x - 30, y: middle.y }, { x: middle.x + 30, y: middle.y }], [{ x: middle.x - 90, y: middle.y }, { x: middle.x + 90, y: middle.y }]);
        const zoomed = await fit();
        await shot('MSP-986-8-landscape-zoomed');
        await viewer.locator(sel('mobile-desktop-viewer-fit')).click();
        const again = await fit();
        await viewer.locator(sel('mobile-screen-back')).click();
        await viewer.waitFor({ state: 'detached' });
        const facts = { atConnect, tap, full, left, zoomed, again };
        assert(atConnect.fitted && atConnect.fitButton === 0, 'AC-012 on its side a fitted picture stays fitted when Control connects', facts);
        assert(tap.presses.length === 1 && near(tap.presses[0], FIELD_MIDDLE, tap.rect), 'on its side a tap arrives once at its place', facts);
        assert(full.fitted && left.fitted && left.fitButton === 0, 'AC-012 the picture is fitted in full screen and stays fitted when it is left', facts);
        assert(zoomed.rect.width > left.rect.width * 1.5 && zoomed.fitButton === 1, 'AC-005 two fingers zoom in Control', facts);
        assert(again.fitted && Math.abs(again.rect.width - left.rect.width) < 1, 'Fit fits the picture again', facts);
        return facts;
      } finally {
        await page.setViewportSize(viewport);
      }
    });

    await runCase('MSP-986-6', async () => {
      currentCase = 'MSP-986-6';
      frame = await frameOf();
      const takeOver = async () => {
        const current = await frameOf();
        await showInPage(current);
        await current.locator('[data-mode="control"]').click();
        await viewer.waitFor();
        await inControl();
      };
      // The owner stops the application on the computer.
      await takeOver();
      const stopped = await node.rest('POST', `${base}/backend/stop`);
      await viewer.waitFor({ state: 'detached', timeout: 30_000 }).catch(() => undefined);
      await waitFor('no stream after Stop', async () => screen.open().length === 0, 20_000).catch(() => undefined);
      const stop = { status: stopped.status, viewer: await viewer.count(), streams: screen.open().length, query: new URL(page.url()).search,
        title: await page.locator(sel('mobile-application-state-title')).textContent().catch(() => null) };
      await page.locator(sel('mobile-application-state-try-again')).click();
      // A reload of the phone while the viewer is open: the entry has no view behind it.
      await takeOver();
      await page.reload({ waitUntil: 'domcontentloaded' });
      await frameOf();
      await sleep(1_000);
      const reload = { viewer: await viewer.count(), query: new URL(page.url()).search };
      // Phone Access off, then on again.
      await takeOver();
      await node.rest('PUT', '/remote-access/settings', { phoneAccessEnabled: false });
      await waitFor('no stream with Phone Access off', async () => screen.open().length === 0, 20_000).catch(() => undefined);
      await sleep(1_500);
      const off = { streams: screen.open().length, viewer: await viewer.count(),
        status: await page.locator(sel('mobile-desktop-viewer-status')).textContent({ timeout: 2_000 }).catch(() => null) };
      await shot('MSP-986-6-phone-access-off');
      await node.rest('PUT', '/remote-access/settings', { phoneAccessEnabled: true });
      // Removing the phone.
      await page.reload({ waitUntil: 'domcontentloaded' });
      await takeOver();
      await oneStream('before removing the phone');
      const deviceId = /\/pp\.(device_[0-9a-f]+)\./.exec((await frameOf()).url())?.[1];
      const revoke = await node.rest('DELETE', `/remote-access/devices/${encodeURIComponent(deviceId)}`);
      await waitFor('no stream after removing the phone', async () => screen.open().length === 0, 20_000).catch(() => undefined);
      await page.locator(sel('mobile-pairing-bootstrap')).waitFor({ timeout: 30_000 }).catch(() => undefined);
      const removed = { status: revoke.status, streams: screen.open().length, viewer: await viewer.count(), pairing: await page.locator(sel('mobile-pairing-bootstrap')).count() };
      await shot('MSP-986-6-phone-removed');
      const facts = { stop, reload, off, removed };
      assert(stop.status === 200 && stop.viewer === 0 && stop.streams === 0 && /stopped/i.test(stop.title ?? '') && !/computer=1/.test(stop.query), 'AC-007 Stop closes the viewer and its stream', facts);
      assert(reload.viewer === 0 && !/computer=1/.test(reload.query) && /screen=app/.test(reload.query), 'UC-007 a reload on the viewer\'s entry shows the application', facts);
      assert(off.streams === 0 && off.viewer === 1 && /not allowed/i.test(off.status ?? ''), 'AC-007 Phone Access off ends the stream and the viewer says it is not allowed', facts);
      assert(removed.status === 200 && removed.streams === 0 && removed.viewer === 0 && removed.pairing === 1, 'AC-007 removing the phone ends the stream and the viewer', facts);
      return facts;
    });

    await runCase('MSP-986-7', async () => {
      currentCase = 'MSP-986-7';
      // The browser's own line about a failed WebSocket names its address and cannot be avoided.
      const passLines = consoleLines.filter(entry => /pp\.device_/.test(entry.text) && !/^WebSocket connection to /.test(entry.text));
      const nodeLog = await fs.readFile(path.join(outputDir, 'server-apps986.log'), 'utf8');
      const facts = { consoleLines: consoleLines.length, consoleLinesWithPass: passLines.map(entry => ({ case: entry.case, type: entry.type, text: hidePass(redact(entry.text)).slice(0, 200) })),
        nodeLogBytes: nodeLog.length, nodeLogHasPass: /pp\.device_/.test(nodeLog), nodeLogHasTypedText: nodeLog.includes('hello986'), screenProblems: screen.problems };
      assert(!passLines.length && !facts.nodeLogHasPass && !facts.nodeLogHasTypedText, 'AC-010 no page pass in a console or the node\'s log, and nothing typed', facts);
      assert(!screen.problems.length, 'the screen understood every viewer message', facts);
      return facts;
    });
  } finally {
    await browser?.close().catch(() => undefined);
    await node?.stop().catch(() => undefined);
    await screen.close().catch(() => undefined);
    await fs.rm(ownDir, { recursive: true, force: true });
  }
};
