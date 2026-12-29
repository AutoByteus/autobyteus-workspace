import http from 'node:http'; import fs from 'node:fs';
const page = `<!doctype html><meta name=viewport content="width=device-width"><style>*{margin:0}body{font:16px system-ui}p{padding:8px}img{max-width:100%;height:auto;display:block}#s{height:40px}</style><p id=s>WAIT</p><div id=f style="height:calc(100vh - 60px);overflow-y:auto;overscroll-behavior:contain"><div id=c></div></div><script>
const q=new URLSearchParams(location.search),mode=q.get('mode'),f=document.getElementById('f'),c=document.getElementById('c'),s=document.getElementById('s');
const wait=(ms)=>new Promise(r=>setTimeout(r,ms));
(async()=>{const cv=document.createElement('canvas');cv.width=900;cv.height=600;cv.getContext('2d').fillRect(0,0,900,600);const url=URL.createObjectURL(await new Promise(r=>cv.toBlob(r)));const held=new Image();await new Promise(r=>{held.onload=r;held.src=url});
c.innerHTML='<p>head</p><p><img alt=One></p><p><img alt=Two></p><p><img alt=Three></p>'+Array.from({length:120},(_,i)=>'<p>line '+i+'</p>').join('');
f.scrollTop=f.scrollHeight;await wait(400);const near=()=>f.scrollHeight-f.scrollTop-f.clientHeight<=40;
const line=[...c.querySelectorAll('p')].find(p=>p.getBoundingClientRect().top>=300);
const keep=(img,change)=>{if(!near()&&img.getBoundingClientRect().top>=f.getBoundingClientRect().top)return change();const b=c.getBoundingClientRect().bottom;change();const m=c.getBoundingClientRect().bottom-b;if(Math.abs(m)>=1)f.scrollTop+=m};
let finger=false;const waiting=[];let timer=null;const place=(img,change)=>{if(!near()&&img.getBoundingClientRect().top>=f.getBoundingClientRect().top)return change();if(near()&&!finger)return keep(img,change);waiting.push([img,change]);if(!timer)rest()};
const rest=()=>{let top=f.scrollTop,same=0;timer=setInterval(()=>{same=!finger&&f.scrollTop===top?same+1:0;top=f.scrollTop;if(same<3)return;clearInterval(timer);timer=null;for(const [i,ch] of waiting.splice(0))keep(i,ch)},50)};
f.addEventListener('touchstart',()=>{finger=true},{passive:true});for(const e of ['touchend','touchcancel'])f.addEventListener(e,()=>{finger=false;puts.push({at:0,what:e})},{passive:true});
const frames=[],puts=[],t0=()=>Math.round(performance.now());let touching=false;
f.addEventListener('touchend',()=>{puts.push({at:t0(),what:'touchend'})},{passive:true});
f.addEventListener('touchstart',async()=>{if(touching)return;touching=true;const imgs=[...c.querySelectorAll('img')];const times=q.get('gesture')==='drag'?[600,500,500]:[450,250,250];
 for(let i=0;i<3;i++){await wait(times[i]);if(mode==='control')continue;const ch=()=>{imgs[i].src=url};const top0=line.getBoundingClientRect().top;if(mode==='wait'){place(imgs[i],()=>{ch();puts.push({at:t0(),what:'picture'})});continue}if(mode==='keep')keep(imgs[i],ch);else ch();puts.push({at:t0(),what:'picture'})}},{passive:true});
let still=0,last=null,begun=false;(function step(){const y=Math.round(line.getBoundingClientRect().top);frames.push([t0(),y]);if(last!==null&&y!==last)begun=true;still=y===last?still+1:0;last=y;
 if(begun&&still>200){fetch('/result',{method:'POST',body:JSON.stringify({q:location.search,puts,frames})}).then(()=>{s.textContent='DONE'})}else requestAnimationFrame(step)})();s.textContent='READY'})()</script>`;
http.createServer(async (q, r) => { if (q.method === 'POST') { let b = ''; for await (const x of q) b += x; fs.appendFileSync('results.jsonl', b + '\n'); r.end('ok'); return; } r.setHeader('content-type', 'text/html'); r.end(page); }).listen(47102, '127.0.0.1');
