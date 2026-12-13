#!/bin/bash
# AC-027 temporary failure/retry probe. W=clean short clone of 97c70c5a71. Never point it at user data.
# Called by bash from W with the isolated live environment in the execution report.
set -eu
test "$PWD" = /private/tmp/ab808w
test "$HOME" = /private/tmp/ab808t/home-SKL
test "$COMPUTER_ENGINE_LIVE_E2E_DOWNLOADS" = /private/tmp/ab808d
test "$(git rev-parse --short=10 HEAD)" = 97c70c5a71
test "$(git -C "$COMPUTER_ENGINE_LIVE_E2E_PACKAGE" rev-parse --short=7 HEAD)" = 7990933
base=autobyteus-server-ts/tests/e2e/computers
f=$base/skl-11-recovery.e2e.test.ts
test ! -e "$f"
trap 'unlink "$f"' EXIT
node --input-type=module - "$base/computer-engine-shared-kept-live.e2e.test.ts" "$f" "$0" <<'JS'
import fs from 'node:fs'
// Borrow the durable gated fixture, not the unrelated disk, node images or previous ten live scenarios.
const assemble=(source,fixture,body)=>{
const cut=(a,b)=>{if(!source.includes(a)||!source.includes(b)||source.indexOf(b)<source.indexOf(a)) throw Error('revisit SKL boundaries');return source.slice(source.indexOf(a),source.indexOf(b))}
const h=cut('import { execFileSync','  it("SKL-01').replace(/  && path\.isAbsolute\(NODE_IMAGES\).*;/,'  && path.isAbsolute(EVIDENCE_DIR);').replace(/    \/\/ A test disk under \/Volumes[\s\S]*?    \/\/ The test site:/,'    // The test site:').replace('  afterAll(async () => {','  afterAll(async () => {\n    if (node?.node && fs.existsSync(node.shortDir)) {\n      try {\n        await extensionMutation(node.url,"removeExtension",COMPUTER_ENGINE_ID);\n        await until(async()=> (await extensionItem(node.url,COMPUTER_ENGINE_ID))?.state==="notInstalled","Removed",120_000);\n      } catch { /* the original failsafe below uses the exact owned machine */ }\n    }')
if(h.includes('hdiutil", ["create"')||h.includes('path.isAbsolute(NODE_IMAGES)')) throw Error('fixture constraints changed')
return h.replace('autobyteus-808 SKL-01…SKL-12','autobyteus-808 SKL-11 recovery').replace(', AUTOBYTEUS_COMPUTER_NODE_IMAGE: NODE_IMAGE_1','').replace('    engine().keepMachineLogs(`diagnose-${tag}`);','    engine().keepMachineLogs(`diagnose-${tag}`);\n    const ha=path.join(node.shortDir,"c","ha.stderr.log");\n    if(fs.existsSync(ha))fs.copyFileSync(ha,path.join(EVIDENCE_DIR,`diagnose-${tag}-full-ha.stderr.log`));')+fixture+'\n'+body+'\n});\n'
}
const [source,out,script]=process.argv.slice(2)
const [fixture,body]=fs.readFileSync(script,'utf8').split(/^CASE_END$/m)[0].split(/^# CASE_\w+$/m).slice(1)
fs.writeFileSync(out,assemble(fs.readFileSync(source,'utf8'),fixture,body),{flag:'wx'})
JS
pnpm -C autobyteus-server-ts exec vitest run tests/e2e/computers/skl-11-recovery.e2e.test.ts --no-watch --reporter=verbose
: <<'CASE_END'
# CASE_SETUP
// For use only inside a fresh clone at 97c70c5a71 with package 7990933.
// Minimal SKL-11 setup, using the existing identical engine and loopback login fixtures.
// No node image archive needed: only a kept plain desktop and the old/current checked pins.
const bootAndSeed = async () => {
  await publish("1.0.0", true);
  const started = await extensionMutation(node.url, "installExtension", COMPUTER_ENGINE_ID);
  expect(started.errors ?? []).toEqual([]);
  const installed = await settledExtension(node.url, COMPUTER_ENGINE_ID, 1_500_000);
  evidence("SKL-11-installed",{state:installed.state,ready:installed.ready,message:installed.message});
  expect(installed).toMatchObject({ state:"installed", ready:true, enabled:true, installedVersion:"1.0.0" });
  const reply = await rest("POST", "/computers", {name:"Research",kind:"plain",folders:[]});
  expect(reply.status).toBe(201);
  research = reply.body.computerId;
  createdIds.add(research);
  await keptReady(research, "Research running before the failed Update", 1_200_000);
  console.log("Kept computer ready.");
  const vmDir = path.join(node.shortDir,"c");
  const disk = fs.readdirSync(vmDir).map(file=>path.join(vmDir,file))
    .filter(file=>fs.statSync(file).isFile()).sort((a,b)=>fs.statSync(b).size - fs.statSync(a).size)[0]!;
  const diskOf = () => {
    const { ino, birthtimeMs } = fs.statSync(disk);
    return {ino,birthtimeMs};
  };
  const stampPath = path.join(node.extensionFolder,"data","engine.json");
  const stampOf = () => JSON.parse(fs.readFileSync(stampPath,"utf8"));
  if (fs.realpathSync(disk)!==disk || path.basename(disk)!=="disk" || !fs.lstatSync(disk).isFile() ||
      fs.lstatSync(disk).nlink !== 1 || fs.statSync(disk).uid !== process.getuid?.())
    throw Error("not this fixture's own regular VM disk");
  const login = await openTab(research, `http://host.docker.internal:${sitePort}/login`);
  expect(login.code).toBe(0);
  const written = await docker("exec","-u",DESKTOP_USER,`autobyteus-${research}`,"sh","-c",
    'echo kept-file > "$HOME/notes.txt" && echo just-written > "$HOME/just-written.txt"');
  expect(written.code).toBe(0);
  const old = await versions();
  const homeMount = (await binds(research)).find(m=>m.destination==="/home/vncuser");
  expect(homeMount?.type).toBe("volume");
  const diskBefore = diskOf();
  const initialStamp = stampOf();
  await wait(35_000); // Chromium flushes persistent cookies.
  const before = {versions:old,homeMount,disk:diskBefore,stamp:initialStamp,state:await stateOf(research),loggedIn:await loggedIn(research)};
  evidence("SKL-11-before",before);
  expect(old.lima).toMatch(/2\.3\.0/);
  expect(old).toMatchObject({dockerServer:"29.10.1",dockerClient:"29.10.1"});
  expect(before.loggedIn).toBe(true);
  await publish("1.0.1", false);
  await rest("POST", "/computer-engine/restart");
  await engineStopped();
  expect(await stateOf(research)).toBe("stopped");
  return {before, diskOf, stampOf, disk};
};
const getListing = async () => {
  const view = await node.gql(`query { extensions(refreshCatalog:false) {catalog platform extensions {
    id name description translations platforms provides networkKind state catalogVersion notAvailableReason
    progress {message percent} installedVersion enabled ready message starting update failureMessage
    updateFailure {version message}
  } } }`);
  return view.extensions;
};
const update = async (label:string) => {
  console.log(label, new Date().toISOString());
  const start = await node.gql(`mutation($id:String!) {updateExtension(id:$id) {state updateFailure {version message}}}`, {id: COMPUTER_ENGINE_ID});
  const seen:string[]=[];
  const settled=await settledExtension(node.url, COMPUTER_ENGINE_ID, 900_000,seen);
  const listing=await getListing();
  const log = (await node.gql("query($id:String!){extensionLog(id:$id)}",{id:COMPUTER_ENGINE_ID})).extensionLog;
  evidence(label+"-events",{lines:log.filter((line:string)=> /install:|update:|Docker/i.test(line)).slice(-20)});
  const item=listing.extensions.find((e:Json)=>e.id===COMPUTER_ENGINE_ID);
  evidence(label,{start:start.updateExtension,seen,listing});
  if (item?.updateFailure) {
    engine().keepMachineLogs(label);
    for(const log of ['ha.stdout.log','ha.stderr.log']) {
      const file=path.join(node.shortDir,'c',log);
      if(fs.existsSync(file)) fs.copyFileSync(file,path.join(EVIDENCE_DIR,label+'-full-'+log));
    }
  }
  expect(settled.installedVersion).toBe(item.installedVersion);
  return {start:start.updateExtension,item,listing};
};
const readBack = async () => {
  const started = await rest("POST", `/computers/${research}/start`);
  expect(started.status).toBe(200);
  await keptReady(research,"Research starts after the retry");
  const notes = await docker("exec","-u",DESKTOP_USER,`autobyteus-${research}`,"sh","-c",
    'cat "$HOME/notes.txt" "$HOME/just-written.txt"');
  const homeMount = (await binds(research)).find(m=>m.destination==="/home/vncuser");
  return {versions:await versions(),loggedIn:await loggedIn(research),files:notes.stdout,homeMount};
};

# CASE_BODY
  it("SKL-11 (AC-027) one alternate package, a failed in-place update and retry, same disk and login", async () => {
    const {before, diskOf, stampOf, disk}=await bootAndSeed();
    const mode=fs.statSync(disk).mode & 0o777;
    if (!mode || process.getuid?.()===0) throw Error("not a normal test owner");
    // Make a single test-VM disk open at boot fail after programs start changing, then lift that constraint.
    const fault = async () => {
      fs.chmodSync(disk,0);
      try { return await update("SKL-11-failed"); }
      finally { if(fs.existsSync(disk) && diskOf().ino === before.disk.ino) fs.chmodSync(disk,mode); }
    };
    const failed=await fault();
    const during = {stamp:stampOf(),disk:diskOf(),state:await stateOf(research),processes:machineProcesses()};
    evidence("SKL-11-interrupted",during);
    expect(failed.item).toMatchObject({installedVersion:"1.0.0",update:"available",ready:false,updateFailure:{version:"1.0.1"}});
    expect(failed.item.updateFailure.message).toMatch(/virtual machine did not start/i);
    expect(failed.item.message).toContain(failed.item.updateFailure.message);
    expect(during.stamp.pins).toMatchObject({lima:"replacing",cli:"replacing",engine:"replacing"});
    expect(during.stamp.image).toEqual(before.stamp.image);
    expect(during.disk).toEqual(before.disk);
    expect(during.state).toBe("stopped");
    const refused=await rest("POST",`/computers/${research}/start`);
    await keptStopped(research,"no start while stamp is marked");
    const refusal={status:refused.status,state:await stateOf(research),note:(await item(research))?.note,bodyCode:refused.body?.code,processes:machineProcesses()};
    evidence("SKL-11-refusal",refusal);
    expect(refusal.processes).toEqual([]);
    // POST accepts the start asynchronously. The list records the provider's refusal.
    expect(refusal.status).toBe(200);
    expect(refusal.state).toBe("stopped");
    expect(refusal.note?.code).toBe("startFailed");
    expect(refusal.note?.message).toContain("Not set up: update it again in Settings");
    const retried=await update("SKL-11-retried");
    expect(retried.start.updateFailure).toBeNull();
    expect(retried.item).toMatchObject({state:"installed",installedVersion:"1.0.1",ready:true,updateFailure:null});
    const after={...await readBack(),disk:diskOf(),stamp:stampOf(),hostDockerCalls:node.hostDockerCalls()};
    evidence("SKL-11",{before,during,after});
    expect(after.versions.lima).toMatch(/2\.3\.1/);
    expect(after.versions).toMatchObject({dockerServer:"29.10.2",dockerClient:"29.10.2"});
    expect(after.stamp.image).toEqual(before.stamp.image);
    expect(after.stamp.pins).toEqual({lima:sha256Of(path.join(DOWNLOADS,"lima-2.3.1-Darwin-arm64.tar.gz")),
      cli:sha256Of(path.join(DOWNLOADS,"docker-29.10.2-darwin-aarch64.tgz")),
      engine:sha256Of(path.join(DOWNLOADS,"docker-29.10.2-linux-aarch64.tgz"))});
    expect(after.homeMount).toEqual(before.homeMount);
    expect(after.disk).toEqual(before.disk);
    expect(after.loggedIn).toBe(true);
    expect(after.files).toBe("kept-file\njust-written\n");
    expect(after.hostDockerCalls).toEqual([]);
    // Separately, a later release whose download cannot be read. Fail before any replacement.
    await publish("1.0.2",true);
    const media=path.join(DOWNLOADS, OLD.lima);
    const held=media+".held";
    expect(fs.existsSync(held)).toBe(false);
    const earlyFailure=async()=>{
      fs.renameSync(media,held);
      try { return await update("SKL-11-download"); }
      finally { fs.renameSync(held,media); }
    };
    const download=await earlyFailure();
    expect(download.item).toMatchObject({ready:true,installedVersion:"1.0.1",updateFailure:{version:"1.0.2"}});
    expect(download.item.updateFailure.message).toContain("Could not download");
    expect(stampOf()).toEqual(after.stamp);
    expect(diskOf()).toEqual(before.disk);
    const stillWorks=await readBack();
    evidence("SKL-11-still-works",{stillWorks,disk:diskOf(),stamp:stampOf(),hostDockerCalls:node.hostDockerCalls()});
    expect(stillWorks).toEqual({versions:after.versions,files:after.files,loggedIn:true,homeMount:after.homeMount});
    const removed=await extensionMutation(node.url,"removeExtension",COMPUTER_ENGINE_ID);
    expect(removed.errors??[]).toEqual([]);
    await until(async()=> (await extensionItem(node.url,COMPUTER_ENGINE_ID))?.state==="notInstalled","Removed",300_000);
    await engineStopped();
    const gone=(await getListing()).extensions.find((e: Json)=>e.id===COMPUTER_ENGINE_ID);
    expect(gone).toMatchObject({state:"notInstalled",updateFailure:null});
    expect(node.hostDockerCalls()).toEqual([]);
    createdIds.clear();
    evidence("SKL-11-remove",{gone,records:node.recordStates(),machine:fs.existsSync(node.shortDir),extension:fs.existsSync(node.extensionFolder)});
    expect(fs.existsSync(node.shortDir)).toBe(false);
  },VM_CASE);
CASE_END
