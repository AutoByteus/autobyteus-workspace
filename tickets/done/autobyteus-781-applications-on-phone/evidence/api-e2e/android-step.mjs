// Temporary (autobyteus-781 API/E2E, API-11): one step on my own emulator per call. Taps are real touch input
// (`adb shell input tap` on the bounds `uiautomator dump` gives the WebView's accessibility node), so the page and the
// phone see a real user activation; state is read over raw CDP to the app's WebView (DevTools socket forwarded to
// 127.0.0.1:<cdp port>), inside the application's frame through an isolated world. Usage:
//   node android-step.mjs <serial> <cdp port> tap "<accessible text>" [nth]   | state | frame "<expression>" | ui "<text>"
import { execFileSync } from 'node:child_process';
const adbPath = `${process.env.HOME}/Library/Android/sdk/platform-tools/adb`;
const [serial, cdpPort, action, ...rest] = process.argv.slice(2);
const adb = (...args) => execFileSync(adbPath, ['-s', serial, ...args], { encoding: 'utf8' });
const out = value => console.log(JSON.stringify(value));
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const hide = text => String(text).replace(/pp\.device_[0-9a-f]+\.[A-Za-z0-9_-]+/g, 'pp.…').replace(/pairing=[^&\s"']+/g, 'pairing=…').replace(/mra_[A-Za-z0-9_-]+/g, 'mra_…');

/** The accessibility nodes on screen with text or content-desc matching `text` (exact, then prefix), and their centres. */
const nodesFor = (text) => {
  adb('shell', 'uiautomator', 'dump', '/sdcard/api781-ui.xml');
  const xml = adb('shell', 'cat', '/sdcard/api781-ui.xml');
  const nodes = [...xml.matchAll(/<node [^>]*>/g)].map(([tag]) => {
    const attr = name => new RegExp(`${name}="([^"]*)"`).exec(tag)?.[1] ?? '';
    const [x1, y1, x2, y2] = (attr('bounds').match(/\d+/g) ?? []).map(Number);
    return { text: attr('text'), desc: attr('content-desc'), cls: attr('class'), x: Math.round((x1 + x2) / 2), y: Math.round((y1 + y2) / 2), w: x2 - x1, h: y2 - y1 };
  }).filter(node => node.w > 0 && node.h > 0);
  const label = node => node.text || node.desc;
  const exact = nodes.filter(node => label(node) === text);
  return exact.length ? exact : nodes.filter(node => label(node).startsWith(text));
};

const cdp = async () => {
  const target = (await (await fetch(`http://127.0.0.1:${cdpPort}/json`)).json()).find(entry => entry.type === 'page' && /\/mobile/.test(entry.url));
  const socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
  let id = 0; const pending = new Map();
  socket.onmessage = (event) => { const message = JSON.parse(event.data); pending.get(message.id)?.(message); pending.delete(message.id); };
  const send = (method, params = {}) => new Promise((resolve) => { id += 1; pending.set(id, resolve); socket.send(JSON.stringify({ id, method, params })); });
  return { send, close: () => socket.close() };
};
const evaluate = async (session, expression, contextId) => {
  const answer = await session.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true, ...(contextId ? { contextId } : {}) });
  if (answer.result?.exceptionDetails) throw new Error(JSON.stringify(answer.result.exceptionDetails).slice(0, 300));
  return answer.result?.result?.value;
};

if (action === 'tap') {
  const found = nodesFor(rest[0]);
  const node = found[Number(rest[1] ?? 0)];
  if (!node) { out({ tapped: false, text: rest[0], seen: found.length }); process.exit(1); }
  adb('shell', 'input', 'tap', String(node.x), String(node.y));
  out({ tapped: rest[0], at: Date.now(), x: node.x, y: node.y });
} else if (action === 'ui') {
  out(nodesFor(rest[0]).map(node => ({ text: hide(node.text || node.desc), cls: node.cls, x: node.x, y: node.y })));
} else if (action === 'state') {
  const session = await cdp();
  try {
    out(hide(JSON.stringify(await evaluate(session, `({ path: location.pathname + location.search, screen: document.querySelector('[data-testid="mobile-application-screen"]')?.getAttribute('data-state') ?? null,
      title: document.querySelector('[data-testid="mobile-application-title"]')?.textContent ?? null, text: document.body.innerText.replace(/\\s+/g, ' ').slice(0, 300),
      frames: [...document.querySelectorAll('iframe')].map(f => f.src.replace(/^https?:\\/\\/[^/]+/, '')), activation: navigator.userActivation?.isActive ?? null })`))));
  } finally { session.close(); }
} else if (action === 'frame') {
  // An expression inside the application's frame (the iframe under /application-pages/), in an isolated world.
  const session = await cdp();
  try {
    const tree = (await session.send('Page.getFrameTree')).result.frameTree;
    const all = []; const walk = node => { all.push(node.frame); (node.childFrames ?? []).forEach(walk); }; walk(tree);
    const frame = all.find(entry => /\/application-pages\//.test(entry.url) && /\/assets\//.test(entry.url));
    if (!frame) { out({ frame: null, frames: all.map(entry => hide(entry.url)) }); process.exit(1); }
    const world = (await session.send('Page.createIsolatedWorld', { frameId: frame.id, worldName: 'api781' })).result.executionContextId;
    out(JSON.parse(hide(JSON.stringify(await evaluate(session, rest.join(' '), world)))));
  } finally { session.close(); }
}
