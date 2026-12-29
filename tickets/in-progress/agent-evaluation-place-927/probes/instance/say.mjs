import fs from "node:fs"; const [d, text] = process.argv.slice(2); const h = JSON.parse(fs.readFileSync(d + "/host.json")); const run = fs.readFileSync(d + "/run", "utf8"); const c = fs.readFileSync(d + "/credential", "utf8");
const ws = new WebSocket(`ws://127.0.0.1:${h.port}/ws/agent/${run}`, { headers: { Authorization: `Bearer ${c}` } }); let sent = false; const id = "m" + Date.now(); let types = [];
ws.onmessage = ({ data }) => { const e = JSON.parse(data); types.push(e.type); if (e.type === "CONNECTED" && !sent) { sent = true; ws.send(JSON.stringify({ type: "SEND_MESSAGE", payload: { content: text, context_file_paths: [], image_urls: [], message_id: id, dedupe_key: id } })); } };
setTimeout(() => { console.log([...new Set(types)].join(" ")); process.exit(0); }, 8000);
