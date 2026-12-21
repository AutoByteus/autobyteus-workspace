#!/usr/bin/env bash
# 2026-12-21 | Darwin arm64 Node 22.23.1 | 74aac57671 and 2dce1180f8 | bash API-05a-app.sh 011
# API-05a: macOS from repository root after test:integration:prepare.
# Run with 000 (control), 011 (Switch) or 010 (Switch and back).
set -eu
case "${1:-}" in 000|011|010) ;; *) exit 2 ;; esac
h=$(cd "$(mktemp -d)" && pwd -P)
mkdir "$h/bin"
for c in claude agy grok codex dsh; do ln -s /usr/bin/false "$h/bin/$c"; done

a=autobyteus-server-ts/tests/e2e/runtime/runtime-management
nat="$a/../../applications/autobyteus-runtime/native-application-tool-search.e2e.test.ts"
f=autobyteus-server-ts/app-binding-498.e2e.test.ts
cfg=autobyteus-server-ts/vitest.api498.config.ts
test ! -e "$f" && test ! -e "$cfg" || exit 3
trap 'rm -f "$f" "$cfg"; rm -rf "$h"' EXIT
cat >"$cfg" <<'CONFIG'
import base from "./vitest.config";
export default {...base, test:{...base.test, include:["app-binding-498.e2e.test.ts"]}};
CONFIG
sed '/^it.each(providers)/,$d' "$a/runtime-accounts-graphql.e2e.test.ts" | sed '/appConfigProvider.config.setCustomAppDataDir/i\
  await writeFixtureApplication(path.join(fake.root,"bundle"));\
  fs.appendFileSync(path.join(fake.dataDir,".env"),"AUTOBYTEUS_APPLICATION_PACKAGE_ROOTS="+path.join(fake.root,"bundle")+"\\n");\
  states.set("codex-turn","complete"); states.set("codex-track-accounts","yes");states.set("codex-models","gpt-5.6-luna");
' >"$f"
echo 'import fsp from "node:fs/promises"; type Rec=Record<string,unknown>;' >>"$f"
sed -n '50,65p;136,171p' "$nat" | sed '/^  commands: {/a\
    inspect: async (input,context) => ({ status: (await context.agentExecution.get(input.bindingId))?.status ?? null, received: received.slice() }),
' | sed "s/runtimeKind: 'autobyteus'/runtimeKind: 'codex_app_server'/" | sed 's/const subscriptions = \[\];/const subscriptions = []; const received=[];/;s/onEvent: () => {}/onEvent: async e => { received.push(e.event.type) }, onClosed: async c => { received.push("CLOSED:"+c.reason) }/' >>"$f"
cat >>"$f" <<'TS'
it("CR-012: application uses the active account at input",async()=>{
  const workspace=path.join(fake.dataDir,"workspace");
  fs.mkdirSync(workspace,{recursive:true});
  const kind="codex_app_server";
  const added=await login(kind);
  const all=await client.post("{listApplications{id localApplicationId}}");
  const applicationId=all.data.listApplications.find((a:any)=>a.localApplicationId==="nat").id;
  const rest=async(route:string,body?:object)=>{
    const res=await sources.realFetch(new URL("/rest"+route,baseUrl), {
      method:body?"POST":"GET",headers:body?{"Content-Type":"application/json"}:{},body:body?JSON.stringify(body):undefined});
    const result=await res.json() as any;
    console.log("API05a",route.split("/").at(-1),res.status);
    expect(res.ok,JSON.stringify(result)).toBe(true);
    return result;
  };
  const pathId="/applications/"+encodeURIComponent(applicationId);
  expect((await rest(pathId+"/backend/ensure-ready",{})).state).toBe("ready");
  const {pagePath}=await rest(pathId+"/page");
  const call=async(name:string,input:object)=>(await rest(pagePath+"/backend/commands/"+name,{requestContext:{applicationId},input})).result;
  const {bindingId}=await call("start",{id:"launch498",agent:"finder",model:"gpt-5.6-luna",workspace});
  const turns=()=> (states.read("turns.jsonl")??"").split("\n").filter(Boolean).map(line=>JSON.parse(line));
  const pattern=process.env.APP_PATTERN!;
  console.log("API05a pattern",pattern);
  for (const [i,account] of [...pattern].map(c=>c==="1"?added:"default").entries()){
    if(i>0 && pattern[i-1]!==pattern[i])expect((await actionsFor(kind)("use",account)).code).toBeNull();
    const inspect=async()=> JSON.stringify(await call("inspect",{bindingId}));
    console.log("API05a before input",i,"account",account===added?"added":"default","binding",await inspect());
    await call("say",{bindingId,text:"Parcel "+i});
    await until(()=>turns().length>i,"application input",15000);
    expect(turns()[i].account).toBe(account);
    expect(turns()[i].threadId).toBe(turns()[0].threadId);
    console.log("API05a application",i,"account",account===added?"added":"default","thread unchanged");
    await new Promise(resolve=>setTimeout(resolve,2200));
    console.log("API05a after input",i,"binding",await inspect());
  }
}, 90000);
TS
sed -i '' 's|../../helpers/|./tests/e2e/helpers/|g;s|../../../../src/|./src/|g' "$f"
echo "API-05a | $(date) | Darwin arm64 $(node -v) $(git rev-parse --short HEAD) + working tree | APP_PATTERN=$1"
(cd autobyteus-server-ts; env -i HOME="$h" TMPDIR="$h" PATH="$h/bin:$PATH" APP_PATTERN="$1" NODE_ENV=test CI=true node_modules/.bin/vitest run --config vitest.api498.config.ts --no-watch --reporter=verbose app-binding-498.e2e.test.ts)
