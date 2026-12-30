#!/usr/bin/env node
// The application SDK's ready-made computer viewer (`@autobyteus/application-frontend-sdk/computer-viewer`) in a real
// browser (autobyteus-995; AC-001 to AC-008): what only a browser shows, its focus, Escape, presses, Maximize and size.
// The viewer is this checkout's SDK source, bundled with code splitting and mounted with `mountComputerViewer` in plain
// pages. The computer is a stand-in in this process that speaks the screen's protocol (RFB over a WebSocket) and closes
// with the node's codes; on a phone, AutoByteus's viewer is a stand-in that records what it is asked. No AutoByteus
// node, no Nuxt server, no Docker.
//
//   CV-01 the screen library loads only once a viewer is mounted; then View only, Take over, Maximize, one stream
//   CV-02 "Connecting…" only when the picture takes noticeably long, and Take over while it does
//   CV-03 Take over: the page does not move, the picture has the keyboard, typing and Escape reach the computer only
//   CV-04 Give back by the button and by the application: typing no longer reaches the computer
//   CV-05 Maximize fills the application's page from a scrolled, clipped and transformed place; Restore and Escape
//   CV-06 Maximize and Take over in either order, Give back by button or application, then Escape: restored, not the app's
//   CV-07 maximized in control: presses on the bar and beside the picture leave typing and Escape with the computer
//   CV-08 removed, too many screens, not available, connection failed: the words, and Try again where it helps
//   CV-09 an end while maximized brings the viewer back; after an end in control, Try again opens View only
//   CV-10 dispose leaves nothing and closes the stream, also while connecting and before the screen's code has loaded
//   CV-11 in a modal dialog, Escape restores the viewer and keeps the dialog; the next Escape closes it
//   CV-12 in a frame with AutoByteus's sandbox, Maximize fills the application's page
//   CV-13 as wide as its element, the picture 16:9, never higher than an element that has a height
//   CV-14 the application's custom properties colour it; its `button` rules and noVNC's dark surround do not show
//   CV-15 a phone with AutoByteus's viewer: Take over and Maximize open it, one stream; giveBack only with control
//   CV-16 a phone whose AutoByteus has no viewer: the viewer works in the page, with larger buttons
//
//   CV-17/18 autobyteus-1029: Chinese, switches with control and after an end, independent language and disposal
// Prerequisites: `pnpm install` (no build); Playwright's Chromium (or --browser-executable), and its WebKit for
// --browser=webkit.
// Run: `pnpm -C autobyteus-web test:e2e:application-computer-viewer [--browser=chromium|webkit]
//   [--output-dir=<new folder>] [--browser-executable=<path>]`
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import process from 'node:process';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const arg = (name, fallback) => process.argv.find(item => item.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const root = path.resolve(arg('root', path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..')));
const webDir = path.join(root, 'autobyteus-web');
const sdkSource = path.join(root, 'autobyteus-application-frontend-sdk/src');
const browserName = arg('browser', 'chromium');
const executablePath = arg('browser-executable', browserName === 'chromium' ? process.env.PLAYWRIGHT_CHROME_EXECUTABLE_PATH : '') || undefined;
const { probeOutputDir, prepareOutputDir } = await import(pathToFileURL(path.join(webDir, 'tests/e2e/fixtures/probe-output-dir.mjs')).href);
const outputDir = prepareOutputDir(probeOutputDir(webDir, `application-computer-viewer-${browserName}`, arg('output-dir')));
const webRequire = createRequire(path.join(webDir, 'package.json'));
const playwright = webRequire('playwright-core');
const { WebSocketServer } = webRequire('ws');
const esbuild = createRequire(path.join(root, 'autobyteus-application-devkit/package.json'))('esbuild');

const DESKTOP = { width: 1280, height: 850 };
const SCREEN = { width: 1280, height: 720 };
const XK_ESCAPE = 0xff1b;

const evidence = { startedAt: new Date().toISOString(), result: 'Fail', platform: `${process.platform}-${process.arch}`,
  node: process.version, browser: browserName, browserVersion: null, cases: {}, error: null };
const assert = (condition, message) => { if (!condition) throw new Error(message); };
const equal = (actual, expected, message) => assert(JSON.stringify(actual) === JSON.stringify(expected),
  `${message}: ${JSON.stringify(actual)}, expected ${JSON.stringify(expected)}`);
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const until = async (read, message, timeoutMs = 8000) => {
  const end = Date.now() + timeoutMs;
  let last;
  for (;;) {
    last = await read();
    if (last) return last;
    if (Date.now() > end) throw new Error(`timed out: ${message}`);
    await sleep(25);
  }
};

// ---- the page ----------------------------------------------------------------------------------------------------

/** The page's own script: the SDK's entry, a client whose computers are this process's, and what the cases drive. */
const PAGE_SCRIPT = `
  import { mountComputerViewer } from './computer-viewer/index.js';
  import { createApplicationClient } from './application-client.js';
  import { offerLanguage } from './application-language.js';
  const preference = tag => {
    const listeners = new Set();
    return {
      current: () => tag,
      onChange(listener) { listeners.add(listener); return () => listeners.delete(listener); },
      change(next) { tag = next; for (const listener of listeners) listener(next); },
      size: () => listeners.size,
    };
  };
  import { offerHostComputerViewer } from './host-computer-viewer.js';
  const client = createApplicationClient({ applicationId: 'probe', transport: {
    computerDesktopUrl: (computerId, mode) => 'ws://' + location.host + '/computers/' + computerId + '?mode=' + mode,
  } });
  window.probe = {
    appEscapes: 0,
    /** AutoByteus's viewer on a phone, as the page's line to it sees it. */
    offerHostViewer(available) {
      const host = window.hostViewer = { asked: [], over: null };
      offerHostComputerViewer(client, {
        available: () => available,
        open: (computerId, mode, onClosed) => {
          host.asked.push('open ' + mode);
          host.over = onClosed;
          return () => { host.asked.push('close'); };
        },
        dispose() {},
      });
    },
    languages() {
      window.hostLanguage = preference('zh-CN');
      window.ownLanguage = preference('en');
      offerLanguage(client, window.hostLanguage);
    },
    mount(computerId, language) {
      window.viewer = mountComputerViewer({ client, language, element: document.getElementById('where'), computerId });
    },
  };
  document.addEventListener('keydown', (event) => { if (event.key === 'Escape') window.probe.appEscapes += 1; });
`;

/** The pages the viewer is put into, by name. */
const LAYOUTS = {
  plain: `<main style="padding:16px"><div id="where" style="width:720px"></div>
    <p><button type="button" id="done" onclick="window.viewer.giveBack()">Done</button></p></main>`,
  // The viewer low in a scrolled page, inside a clipped element with a transform, under a fixed header; and an app
  // that styles its own buttons.
  awkward: `<style>button{margin:4px;padding:6px 12px;border:1px solid rgb(203,213,225);border-radius:8px;background:rgb(255,255,255);color:rgb(15,23,42);font:inherit}button:disabled{opacity:.5}</style>
    <header style="position:fixed;top:0;left:0;right:0;height:60px;background:#334155;z-index:9999"></header>
    <main style="padding:80px 24px 900px">
      <div style="height:500px"></div>
      <div style="overflow:hidden;transform:translateZ(0);width:640px;height:460px"><div id="where"></div></div>
      <p><button type="button" id="done" onclick="window.viewer.giveBack()">Done</button></p>
    </main>`,
  window: '<div id="where" style="height:calc(100vh - 32px);margin:16px"></div>',
  dialog: '<dialog id="dialog" style="width:700px"><div id="where"></div></dialog>',
};

const bundle = async () => {
  const built = await esbuild.build({
    stdin: { contents: PAGE_SCRIPT, resolveDir: sdkSource, loader: 'ts', sourcefile: 'page.ts' },
    alias: { '@autobyteus/application-sdk-contracts': path.join(root, 'autobyteus-application-sdk-contracts/src/index.ts') },
    absWorkingDir: root,
    bundle: true,
    format: 'esm',
    splitting: true,
    outdir: path.join(outputDir, 'bundle'),
    entryNames: 'page',
    metafile: true,
    logLevel: 'error',
    write: false,
  });
  const files = new Map(built.outputFiles.map(file => [`/${path.basename(file.path)}`, file.text]));
  const screenLibrary = Object.entries(built.metafile.outputs)
    .filter(([, output]) => Object.keys(output.inputs).some(input => input.includes('@novnc')))
    .map(([file]) => `/${path.basename(file)}`);
  return { files, screenLibrary };
};

// ---- the computers -----------------------------------------------------------------------------------------------

const u16 = value => [(value >> 8) & 0xff, value & 0xff];
const u32 = value => [(value >>> 24) & 0xff, (value >>> 16) & 0xff, (value >>> 8) & 0xff, value & 0xff];
/** One framebuffer update (RRE encoding): a desktop with a window on it and a panel below. */
const PICTURE = (() => {
  const pixel = ([r, g, b]) => [r, g, b, 0];
  const rects = [
    { color: [230, 233, 240], x: 240, y: 90, width: 800, height: 500 },
    { color: [91, 72, 232], x: 240, y: 90, width: 800, height: 44 },
    { color: [30, 41, 59], x: 0, y: 670, width: SCREEN.width, height: 50 },
  ];
  return Buffer.from([0, 0, ...u16(1), ...u16(0), ...u16(0), ...u16(SCREEN.width), ...u16(SCREEN.height), ...u32(2),
    ...u32(rects.length), ...pixel([87, 112, 150]),
    ...rects.flatMap(rect => [...pixel(rect.color), ...u16(rect.x), ...u16(rect.y), ...u16(rect.width), ...u16(rect.height)])]);
})();
/** How long the viewer's message at the buffer's start is; null: not all there yet. */
const messageLength = (buffer) => {
  const need = length => (buffer.length >= length ? length : null);
  switch (buffer[0]) {
    case 0: return need(20); // SetPixelFormat
    case 2: return buffer.length >= 4 ? need(4 + 4 * buffer.readUInt16BE(2)) : null; // SetEncodings
    case 3: return need(10); // FramebufferUpdateRequest
    case 4: return need(8); // KeyEvent
    case 5: return need(6); // PointerEvent
    case 6: return buffer.length >= 8 ? need(8 + Math.abs(buffer.readInt32BE(4))) : null; // ClientCutText
    default: throw new Error(`the computer got an unknown message type ${buffer[0]}`);
  }
};

const serveScreen = (socket, stream, inputs, problems) => {
  let step = 'version';
  let drawn = false;
  let buffer = Buffer.alloc(0);
  const take = (length) => { const out = buffer.subarray(0, length); buffer = buffer.subarray(length); return out; };
  socket.on('message', (data) => {
    buffer = Buffer.concat([buffer, data]);
    try {
      if (step === 'version' && buffer.length >= 12) { take(12); socket.send(Buffer.from([1, 1])); step = 'security'; }
      if (step === 'security' && buffer.length >= 1) { take(1); socket.send(Buffer.from(u32(0))); step = 'init'; }
      if (step === 'init' && buffer.length >= 1) {
        take(1);
        const name = Buffer.from('Probe computer');
        socket.send(Buffer.from([...u16(SCREEN.width), ...u16(SCREEN.height), 32, 24, 0, 1, ...u16(255), ...u16(255),
          ...u16(255), 0, 8, 16, 0, 0, 0, ...u32(name.length), ...name]));
        step = 'ready';
      }
      while (step === 'ready' && buffer.length) {
        const length = messageLength(buffer);
        if (length === null) return;
        const message = take(length);
        if (message[0] === 3 && !drawn) { drawn = true; socket.send(PICTURE); }
        if (message[0] === 4 && message[1] === 1) inputs.push({ stream, keysym: message.readUInt32BE(4) });
      }
    } catch (error) {
      problems.push(String(error.message));
      socket.close(1011);
    }
  });
  socket.send(Buffer.from('RFB 003.008\n'));
};

/** The page, its bundle and the computers' streams on one port. A computer's `behaviour` says how it answers. */
const startServer = async (files) => {
  /** `computerId` → `{ refuse: <close code> }` or `{ hold: true }` (the stream opens, the picture waits). */
  const behaviour = new Map();
  const streams = [];
  const inputs = [];
  const problems = [];
  const server = http.createServer((request, response) => {
    const { pathname } = new URL(request.url, 'http://probe');
    const send = (type, body) => {
      // A sandboxed frame has no origin of its own, so its module scripts need this.
      response.writeHead(200, { 'content-type': `${type}; charset=utf-8`, 'access-control-allow-origin': '*' });
      response.end(body);
    };
    if (files.has(pathname)) return send('text/javascript', files.get(pathname));
    if (pathname === '/') {
      return send('text/html', '<!doctype html><meta name="viewport" content="width=device-width">'
        + '<style>body{margin:0;font-family:system-ui}</style><body></body><script type="module" src="/page.js"></script>');
    }
    if (pathname === '/framed') {
      return send('text/html', '<!doctype html><body style="margin:0;height:100vh;background:#fde68a">'
        + '<iframe sandbox="allow-scripts allow-forms allow-modals" src="/" style="display:block;margin:40px;border:0;width:900px;height:600px"></iframe>');
    }
    response.writeHead(204);
    response.end();
  });
  const sockets = new WebSocketServer({ server });
  sockets.on('connection', (socket, request) => {
    const url = new URL(request.url, 'http://probe');
    const computerId = url.pathname.split('/').pop();
    const stream = { computerId, mode: url.searchParams.get('mode'), open: true, socket };
    streams.push(stream);
    socket.on('close', () => { stream.open = false; });
    const answer = behaviour.get(computerId) ?? {};
    if (answer.refuse) return socket.close(answer.refuse);
    if (answer.hold) { stream.release = () => serveScreen(socket, stream, inputs, problems); return undefined; }
    return serveScreen(socket, stream, inputs, problems);
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const of = computerId => streams.filter(stream => stream.computerId === computerId);
  return {
    origin: `http://127.0.0.1:${server.address().port}`,
    behaviour,
    problems,
    all: of,
    /** The modes of a computer's open streams. */
    open: computerId => of(computerId).filter(stream => stream.open).map(stream => stream.mode),
    release: computerId => of(computerId).filter(stream => stream.open).forEach(stream => stream.release()),
    end: (computerId, code) => of(computerId).filter(stream => stream.open).forEach(stream => stream.socket.close(code)),
    typed: computerId => inputs.filter(input => input.stream.computerId === computerId && input.keysym >= 32 && input.keysym < 127)
      .map(input => String.fromCharCode(input.keysym)).join(''),
    escapes: computerId => inputs.filter(input => input.stream.computerId === computerId && input.keysym === XK_ESCAPE).length,
    close: () => new Promise((resolve) => {
      streams.forEach(stream => stream.socket.terminate());
      sockets.close();
      server.closeAllConnections();
      server.close(() => resolve());
    }),
  };
};

// ---- driving the viewer ------------------------------------------------------------------------------------------

/** What the viewer shows now, and where the keyboard is. */
const look = frame => frame.evaluate(() => {
  const viewer = document.querySelector('section.acv');
  if (!viewer) return null;
  const one = selector => viewer.querySelector(selector);
  const box = one('.acv-frame');
  const shown = element => !element.closest('[hidden]');
  const active = document.activeElement;
  return {
    label: viewer.getAttribute('aria-label'),
    bar: shown(one('.acv-bar')),
    state: one('.acv-state').textContent,
    take: one('.acv-take').textContent,
    takeEnabled: !one('.acv-take').disabled,
    maximize: one('.acv-icon').getAttribute('aria-label'),
    tooltip: one('.acv-icon').title,
    says: shown(one('.acv-says')) ? one('.acv-says span').textContent : null,
    retry: shown(one('.acv-again')),
    maximized: box.matches(':popover-open'),
    focus: !active || active === document.body ? 'page' : active.tagName === 'CANVAS' ? 'picture' : active === box ? 'viewer' : active.className || active.tagName,
  };
});
const rects = frame => frame.evaluate(() => {
  const rect = (selector) => {
    const element = document.querySelector(selector);
    if (!element) return null;
    const { x, y, width, height } = element.getBoundingClientRect();
    return { x, y, width, height };
  };
  return { viewer: rect('section.acv'), frame: rect('.acv-frame'), stage: rect('.acv-stage'), canvas: rect('section.acv canvas'),
    window: { width: innerWidth, height: innerHeight }, scrollY, pageHeight: document.documentElement.scrollHeight };
});
/** The picture has arrived: the canvas has the computer's size. */
const shown = frame => until(() => frame.evaluate(width => document.querySelector('section.acv canvas')?.width === width
  && !document.querySelector('.acv-take').disabled, SCREEN.width), 'the picture');
/** The picture is scaled to the room it has: as wide or as high as the stage, and inside it. */
const fills = frame => until(async () => {
  const { canvas, stage } = await rects(frame);
  return canvas.width <= stage.width + 0.5 && canvas.height <= stage.height + 0.5
    && (stage.width - canvas.width < 2 || stage.height - canvas.height < 2);
}, 'the picture to fill the stage');
const says = (frame, key, value) => until(async () => (await look(frame))?.[key] === value, `${key} to be ${value}`);
const press = (frame, name) => frame.getByRole('button', { name, exact: true }).click();
const escapes = frame => frame.evaluate(() => window.probe.appEscapes);
/** A screenshot named after the case, for the eye. */
const shot = (page, name) => page.screenshot({ path: path.join(outputDir, `${name}.png`) });

const computer = { server: null, screenLibrary: [] };
let browser;

/** noVNC reads the clipboard when its picture gets the keyboard in control; a headless browser refuses. */
const NO_CLIPBOARD = /Clipboard read failed/;

/** One case in a page of its own, with its computer's id; browser errors fail it, but for those it asks to happen. */
const runCase = async (id, run, { context: options = {}, layout = 'plain', address = '/', expectedErrors = null } = {}) => {
  const measured = {};
  const errors = [];
  const context = await browser.newContext({ viewport: DESKTOP, ...options });
  try {
    const page = await context.newPage();
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
    const requested = [];
    page.on('request', request => requested.push(new URL(request.url()).pathname));
    await page.goto(`${computer.server.origin}${address}`);
    const frame = address === '/' ? page.mainFrame() : await until(() => page.frames().find(one => one !== page.mainFrame()), 'the frame');
    await frame.waitForFunction(() => window.probe);
    await frame.evaluate(html => { document.body.innerHTML = html; }, LAYOUTS[layout]);
    const computerId = id.toLowerCase();
    const mount = (suffix = '') => frame.evaluate(value => window.probe.mount(value), computerId + suffix);
    await run({ page, frame, computerId, mount, measured, requested, server: computer.server });
    const unexpected = errors.filter(error => !NO_CLIPBOARD.test(error) && !expectedErrors?.test(error));
    assert(unexpected.length === 0, `browser errors: ${unexpected.join(' | ')}`);
    evidence.cases[id] = { status: 'Pass', measured };
  } catch (error) {
    evidence.cases[id] = { status: 'Fail', measured, errors, error: error.message };
    process.stderr.write(`Fail ${id}: ${error.message}\n`);
  } finally {
    await context.close();
  }
};

/** noVNC logs a stream that the computer refuses; a case that asks for a refusal expects that line. */
const REFUSED = /Failed when connecting|Connection closed/;

try {
  const { files, screenLibrary } = await bundle();
  computer.server = await startServer(files);
  computer.screenLibrary = screenLibrary;
  browser = await playwright[browserName].launch({ headless: true, executablePath });
  evidence.browserVersion = browser.version();

  await runCase('CV-01', async ({ page, frame, computerId, mount, measured, requested, server }) => {
    assert(computer.screenLibrary.length > 0, 'the screen library is in no file of the bundle');
    await sleep(300);
    measured.beforeMount = requested.filter(name => name.endsWith('.js'));
    assert(!computer.screenLibrary.some(name => requested.includes(name)), 'the screen library loaded before a viewer was mounted');
    await mount();
    await shown(frame);
    measured.afterMount = requested.filter(name => name.endsWith('.js'));
    assert(computer.screenLibrary.every(name => requested.includes(name)), 'the screen library was not loaded');
    const state = await look(frame);
    measured.state = state;
    equal([state.label, state.state, state.take, state.maximize, state.says, state.maximized],
      ['The agent\'s computer', 'View only', 'Take over', 'Maximize', null, false], 'shown');
    equal(server.open(computerId), ['view'], 'streams');
    await shot(page, 'CV-01-view-only');
    await page.keyboard.type('no');
    await sleep(100);
    equal(server.typed(computerId), '', 'typed in View only');
  });

  await runCase('CV-02', async ({ page, frame, computerId, mount, measured, server }) => {
    server.behaviour.set(computerId, { hold: true });
    await mount();
    await until(() => server.open(computerId).length === 1, 'the stream');
    await sleep(250);
    measured.early = (await look(frame)).says;
    equal(measured.early, null, 'said before the wait is long');
    await says(frame, 'says', 'Connecting…');
    measured.waiting = await look(frame);
    equal([measured.waiting.state, measured.waiting.takeEnabled], ['View only', true], 'while connecting');
    await shot(page, 'CV-02-connecting');
    server.release(computerId);
    await shown(frame);
    equal((await look(frame)).says, null, 'said once the picture is there');
  });

  await runCase('CV-03', async ({ page, frame, computerId, mount, measured, server }) => {
    await mount();
    await frame.evaluate(() => document.getElementById('where').scrollIntoView({ block: 'center' }));
    await shown(frame);
    const before = await rects(frame);
    await press(frame, 'Take over');
    await says(frame, 'focus', 'picture');
    const after = await rects(frame);
    const state = await look(frame);
    Object.assign(measured, { state, scrollBefore: before.scrollY, scrollAfter: after.scrollY });
    equal([state.state, state.take], ['You have control', 'Give back'], 'in control');
    assert(before.scrollY > 0 && after.scrollY === before.scrollY, `the page moved from ${before.scrollY} to ${after.scrollY}`);
    equal(server.open(computerId), ['control'], 'streams');
    await page.keyboard.type('hello');
    await page.keyboard.press('Escape');
    await until(() => server.escapes(computerId) === 1, 'Escape at the computer');
    measured.typed = server.typed(computerId);
    equal(measured.typed, 'hello', 'typed');
    equal(await escapes(frame), 0, 'the application\'s Escapes');
    await shot(page, 'CV-03-in-control');
  }, { layout: 'awkward' });

  await runCase('CV-04', async ({ page, frame, computerId, mount, measured, server }) => {
    await mount();
    await shown(frame);
    const streamsBefore = server.all(computerId).length;
    await press(frame, 'Done'); // without control: nothing happens
    await sleep(200);
    equal(server.all(computerId).length, streamsBefore, 'streams opened by giveBack without control');
    for (const [name, button] of [['the viewer', 'Give back'], ['the application', 'Done']]) {
      await press(frame, 'Take over');
      await says(frame, 'focus', 'picture');
      await page.keyboard.type('a');
      await press(frame, button);
      await shown(frame);
      await says(frame, 'state', 'View only');
      measured[name] = await look(frame);
      equal([measured[name].take, measured[name].says], ['Take over', null], `after ${name} gave back`);
      await page.keyboard.type('zz');
      await sleep(150);
      equal(server.open(computerId), ['view'], `streams after ${name} gave back`);
    }
    equal(server.typed(computerId), 'aa', 'typed');
  });

  await runCase('CV-05', async ({ page, frame, computerId, mount, measured, server }) => {
    await mount();
    await frame.evaluate(() => document.getElementById('where').scrollIntoView({ block: 'center' }));
    await shown(frame);
    const before = await rects(frame);
    await press(frame, 'Maximize');
    await says(frame, 'maximized', true);
    const large = await rects(frame);
    const state = await look(frame);
    Object.assign(measured, { before, large, state });
    equal([state.tooltip, state.maximize, state.focus], ['Restore (Esc)', 'Restore', 'viewer'], 'maximized');
    equal([large.frame.x, large.frame.y, large.frame.width, large.frame.height], [0, 0, DESKTOP.width, DESKTOP.height], 'the frame');
    assert(await frame.evaluate(() => !!document.elementFromPoint(innerWidth / 2, 20)?.closest('.acv-frame')),
      'the application\'s fixed header lies over the viewer');
    await fills(frame);
    await shot(page, 'CV-05-maximized');
    await press(frame, 'Restore');
    await says(frame, 'maximized', false);
    await fills(frame); // the picture shrinks back with its place
    const restored = await rects(frame);
    measured.restored = restored;
    equal([restored.viewer, restored.scrollY], [before.viewer, before.scrollY], 'after Restore');
    await press(frame, 'Maximize');
    await says(frame, 'maximized', true);
    await page.mouse.click(DESKTOP.width / 2, DESKTOP.height - 6); // beside the picture
    await page.keyboard.press('Escape');
    await says(frame, 'maximized', false);
    equal(await escapes(frame), 0, 'the application\'s Escapes after the first');
    await page.keyboard.press('Escape');
    await until(async () => (await escapes(frame)) === 1, 'the next Escape at the application');
    equal((await rects(frame)).scrollY, before.scrollY, 'the page\'s scroll position');
    equal(server.all(computerId).length, 1, 'streams opened');
  }, { layout: 'awkward' });

  await runCase('CV-06', async ({ page, frame, computerId, mount, measured, server }) => {
    await mount();
    await shown(frame);
    let appEscapes = 0;
    for (const order of [['Maximize', 'Take over'], ['Take over', 'Maximize']]) {
      for (const giveBack of ['the button', 'the application']) {
        const name = `${order.join(', ')}, given back by ${giveBack}`;
        for (const step of order) {
          await press(frame, step);
          if (step === 'Take over') await says(frame, 'focus', 'picture');
          else await says(frame, 'maximized', true);
        }
        // The application's Done lies under the maximized viewer, so the application gives back from its own code.
        if (giveBack === 'the button') await press(frame, 'Give back');
        else await frame.evaluate(() => window.viewer.giveBack());
        await shown(frame);
        await says(frame, 'focus', 'viewer');
        await page.keyboard.press('Escape');
        await says(frame, 'maximized', false);
        equal(await escapes(frame), appEscapes, `the application's Escapes: ${name}`);
        await page.keyboard.press('Escape');
        appEscapes += 1;
        await until(async () => (await escapes(frame)) === appEscapes, `the next Escape: ${name}`);
        measured[name] = await look(frame);
        equal(server.open(computerId), ['view'], `streams: ${name}`);
      }
    }
  });

  await runCase('CV-07', async ({ page, frame, computerId, mount, measured, server }) => {
    await mount();
    await shown(frame);
    await press(frame, 'Take over');
    await says(frame, 'focus', 'picture');
    await press(frame, 'Maximize');
    await says(frame, 'maximized', true);
    await fills(frame);
    const { canvas, stage } = await rects(frame);
    Object.assign(measured, { canvas, stage, state: await look(frame) });
    equal([measured.state.tooltip, measured.state.focus], ['Restore', 'picture'], 'maximized in control');
    assert(canvas.y - stage.y > 8, `nothing is beside the picture: ${canvas.y - stage.y}`);
    await frame.locator('.acv-state').click(); // the bar
    await page.mouse.click(stage.x + stage.width / 2, stage.y + (canvas.y - stage.y) / 2); // beside the picture
    equal((await look(frame)).focus, 'picture', 'the keyboard after the presses');
    await page.keyboard.type('on');
    await page.keyboard.press('Escape');
    await until(() => server.escapes(computerId) === 1, 'Escape at the computer');
    equal([server.typed(computerId), await escapes(frame), (await look(frame)).maximized], ['on', 0, true], 'after Escape');
    await shot(page, 'CV-07-maximized-in-control');
    await press(frame, 'Restore');
    await says(frame, 'maximized', false);
    equal((await look(frame)).state, 'You have control', 'after Restore');
    equal(server.all(computerId).map(stream => stream.mode), ['view', 'control'], 'streams opened');
  });

  await runCase('CV-08', async ({ page, frame, computerId, mount, measured, server }) => {
    await frame.evaluate(() => { window.probe.languages(); window.hostLanguage.change('en'); });
    const texts = {
      removed: ['This computer was removed', false, 4502],
      full: ['Too many screens are open. Close one first.', true, 4429],
      gone: ['This computer can\'t be shown', true, 4404],
      failed: ['This computer can\'t be shown', true, 1011],
    };
    for (const [name, [text, retry, code]] of Object.entries(texts)) {
      const id = `${computerId}-${name}`;
      await frame.evaluate(() => { window.viewer?.dispose(); });
      // The node closes a removed computer's running stream, and refuses the others when they ask.
      if (name !== 'removed') server.behaviour.set(id, { refuse: code });
      await mount(`-${name}`);
      if (name === 'removed') { await shown(frame); server.end(id, code); }
      await says(frame, 'says', text);
      const state = await look(frame);
      measured[name] = state;
      equal([state.bar, state.retry], [false, retry], `the ${name} panel`);
      await frame.evaluate(() => window.hostLanguage.change('zh-CN'));
      const zh = measured[name + 'Chinese'] = await look(frame);
      equal(zh.says, name === 'removed' ? '这台电脑已被移除' : name === 'full' ? '打开的屏幕过多，请先关闭一个。' : '无法显示这台电脑', name);
      equal(zh.retry, retry, 'retry availability');
      if (retry) equal(await frame.locator('.acv-again').innerText(), '重试', 'retry');
      await frame.evaluate(() => window.hostLanguage.change('en'));
      await shot(page, `CV-08-${name}`);
      if (!retry) continue;
      server.behaviour.delete(id);
      await press(frame, 'Try again');
      await shown(frame);
      const again = await look(frame);
      equal([again.bar, again.state, again.take, again.says], [true, 'View only', 'Take over', null], `${name}, tried again`);
      equal(server.open(id), ['view'], `${name}: streams`);
    }
  }, { expectedErrors: REFUSED });

  await runCase('CV-09', async ({ page, frame, computerId, mount, measured, server }) => {
    await mount();
    await shown(frame);
    const before = await rects(frame);
    await press(frame, 'Maximize');
    await says(frame, 'maximized', true);
    await press(frame, 'Take over');
    await says(frame, 'focus', 'picture');
    server.end(computerId, 1011);
    await says(frame, 'says', 'This computer can\'t be shown');
    const ended = await look(frame);
    measured.ended = ended;
    equal([ended.maximized, ended.bar], [false, false], 'the end');
    equal((await rects(frame)).viewer.width, before.viewer.width, 'the viewer is back in its place');
    await press(frame, 'Try again');
    await shown(frame);
    measured.again = await look(frame);
    equal([measured.again.state, measured.again.take, measured.again.maximized], ['View only', 'Take over', false], 'tried again');
    equal(server.open(computerId), ['view'], 'streams');
    await press(frame, 'Take over');
    await says(frame, 'focus', 'picture');
    await page.keyboard.type('ok');
    await until(() => server.typed(computerId) === 'ok', 'typing after Try again');
  }, { expectedErrors: REFUSED });

  await runCase('CV-10', async ({ frame, computerId, mount, measured, server }) => {
    const left = () => frame.evaluate(() => [document.getElementById('where').childElementCount, document.querySelectorAll('canvas').length]);
    await mount();
    await shown(frame);
    await press(frame, 'Maximize');
    await frame.evaluate(() => window.viewer.dispose());
    await until(() => server.open(computerId).length === 0, 'the stream to close');
    measured.shown = await left();
    equal(measured.shown, [0, 0], 'left of a shown viewer');
    server.behaviour.set(`${computerId}-held`, { hold: true });
    await mount('-held');
    await until(() => server.open(`${computerId}-held`).length === 1, 'the held stream');
    await frame.evaluate(() => window.viewer.dispose());
    await until(() => server.open(`${computerId}-held`).length === 0, 'the held stream to close');
    measured.connecting = await left();
    equal(measured.connecting, [0, 0], 'left while connecting');
    await frame.evaluate(id => { window.probe.mount(id); window.viewer.dispose(); window.viewer.giveBack(); }, `${computerId}-early`);
    await sleep(400);
    measured.early = [...await left(), server.all(`${computerId}-early`).length];
    equal(measured.early, [0, 0, 0], 'left, and streams opened, when disposed before the screen\'s code had loaded');
  }, { expectedErrors: REFUSED });

  await runCase('CV-11', async ({ page, frame, mount, measured }) => {
    await frame.evaluate(() => document.getElementById('dialog').showModal());
    await mount();
    await shown(frame);
    await press(frame, 'Maximize');
    await says(frame, 'maximized', true);
    measured.large = await rects(frame);
    equal([measured.large.frame.width, measured.large.frame.height], [DESKTOP.width, DESKTOP.height], 'the frame');
    await page.keyboard.press('Escape');
    await says(frame, 'maximized', false);
    equal(await frame.evaluate(() => document.getElementById('dialog').open), true, 'the dialog after the first Escape');
    await page.keyboard.press('Escape');
    await until(() => frame.evaluate(() => !document.getElementById('dialog').open), 'the dialog to close');
  }, { layout: 'dialog' });

  await runCase('CV-12', async ({ page, frame, mount, measured }) => {
    await mount();
    await shown(frame);
    await press(frame, 'Maximize');
    await says(frame, 'maximized', true);
    const large = await rects(frame);
    measured.large = large;
    equal([large.frame.x, large.frame.y, large.frame.width, large.frame.height, large.window.width, large.window.height],
      [0, 0, 900, 600, 900, 600], 'the frame and the application\'s page');
    await shot(page, 'CV-12-sandboxed-maximized');
    await page.keyboard.press('Escape');
    await says(frame, 'maximized', false);
  }, { address: '/framed' });

  await runCase('CV-13', async ({ page, frame, mount, measured }) => {
    await mount();
    await shown(frame);
    await fills(frame);
    measured.tall = await rects(frame);
    const { viewer, stage, window: size, pageHeight } = measured.tall;
    assert(viewer.width === size.width - 32, `the viewer is ${viewer.width} wide in ${size.width}`);
    assert(viewer.height <= size.height - 32 + 0.5 && pageHeight <= size.height, `the viewer is ${viewer.height} high, the page ${pageHeight}`);
    assert(stage.y + stage.height <= size.height, 'the picture is cut off');
    await shot(page, 'CV-13-window-height');
    await frame.evaluate(() => { const where = document.getElementById('where'); where.style.height = ''; where.style.margin = '0'; where.style.width = '390px'; });
    await fills(frame); // the picture follows its element when that changes
    measured.narrow = await rects(frame);
    assert(Math.abs(measured.narrow.stage.height - measured.narrow.stage.width * 9 / 16) < 1,
      `the picture is ${measured.narrow.stage.width}x${measured.narrow.stage.height}`);
  }, { context: { viewport: { width: 1900, height: 900 } }, layout: 'window' });

  await runCase('CV-14', async ({ page, frame, mount, measured }) => {
    const colours = () => frame.evaluate(() => {
      const style = selector => getComputedStyle(document.querySelector(selector));
      return { accent: style('.acv-take').color, frame: style('.acv-frame').borderTopColor, radius: style('.acv-frame').borderTopLeftRadius,
        takeBorder: style('.acv-take').borderTopWidth, takeMargin: style('.acv-take').marginTop,
        surround: getComputedStyle(document.querySelector('section.acv canvas').parentElement).backgroundColor,
        styles: document.querySelectorAll('style[data-autobyteus-computer-viewer]').length };
    });
    await mount();
    await shown(frame);
    await mount('-second');
    await until(() => frame.evaluate(() => document.querySelectorAll('section.acv canvas').length === 2), 'the second picture');
    measured.plain = await colours();
    equal(measured.plain, { accent: 'rgb(37, 99, 235)', frame: 'rgb(226, 232, 240)', radius: '10px', takeBorder: '0px',
      takeMargin: '0px', surround: 'rgba(0, 0, 0, 0)', styles: 1 }, 'the default look');
    await frame.evaluate(() => {
      document.getElementById('where').style.cssText += ';--computer-viewer-accent:rgb(200, 0, 100);--computer-viewer-radius:4px';
    });
    await frame.locator('.acv-take').first().click();
    await until(async () => (await colours()).frame === 'rgb(200, 0, 100)', 'the accent frame in control');
    measured.themed = await colours();
    equal([measured.themed.accent, measured.themed.radius], ['rgb(200, 0, 100)', '4px'], 'the application\'s look');
    await shot(page, 'CV-14-themed');
  }, { layout: 'awkward' });

  const PHONE = { viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true };

  await runCase('CV-15', async ({ page, frame, computerId, mount, measured, server }) => {
    await frame.evaluate(() => window.probe.offerHostViewer(true));
    const asked = () => frame.evaluate(() => window.hostViewer.asked);
    const over = () => frame.evaluate(() => window.hostViewer.over());
    await mount();
    await shown(frame);
    await press(frame, 'Take over');
    await says(frame, 'state', 'You have control');
    await until(() => server.open(computerId).length === 0, 'the page\'s stream to close');
    equal([await asked(), (await look(frame)).take], [['open control'], 'Give back'], 'Take over');
    await over();
    await shown(frame);
    await says(frame, 'state', 'View only');
    measured.afterViewer = await look(frame);
    equal([measured.afterViewer.take, server.open(computerId)], ['Take over', ['view']], 'after the user left the viewer');
    await press(frame, 'Maximize');
    await until(() => server.open(computerId).length === 0, 'the page\'s stream to close');
    equal([(await asked()).slice(1), (await look(frame)).maximized], [['open view'], false], 'Maximize');
    await frame.evaluate(() => window.viewer.giveBack()); // the user only watches: the viewer stays
    await sleep(200);
    equal([(await asked()).slice(1), server.open(computerId)], [['open view'], []], 'giveBack while watching');
    await over();
    await shown(frame);
    await press(frame, 'Take over');
    await says(frame, 'state', 'You have control');
    await frame.evaluate(() => window.viewer.giveBack());
    equal((await asked()).slice(2), ['open control', 'close'], 'giveBack with control');
    await over();
    await shown(frame);
    await says(frame, 'state', 'View only');
    measured.asked = await asked();
    equal(server.open(computerId), ['view'], 'streams');
    await shot(page, 'CV-15-phone-after');
  }, { context: PHONE });

  await runCase('CV-16', async ({ page, frame, computerId, mount, measured, server }) => {
    await frame.evaluate(() => window.probe.offerHostViewer(false));
    await mount();
    await shown(frame);
    measured.sizes = await frame.evaluate(() => ['.acv-bar', '.acv-take', '.acv-icon']
      .map(selector => document.querySelector(selector).getBoundingClientRect().height));
    equal(measured.sizes, [52, 40, 40], 'the bar and the buttons for a finger');
    await press(frame, 'Maximize');
    await says(frame, 'maximized', true);
    await fills(frame);
    measured.maximized = await rects(frame);
    await shot(page, 'CV-16-phone-maximized');
    await press(frame, 'Take over');
    await says(frame, 'focus', 'picture');
    equal(server.open(computerId), ['control'], 'streams');
    await press(frame, 'Restore');
    await says(frame, 'maximized', false);
    measured.state = await look(frame);
    equal([measured.state.state, await frame.evaluate(() => window.hostViewer.asked)], ['You have control', []], 'in the page');
  }, { context: PHONE, layout: 'window' });

  // CV-17: real RFB. A mode change can reopen the stream; changing words must not.
  for (const width of [1280, 320]) {
    await runCase('CV-17-' + width, async ({ page, frame, computerId, server, mount, measured }) => {
      await frame.evaluate(() => window.probe.languages());
      server.behaviour.set(computerId, { hold: true });
      await mount();
      await says(frame, 'says', '正在连接…');
      await until(() => server.open(computerId).length === 1, 'held stream');
      measured.connecting = await look(frame);
      const { label, state, take, maximize, tooltip } = measured.connecting;
      equal([label, state, take, maximize, tooltip], ['智能体的电脑', '仅查看', '接管', '最大化', '最大化'], 'Chinese controls');
      server.behaviour.delete(computerId);
      server.release(computerId);
      await shown(frame);
      await press(frame, '最大化');
      await says(frame, 'tooltip', '还原（Esc）');
      await press(frame, '接管');
      await says(frame, 'focus', 'picture');
      await page.keyboard.type('a');
      await until(() => server.typed(computerId) === 'a', 'typing before the switch');
      const streams = server.all(computerId);
      const control = streams.at(-1);
      for (const [tag, words] of [
        ['en', ['You have control', 'Give back', 'Restore']],
        ['zh-CN', ['你正在控制', '交还', '还原']],
      ]) {
        await frame.evaluate(tag => window.hostLanguage.change(tag), tag);
        const now = measured[tag] = await look(frame);
        equal([now.state, now.take, now.maximize, now.tooltip, now.maximized, now.focus],
          [...words, words[2], true, 'picture'], tag);
        await frame.locator('.acv-bar').evaluate(bar => {
          for (const el of [bar, ...bar.children]) {
            if (el.scrollWidth > el.clientWidth + 1 || el.getBoundingClientRect().right > innerWidth + 1)
              throw new Error('overflow ' + el.className);
          }
        });
        await shot(page, 'CV-17-' + width + '-' + tag);
      }
      await page.keyboard.type('b');
      await until(() => server.typed(computerId) === 'ab', 'typing after the switch');
      measured.typed = server.typed(computerId);
      measured.streamCounts = [streams.length, server.all(computerId).length];
      assert(control.open && control.mode === 'control' && server.all(computerId).at(-1) === control, 'same control socket');
      server.end(computerId, 1011);
      await says(frame, 'says', '无法显示这台电脑');
      await frame.evaluate(() => window.hostLanguage.change('en'));
      await says(frame, 'says', "This computer can't be shown");
      measured.afterEnd = await look(frame);
      await frame.evaluate(() => window.viewer.dispose());
      equal(await frame.evaluate(() => window.hostLanguage.size()), 0, 'unsubscribed');
    }, { layout: 'window', context: { viewport: { ...DESKTOP, width }, locale: 'en-US' }, expectedErrors: REFUSED });
  }

  await runCase('CV-18', async ({ frame, computerId, server, measured }) => {
    await frame.evaluate(id => {
      window.probe.languages();
      window.probe.mount(id, window.ownLanguage);
    }, computerId);
    await shown(frame);
    await says(frame, 'state', 'View only');
    measured.listeners = await frame.evaluate(() => {
      window.hostLanguage.change('zh-SG');
      return [window.hostLanguage.size(), window.ownLanguage.size()];
    });
    equal(measured.listeners, [0, 1], 'only the application preference');
    await says(frame, 'state', 'View only');
    await frame.evaluate(() => window.ownLanguage.change('zh-CN'));
    await says(frame, 'state', '仅查看');
    measured.override = await look(frame);
    await frame.evaluate(() => window.viewer.dispose());
    equal(await frame.evaluate(() => window.ownLanguage.size()), 0, 'disposed override');
    await until(() => !server.open(computerId).length, 'the override screen closed');
  });

  assert(computer.server.problems.length === 0, `the computers: ${computer.server.problems.join('; ')}`);
  const failed = Object.entries(evidence.cases).filter(([, one]) => one.status !== 'Pass').map(([id]) => id);
  assert(failed.length === 0, `${failed.length} of ${Object.keys(evidence.cases).length} cases failed: ${failed.join(', ')}`);
  evidence.result = 'Pass';
} catch (error) {
  evidence.error = error?.stack || String(error);
  process.stderr.write(`${error.message}\n`);
} finally {
  if (browser) await browser.close().catch(error => { evidence.error ??= error.message; evidence.result = 'Fail'; });
  await computer.server?.close();
  evidence.finishedAt = new Date().toISOString();
  await fs.writeFile(path.join(outputDir, 'result.json'), `${JSON.stringify(evidence, null, 2)}\n`);
  const passed = Object.values(evidence.cases).filter(one => one.status === 'Pass').length;
  process.stdout.write(`${evidence.result} (${browserName}, ${passed}/${Object.keys(evidence.cases).length} cases): ${path.join(outputDir, 'result.json')}\n`);
  if (evidence.result !== 'Pass') process.exitCode = 1;
}
