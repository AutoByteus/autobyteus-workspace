// autobyteus-39 design probe (SR-001). Premise: with today's application sandbox (`allow-scripts allow-forms allow-modals`,
// CSP sandbox, `allow="clipboard-write"`), a click in the app page lets the HOST window record, while the app page itself
// cannot. Real Chrome, a fake microphone device, no product code. Playwright's evaluate/locators count as a user gesture, so
// input is raw mouse/keyboard only and the log is read once, at the end. Run: node <this file> <path to autobyteus-web>
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
const { chromium } = createRequire(path.join(path.resolve(process.argv[2]), 'package.json'))('playwright-core');

const HOST = `<!doctype html><body style="margin:0"><iframe id=f style="border:0" src="/app" sandbox="allow-scripts allow-forms allow-modals" allow="clipboard-write"></iframe>
<script>window.log=[];addEventListener('message',async e=>{
  const r={kind:e.data.kind,origin:e.origin,fromFrame:e.source===f.contentWindow,active:navigator.userActivation.isActive};
  if(e.data.kind==='start'){ try{ const s=await navigator.mediaDevices.getUserMedia({audio:true}); const c=new AudioContext();
    if(c.state!=='running') await Promise.race([c.resume(),new Promise(k=>setTimeout(k,1000))]);
    r.tracks=s.getTracks().map(t=>t.readyState); r.audio=c.state; s.getTracks().forEach(t=>t.stop()); await c.close(); }catch(x){ r.error=x.name } }
  if(e.data.kind==='own-mic') r.result=e.data.result;
  log.push(r)})</script>`;
const APP = `<!doctype html><body style="margin:0"><button id=b style="width:100px;height:60px">mic</button><script>
  b.onclick=()=>parent.postMessage({kind:'start'},'*');
  setTimeout(()=>parent.postMessage({kind:'no-click'},'*'),500); setTimeout(()=>parent.postMessage({kind:'late'},'*'),9000);
  (async()=>{let result;try{await navigator.mediaDevices.getUserMedia({audio:true});result='granted'}catch(x){result=x?.name??String(x)}parent.postMessage({kind:'own-mic',result},'*')})()</script>`;
const server = http.createServer((q, r) => { const app = q.url === '/app';
  r.writeHead(200, { 'content-type': 'text/html', ...(app ? { 'content-security-policy': 'sandbox allow-scripts allow-forms allow-modals' } : {}) }); r.end(app ? APP : HOST); });
await new Promise((k) => server.listen(0, '127.0.0.1', k));
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
try {
  for (const how of ['click', 'keyboard']) {
    const page = await browser.newPage(); await page.goto(`http://127.0.0.1:${server.address().port}/`);
    await new Promise((k) => setTimeout(k, 1500));
    if (how === 'click') await page.mouse.click(50, 30);
    else { await page.keyboard.press('Tab'); await page.keyboard.press('Enter'); }
    await new Promise((k) => setTimeout(k, 9000));
    console.log(how, JSON.stringify(await page.evaluate(() => log))); await page.close();
  }
  console.log('chrome', browser.version());
} finally { await browser.close(); server.close(); }
