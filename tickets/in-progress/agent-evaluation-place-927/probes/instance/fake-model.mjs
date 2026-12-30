// An OpenAI-compatible endpoint on this computer. Refuses any other key, so an answer proves that the key arrived.
import http from "node:http";
export const startFakeModel = (key, seen) => new Promise((resolve) => {
  const s = http.createServer((q, r) => { let b = ""; q.on("data", (c) => { b += c; }); q.on("end", () => {
    const ok = q.headers.authorization === `Bearer ${key}`; seen.push(`${q.method} ${q.url} ${ok ? "right key" : "WRONG KEY"}`);
    if (!ok) { r.writeHead(401, { "content-type": "application/json" }); return r.end('{"error":{"message":"bad key"}}'); }
    if (q.url.endsWith("/models")) { r.writeHead(200, { "content-type": "application/json" }); return r.end(JSON.stringify({ object: "list", data: [{ id: "fake-1", object: "model", owned_by: "me" }] })); }
    const body = JSON.parse(b); const tools = (body.tools ?? []).map((t) => t.function?.name);
    const wantsWork = body.messages.at(-1)?.role === "user" && JSON.stringify(body.messages.at(-1)).includes("LONG COMMAND");
    const bash = tools.find((t) => /bash/.test(t));
    const delta = wantsWork && bash ? { role: "assistant", tool_calls: [{ index: 0, id: "c1", type: "function", function: { name: bash, arguments: JSON.stringify({ command: "sleep 3927" }) } }] } : { role: "assistant", content: "fake model answers" };
    const chunk = (d, f) => `data: ${JSON.stringify({ id: "x", object: "chat.completion.chunk", created: 1, model: "fake-1", choices: [{ index: 0, delta: d, finish_reason: f }] })}\n\n`;
    r.writeHead(200, { "content-type": "text/event-stream" }); r.write(chunk(delta, null)); r.write(chunk({}, delta.tool_calls ? "tool_calls" : "stop")); r.end("data: [DONE]\n\n");
  }); });
  s.listen(0, "127.0.0.1", () => resolve({ port: s.address().port }));
});
