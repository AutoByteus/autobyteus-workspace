#!/usr/bin/env bash
# API-10g1 | 2026-12-21 | 9a8ea4c67a macOS arm64 Node 22.23.1 | DEC-010
# From repo root after frozen install and building shared dependencies:
# RUN_GROK_VERSIONS_E2E=1 bash tickets/in-progress/runtime-accounts-498/evidence/API-10g1-run.sh
# Local OIDC adapted from evidence/grok-identity/idp.mjs. No credential values or terminal output logged.
# Install once before fence; abort if the current download is not the observed release.
set -eu
test "${RUN_GROK_VERSIONS_E2E:-}" = 1 || exit 3
d=$(cd "$(mktemp -d)" && pwd -P)
trap 'rm -rf "$d"' EXIT
mkdir "$d/grok1"
(cd "$d/grok1" && env -i HOME="$PWD" TMPDIR="$PWD" PATH=/usr/bin:/bin:/usr/sbin:/sbin bash -ec 'curl -fsSL https://x.ai/cli/install.sh -o install.sh; bash install.sh')
cat >"$d/clean" <<'CLEAN'
set -eu
d=$(dirname "$0")
h=$(cd "$(mktemp -d "$d"/home.XXXXXX)" && pwd -P)
trap 'rm -rf "$h"' EXIT
mkdir "$h/bin"
for c in claude agy grok codex dsh; do ln -s /usr/bin/false "$h/bin/$c"; done
echo "$(date) | Darwin arm64 $(node -v) $(git rev-parse --short HEAD) + working tests"
echo 'env -i HOME=$h TMPDIR=$h PATH=$h/bin:$PATH COREPACK_HOME=$cache DOTENV_CONFIG_PATH=/dev/null' "$@"
env -i HOME="$h" TMPDIR="$h" PATH="$h/bin:$PATH" COREPACK_HOME="${COREPACK_HOME:-$HOME/.cache/node/corepack}" DOTENV_CONFIG_PATH=/dev/null "$@"
CLEAN
t=tickets/in-progress/runtime-accounts-498
a=autobyteus-server-ts/tests/e2e/runtime/runtime-management
f=$PWD/autobyteus-server-ts/account-grok1-498.e2e.test.ts
cfg=$PWD/autobyteus-server-ts/vitest.grok1-498.config.ts
test ! -e "$f" && test ! -e "$cfg" || exit 3
bin=$(realpath "$d/grok1/.grok/bin/grok")
case "$bin" in "$(realpath "$d")"/grok1/.grok/downloads/*) ;; *) exit 5;; esac
trap 'rm -f "$f" "$cfg"; rm -rf "$d"' EXIT
cat >"$cfg" <<'CONFIG'
import base from "./vitest.config";
export default {...base, test:{...base.test, include:["account-grok1-498.e2e.test.ts"]}};
CONFIG
sed '/^async function login(/,$d' "$a/runtime-accounts-graphql.e2e.test.ts" | sed 's|../../helpers/|./tests/e2e/helpers/|g;s|../../../../src/|./src/|g;s/  await recheck();/  await initializeLocal(); await recheck();/;s/^});$/},90000);/' | sed '1,32s/},90000);/});/' >"$f"
cat >>"$f" <<'PROBE'
import http from 'node:http'; import { generateKeyPairSync, sign, randomUUID } from 'node:crypto';
const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 }); let base = ''; const b = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const jwt = (c) => { const h = b({ alg: 'RS256', kid: 'k', typ: 'JWT' }) + '.' + b({ iss: base, aud: 'test-client', iat: Math.floor(Date.now() / 1000), exp: Math.floor(Date.now() / 1000) + 36000, ...c }); return h + '.' + sign('RSA-SHA256', Buffer.from(h), privateKey).toString('base64url') };
const codes = new Map(); const log = (l) => console.log('OIDC',l.split(' ')[0],l.split(' ')[1].split('/').at(-1));
const oidc=http.createServer((q, r) => { const u = new URL(q.url, base); let body = ''; q.on('data', (d) => body += d); q.on('end', () => { log(q.method + ' ' + u.pathname); const json = (o, s = 200) => { r.writeHead(s, { 'content-type': 'application/json' }); r.end(JSON.stringify(o)) };
  const user = () => { const n = who; return { sub: 'sub-' + n, email: n + '@x.example', email_verified: true, name: n } };
  if (u.pathname.endsWith('openid-configuration')) return json({ issuer: base, authorization_endpoint: base + '/authorize', token_endpoint: base + '/token', userinfo_endpoint: base + '/userinfo', jwks_uri: base + '/jwks', response_types_supported: ['code'], subject_types_supported: ['public'], id_token_signing_alg_values_supported: ['RS256'], code_challenge_methods_supported: ['S256'] });
  if (u.pathname === '/jwks') return json({ keys: [{ ...publicKey.export({ format: 'jwk' }), kid: 'k', use: 'sig', alg: 'RS256' }] });
  if (u.pathname === '/authorize') { const code = randomUUID(); codes.set(code, u.searchParams.get('nonce')); const to = new URL(u.searchParams.get('redirect_uri')); if(!['localhost','127.0.0.1','[::1]'].includes(to.hostname))return json({},403); to.searchParams.set('code', code); to.searchParams.set('state', u.searchParams.get('state')); r.writeHead(302, { location: to.href }); return r.end() }
  if (u.pathname === '/token') { const p = new URLSearchParams(body); const nonce = codes.get(p.get('code')) ?? undefined; return json({ access_token: jwt(user()), id_token: jwt({ ...user(), nonce }), refresh_token: 'invented', token_type: 'Bearer', expires_in: 36000 }) }
  if (u.pathname === '/userinfo') return json(user()); json({}, 404) }) });

import { once } from "node:events";
import { execFileSync } from "node:child_process";
import { startGrokLocalModel } from "./tests/support/grok-local-model.js";
let model:Awaited<ReturnType<typeof startGrokLocalModel>>;
let who="own";
const binary=process.env.PROBE_EXECUTABLE!;
const workspace=path.join(fake.root,"workspace");
let phase="sign-in";
const audit:{expected:boolean;unsolicited:boolean}[]=[];
const proxy=http.createServer(async(req,res)=>{
  let raw="";
  for await (const chunk of req.setEncoding("utf8")) raw+=chunk;
  const route=new URL(req.url!,"http://127.0.0.1").pathname;
  if(req.method==="POST"){
    if(route.endsWith("/responses")||route.endsWith("/completions")){
      const body=JSON.parse(raw);
      const inputs=body.input??body.messages;
      const users=Array.isArray(inputs)?inputs.filter((m:any)=>m.role==="user").map((m:any)=>JSON.stringify(m.content)):[JSON.stringify(inputs)];
      const classify=(t:string)=> {
        if(t.includes("FIRST_498"))return "first";
        if(t.includes("Follow up"))return "second";
        if(t.includes("fixture498"))return "skill";
        if(t.includes("system-reminder"))return "system-reminder";
        if(["context","date","task","mode","workspace","tools"].every(term=>t.toLowerCase().includes(term)))return "workspace-context";
        return "unexpected";
      };
      const classes=users.map(classify);
      const prompts=classes.filter((c:string)=>c==="first"||c==="second");
      const expected=(phase==="added turn" && prompts.join()==="first")||
        (phase==="own turn" && ["second","first,second"].includes(prompts.join()));
      const unsolicited=classes.includes("unexpected")||users.some((t:string)=>t.includes("whoami"));
      audit.push({expected,unsolicited});
      console.log("DEC010 model POST",audit.length,phase,route,"tools",body.tools?.length??0,"classes",JSON.stringify(classes),"expected",expected,"unexpected",unsolicited);
    }else if(raw.includes("whoami"))audit.push({expected:false,unsolicited:true});
  }
  if(!["/v1/responses","/v1/chat/completions","/v1/models"].includes(route)){res.writeHead(404).end("{}");return;}
  const upstream=http.request(new URL(route,model.url),{method:req.method,headers:{"content-type":"application/json"}},r=>{res.writeHead(r.statusCode!,r.headers);r.pipe(res);});
  upstream.on("error",()=>res.destroy());upstream.end(raw);
});
async function bind(server:http.Server){
  server.listen(0,"127.0.0.1");await once(server,"listening");
  return "http://127.0.0.1:"+(server.address() as any).port;
}
async function initializeLocal(){
  expect(process.env.RUN_GROK_VERSIONS_E2E).toBe("1");
  expect(process.env.HOME).toBe(fake.root);
  expect(process.env.GROK_AUTH_PATH).toBeUndefined();
  fs.mkdirSync(workspace);
  const skills=path.join(fake.root,".grok","skills","fixture498");
  fs.mkdirSync(skills,{recursive:true});
  fs.writeFileSync(path.join(skills,"SKILL.md"),"---\nname: fixture498\ndescription: Check the status of an invented parcel.\n---\nUse the fixture.");
  base=await bind(oidc);
  model=await startGrokLocalModel("unused");
  vi.stubEnv("GROK_OIDC_ISSUER",base);
  vi.stubEnv("GROK_OIDC_CLIENT_ID","test-client");
  vi.stubEnv("GROK_CLI_CHAT_PROXY_BASE_URL",(await bind(proxy))+"/v1");
  vi.stubEnv("GROK_DISABLE_AUTOUPDATER","1");
  vi.stubEnv("GROK_BUILD_COMMAND",binary);
  const browser=path.join(fake.binDir,"open");
  fs.writeFileSync(browser,`#!/bin/sh
for url; do case "$url" in
  "${base}/authorize"*) exec /usr/bin/curl -fsSL --max-redirs 1 --max-time 10 "$url" -o /dev/null ;;
esac; done
exit 49
`,{mode:0o700});
  vi.stubEnv("BROWSER",browser);
  const version=execFileSync(binary,["--version"],{cwd:workspace,env:process.env,encoding:"utf8"}).trim();
  expect(version).toContain("1.0.116");console.log("DEC010 version",version);
}
it.runIf(process.env.RUN_GROK_VERSIONS_E2E==="1")("DEC-010: own and added Grok 1.x via product login",async()=>{
  const kind="grok_build";
  const action=actionsFor(kind);
  const row=async()=>(await client.rows())[kind]!;
  console.log("DEC010 initial",(await row()).accounts.map(a=>a.state));
  expect((await row()).accounts[0]?.state).toBe("SIGNED_OUT");
  for (who of ["own","added"]){
    if(who==="own")expect(await client.mutate("startAgentRuntimeSignIn",kind,"default")).toMatchObject({data:{startAgentRuntimeSignIn:{code:null}}});
    else expect((await action("add")).code).toBeNull();
    const w=attach(kind);
    try{
      await until(async()=> (await row()).operation?.state!=="RUNNING","local sign-in",30000);
      const current=await row();
      console.log("DEC010 login",who,current.operation?.state,current.operation?.outcome,"ptyEnded",w.ended);
      expect(w.ended).toBe(true);
      expect(current.operation?.state).toBe("FINISHED");
      expect(current.accounts.some(a=>a.email===who+"@x.example" && a.state==="SIGNED_IN")).toBe(true);
    }finally{w.socket.terminate();}
  }
  const both=(await row()).accounts;
  expect(both).toMatchObject([{active:true,email:"own@x.example"},{active:false,email:"added@x.example"}]);
  const id=both[1]!.id;
  expect((await action("use",id)).code).toBeNull();
  expect((await row()).accounts[1]?.active).toBe(true);
  console.log("DEC010 verified both distinct synthetic identities; added active; prior model calls",audit.length);
  expect(audit).toHaveLength(0);
  phase="launch";
  model.steps.push({name:"use_tool",args:{tool_name:"autobyteus_agent_tools__list_available_agents",tool_input:{}}},"ANSWER_498","SECOND_498");
  let runId:string|undefined;
  try {
    async function definition(name:string) {
      const result=await client.post("mutation($input:CreateAgentDefinitionInput!){createAgentDefinition(input:$input){id}}",{input:{name,role:"assistant",description:"local",instructions:"Remember INSTRUCTION_498",toolNames:["list_available_agents"]}});
      return result.data.createAgentDefinition.id;
    }
    await definition("PeerFixture498");
    const result=await client.post("mutation($input:CreateAgentRunInput!){createAgentRun(input:$input){success message runId}}",{input:{
      agentDefinitionId:await definition("CallerFixture498"),workspaceRootPath:workspace,runtimeKind:kind,llmModelIdentifier:"grok-4.7",autoExecuteTools:true}});
    const run=result.data.createAgentRun;
    expect(run.success,run.message).toBe(true);
    runId=run.runId;
    const socket=new WebSocket(new URL("/ws/agent/"+runId,baseUrl.href.replace(/^http/,"ws")));
    const frames:AgentStreamFrame[]=[];
    socket.on("message", data=>frames.push(...agentStreamFramesOf(JSON.parse(String(data)))));
    try {
      await waitConnected(frames);
      for(const [index,content] of ["FIRST_498","Follow up"].entries()){
        phase=index===0?"added turn":"own turn";
        sendE2eSendMessageCommand(socket,{agent_run_id:runId!,content});
        await until(()=>frames.filter(f=>["TURN_FAILED","TURN_COMPLETED","ERROR"].includes(f.type)).length>index, "turn",45000);
        const err=frames.find(f=>f.type==="TURN_FAILED"||f.type==="ERROR");
        console.log("DEC010 turn",index,frames.map(f=>f.type).slice(-20),err?.payload.code);
        const requests=model.requests.map(r=>JSON.stringify(r));
        console.log("DEC010 observations",requests.map(t=>["INSTRUCTION_498","USER_498","fixture498","PeerFixture498","FIRST_498","Follow up"].filter(m=>t.includes(m))));
        expect(err?.type).toBeUndefined();
        if(index===0) {
          for(const marker of ["INSTRUCTION_498","fixture498"])expect(requests[0]?.includes(marker)).toBe(true);
          expect(frames.some(f=>f.type==="TOOL_EXECUTION_SUCCEEDED")).toBe(true);
          expect(requests[1]?.includes("PeerFixture498")).toBe(true);
          expect(JSON.stringify(frames).includes("ANSWER_498")).toBe(true);
          phase="switch";
          expect((await action("use","default")).code).toBeNull();
        }else{
          expect(requests.at(-1)?.includes("FIRST_498")).toBe(true);
          expect(JSON.stringify(frames).includes("SECOND_498")).toBe(true);
          expect(requests.at(-1)?.includes("Follow up")).toBe(true);
        }
      }
    }finally{socket.terminate();}
  }finally{
    phase="terminate";
    if(runId)await client.post("mutation($id:String!){terminateAgentRun(agentRunId:$id){success}}",{id:runId});
  }
  phase="remove and recheck";
  const warnings=vi.spyOn(console,"warn");
  try{
    expect((await action("remove",id)).code).toBeNull();
    expect(warnings.mock.calls.some(args=>args[0]==="RUNTIME_SIGN_OUT_FAILED")).toBe(false);
  }finally{warnings.mockRestore();}
  await recheck();
  expect((await row()).accounts).toMatchObject([{id:"default",state:"SIGNED_IN",active:true,email:"own@x.example"}]);
  expect(fs.existsSync(path.join(fake.dataDir,"agent-runtime-accounts",kind,id))).toBe(false);
  console.log("DEC010 Remove: added gone, own verified again.");
  expect(model.requests).toHaveLength(3);
  expect(audit.length).toBeGreaterThanOrEqual(3);
  console.log("DEC010 agent requests",model.requests.length,"all model requests",audit.length,"logout failure absent");
  expect(audit.every(item=>item.expected && !item.unsolicited)).toBe(true);
},120000);
afterAll(async()=>{
    await model?.close();
    proxy.closeAllConnections();proxy.close();
    oidc.closeAllConnections();oidc.close();
});
PROBE
sb=$d/isolate.sb
cat "$t/evidence/architecture-review-007/no-network.sb" >"$sb"
cat >>"$sb" <<PROFILE

(deny file-read* file-write* (subpath "$HOME/.grok") (subpath "$HOME/Library/Keychains"))
(deny process-exec (literal "/usr/bin/security") (literal "/usr/bin/open"))
(deny mach-lookup (global-name "com.apple.securityd") (global-name "com.apple.coreservices.launchservicesd"))
PROFILE
cd autobyteus-server-ts
bash "$d/clean" env PROBE_EXECUTABLE="$bin" RUN_GROK_VERSIONS_E2E=1 NODE_ENV=test CI=true sandbox-exec -f "$sb" bash -ec '
node -e "require(\"net\").connect(443,\"192.0.2.1\").on(\"connect\",()=>process.exit(3)).on(\"error\",e=>{console.log(\"outside DENIED\",e.code);if(e.code!==\"EPERM\")process.exit(4)})"
node_modules/.bin/vitest run --config vitest.grok1-498.config.ts --no-watch --reporter=verbose account-grok1-498.e2e.test.ts
'
