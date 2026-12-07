// Premise probe P3 (autobyteus-749, ARCH-REV-001 AR-001/AR-002): does "the app's iframe is the focused element" tie a
// request to a click in that app, and does moving focus out after an accepted open make the next open need a new click?
const { app, BrowserWindow } = require('electron');
const http = require('node:http');
app.commandLine.appendSwitch('remote-debugging-port', '9343');
const APP_PAGE = (name) => `<!doctype html><body style="font:14px system-ui"><b>${name}</b>
<a id="l1" href="https://example.com/1" target="_blank">l1</a> <a id="l2" href="https://example.com/2" target="_blank">l2</a> <input id="inp">
<script>
const post = (url, why) => parent.postMessage({ kind: 'L', name: ${JSON.stringify(name)}, url, why }, '*');
document.addEventListener('click', (e) => { const a = e.target.closest('a'); if (a) { e.preventDefault(); post(a.href, 'click'); } });
window.addEventListener('message', (e) => {
  if (e.data === 'timer') post('https://example.com/timer', 'timer');
  if (e.data === 'selffocus-timer') { window.focus(); post('https://example.com/selffocus', 'selffocus'); }
});
</script></body>`;
const HOST_PAGE = (a, b) => `<!doctype html><body style="margin:0;font:14px system-ui">
<button id="hostbtn">host button</button> <span id="hostspan" onmousedown="event.preventDefault()" style="padding:4px;border:1px solid #999">host no-focus control</span>
<iframe id="A" sandbox="allow-scripts allow-forms allow-modals" src="${a}" style="width:500px;height:120px"></iframe>
<iframe id="B" sandbox="allow-scripts allow-forms allow-modals" src="${b}" style="width:500px;height:120px;visibility:hidden" inert></iframe>
<script>
window.decisions = [];
window.addEventListener('message', (e) => {
  if (!e.data || e.data.kind !== 'L') return;
  const frame = [...document.querySelectorAll('iframe')].find((f) => f.contentWindow === e.source);
  const focused = document.activeElement === frame;
  const active = navigator.userActivation.isActive;
  const accepted = focused && active;
  window.decisions.push({ from: frame && frame.id, why: e.data.why, focused, active, activeElement: document.activeElement && (document.activeElement.id || document.activeElement.tagName), accepted });
  if (accepted) document.activeElement.blur();
});
</script></body>`;
const serve = (b) => new Promise((r) => { const s = http.createServer((q, res) => { res.setHeader('content-type','text/html'); res.end(typeof b==='function'?b():b); }); s.listen(0,'127.0.0.1',()=>r(s.address().port)); });
app.whenReady().then(async () => {
  const pa = await serve(APP_PAGE('A')); const pb = await serve(APP_PAGE('B'));
  const hp = await serve(() => HOST_PAGE(`http://127.0.0.1:${pa}/`, `http://127.0.0.1:${pb}/`));
  const win = new BrowserWindow({ width: 1100, height: 400, webPreferences: { contextIsolation: true, sandbox: true } });
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('input-event', (_e, input) => {
    if (input.type === 'mouseDown' || input.type === 'keyDown' || input.type === 'rawKeyDown') console.log('INPUT', JSON.stringify({ type: input.type, x: input.x, y: input.y, key: input.key, t: Date.now() }));
  });
  global.sendClick = (x, y) => { win.webContents.sendInputEvent({ type: 'mouseDown', x, y, button: 'left', clickCount: 1 }); win.webContents.sendInputEvent({ type: 'mouseUp', x, y, button: 'left', clickCount: 1 }); };
  setTimeout(() => { console.log('MAIN sendInputEvent click at 265,18 (frame A link l1)'); global.sendClick(265, 18); }, 9000);
  await win.loadURL(`http://127.0.0.1:${hp}/`);
  console.log('READY');
});
