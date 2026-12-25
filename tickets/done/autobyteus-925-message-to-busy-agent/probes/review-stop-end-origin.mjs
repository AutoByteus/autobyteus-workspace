// Ticket autobyteus-925 (code reviewer, CRR-002): why the end of a stopped moved command is missing from the stop call.
// usage: node review-stop-end-origin.mjs <autobyteus-ts folder with a current dist>. Collects the ends at once, then 10 ms later.
import path from "node:path"; import fs from "node:fs"; import os from "node:os";
const {BackgroundProcessManager}=await import(path.join(process.argv[2],"dist/tools/terminal/background-process-manager.js"));
const cwd=fs.mkdtempSync(path.join(os.tmpdir(),"crr2-")); const sleep=ms=>new Promise(r=>setTimeout(r,ms));
for (const wait of [0,10]) { let inCall=0,aliveAtCollect=0; const took=[];
  for(let i=0;i<30;i++){ const m=new BackgroundProcessManager(); const o=await m.run("node -e 'setInterval(()=>console.log(1),100)'",cwd,{background:false,onMovable:mv=>{const t=setTimeout(mv,400);return()=>clearTimeout(t)}});
    const r=m.tasks.get(o.task.pid), mark=m.markCallStart(); await m.run(o.task.stopCommand,cwd,{background:false}); if(wait)await sleep(wait);
    try{process.kill(r.watchedPid,0);aliveAtCollect++}catch{} const t=performance.now(); if((await m.takeEndsSince(mark)).some(e=>e.pid===o.task.pid))inCall++; took.push(Math.round(performance.now()-t));
    await m.stopAllForRunEnd(); await m.scope.close(); }
  took.sort((a,b)=>a-b); console.log(JSON.stringify({collectAfterMs:wait,runs:30,shellAliveAtCollect:aliveAtCollect,endInStopCall:inCall,takeEndsSinceMs:{median:took[15],max:took[29]}})); }
fs.rmSync(cwd,{recursive:true,force:true}); process.exit(0);
