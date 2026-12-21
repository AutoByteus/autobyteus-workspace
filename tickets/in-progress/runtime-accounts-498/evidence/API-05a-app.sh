#!/usr/bin/env bash
# 2026-12-21 | Darwin arm64 Node 22.23.1 | bash API-05a-app.sh 011 | first run at 74aac57671; since IR-011 (SR-015) a changed
# account means a new conversation with the hand-over text, and the same account the same conversation without it.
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
cat "$(dirname "$0")/API-probe-prelude.ts" >"$f"
cat >>"$f" <<'TS'
kinds.push("codex_app_server");
beforeNode.push(async () => {
  await writeFixtureApplication(path.join(fake.root, "bundle"));
  vi.stubEnv("AUTOBYTEUS_APPLICATION_PACKAGE_ROOTS", path.join(fake.root, "bundle"));
  states.set("codex-turn", "complete"); states.set("codex-models", "gpt-5.6-luna");
});
import fsp from "node:fs/promises"; type Rec=Record<string,unknown>;
TS
sed -n '50,65p;136,171p' "$nat" | sed '/^  commands: {/a\
    inspect: async (input,context) => ({ status: (await context.agentExecution.get(input.bindingId))?.status ?? null, received: received.slice() }),
' | sed "s/runtimeKind: 'autobyteus'/runtimeKind: 'codex_app_server'/" | sed 's/const subscriptions = \[\];/const subscriptions = []; const received=[];/;s/onEvent: () => {}/onEvent: async e => { received.push(e.event.type) }, onClosed: async c => { received.push("CLOSED:"+c.reason) }/' >>"$f"
cat >>"$f" <<'TS'
it("CR-012: application uses the active account at input",async()=>{
  const workspace=path.join(fake.dataDir,"workspace");
  fs.mkdirSync(workspace,{recursive:true});
  const kind="codex_app_server";
  const added=await node.login(kind);
  const all=await node.client.post("{listApplications{id localApplicationId}}");
  const applicationId=all.data.listApplications.find((a:any)=>a.localApplicationId==="nat").id;
  const rest=async(route:string,body?:object)=>{
    const res=await fetch(new URL("/rest"+route,node.socketUrl("/").href.replace(/^ws/,"http")), {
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
    if(i>0 && pattern[i-1]!==pattern[i])expect((await node.actionsFor(kind)("use",account)).code).toBeNull();
    const inspect=async()=> JSON.stringify(await call("inspect",{bindingId}));
    console.log("API05a before input",i,"account",account===added?"added":"default","binding",await inspect());
    await call("say",{bindingId,text:"Parcel "+i});
    await until(()=>turns().length>i,"application input",15000);
    expect(turns()[i].account).toBe(account);
    const moved=i>0 && pattern[i-1]!==pattern[i];
    if(i>0)expect(turns()[i].threadId===turns()[i-1].threadId).toBe(!moved);
    expect(turns()[i].text.includes("runtime hand-over")).toBe(moved);
    console.log("API05a application",i,"account",account===added?"added":"default",moved?"new conversation, handed over":"same conversation, no hand-over");
    await new Promise(resolve=>setTimeout(resolve,2200));
    console.log("API05a after input",i,"binding",await inspect());
  }
}, 90000);
TS
echo "API-05a | $(date) | Darwin arm64 $(node -v) $(git rev-parse --short HEAD) + working tree | APP_PATTERN=$1"
(cd autobyteus-server-ts; env -i HOME="$h" TMPDIR="$h" PATH="$h/bin:$PATH" APP_PATTERN="$1" NODE_ENV=test CI=true node_modules/.bin/vitest run --config vitest.api498.config.ts --no-watch --reporter=verbose app-binding-498.e2e.test.ts)
