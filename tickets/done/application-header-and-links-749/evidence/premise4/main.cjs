// Premise probe P4 (autobyteus-749, ARCH-REV-002 AR-001/AR-003): host-side proof of a click in the app frame, driven only
// by CDP input (the browser's real input routing). Hidden window: nothing appears on the user's screen.
const { app, BrowserWindow } = require('electron');
const http = require('node:http');
app.commandLine.appendSwitch('remote-debugging-port', '9345');
const APP_PAGE = (name) => `<!doctype html><body style="font:14px system-ui;margin:0;height:300px"><b>${name}</b>
<p><a id="l1" href="https://example.com/1" target="_blank">l1</a> <a id="l2" href="https://example.com/2" target="_blank">l2</a> <input id="inp"></p>
<script>
const post = (url, why) => parent.postMessage({ kind: 'L', url, why }, '*');
document.addEventListener('click', (e) => { const a = e.target.closest('a'); if (a) { e.preventDefault(); post(a.href, 'click'); } });
window.addEventListener('message', (e) => { if (e.data === 'timer') post('https://example.com/t', 'timer'); if (e.data === 'selffocus') { window.focus(); post('https://example.com/sf', 'selffocus'); } });
</script></body>`;
const HOST_PAGE = (a) => `<!doctype html><body style="margin:0;font:14px system-ui">
<div style="height:40px"><button id="hostbtn">host button</button> <span id="nofocus" onmousedown="event.preventDefault()">no-focus control</span></div>
<div style="position:relative"><iframe id="A" sandbox="allow-scripts allow-forms allow-modals" src="${a}" style="width:600px;height:300px;border:0"></iframe>
<div id="toast" style="position:absolute;left:400px;top:200px;width:150px;height:40px;background:#333;color:#fff">toast over frame</div></div>
<script>
const frame = document.getElementById('A');
const s = { pointerOverFrame: false, lastHostPointerDown: 0, consumedTest: null };
frame.addEventListener('pointerenter', () => { s.pointerOverFrame = true; });
frame.addEventListener('pointerleave', () => { s.pointerOverFrame = false; });
window.addEventListener('pointerdown', () => { s.lastHostPointerDown = performance.now(); }, true);
window.decisions = [];
window.addEventListener('message', (e) => {
  if (!e.data || e.data.kind !== 'L' || e.source !== frame.contentWindow) return;
  const d = { why: e.data.why, pointerOverFrame: s.pointerOverFrame, focused: document.activeElement === frame, active: navigator.userActivation.isActive, msSinceHostPointerDown: Math.round(performance.now() - s.lastHostPointerDown) };
  d.accepted = d.pointerOverFrame && d.focused && d.active && d.msSinceHostPointerDown > 1000;
  if (d.accepted) { window.open('about:blank'); d.activeAfterConsume = navigator.userActivation.isActive; }
  window.decisions.push(d);
});
</script></body>`;
const serve = (b) => new Promise((r) => { const sv = http.createServer((q, res) => { res.setHeader('content-type','text/html'); res.end(typeof b==='function'?b():b); }); sv.listen(0,'127.0.0.1',()=>r(sv.address().port)); });
app.whenReady().then(async () => {
  const pa = await serve(APP_PAGE('A'));
  const hp = await serve(() => HOST_PAGE(`http://127.0.0.1:${pa}/`));
  const win = new BrowserWindow({ show: false, width: 900, height: 450, webPreferences: { contextIsolation: true, sandbox: true } });
  win.webContents.setWindowOpenHandler(() => { console.log('HANDLER deny'); return { action: 'deny' }; });
  await win.loadURL(`http://127.0.0.1:${hp}/`);
  console.log('READY', 'frameIsOOPIF?', win.webContents.mainFrame.frames.map((f) => ({ origin: f.origin, pid: f.osProcessId, mainPid: win.webContents.mainFrame.osProcessId })));
  console.log('FRAMES', JSON.stringify(win.webContents.mainFrame.frames.map((f) => ({ pid: f.osProcessId, mainPid: win.webContents.mainFrame.osProcessId }))));
});
