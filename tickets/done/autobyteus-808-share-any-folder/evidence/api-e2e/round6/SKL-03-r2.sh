#!/bin/bash
# SKL-03-r2 | b107081ab4 + eeb89b5 | macOS ARM64 2026-12-13 | bash SKL-03-r2.sh
# Focus the existing SKL helpers on SR-027, the final pair and exactly four VM mounts.
set -eu
test "$PWD" = /private/tmp/ab808w
test "$(git rev-parse --short=10 HEAD)" = b107081ab4
test "$HOME" = /private/tmp/ab808t/home-SKL
test "$COMPUTER_ENGINE_LIVE_E2E_DOWNLOADS" = /private/tmp/ab808d
test "$(git -C "$COMPUTER_ENGINE_LIVE_E2E_PACKAGE" rev-parse --short=7 HEAD)" = eeb89b5
base=autobyteus-server-ts/tests/e2e/computers
f=$base/skl-03-v4.e2e.test.ts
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
const prefix=part('import { execFileSync','  it("SKL-01')
  .replace(/  && Object.values\(OLD\)[\s\S]*?Boolean\(NODE_IMAGE_2\);/,'  && path.isAbsolute(EVIDENCE_DIR);')
  .replace(', AUTOBYTEUS_COMPUTER_NODE_IMAGE: NODE_IMAGE_1','')
  .replace(part('    // The test site:','  }, 300_000);'),'')
  .replace('autobyteus-808 SKL-01…SKL-12','autobyteus-808 SR-027 SKL-02/03')
assert(!prefix.includes('path.isAbsolute(NODE_IMAGES)')&&prefix.includes('hdiutil", ["create"'))
console.log('SKL prefix SHA256:',createHash('sha256').update(prefix).digest('hex'))
fs.writeFileSync(out,prefix,{flag:'wx'})
JS
cat >> "$f" <<'CASES'
  it("SKL-02 / SKL-03: contract 4 offer, Install, first creation and exact mounts",async () => {
    const original = JSON.parse(fs.readFileSync(path.join(PACKAGE,"extension.json"),"utf8"));
    expect(original).toMatchObject({ id: COMPUTER_ENGINE_ID, provides: "computer-engine", contractVersion: 4, version:"1.0.0" });
    const details = (v: Json) => ({state:v.state, provides:v.provides, catalogVersion:v.catalogVersion,
      installedVersion:v.installedVersion, notAvailableReason:v.notAvailableReason, enabled:v.enabled, ready:v.ready});
    await publish(original.version,false); // asserts catalog verification, no edits to pins
    const offer = (await extensionItem(node.url,COMPUTER_ENGINE_ID))!;
    expect(offer).toMatchObject({ state:"notInstalled", provides:"computer-engine", notAvailableReason:null, catalogVersion:original.version });
    console.log("SKL-02 verified offer",details(offer));
    const begin = await extensionMutation(node.url,"installExtension",COMPUTER_ENGINE_ID);
    expect(begin.errors??[]).toEqual([]);
    const installed=await settledExtension(node.url,COMPUTER_ENGINE_ID,1_500_000);
    const dir=path.join(node.extensionFolder,"package");
    const manifest=JSON.parse(fs.readFileSync(path.join(dir,"extension.json"),"utf8"));
    const sha=sha256Of(path.join(dir,"server/index.mjs"));
    const sameServer=sha===sha256Of(path.join(PACKAGE,"server/index.mjs"));
    evidence("SKL-02",{ catalog:"verified",offer:details(offer),installed:details(installed),
      contractVersion:manifest.contractVersion,serverSHA256:sha,sameServer,machineProcesses:machineProcesses() });
    expect(installed).toMatchObject({state:"installed",enabled:true,ready:true,installedVersion:original.version,provides:"computer-engine"});
    expect(manifest).toMatchObject({contractVersion:4,provides:"computer-engine"});
    expect(sameServer).toBe(true);
    expect(machineProcesses()).toEqual([]);
    console.log("SKL-02 installed",details(installed),"contract",manifest.contractVersion,"server identical",sameServer);
    place.alpha=mkdir(path.join(node.fixtures,"alpha"),["input.txt","alpha input\n"]);
    place.inputs=mkdir(path.join(volume,"inputs"));
    for (const name of ["alpha","inputs"]) {
      const added=await addFolder(place[name],name);
      expect(added.status, JSON.stringify(added.body)).toBe(201);
    }
    const refused=await access("alpha",true);
    const granted=await access("inputs",true);
    const rules={temporary: {status:refused.status,code:refused.body.code},disk:{status:granted.status,writable:granted.body.writable}};
    evidence("SKL-01-access",rules);
    expect(rules).toEqual({temporary:{status:400,code:"SHARED_FOLDER_NOT_WRITABLE_HERE"},disk:{status:200,writable:true}});
    const marker="unlisted-"+randomUUID();
    for(const dir of [node.home,node.dataRoot,node.fixtures,volume]) fs.writeFileSync(path.join(dir,marker),"private test marker\n");
    console.log("SKL-03 starting plain computer with alpha (read), inputs (read, write)");
    try {
      const first=await create({sharedFolders:[{name:"alpha"},{name:"inputs"}]});
      console.log("SKL-03 ready",first.computerId,first.readyMs);
      const mounts=await engine().vmMounts();
      const expected=[
        {target:"/host/w"+sharedRoot(),readOnly:false}, {target:"/host/w"+computers(),readOnly:false},
        {target:"/host/r"+place.alpha,readOnly:true}, {target:"/host/w"+place.inputs,readOnly:false},
      ].sort((a,b)=>a.target.localeCompare(b.target));
      const listing = await vm("set -e; for root in /Users /Volumes /private; do test ! -e $root; done; "+
        "echo HOME; sudo ls -A /host/w"+node.home+"; echo DATA; sudo ls -A /host/w"+node.dataRoot+
        "; echo SIBLINGS; sudo ls -A /host/r"+node.fixtures+"; sudo ls -A /host/w"+volume+
        "; echo MARKERS; sudo find /host -name "+marker+" | wc -l");
      const rootWrite=await vm("sudo id -u; sudo touch /host/r"+place.alpha+"/vm-root.txt; echo touch=$?; "+
        "sudo mount -o remount,rw /host/r"+place.alpha+"; echo remount=$?; sudo touch /host/r"+place.alpha+"/vm-root.txt; echo touch-after=$?");
      const computer=await run({computerId:first.computerId},"cat "+IN+"/alpha/input.txt; touch "+IN+"/alpha/x; echo touch=$?; "+
        "echo from-computer > "+IN+"/inputs/written.txt; echo write=$?; ls "+IN);
      const file=path.join(place.inputs,"written.txt");
      const saved=fs.existsSync(file) && fs.readFileSync(file,"utf8")==="from-computer\n";
      const hostOwned=saved && fs.statSync(file).uid===process.getuid!();
      const noROWrite=!fs.existsSync(path.join(place.alpha,"vm-root.txt"))&&!fs.existsSync(path.join(place.alpha,"x"));
      const actualBinds=(await binds(first.computerId)).filter(m=>m.type==="bind");
      const receipt={computerId:first.computerId,readyMs:first.readyMs,versions:await versions(),mounts,expected,
        broadRootsAbsent:listing.code===0,visible:listing.stdout.trim(),rootWrite:rootWrite.stdout.trim(),rootErrors:rootWrite.stderr.trim(),
        noROWrite,computer:computer.stdout,actualBinds,saved,hostOwned,hostDockerCalls:node.hostDockerCalls()};
      evidence("SKL-03",receipt);
      console.log("SKL-03 mounts and access",JSON.stringify(receipt));
      expect(mounts).toEqual(expected);
      expect(listing.code).toBe(0);
      expect(listing.stdout.trim().split(/\s+/)).toEqual(["HOME","AutoByteus-Shared","DATA","computers","SIBLINGS","alpha","inputs","MARKERS","0"]);
      expect(rootWrite.stdout.trim()).toMatch(/^0\ntouch=1\nremount=\d+\ntouch-after=1$/);
      expect(noROWrite).toBe(true);
      expect(computer.ok).toBe(true);
      expect(computer.stdout).toMatch(/alpha input\ntouch=1\nwrite=0\nalpha\ninputs\n/);
      expect(hostOwned).toBe(true);
      expect(actualBinds.map(m=>[m.destination,m.readOnly])).toEqual([[IN+"/alpha",true],[IN+"/inputs",false],["/home/autobyteus/workspace",false]]);
      expect(node.hostDockerCalls()).toEqual([]);
      await destroy(first.computerId);
      createdIds.delete(first.computerId);
      const empty=await docker("ps","-a","--filter","label=autobyteus.computer","--format","{{.Names}}");
      expect(empty.code).toBe(0);
      expect(empty.stdout.trim()).toBe("");
      const removed=await extensionMutation(node.url,"removeExtension",COMPUTER_ENGINE_ID);
      expect(removed.errors??[]).toEqual([]);
      await until(async ()=>(await extensionItem(node.url,COMPUTER_ENGINE_ID))?.state==="notInstalled","engine removed",300_000);
      await engineStopped();
      const left={listed:(await list()).length,containers:empty.stdout.trim(),hostDockerCalls:node.hostDockerCalls(),machineFolder:fs.existsSync(node.shortDir)};
      evidence("SKL-03-cleanup",left);
      expect(left).toEqual({listed:0,containers:"",hostDockerCalls:[],machineFolder:false});
    } catch (error) {
      const ha=path.join(node.shortDir,"c","ha.stderr.log");
      if (fs.existsSync(ha)) fs.copyFileSync(ha,path.join(EVIDENCE_DIR,"SKL-03-ha.log"));
      await diagnose("v4").catch(()=>undefined);
      throw error;
    }
  },VM_CASE);
});
CASES
pnpm -C autobyteus-server-ts exec vitest run tests/e2e/computers/skl-03-v4.e2e.test.ts --no-watch --reporter=verbose
