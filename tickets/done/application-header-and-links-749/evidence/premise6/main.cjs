// Implementation probe P6 (autobyteus-749, IR-001): after AutoByteus consumes the click's activation (A-14), does it come
// back? Native input path (webContents.sendInputEvent, as A-02), hidden window, no dock icon (A-12: never on the founder's
// screen or keyboard). Cases: a mouse click on a host button that opens (denied window.open), a key press doing the same,
// and a mouse click inside a sandboxed cross-origin frame followed by the host's consumption.
const { app, BrowserWindow } = require('electron');
const http = require('node:http');
if (process.platform === 'darwin') app.setActivationPolicy('accessory');
const FRAME = `<!doctype html><body style="margin:0;font:14px system-ui"><button id="fb" style="width:200px;height:60px">frame button</button></body>`;
const HOST = (frameUrl) => `<!doctype html><body style="margin:0;font:14px system-ui">
<button id="hb" style="position:absolute;left:10px;top:10px;width:200px;height:60px">host button</button>
<iframe id="A" sandbox="allow-scripts" src="${frameUrl}" style="position:absolute;left:10px;top:100px;width:400px;height:200px;border:0"></iframe>
<script>
window.log = [];
const t = () => performance.now().toFixed(1);
const mark = (what) => window.log.push(t() + ' ' + what + ' active=' + navigator.userActivation.isActive);
for (const type of ['pointerdown','mousedown','pointerup','mouseup','click','keydown','keyup']) window.addEventListener(type, () => mark(type), true);
window.consume = () => { mark('before-open'); window.open('about:blank'); mark('after-open'); for (const ms of [0,5,20,50,100,300,1000]) setTimeout(() => mark('+' + ms + 'ms'), ms); };
document.getElementById('hb').addEventListener('click', () => window.consume());
</script></body>`;
const serve = (body) => new Promise((resolve) => { const s = http.createServer((q, r) => { r.setHeader('content-type', 'text/html'); r.end(body()); }); s.listen(0, '127.0.0.1', () => resolve(s.address().port)); });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
app.whenReady().then(async () => {
  app.dock?.hide();
  const framePort = await serve(() => FRAME);
  const hostPort = await serve(() => HOST(`http://127.0.0.1:${framePort}/`));
  const win = new BrowserWindow({ show: false, width: 600, height: 400, webPreferences: { contextIsolation: true, sandbox: true } });
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  await win.loadURL(`http://127.0.0.1:${hostPort}/`);
  await sleep(1500);
  const wc = win.webContents;
  const take = async () => wc.executeJavaScript('window.log.splice(0)');
  const click = async (x, y) => {
    wc.sendInputEvent({ type: 'mouseMove', x, y });
    wc.sendInputEvent({ type: 'mouseDown', x, y, button: 'left', clickCount: 1 });
    wc.sendInputEvent({ type: 'mouseUp', x, y, button: 'left', clickCount: 1 });
  };
  const out = { electron: process.versions.electron, chrome: process.versions.chrome };
  await click(100, 40); await sleep(1300); out.mouseOnHost = await take();
  await sleep(5500);
  await wc.executeJavaScript("document.getElementById('hb').focus()");
  wc.sendInputEvent({ type: 'keyDown', keyCode: 'Enter' }); wc.sendInputEvent({ type: 'char', keyCode: 'Enter' }); wc.sendInputEvent({ type: 'keyUp', keyCode: 'Enter' });
  await sleep(1300); out.keyOnHost = await take();
  await sleep(5500);
  await click(100, 130); await sleep(150);
  await wc.executeJavaScript('window.consume()'); await sleep(1300); out.mouseInFrameThenHostConsumes = await take();
  console.log(JSON.stringify(out, null, 1));
  app.quit();
});
