// An OpenAI-compatible endpoint on this computer, standing in for a model. It accepts only the given keys (so an answer
// proves that a key arrived), and plays the builder: "START <folder>" and "STOP <id>" become tool calls; it notes every
// tool result it is given.
import http from "node:http";

export const startFakeModel = (accepted) => new Promise((resolve) => {
  const seen = { requests: [], toolResults: [] };
  const server = http.createServer((request, response) => {
    let body = "";
    request.on("data", (chunk) => { body += chunk; });
    request.on("end", () => {
      const key = (request.headers.authorization ?? "").replace("Bearer ", "");
      const ok = accepted.has(key);
      seen.requests.push({ url: request.url, key: ok ? key.slice(0, 6) : "WRONG" });
      if (!ok) {
        response.writeHead(401, { "content-type": "application/json" });
        return response.end('{"error":{"message":"bad key"}}');
      }
      if (request.url.endsWith("/models")) {
        response.writeHead(200, { "content-type": "application/json" });
        return response.end(JSON.stringify({ object: "list", data: [{ id: "fake-1", object: "model", owned_by: "me" }] }));
      }
      const asked = JSON.parse(body);
      const last = asked.messages.at(-1);
      const text = typeof last?.content === "string" ? last.content : JSON.stringify(last?.content ?? "");
      let delta = { role: "assistant", content: "fake model answers" };
      const call = (name, args) => ({ role: "assistant", tool_calls: [{ index: 0, id: `c${Date.now()}`, type: "function",
        function: { name, arguments: JSON.stringify(args) } }] });
      if (last?.role === "tool") {
        seen.toolResults.push(text);
        delta = { role: "assistant", content: "done" };
      } else if (/^START /.test(text)) {
        delta = call("start_evaluation_instance", { agentPackages: [text.slice(6).split("\n")[0].trim()] });
      } else if (/^STOP /.test(text)) {
        delta = call("stop_evaluation_instance", { instanceId: text.slice(5).split("\n")[0].trim() });
      }
      const chunk = (d, finish) => `data: ${JSON.stringify({ id: "x", object: "chat.completion.chunk", created: 1, model: "fake-1",
        choices: [{ index: 0, delta: d, finish_reason: finish }] })}\n\n`;
      response.writeHead(200, { "content-type": "text/event-stream" });
      response.write(chunk(delta, null));
      response.write(chunk({}, delta.tool_calls ? "tool_calls" : "stop"));
      response.end("data: [DONE]\n\n");
    });
  });
  server.listen(0, "127.0.0.1", () => resolve({ port: server.address().port, seen, close: () => server.close() }));
});
