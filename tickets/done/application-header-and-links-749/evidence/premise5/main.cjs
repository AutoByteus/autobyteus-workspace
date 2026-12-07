// Premise probe P5 (autobyteus-749, ARCH-REV-002 AR-001): (a) does the permissions policy
// "focus-without-user-activation 'none'" stop a sandboxed app frame from focusing itself; (b) does the host's
// window.open (denied by the main process) consume the click's activation in the host and in the frame. Hidden window.
const { app, BrowserWindow } = require('electron');
const http = require('node:http');
app.commandLine.appendSwitch('remote-debugging-port', '9347');
const APP_PAGE = `<!doctype html><body style="font:14px system-ui;margin:0;height:300px"><p><a id="l1" href="https://example.com/1">l1</a> <input id="inp"></p>
<script>
window.addEventListener('message', (e) => {
  if (e.data === 'selffocus') { window.focus(); document.getElementById('inp').focus(); parent.postMessage({ kind: 'R', what: 'selffocus', frameActive: navigator.userActivation.isActive }, '*'); }
  if (e.data === 'report') parent.postMessage({ kind: 'R', what: 'report', frameActive: navigator.userActivation.isActive, frameHasFocus: document.hasFocus() }, '*');
});
</script></body>`;
const HOST_PAGE = (a, policy) => `<!doctype html><body style="margin:0;font:14px system-ui">
<button id="hostbtn">host button</button>
<iframe id="A" sandbox="allow-scripts allow-forms allow-modals" ${policy ? `allow="focus-without-user-activation 'none'"` : ''} src="${a}" style="width:600px;height:300px;border:0"></iframe>
<script>
window.reports = [];
window.addEventListener('message', (e) => { if (e.data && e.data.kind === 'R') window.reports.push({ ...e.data, hostActive: navigator.userActivation.isActive, frameFocusedInHost: document.activeElement === document.getElementById('A') }); });
window.consume = () => { const before = navigator.userActivation.isActive; const w = window.open('about:blank'); return { before, after: navigator.userActivation.isActive, returned: w === null ? 'null' : 'window' }; };
</script></body>`;
const serve = (b) => new Promise((r) => { const sv = http.createServer((q, res) => { res.setHeader('content-type','text/html'); res.end(typeof b==='function'?b():b); }); sv.listen(0,'127.0.0.1',()=>r(sv.address().port)); });
app.whenReady().then(async () => {
  const pa = await serve(APP_PAGE);
  const withPolicy = await serve(() => HOST_PAGE(`http://127.0.0.1:${pa}/`, true));
  const without = await serve(() => HOST_PAGE(`http://127.0.0.1:${pa}/`, false));
  for (const [name, port] of [['policy', withPolicy], ['nopolicy', without]]) {
    const win = new BrowserWindow({ show: false, width: 900, height: 450, title: name, webPreferences: { contextIsolation: true, sandbox: true } });
    win.webContents.setWindowOpenHandler(() => { console.log('HANDLER deny ' + name); return { action: 'deny' }; });
    await win.loadURL(`http://127.0.0.1:${port}/#${name}`);
  }
  console.log('READY');
});
