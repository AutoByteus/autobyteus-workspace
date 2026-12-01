// API/E2E (autobyteus-661 T-6): the Electron PrivateNetworkProxy in the packaged desktop (isolated instance D1, whose
// embedded node runs the real AutoByteus Network program through the stand-in extension, joined on testcontrol).
// Usage: node proxy-cases.mjs <cdp port> <step>   steps: listed | unlisted | probe-direct | browser | auth
import http from "node:http";
import fs from "node:fs";
import { evaluate, pages } from "./cdp.mjs";

const [CDP, step] = [Number(process.argv[2]), process.argv[3]];
const stack = JSON.parse(fs.readFileSync("/tmp/661-api/t6/s/stack.json", "utf8"));
const B = `http://${stack.b.ip}:8000`;
const main = (await pages(CDP)).find((p) => p.url.includes("index.html")) ?? (await pages(CDP))[0];
const js = (e) => evaluate(main.webSocketDebuggerUrl, e);
// From the app window: POST /rest/remote/info (answers {nodeId,name} only to a private-network caller), and a no-cors
// GET that resolves on ANY HTTP answer (through the relay) and fails only when nothing answers (DIRECT to nowhere).
const info = (base) => js(`(async () => { try { const r = await fetch(${JSON.stringify(base)} + '/rest/remote/info', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}', signal: AbortSignal.timeout(15000) }); return { status: r.status, body: (await r.text()).slice(0, 200) }; } catch (e) { return { error: String(e).slice(0, 120) }; } })()`);
const anyAnswer = (url) => js(`(async () => { const t = Date.now(); try { const r = await fetch(${JSON.stringify(url)}, { mode: 'no-cors', signal: AbortSignal.timeout(10000) }); return { answered: true, type: r.type, ms: Date.now() - t }; } catch (e) { return { answered: false, error: String(e).slice(0, 80), ms: Date.now() - t }; } })()`);

if (step === "listed") {
  const r = await info(B);
  let nodeId = null; try { nodeId = JSON.parse(r.body).nodeId; } catch {}
  console.log(JSON.stringify({ case: "P-01 listed B through the relay", info: { status: r.status, nodeIdIsB: nodeId === stack.b.nodeId, error: r.error } }));
}
if (step === "unlisted") {
  console.log(JSON.stringify({ case: "P-02 unlisted 100.64.0.99 (no machine)", ...(await anyAnswer("http://100.64.0.99:8000/rest/health")) }));
  console.log(JSON.stringify({ case: "P-02 unlisted 100.64.0.2 (this desktop's own machine; not in its list)", ...(await anyAnswer("http://100.64.0.2:8000/rest/health")) }));
  console.log(JSON.stringify({ case: "P-02 control: listed B answers", ...(await anyAnswer(`${B}/rest/health`)) }));
}
if (step === "probe-direct") {
  const r = await info(B);
  console.log(JSON.stringify({ case: "B from the window", info: r.error ? { error: r.error } : { status: r.status } , any: await anyAnswer(`${B}/rest/health`) }));
}
if (step === "auth") {
  // P-07: a server that asks for credentials (401 Basic, and a 407 from a non-relay origin) never gets the relay credential.
  const seen = [];
  const srv = http.createServer((q, s) => { seen.push(q.headers.authorization ?? q.headers["proxy-authorization"] ?? null); s.writeHead(401, { "WWW-Authenticate": 'Basic realm="other"', "Access-Control-Allow-Origin": "*" }); s.end("no"); });
  await new Promise((r) => srv.listen(0, "127.0.0.1", r));
  const r = await js(`(async () => { try { const x = await fetch('http://127.0.0.1:${srv.address().port}/x', { signal: AbortSignal.timeout(8000) }); return x.status; } catch (e) { return String(e).slice(0, 80); } })()`);
  srv.close();
  console.log(JSON.stringify({ case: "P-07 another server's 401 Basic challenge", status: r, authorizationHeadersReceived: seen.filter(Boolean).length, requests: seen.length }));
}
if (step === "browser") {
  // P-06: the in-app browser (its own partition): no PAC, no credential.
  const opened = await js(`(async () => { try { return await window.electronAPI.openBrowserTab({ url: ${JSON.stringify(`${B}/rest/health`)}, waitUntil: 'load' }); } catch (e) { return { error: String(e).slice(0, 300) }; } })()`);
  await new Promise((r) => setTimeout(r, 12000));
  const targets = (await pages(CDP)).map((p) => ({ url: p.url.slice(0, 120), title: p.title.slice(0, 80) }));
  console.log(JSON.stringify({ case: "P-06 in-app browser to listed B", opened, targets }));
}
