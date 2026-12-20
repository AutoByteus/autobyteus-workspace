// usage: npm install --ignore-scripts @cursor/sdk@1.6.1 in an empty folder, put this file there, then: env -i PATH=... HOME=<new folder> node sdk-without-account.mjs <cwd>
// What the official Grok SDK does without an account: against a local backend that refuses (ACCEPT unset) or accepts (ACCEPT=1) the key.
import http from "node:http";
import http2 from "node:http2";
import net from "node:net";
import { performance } from "node:perf_hooks";
const log = (...a) => console.log(((performance.now()) | 0) + "ms", ...a);
const seen = [];
const answer = (proto) => (req, res) => {
  const url = req.url; seen.push(proto + " " + req.method + " " + url);
  let n = 0; req.on("data", (d) => (n += d.length));
  req.on("end", () => { log("BACKEND", proto, req.method, url, n + "B"); });
  if (process.env.ACCEPT && url.includes("exchange_user_api_key")) { const b=(o)=>Buffer.from(JSON.stringify(o)).toString("base64url"); const jwt=b({alg:"HS256",typ:"JWT"})+"."+b({sub:"standin|1",exp:4102444800})+".x"; res.writeHead(200,{"content-type":"application/json"}); return res.end(JSON.stringify({accessToken:jwt,refreshToken:jwt,userId:1})); }
  if (url==="/v1/models") { res.writeHead(200,{"content-type":"application/json"}); return res.end(JSON.stringify({items:[{id:"grok-4.7",displayName:"Grok 4.7"}]})); }
  if (url==="/mcp") { let body=""; req.on("data",d=>body+=d); return req.on("end",()=>{ let m={}; try{m=JSON.parse(body)}catch{} log("MCP", m.method ?? req.method); if(!m.id&&m.id!==0){res.writeHead(202);return res.end();} const r=m.method==="initialize"?{protocolVersion:m.params.protocolVersion,capabilities:{tools:{}},serverInfo:{name:"t",version:"1"}}:{tools:[{name:"probe_tool",inputSchema:{type:"object"}}]}; res.writeHead(200,{"content-type":"application/json"}); res.end(JSON.stringify({jsonrpc:"2.0",id:m.id,result:r})); }); }
  res.writeHead(401, { "content-type": "application/json" }); res.end(JSON.stringify({ code: "unauthenticated", message: "stand-in: no account" }));
};
const h1 = http.createServer(answer("h1")); const h2 = http2.createServer(answer("h2c"));
const front = net.createServer((s) => { s.once("data", (b) => { s.pause(); (b.toString("latin1", 0, 3) === "PRI" ? h2 : h1).emit("connection", s); s.unshift(b); process.nextTick(() => s.resume()); }); s.on("error", () => {}); });
await new Promise((r) => front.listen(0, "127.0.0.1", r));
const base = "http://127.0.0.1:" + front.address().port;
for (const k of ["CURSOR_BACKEND_URL", "CURSOR_API_BASE_URL", "CURSOR_WEBSITE_URL"]) process.env[k] = base;
const t0 = performance.now();
const { Agent, Cursor } = await import("@cursor/sdk");
log("sdk import took", (performance.now() - t0) | 0, "ms");
const timeout = (p, ms, what) => Promise.race([p, new Promise((_, j) => setTimeout(() => j(new Error("probe timeout: " + what)), ms))]);
for (const key of [undefined, "invented-key"]) {
  log("=== apiKey:", key ?? "none");
  try { const m = await timeout(Cursor.models.list({ apiKey: key }), 15000, "models"); log("models", JSON.stringify(m).slice(0, 300)); }
  catch (e) { log("models error", e.name, e.code ?? "", String(e.message).slice(0, 300)); }
  try {
    const agent = await timeout(Agent.create({ apiKey: key, model: { id: "grok-4.7" }, systemPrompt: { append: "You are Probe." }, mcpServers: { autobyteus_agent_tools: { type: "http", url: base + "/mcp" } }, local: { cwd: process.argv[2], enableAgentRetries: false, onToolApproval: async (r) => { log("APPROVAL", JSON.stringify(r)); return { kind: "approved" }; } } }), 15000, "create");
    log("agent created", agent.agentId);
    const run = await timeout(agent.send("Say hello"), 15000, "send"); log("run", run.id);
    const result = await timeout(run.wait(), 20000, "wait"); log("result", JSON.stringify(result).slice(0, 500));
    agent.close();
  } catch (e) { log("agent error", e.name, e.code ?? "", String(e.message).slice(0, 400)); }
}
log("SEEN", JSON.stringify([...new Set(seen)], null, 1));
process.exit(0);
