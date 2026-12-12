// API-12: Android emulator only. adb forwards the debug WebView of this test's app; interact with the phone surface.
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const [serial,dest,stage='pair']=process.argv.slice(2);
if(!serial.startsWith('emulator-')) throw new Error('test emulator required');
const adb=(...args)=>execFileSync(process.env.HOME+'/Library/Android/sdk/platform-tools/adb',['-s',serial,...args]);
const dir='/private/tmp/api789/android-node/';
const {applications}=JSON.parse(fs.readFileSync(dir+'stack-info.json'));
const nap=ms=>new Promise(r=>setTimeout(r,ms));
if(stage==='pair'){
 const {lanPairingLink}=JSON.parse(fs.readFileSync(dir+'secrets.json'));
 assert.ok(!lanPairingLink.includes("'"));
 try{adb('shell',"am start -n org.autobyteus.mobile/.MainActivity -a android.intent.action.SEND -t text/plain --es android.intent.extra.TEXT '"+lanPairingLink+"'");}
 catch { throw new Error("Cannot deliver pairing link"); }
 await nap(12000);
}
const pid=String(adb('shell','pidof','org.autobyteus.mobile')).trim();
assert.match(pid,/^\d+$/);
const port=String(adb('forward','tcp:0','localabstract:webview_devtools_remote_'+pid)).trim();
try {
 const target=(await (await fetch('http://127.0.0.1:'+port+'/json')).json()).find(p=>p.type==='page' && p.url.includes('/mobile'));
 const sock=new WebSocket(target.webSocketDebuggerUrl);
 await new Promise((ok,no)=>{sock.onopen=ok;sock.onerror=no});
 let id=0;
 const send=(method,params={})=>new Promise((ok,no)=>{
  sock.onmessage=e=>{const ans=JSON.parse(e.data);if(ans.id===id)ans.error?no(ans.error):ok(ans.result);};
  sock.send(JSON.stringify({id:++id,method,params}));
 });
 const read=async expression=>(await send('Runtime.evaluate',{expression,returnByValue:true})).result.value;
 const sel=(key)=>key.startsWith('[')?key:'[data-testid="mobile-application-'+key+'"]';
 const el=(key,containing='')=>'[...document.querySelectorAll('+JSON.stringify(sel(key))+')].find(x=>x.textContent.includes('+JSON.stringify(containing)+'))';
 const until=async expression=>{
  const deadline=Date.now()+45000;
  while(Date.now()<deadline){if(await read(expression))return;await nap(250);}
  throw Error('Missing: '+expression);
 };
 const view=async (key,text)=>{
  const expr=el(key,text);
  await until('!!'+expr);
  await read(expr+'.scrollIntoView({block:"center"})');await nap(320);
  return expr;
 };
 const click=async (key,text)=>{
  const expr=await view(key,text);
  const pos=await read('(()=>{let r='+expr+'.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()');
  await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[pos]});
  await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await nap(450);
 };
 const shot=async label=>{
  await nap(600);
  console.log(label,await read('[innerWidth,innerHeight,document.documentElement.scrollWidth,document.body.innerText.slice(0,800)]'));
  fs.writeFileSync(path.join(dest,'API-12-android-'+label+'.png'),adb('exec-out','screencap','-p'));
 };
 const open=async name=>{
   await click('row-'+applications[name]);
   await until('!!'+el('[data-testid="mobile-application-screen"][data-state="open"]'));
   await click('menu-button');await click('configure-item');
   await until('!!'+el('settings')+'&&!!'+el('[data-testid^="mobile-application-slot-"]'));
 };
 const row=key=>'setting-'+key+'-';
 const value=key=>read(el(key)+'.innerText.trim()');
 try{
 if(stage==='pair'||stage==='start'){
   await shot('paired');await click('[data-testid="mobile-applications-button"]');
 }
 if(['pair','start','list'].includes(stage))await open('Lead Radar');
 if(stage!=='other'){
  if(stage!=='edit'){
   await shot('rows');
   assert.equal(await read('!!'+el('configure-save')),false);
   assert.equal(await value(row('platforms')+'value'),'All 9');
   await view(row('tavilyApiKey')+'help');await shot('help');
   await click(row('draftTone')+'toggle');await shot('tone');
   await click(row('draftTone')+'option','Professional');
   await click(row('platforms')+'toggle');
   const sites=row('platforms')+'option';
   assert.equal(await read('document.querySelectorAll('+JSON.stringify(sel(sites))+').length'),9);
   await shot('sites');
   await click(sites,'Quora');await click(sites,'Medium');await shot('sites-changed');
   await click(row('platforms')+'done');
   assert.equal(await value(row('platforms')+'value'),'7 of 9');
  }
  for(const [key,val] of [['disclosureName','Ryan'],['maxLeads','30'],['maxLeads','10']]){
   await click(row(key)+'toggle');
   const input=await view(row(key)+'input');
   await read(input+'.select()');await send('Input.insertText',{text:val});
   assert.equal(await read(input+'.value'),val);
   await shot('input-'+val);await click(row(key)+'done');
   if(val==='Ryan')continue;
   await click('configure-save');
   if(val==='30'){
    const error=row('maxLeads')+'error';
    await view(error);assert.match(await value(error),/at most 20/);await shot('refused');
   }
  }
  await until('!'+el('configure-save'));await shot('saved');
  if(await read('!!'+el('configure-back')))await click('configure-back');
  await click('back');
 }
 await open('Phone Probe');await shot('other');await click('setting-greeting-toggle');
 await until('!!'+el('setting-greeting-input'));await shot('other-input');console.log('PASS');
 }finally{sock.close()}
}finally{adb('forward','--remove','tcp:'+port)}
