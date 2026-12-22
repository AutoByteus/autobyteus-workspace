import http from 'node:http';import {createRequire} from 'node:module';import path from 'node:path';
const {chromium}=createRequire(path.join(process.argv[2],'package.json'))('playwright-core');
const HOST=`<body style="margin:0"><iframe src="/app" sandbox="allow-scripts allow-forms allow-modals" style="position:absolute;left:0;top:0;width:600px;height:300px;border:0"></iframe><aside style="position:absolute;right:0;top:0;width:300px;height:300px;background:#eee;z-index:20"><input id=k style="margin:50px"></aside><script>window.got=[];addEventListener('message',e=>{got.push({t:Math.round(performance.now()),active:navigator.userActivation.isActive})})</script>`;
const APP=`<body><script>setInterval(()=>parent.postMessage('start','*'),200)</script>`;
const s=http.createServer((q,r)=>{r.writeHead(200,{'content-type':'text/html'});r.end(q.url==='/app'?APP:HOST)});await new Promise(k=>s.listen(0,'127.0.0.1',k));
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true});const p=await b.newPage({viewport:{width:900,height:300}});await p.goto(`http://127.0.0.1:${s.address().port}/`);
const w=ms=>new Promise(k=>setTimeout(k,ms));await w(1000);
await p.mouse.move(660,60);await p.mouse.down();await p.mouse.up();await p.keyboard.press('a');await w(600);
const got=await p.evaluate(()=>window.got);console.log('requests from the page timer; before the user typed in the HOST panel active=',got.slice(0,3).map(x=>x.active),'after=',got.slice(-2).map(x=>x.active));await b.close();s.close();
