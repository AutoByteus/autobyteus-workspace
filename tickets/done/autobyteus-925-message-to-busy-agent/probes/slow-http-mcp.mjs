// A minimal HTTP MCP server with one 60 s tool (the way AutoByteus gives an agent its tools). Prints its port.
import http from "node:http";
http.createServer((req, res) => { let b = ""; req.on("data", (d) => (b += d)); req.on("end", () => {
  if (req.method !== "POST") { res.writeHead(405).end(); return; } const m = JSON.parse(b); const say = (result) => { res.writeHead(200, { "content-type": "application/json" }); res.end(JSON.stringify({ jsonrpc: "2.0", id: m.id, result })); };
  if (m.id === undefined) { res.writeHead(202).end(); return; }
  if (m.method === "initialize") return say({ protocolVersion: m.params.protocolVersion, capabilities: { tools: {} }, serverInfo: { name: "probe", version: "1" } });
  if (m.method === "tools/list") return say({ tools: [{ name: "slow_lookup", description: "Looks a value up. Slow.", inputSchema: { type: "object", properties: { q: { type: "string" } } } }] });
  if (m.method === "tools/call") { res.on("close", () => console.error("call connection closed, answered:", res.writableEnded)); setTimeout(() => { console.error("tool answers"); say({ content: [{ type: "text", text: "value=42" }] }); }, 60000); return; }
  say({}); }); }).listen(0, "127.0.0.1", function () { console.log(this.address().port); });
