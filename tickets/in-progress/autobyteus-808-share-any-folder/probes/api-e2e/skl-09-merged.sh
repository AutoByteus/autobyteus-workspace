#!/bin/bash
# AC-023 merged lookup. Use only SKL-09 and its helpers from the committed file.
# Seed its real preconditions instead of rerunning unrelated folder, update and image cases.
set -eu
test "$PWD" = /private/tmp/ab808w
test "$(git rev-parse --short=10 HEAD)" = 3d8ddd65d6
test "$HOME" = /private/tmp/ab808t/home-SKL
test "$COMPUTER_ENGINE_LIVE_E2E_DOWNLOADS" = /private/tmp/ab808d
test "$(git -C "$COMPUTER_ENGINE_LIVE_E2E_PACKAGE" rev-parse --short=7 HEAD)" = 7990933
base=autobyteus-server-ts/tests/e2e/computers
f=$base/skl-09-merged.e2e.test.ts
test ! -e "$f"
trap 'unlink "$f"' EXIT
node --input-type=module - "$base/computer-engine-shared-kept-live.e2e.test.ts" "$f" <<'JS'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const [, , source, out]=process.argv
const text=fs.readFileSync(source,'utf8')
function part(a,b){
  const pos=text.indexOf(a), end=text.indexOf(b,pos+1)
  assert(pos>=0 && end>pos)
  return text.slice(pos,end)
}
const test=part('  it("SKL-09 ','  it("SKL-10 ')
console.log('SKL-09 unchanged test SHA256:',createHash('sha256').update(test).digest('hex'))
const prefix=part('import { execFileSync','  it("SKL-01')
  .replace(/  && Object.values\(OLD\)[\s\S]*?Boolean\(NODE_IMAGE_2\);/,'  && path.isAbsolute(EVIDENCE_DIR);')
  .replace(', AUTOBYTEUS_COMPUTER_NODE_IMAGE: NODE_IMAGE_1','')
  .replace(part('    // A test disk under /Volumes','  }, 300_000);'),'')
  .replace('autobyteus-808 SKL-01…SKL-12','autobyteus-808 merged SKL-09')
assert(!prefix.includes('path.isAbsolute(NODE_IMAGES)')&&!prefix.includes('hdiutil", ["create"'))
const setup=`
  beforeAll(async () => {
    await publish("1.0.0",false);
    const launch=await extensionMutation(node.url,"installExtension",COMPUTER_ENGINE_ID);
    expect(launch.errors??[]).toEqual([]);
    const installed=await settledExtension(node.url,COMPUTER_ENGINE_ID,1_500_000);
    expect(installed).toMatchObject({state:"installed",enabled:true,ready:true});
    console.log("Current engine installed");
    for (const name of ["alpha","inputs"]) {
      const folder=mkdir(path.join(node.home,name));
      const added=await addFolder(folder,name);
      expect(added.status, JSON.stringify(added.body)).toBe(201);
    }
    expect((await access("alpha",true)).status).toBe(200);
    const made=await rest("POST","/computers",{name:"Research",kind:"plain",folders:["alpha","inputs"]});
    expect(made.status,JSON.stringify(made.body)).toBe(201);
    research=made.body.computerId;
    createdIds.add(research);
    await keptReady(research,"Research running before SKL-09",1_200_000);
    const wrote=await docker("exec","-u",DESKTOP_USER,"autobyteus-"+research,"sh","-c",'echo kept-file > "$HOME/notes.txt"');
    expect(wrote.code).toBe(0);
    console.log("Research ready with its note");
  },VM_CASE);
`
const cleanup=`
  it("SKL-09-cleanup: Remove just this engine",async()=>{
    const removed=await extensionMutation(node.url,"removeExtension",COMPUTER_ENGINE_ID);
    expect(removed.errors??[]).toEqual([]);
    await until(async ()=>(await extensionItem(node.url,COMPUTER_ENGINE_ID))?.state==="notInstalled","engine removed",300_000);
    await engineStopped();
    createdIds.delete(research);
    const left={listed:(await list()).length,hostDockerCalls:node.hostDockerCalls(),machineFolder:fs.existsSync(node.shortDir)};
    evidence("SKL-09-cleanup",left);
    expect(left).toEqual({listed:0,hostDockerCalls:[],machineFolder:false});
  },VM_CASE);
});
`
fs.writeFileSync(out,prefix+setup+test+cleanup,{flag:'wx'})
JS
pnpm -C autobyteus-server-ts exec vitest run tests/e2e/computers/skl-09-merged.e2e.test.ts --no-watch --reporter=verbose
