// Premise probe P2 (autobyteus-749): HTML full screen in an Electron 42 window, and Esc with focus inside a sandboxed iframe.
const { app, BrowserWindow } = require('electron');
const http = require('node:http');
app.commandLine.appendSwitch('remote-debugging-port', '9341');
const APP_PAGE = `<!doctype html><body><input id="inp" style="width:300px"><script>window.escSeen=0;document.addEventListener('keydown',e=>{if(e.key==='Escape'){window.escSeen++;console.log('APP-GOT-ESC')}});</script></body>`;
const HOST_PAGE = (u) => `<!doctype html><body style="margin:0"><button id="fs" onclick="document.documentElement.requestFullscreen().then(()=>console.log('FS-RESOLVED')).catch(e=>console.log('FS-REJECTED '+e.message))">fs</button>
<iframe id="f" sandbox="allow-scripts allow-forms allow-modals" src="${u}" style="width:600px;height:300px"></iframe>
<script>document.addEventListener('fullscreenchange',()=>console.log('FULLSCREENCHANGE '+(!!document.fullscreenElement)));document.addEventListener('keydown',e=>{if(e.key==='Escape')console.log('HOST-GOT-ESC')});</script></body>`;
const serve = (b) => new Promise((r) => { const s = http.createServer((q, res) => { res.setHeader('content-type','text/html'); res.end(typeof b==='function'?b():b); }); s.listen(0,'127.0.0.1',()=>r(s.address().port)); });
app.whenReady().then(async () => {
  const ap = await serve(APP_PAGE); const hp = await serve(() => HOST_PAGE(`http://127.0.0.1:${ap}/`));
  const win = new BrowserWindow({ width: 900, height: 500, webPreferences: { contextIsolation: true, sandbox: true } });
  win.on('enter-html-full-screen', () => { console.log('WIN enter-html-full-screen isFullScreen=' + win.isFullScreen()); setTimeout(() => { console.log('MAIN sendInputEvent Escape'); win.webContents.sendInputEvent({ type: 'keyDown', keyCode: 'Escape' }); win.webContents.sendInputEvent({ type: 'keyUp', keyCode: 'Escape' }); }, 2500); });
  win.on('leave-html-full-screen', () => console.log('WIN leave-html-full-screen isFullScreen=' + win.isFullScreen()));
  win.on('enter-full-screen', () => console.log('WIN enter-full-screen'));
  win.on('leave-full-screen', () => console.log('WIN leave-full-screen'));
  win.webContents.on('console-message', (e) => { const m = e.message ?? ''; if (/FS-|FULLSCREENCHANGE|GOT-ESC/.test(m)) console.log('CONSOLE', m); });
  let htmlFull = false;
  win.on('enter-html-full-screen', () => { htmlFull = true; });
  win.on('leave-html-full-screen', () => { htmlFull = false; });
  win.webContents.on('before-input-event', (event, input) => {
    if (htmlFull && input.type === 'keyDown' && input.key === 'Escape') {
      event.preventDefault();
      console.log('MAIN Esc caught; leaving HTML full screen');
      win.setFullScreen(false);
    }
  });
  global.reportState = () => console.log('STATE isFullScreen=' + win.isFullScreen() + ' isSimple=' + win.isSimpleFullScreen?.());
  await win.loadURL(`http://127.0.0.1:${hp}/`);
  setInterval(() => global.reportState(), 1500);
  console.log('READY');
});
