import path from "node:path"; import fs from "node:fs"; import os from "node:os";
const imp=p=>import(path.join(process.argv[2],"dist/tools/terminal",p));
const {runBash}=await imp("tools/run-bash.js"); const {getBackgroundManager}=await imp("background-process-context.js");
const cwd=fs.mkdtempSync(path.join(os.tmpdir(),"crr3-")); const sleep=ms=>new Promise(r=>setTimeout(r,ms)); let n=0;
const plain="node -e 'setInterval(()=>console.log(1),100)'";
const cases={
 "note's command":{stop:p=>`kill -- -${p}`,rounds:20},
 "quiet + verify":{stop:p=>`kill -- -${p} 2>/dev/null; sleep 0.5; ps -g ${p} | tail -1`},
 "stop and rerun in one call":{stop:p=>`kill -- -${p} && node -e 'console.log(5)'`},
 "kill -TERM -pid":{stop:p=>`kill -TERM -${p} || true`},
 "quoted":{stop:p=>`kill -- "-${p}"`},
 "TERM ignored, then kill -9":{cmd:"trap '' TERM; while :; do sleep 1; done",stop:p=>`kill -- -${p}`,then:p=>`kill -9 -- -${p}`},
 "pkill -f (not named)":{cmd:"node -e 'setInterval(()=>console.log(\"zzcrr3\"),100)'",stop:p=>`pkill -f zzcrr3`},
};
for(const [name,c] of Object.entries(cases)){ const rows=[]; for(let i=0;i<(c.rounds??5);i++){ const ctx={agentId:"crr3-"+(n++),workspaceRootPath:cwd};
  const m=await runBash(ctx,c.cmd??plain,null,60,false,{foregroundCommands:{holdsNextCommand:false,running:mv=>{const t=setTimeout(mv,500);return()=>clearTimeout(t)}}});
  const t=performance.now(); let r=await runBash(ctx,c.stop(m.pid)); const ms=Math.round(performance.now()-t); let first=r.backgroundTasksEnded?.map(e=>JSON.stringify(e.outcome));
  if(c.then){r=await runBash(ctx,c.then(m.pid)); first=[`first call: ${first??"no end"}`,...(r.backgroundTasksEnded??[]).map(e=>JSON.stringify(e.outcome))]}
  await sleep(300); const late=getBackgroundManager(ctx).takeUnreported().length; rows.push(`${first??"no end"} late=${late}`); (rows.ms??=[]).push(ms);
  await getBackgroundManager(ctx).stopAllForRunEnd(); }
 const count={}; for(const x of rows)count[x]=(count[x]??0)+1; rows.ms.sort((a,b)=>a-b); console.log(JSON.stringify({name,count,firstCallMs:[rows.ms[0],rows.ms.at(-1)]})); }
fs.rmSync(cwd,{recursive:true,force:true}); process.exit(0);
