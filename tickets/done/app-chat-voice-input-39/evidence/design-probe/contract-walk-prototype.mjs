// autobyteus-39 contract walk (DESIGN.md rule 13): the two voice messages walked through the main flows and refusals in
// real Chrome: production's sandbox and CSP, real getUserMedia on a fake device, raw mouse input. The transcriber is a
// stub that answers with the recorded byte count, so a non-empty text proves audio was captured by the host window.
// Not product code. Run: node <this file> <path to autobyteus-web>
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
const { chromium } = createRequire(path.join(path.resolve(process.argv[2]), 'package.json'))('playwright-core');

const HOST = `<!doctype html><body style="margin:0"><iframe id=f style="border:0;width:600px;height:200px" src="/app" sandbox="allow-scripts allow-forms allow-modals" allow="clipboard-write"></iframe>
<script>
let own=null, shown=true, busyElsewhere=false, watching=false;
const post=update=>f.contentWindow.postMessage({event:'host',update},'*');
const status=()=>watching&&post({kind:'status',available:true,busy:busyElsewhere||own!==null});
const end=(d,text)=>{ if(own!==d) return; own=null; d.stream?.getTracks().forEach(t=>t.stop()); post({kind:'ended',dictationId:d.id,text}); status(); };
window.leave=()=>{ shown=false; if(own) end(own,null); }; window.enter=()=>{shown=true};
addEventListener('message',async e=>{ if(e.source!==f.contentWindow||e.origin!=='null') return; const q=e.data.request;
  if(q.kind==='watch'){ watching=true; return status(); }
  if(q.kind==='start'){
    if(own||!shown||!navigator.userActivation.isActive) return post({kind:'ended',dictationId:q.dictationId,text:null});
    const d=own={id:q.dictationId,chunks:[]}; status(); post({kind:'phase',dictationId:d.id,phase:'starting'});
    d.stream=await navigator.mediaDevices.getUserMedia({audio:true}); if(own!==d) return d.stream.getTracks().forEach(t=>t.stop());
    d.rec=new MediaRecorder(d.stream); d.rec.ondataavailable=x=>d.chunks.push(x.data); d.rec.start(); return post({kind:'phase',dictationId:d.id,phase:'recording'}); }
  if(!own||own.id!==q.dictationId) return;
  if(q.kind==='cancel') return end(own,null);
  if(q.kind==='stop'){ const d=own; post({kind:'phase',dictationId:d.id,phase:'transcribing'}); d.rec.onstop=async()=>{ const size=new Blob(d.chunks).size;
    await new Promise(k=>setTimeout(k,400)); end(d,size>0?'words from audio':null); }; d.rec.stop(); }
});</script>`;
const APP = `<!doctype html><body style="margin:0"><button id=b style="width:100px;height:60px">mic</button><button id=c style="width:100px;height:60px">other chat</button><textarea id=t></textarea><script>
let own=null,n=0; window.seen=[]; const drafts={A:'typed',B:''}; let chat='A';
const send=request=>parent.postMessage({request},'*'); const note=x=>seen.push(x);
b.onclick=()=>{ if(!own){ own={id:'d'+(++n),phase:'starting'}; send({kind:'start',dictationId:own.id}); } else if(own.phase==='recording') send({kind:'stop',dictationId:own.id}); };
c.onclick=()=>{ if(own){ send({kind:'cancel',dictationId:own.id}); own=null; } chat='B'; };
addEventListener('message',e=>{ if(e.source!==parent) return; const u=e.data.update;
  if(u.kind==='status') return note('status '+u.available+' busy='+u.busy);
  if(!own||own.id!==u.dictationId) return note('dropped '+u.kind+' '+u.dictationId);
  if(u.kind==='phase'){ own.phase=u.phase; return note(u.phase); }
  own=null; if(u.text) drafts[chat]=(drafts[chat]+' '+u.text).trim(); note('ended '+u.text); });
send({kind:'watch'}); window.auto=()=>{ own={id:'auto'}; send({kind:'start',dictationId:'auto'}); }; setTimeout(auto,300);
addEventListener('keydown',e=>{ if(e.key==='r') parent.postMessage({request:{kind:'none'},report:1},'*') });
window.state=()=>({seen,drafts,own:own&&own.id});</script>`;
const server = http.createServer((q, r) => { const app = q.url === '/app';
  r.writeHead(200, { 'content-type': 'text/html', ...(app ? { 'content-security-policy': 'sandbox allow-scripts allow-forms allow-modals' } : {}) }); r.end(app ? APP : HOST); });
await new Promise((k) => server.listen(0, '127.0.0.1', k));
const wait = (ms) => new Promise((k) => setTimeout(k, ms));
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
const walk = async (name, steps) => { const page = await browser.newPage(); await page.goto(`http://127.0.0.1:${server.address().port}/`);
  await wait(1000); const mic = () => page.mouse.click(50, 30), other = () => page.mouse.click(150, 30); await steps({ page, mic, other });
  console.log(name, JSON.stringify(await page.frames()[1].evaluate(() => state()))); await page.close(); };
try {
  await walk('dictate-into-draft', async ({ mic }) => { await mic(); await wait(1200); await mic(); await wait(1000); });
  await walk('change-chat-while-recording', async ({ mic, other }) => { await mic(); await wait(1200); await other(); await wait(800); });
  await walk('change-chat-while-transcribing', async ({ mic, other }) => { await mic(); await wait(1200); await mic(); await wait(100); await other(); await wait(900); });
  await walk('leave-app-while-recording', async ({ page, mic }) => { await mic(); await wait(1200); await page.evaluate(() => leave()); await wait(500); });
  console.log('chrome', browser.version());
} finally { await browser.close(); server.close(); }
