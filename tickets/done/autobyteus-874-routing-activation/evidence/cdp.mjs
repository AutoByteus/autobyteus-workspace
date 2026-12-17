// usage: node cdp.mjs <controlPort> <js expression (async allowed)> [screenshotPath]
const [port, expr, shot] = process.argv.slice(2);
const targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
const page = targets.find(t => t.type === 'page');
const ws = new WebSocket(page.webSocketDebuggerUrl);
let id = 0; const pending = new Map();
ws.onmessage = (m) => { const d = JSON.parse(m.data); if (pending.has(d.id)) { pending.get(d.id)(d); pending.delete(d.id); } };
await new Promise(r => ws.onopen = r);
const send = (method, params) => new Promise(r => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
if (expr && expr !== '-') {
  const res = await send('Runtime.evaluate', { expression: `(async()=>{${expr}})()`, awaitPromise: true, returnByValue: true });
  console.log(JSON.stringify(res.result?.result?.value ?? res.result, null, 1));
}
if (shot) { const s = await send('Page.captureScreenshot', { format: 'png' }); (await import('fs')).writeFileSync(shot, Buffer.from(s.result.data, 'base64')); console.log('shot', shot); }
ws.close();
