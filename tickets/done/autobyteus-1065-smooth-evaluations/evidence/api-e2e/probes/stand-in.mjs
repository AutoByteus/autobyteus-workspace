// A stand-in OpenAI-compatible model. An order in a message makes it call a real tool; anything else is answered after
// 1.5 s with the message's last line, so that a run's answer can be told from another's.
import { randomUUID } from "node:crypto";
import { createServer } from "node:http";

export const startStandIn = async () => {
  const toolResults = [];
  const server = createServer((request, response) => {
    let body = "";
    request.on("data", (chunk) => { body += chunk; });
    request.on("end", async () => {
      const json = (status, value) => { response.writeHead(status, { "content-type": "application/json" }); response.end(JSON.stringify(value)); };
      if (request.url.endsWith("/models")) return json(200, { object: "list", data: [{ id: "model-a", object: "model", owned_by: "stand-in" }] });
      const last = JSON.parse(body).messages.at(-1);
      const text = typeof last.content === "string" ? last.content : (last.content ?? []).map((part) => part.text ?? "").join("\n");
      const order = /^(START|SH|FAIL|STOP)(?: (.+))?$/m.exec(text);
      const call = (name, args) => ({ role: "assistant", tool_calls: [{ index: 0, id: `call_${randomUUID()}`, type: "function", function: { name, arguments: JSON.stringify(args) } }] });
      let delta;
      if (last.role === "tool") { toolResults.push(text); delta = { role: "assistant", content: `tool done: ${text.slice(0, 40)}` }; }
      else if (order?.[1] === "START") delta = call("start_evaluation_instance", { agentPackages: [order[2].trim()] });
      else if (order?.[1] === "STOP") delta = call("stop_evaluation_instance", { instanceId: order[2].trim() });
      else if (order?.[1] === "SH") delta = call("run_bash", { command: order[2].trim() });
      else if (order?.[1] === "FAIL") return json(400, { error: { message: "stand-in refuses this request" } });
      else { await new Promise((resolve) => setTimeout(resolve, 1_500)); delta = { role: "assistant", content: `answer to ${text.trim().split("\n").at(-1).slice(0, 60)}` }; }
      response.writeHead(200, { "content-type": "text/event-stream" });
      for (const [part, finish] of [[delta, null], [{}, delta.tool_calls ? "tool_calls" : "stop"]]) {
        response.write(`data: ${JSON.stringify({ id: "x", object: "chat.completion.chunk", created: 1, model: "model-a", choices: [{ index: 0, delta: part, finish_reason: finish }] })}\n\n`);
      }
      response.end("data: [DONE]\n\n");
    });
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  return { baseUrl: `http://127.0.0.1:${server.address().port}/a/v1`, toolResults, close: () => { server.closeAllConnections(); server.close(); } };
};
