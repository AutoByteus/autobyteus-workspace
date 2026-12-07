// Premise probe P1 (autobyteus-749): what Electron's window-open handler sees for popups from a sandboxed iframe.
const { app, BrowserWindow } = require('electron');
const http = require('node:http');
app.commandLine.appendSwitch('remote-debugging-port', process.env.PROBE_CDP_PORT || '9339');
const APP_PAGE = `<!doctype html><body style="font:14px system-ui">
<a id="blank" href="https://example.com/blank" target="_blank" rel="noopener noreferrer">blank</a>
<a id="plain" href="https://example.com/plain">plain</a>
<a id="http" href="http://example.com/http" target="_blank">http</a>
<a id="js" href="javascript:alert(1)" target="_blank">js</a>
<a id="file" href="file:///etc/hosts" target="_blank">file</a>
<a id="data" href="data:text/html,hi" target="_blank">data</a>
<button id="btn" onclick="window.open('https://example.com/button')">button</button>
<script>
setTimeout(() => { const w = window.open('https://example.com/timer'); console.log('timer-open-returned', w === null ? 'null' : 'window'); }, 1500);
window.addEventListener('message', (e) => { if (e.data === 'open-now') { const w = window.open('https://example.com/message'); console.log('message-open', w === null ? 'null' : 'window'); } });
</script></body>`;
const HOST_PAGE = (appUrl) => `<!doctype html><body style="margin:0">
<iframe id="f" sandbox="allow-scripts allow-forms allow-modals allow-popups allow-popups-to-escape-sandbox" src="${appUrl}" style="width:800px;height:400px"></iframe>
<script>window.hostActivation = () => navigator.userActivation.isActive;</script></body>`;
const serve = (body) => new Promise((resolve) => { const s = http.createServer((q, r) => { r.setHeader('content-type', 'text/html'); r.end(typeof body === 'function' ? body() : body); }); s.listen(0, '127.0.0.1', () => resolve(s.address().port)); });
app.whenReady().then(async () => {
  const appPort = await serve(APP_PAGE);
  const hostPort = await serve(() => HOST_PAGE(`http://127.0.0.1:${appPort}/`));
  const win = new BrowserWindow({ width: 1000, height: 600, webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false } });
  win.webContents.setWindowOpenHandler((details) => {
    const frame = details.frame;
    console.log('HANDLER', JSON.stringify({ keys: Object.keys(details), url: details.url, disposition: details.disposition, frameName: details.frameName, features: details.features,
      referrer: details.referrer, frameUrl: frame?.url, frameOrigin: frame?.origin, frameIsTop: frame ? frame === win.webContents.mainFrame : null, frameParentIsTop: frame?.parent ? frame.parent === win.webContents.mainFrame : null }));
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e) => { console.log('WILL_NAVIGATE', e.url); e.preventDefault(); });
  win.webContents.on('will-frame-navigate', (e) => { console.log('WILL_FRAME_NAVIGATE', JSON.stringify({ url: e.url, isMainFrame: e.isMainFrame, frameOrigin: e.frame?.origin, initiatorOrigin: e.initiator?.origin })); });
  win.webContents.on('console-message', (e) => console.log('CONSOLE', e.message ?? e));
  await win.loadURL(`http://127.0.0.1:${hostPort}/`);
  console.log('READY', hostPort, appPort);
});
