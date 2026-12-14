// B-ENGINE, Sun Dec 13 12:22:56 UTC 2026, Node v22.23.1 Darwin arm64. From f8e930896d autobyteus-application-devkit: node <this-file> <24b90c1b32 Mac artifact path>. See B-ENGINE.log.
import {spawn,execFileSync} from "node:child_process";
import {resolve} from "node:path";
import {pathToFileURL} from "node:url";
import {once} from "node:events";
import {setTimeout as delay} from "node:timers/promises";
import assert from "node:assert/strict";
const {materializeApplicationTemplate, packApplicationProject} = await import(pathToFileURL(resolve("dist/index.js")));
const {linkStarterToolchain} = await import(pathToFileURL(resolve("tests/helpers/starter-toolchain.mjs")));
const location=process.argv[2], cli=resolve("dist/cli.js");
const cwd=resolve(".tmp-tests","b792-"+process.pid,"sample-app");
await materializeApplicationTemplate({targetDirectory:cwd,applicationId:"sample-app",applicationName:"Sample App"});
await linkStarterToolchain(cwd);
await packApplicationProject({projectRoot:cwd});
console.log("Packed",cwd);
const args=["--autobyteus",location];
const result=execFileSync(process.execPath,[cli,"validate","--package-root","dist/importable-package","--target","standalone",...args],{cwd,encoding:"utf8",timeout:120000});
console.log(result.trim()); assert.match(result,/Package is valid/);
for (const command of ["start","dev"]) {
  const argv=[cli,command,...(command==="dev"?["--no-open"]:["--host","127.0.0.1"]),...args,"--port","0"];
  console.log("node",...argv);
  const c=spawn(process.execPath,argv,{cwd,detached:true,stdio:["ignore","pipe","pipe"]});
  let output=""; for(const pipe of [c.stdout,c.stderr]) pipe.on("data",b=>{ output+=b });
  const done=once(c,"exit");
  try {
    let url;
    for(let n=0;n<1200;n++){
      url=output.match(/Standalone application ready: (http:\/\/127\.0\.0\.1:\d+\S*)/)?.[1];
      if(url||c.exitCode!==null) break;
      await delay(100);
    }
    assert.ok(url,output.slice(-1300));
    const r=await fetch(url,{signal:AbortSignal.timeout(10000),redirect:"manual"});
    console.log("ready on loopback; GET",r.status,r.headers.get("content-type"));
    assert.equal(r.status,200); assert.ok((await r.text()).length>0);
  } finally {
    if(c.exitCode===null) process.kill(-c.pid,"SIGINT");
    const ended=await Promise.race([done,delay(25000,null,{ref:false})]);
    if(!ended) process.kill(-c.pid,"SIGKILL");
    console.log(command,"exit",ended);
    assert.deepEqual(ended,[0,null]);
  }
}
