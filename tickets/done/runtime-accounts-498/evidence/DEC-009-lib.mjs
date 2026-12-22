// The test app's own window, over its loopback control port. Any email is masked inside the window, before it is returned.
import { createRequire } from "node:module";
const WebSocket = createRequire("/Users/normy/autobyteus_org/autobyteus-worktrees/runtime-accounts-498/autobyteus-server-ts/package.json")("ws");
export const connect = async () => {
  const tabs = await (await fetch("http://127.0.0.1:55051/json")).json();
  const tab = tabs.find((t) => t.url.includes("/renderer/index.html"));
  const ws = new WebSocket(tab.webSocketDebuggerUrl, { maxPayload: 1 << 28 }); await new Promise((r) => ws.on("open", r));
  let id = 0; const waiting = new Map();
  ws.on("message", (d) => { const j = JSON.parse(d); waiting.get(j.id)?.(j); waiting.delete(j.id); });
  const page = async (fn, ...args) => {
    const expression = `(async()=>{const mask=(s)=>s===undefined?null:JSON.parse(JSON.stringify(s).replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\\.[A-Za-z0-9-]+)+/g,"<email>"));return mask(await (${fn})(...${JSON.stringify(args)}))})()`;
    const n = ++id; const answer = new Promise((r) => waiting.set(n, r));
    ws.send(JSON.stringify({ id: n, method: "Runtime.evaluate", params: { expression, awaitPromise: true, returnByValue: true } }));
    const m = await answer;
    if (m.result?.exceptionDetails) throw new Error(String(m.result.exceptionDetails.exception?.description ?? m.result.exceptionDetails.text).replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+/g, "<email>").slice(0, 500));
    return m.result.result.value;
  };
  const gql = async (query, variables = {}) => {
    const answer = await page(async (query, variables) => (await fetch("http://127.0.0.1:55052/graphql", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ query, variables }) })).json(), query, variables);
    if (answer.errors) throw new Error(JSON.stringify(answer.errors).slice(0, 500));
    return answer.data;
  };
  return { page, gql, close: () => ws.close() };
};
