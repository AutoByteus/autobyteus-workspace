// Raw CDP helper (API/E2E probe): `node cdp.mjs <port> <js expression>` evaluates in the main renderer page and prints
// the JSON result. Uses the clone's `ws`.
import { createRequire } from "node:module";
const require = createRequire("/tmp/661-api/r16/clone/autobyteus-server-ts/package.json");
const WebSocket = require("ws");

export const pages = async (port) => (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).filter((t) => t.type === "page");
export const evaluate = async (wsUrl, expression) => new Promise((resolve, reject) => {
  const ws = new WebSocket(wsUrl, { perMessageDeflate: false });
  ws.on("open", () => ws.send(JSON.stringify({ id: 1, method: "Runtime.evaluate", params: { expression: `(async () => { return (${expression}); })()`, awaitPromise: true, returnByValue: true, userGesture: true } })));
  ws.on("message", (raw) => { const m = JSON.parse(String(raw)); if (m.id === 1) { ws.close(); m.result?.exceptionDetails ? reject(new Error(JSON.stringify(m.result.exceptionDetails).slice(0, 800))) : resolve(m.result?.result?.value); } });
  ws.on("error", reject);
});

if (process.argv[1]?.endsWith("cdp.mjs") && process.argv[2]) {
  const list = await pages(process.argv[2]);
  if (!process.argv[3]) { console.log(JSON.stringify(list.map((p) => ({ url: p.url, title: p.title })), null, 1)); process.exit(0); }
  const page = list.find((p) => p.url.includes(process.argv[4] ?? "")) ?? list[0];
  console.log(JSON.stringify(await evaluate(page.webSocketDebuggerUrl, process.argv[3]), null, 1));
}
