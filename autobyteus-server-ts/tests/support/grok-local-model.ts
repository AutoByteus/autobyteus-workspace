import { createServer, type ServerResponse } from "node:http";
import { once } from "node:events";

// Only the model is scripted. Grok performs its normal authentication, tool selection and MCP round trip.
export type ModelRequest = {
  model: string;
  tools?: Array<{ name?: string; function?: { name: string } }>;
  reasoning_effort?: string;
  reasoning?: { effort?: string };
};
export type ToolCall = { name: string; args: Record<string, unknown> };
/** A reply: text, one tool call (with optional text before it), or several tool calls in one response. */
type Answer = string | (ToolCall & { preface?: string }) | { calls: ToolCall[] };
type Reply = Answer | { badRequest: string };
export type ModelStep = Reply | ((request: ModelRequest) => Reply | Promise<Reply>);
export const offeredTools = (request: ModelRequest) => (request.tools ?? []).map(t => t.name ?? t.function?.name);

const models = ["grok-4.7", "grok-4.5", "grok-plain"].map(id => ({
  id, object: "model", name: id, context_window: 256000, supports_reasoning_effort: id !== "grok-plain",
  ...(id === "grok-plain" ? {} : { reasoning_effort: "high",
  reasoning_efforts: (id === "grok-4.5" ? ["low", "medium", "high"] : ["low", "high"])
    .map(e => ({ id: e, value: e, label: e, default: e === "high" })) }),
}));

const chat = (res: ServerResponse, model: string, id: string, answer: Answer, zero: boolean) => {
  const chunk = (delta: object, finish_reason: string | null = null) => {
    res.write("data: " + JSON.stringify({
      id, object: "chat.completion.chunk", created: 1, model, choices: [{ index: 0, delta, finish_reason }],
      usage: finish_reason ? zero ? { prompt_tokens: 0, completion_tokens: 0, total_tokens: 0 } : { prompt_tokens: 100, completion_tokens: 20, total_tokens: 120,
        prompt_tokens_details: { cached_tokens: 40 }, completion_tokens_details: { reasoning_tokens: 5 } } : undefined,
    }) + "\n\n");
  };
  if (typeof answer === "string") {
    chunk({ role: "assistant", content: answer });
    chunk({}, "stop");
  } else {
    const calls = "calls" in answer ? answer.calls : [answer];
    chunk({ role: "assistant", tool_calls: calls.map((call, index) => ({ index, id: "call_" + id + (index ? "_" + index : ""),
      type: "function", function: { name: call.name, arguments: JSON.stringify(call.args) } })) });
    chunk({}, "tool_calls");
  }
  res.end("data: [DONE]\n\n");
};

const responses = (res: ServerResponse, model: string, id: string, answer: Answer, zero: boolean, input = 100) => {
  let seq = 0;
  const event = (type: string, data: object) => {
    res.write("event: " + type + "\ndata: " + JSON.stringify({ type, sequence_number: seq++, ...data }) + "\n\n");
  };
  const response = { id, object: "response", created_at: 1, model };
  event("response.created", { response: { ...response, status: "in_progress", output: [] } });
  const output: object[] = [];
  const text = (value: string) => {
    const item = { id: "msg_" + id, type: "message", role: "assistant", status: "completed",
      content: [{ type: "output_text", text: value, annotations: [] }] };
    const pos = { item_id: item.id, output_index: output.length };
    event("response.output_item.added", { output_index: pos.output_index, item: { ...item, status: "in_progress", content: [] } });
    event("response.content_part.added", { ...pos, content_index: 0, part: { type: "output_text", text: "", annotations: [] } });
    event("response.output_text.delta", { ...pos, content_index: 0, delta: value });
    event("response.output_text.done", { ...pos, content_index: 0, text: value });
    event("response.output_item.done", { output_index: pos.output_index, item });
    output.push(item);
  };
  if (typeof answer === "string") {
    text(answer);
  } else {
    if ("preface" in answer && answer.preface) text(answer.preface);
    for (const [index, call] of ("calls" in answer ? answer.calls : [answer]).entries()) {
      const suffix = index ? "_" + index : "";
      const item = { id: "fc_" + id + suffix, type: "function_call", call_id: "call_" + id + suffix, name: call.name,
        arguments: JSON.stringify(call.args), status: "completed" };
      const pos = { item_id: item.id, output_index: output.length };
      event("response.output_item.added", { output_index: pos.output_index, item: { ...item, status: "in_progress", arguments: "" } });
      event("response.function_call_arguments.delta", { ...pos, delta: item.arguments });
      event("response.function_call_arguments.done", { ...pos, arguments: item.arguments });
      event("response.output_item.done", { output_index: pos.output_index, item });
      output.push(item);
    }
  }
  event("response.completed", { response: { ...response, status: "completed", output,
    usage: zero ? { input_tokens: 0, output_tokens: 0, total_tokens: 0 } : { input_tokens: input, output_tokens: 20, total_tokens: input + 20,
      input_tokens_details: { cached_tokens: 40 }, output_tokens_details: { reasoning_tokens: 5 } } } });
  res.end();
};

export async function startGrokLocalModel(relayKey: string) {
  const relayCalls: boolean[] = [];
  const requests: ModelRequest[] = [];
  const steps: ModelStep[] = [];
  const options = { defaultAnswer: "Local model", zero: false, holdSummary: false, nextInputTokens: 100 };
  let sequence = 0;
  const server = createServer(async (req, res) => {
    if (req.method === "GET") {
      res.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify({ object: "list", data: models }));
      return;
    }
    const stream = req.url === "/v1/chat/completions" ? chat : req.url === "/v1/responses" ? responses : null;
    if (!stream || req.method !== "POST") { res.writeHead(404).end(); return; }
    try {
      let body = "";
      for await (const chunk of req.setEncoding("utf8")) body += chunk;
      const request = JSON.parse(body) as ModelRequest;
      // Title and other side requests have no agent tool set; never spend a turn's next step on them.
      const agent = offeredTools(request).some(name => name === "use_tool" || name === "CallMcpTool");
      if (agent) { requests.push(request); relayCalls.push(req.headers.authorization === "Bearer " + relayKey); }
      const step = agent ? steps.shift() : undefined;
      const answer = typeof step === "function" ? await step(request) : step ?? options.defaultAnswer;
      if (res.destroyed) return;
      if (typeof answer !== "string" && "badRequest" in answer) {
        res.writeHead(400, { "content-type": "application/json" }).end(JSON.stringify({
          error: { type: "invalid_request_error", message: answer.badRequest },
        }));
        return;
      }
      res.writeHead(200, { "content-type": "text/event-stream" });
      if (!agent && options.holdSummary) return;
      stream(res, request.model, String(++sequence), answer, options.zero, agent ? options.nextInputTokens : 100);
      if (agent) options.nextInputTokens = 100;
    } catch (error) {
      res.destroy(error as Error);
    }
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const addr = server.address();
  if (!addr || typeof addr === "string") throw new Error("Missing model listen address");
  return {
    url: "http://127.0.0.1:" + addr.port + "/v1", requests, steps, relayCalls, options,
    close: async () => { server.closeAllConnections(); await new Promise<void>(resolve => server.close(() => resolve())); },
  };
}
