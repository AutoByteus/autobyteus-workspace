// API-12 | see API-12.sh | 624778c60f Linux arm64 server image | 2026-12-21
import { RuntimeSignInTerminal } from "./dist/runtime-management/agent-runtimes/runtime-sign-in-terminal.js";
import { readFileSync, existsSync } from "node:fs";
import assert from "node:assert/strict";
import { setTimeout as sleep } from "node:timers/promises";
console.log("server image with rebuilt server and engine", process.version, process.platform, process.arch);
const run = (script, timeout) => new RuntimeSignInTerminal([process.execPath, "-e", script], "/tmp", { PATH: process.env.PATH, HOME:"/tmp" }, timeout);
for (let i=0; i<30; ++i) {
  const cmd = run("for(let i=0;i<400;i++)console.log('row:'+i);process.stdout.write('a'.repeat(100000)+'done')", 8000);
  let text="";
  cmd.attach({output:data=>{text+=data},ended:()=>{text+="/end"}});
  const result = await cmd.finished;
  assert.deepEqual(result, {gone:true,reason:"exited"});
  assert(text.endsWith(Array.from({length:400},(_,i)=>'row:'+i+'\r\n').join('')+"a".repeat(100000)+"done/end"), "drain trial "+i+" bytes="+text.length);
  let replay=0;
  cmd.attach({output:data=>{replay+=data.length},ended(){}});
  assert.equal(replay,65536);
}
console.log("30/30 complete 400 lines + 100004-byte last write and bounded replay");
for(const reason of ["closed","timeout","exited"]){
  const cmd=run(`
    const {spawn}=require("node:child_process");
    for(const role of ["browser","helper"]){
      spawn(process.execPath,["-e", "process.on('SIGHUP',()=>{});process.on('SIGTERM',()=>{});require('node:fs').writeFileSync('/tmp/'+process.argv[1],String(process.pid));setInterval(()=>{},1000)",role+"${reason}"], {stdio:"ignore",detached:role==="browser"}).unref();
    }
    if("${reason}"==="exited")setTimeout(()=>process.exit(),650);
    else setInterval(()=>{},1000);
  `, reason==="timeout"?1500:8000);
  for(let i=0;i<40 && (!existsSync("/tmp/browser"+reason)||!existsSync("/tmp/helper"+reason));++i)await sleep(25);
  const pid=role=>Number(readFileSync("/tmp/"+role+reason));
  const browser=pid("browser"), helper=pid("helper");
  if(reason==="closed")cmd.end();
  const result=await cmd.finished;
  console.log(reason, result);
  assert.deepEqual(result,{reason,gone:true});
  assert(!existsSync("/proc/"+helper));
  process.kill(browser,0);
  process.kill(browser,"SIGKILL");
  console.log("same-group helper gone, separate browser survived",reason);
}
