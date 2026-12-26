/**
 * One local stand-in for the model behind every runtime program (autobyteus-965): it speaks Anthropic Messages
 * (Claude, DeepSeek harness), OpenAI Responses (Codex, Grok), OpenAI Chat Completions (Grok, the native runtime) and
 * Gemini streamGenerateContent (Antigravity). Only the model is scripted: each program builds its own request, so the
 * recorded tool list is what that program really offers its model, and a scripted tool call runs through the
 * program's own tool round trip.
 *
 * A turn is addressed by a marker in the user's message, `SCRIPT-<member>-<action>-<seq>`. `echo` answers with one
 * call of the echo MCP tool in the form the program offers MCP tools: directly, through its wrapper tool, or (Codex)
 * after a `tool_search` that loads it. `find` answers with one call of the program's own tool discovery: `search_tools`
 * (native), `GetMcpTools` (Grok) or `tool_search` (Codex). Each is followed by text once the result is in the request;
 * any other action answers with text. Requests without tools (titles and other side calls) get text.
 */
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { once } from "node:events";

type Json = Record<string, any>;
export type ModelProtocol = "anthropic" | "responses" | "chat" | "gemini";
export type ModelTurn = Readonly<{ member: string; action: string; seq: number }>;
export type ModelRequestRecord = Readonly<{
  at: string; protocol: ModelProtocol; path: string; turn: ModelTurn | null; afterTool: boolean;
  /** The names of the tools the request offers; a namespaced tool reads `<namespace>::<name>`. */
  tools: string[];
  body: Json;
}>;
type ToolCall = Readonly<{ name: string; namespace?: string; args: Json }>;
type Answer = Readonly<{ text: string }> | Readonly<{ call: ToolCall }> | Readonly<{ search: string }>;
/** The MCP server name each program knows AutoByteus's tools by. */
export const AGENT_TOOLS_SERVER = "autobyteus_agent_tools";

const MARKER = /SCRIPT-([a-z]+)-([a-z]+)-(\d+)/g;

/** A program that keeps asking (a stream it cannot read, a tool call it repeats) is cut off instead of filling memory. */
const REQUEST_LIMIT = 1_500;

/** The newest marker anywhere in the request: earlier turns' markers stay in its history. */
const turnOf = (raw: string): ModelTurn | null => {
  let newest: ModelTurn | null = null;
  for (const match of raw.matchAll(MARKER)) {
    const seq = Number(match[3]);
    if (!newest || seq > newest.seq) newest = { member: match[1]!, action: match[2]!, seq };
  }
  return newest;
};

const flat = (tools: Json[]): string[] => tools.flatMap((tool) => {
  if (tool.type === "namespace") return (tool.tools ?? []).map((inner: Json) => `${tool.name}::${inner.name ?? inner.type}`);
  return [String(tool.name ?? tool.function?.name ?? tool.type)];
});
const toolNamesOf = (protocol: ModelProtocol, body: Json): string[] => {
  const tools: Json[] = Array.isArray(body.tools) ? body.tools : [];
  if (protocol === "gemini") return tools.flatMap((tool) => (tool.functionDeclarations ?? []).map((entry: Json) => String(entry.name)));
  return flat(tools);
};
/** Whether the newest exchange is a tool result; a program may add system or developer messages after it. */
const endsWithToolResult = (protocol: ModelProtocol, body: Json): boolean => {
  if (protocol === "gemini") return Boolean((body.contents?.at(-1)?.parts ?? []).some((part: Json) => part.functionResponse));
  const items: Json[] = (protocol === "responses" ? body.input : body.messages) ?? [];
  const last = items.filter((item) => item.role !== "system" && item.role !== "developer").at(-1);
  if (protocol === "responses") return /_output$/.test(String(last?.type ?? ""));
  if (protocol === "chat") return last?.role === "tool";
  return Array.isArray(last?.content) && last.content.some((block: Json) => block?.type === "tool_result");
};

/** The echo tool called the way this program offers MCP tools: directly, by namespace, or through its wrapper tool. */
const echoCall = (tools: string[], echo: string, args: Json): ToolCall | null => {
  const direct = tools.find((name) => name === echo || name.endsWith(`__${echo}`));
  if (direct) return { name: direct, args };
  const namespaced = tools.find((name) => name.endsWith(`::${echo}`));
  if (namespaced) {
    const [namespace, name] = namespaced.split("::") as [string, string];
    return { name, namespace, args };
  }
  if (tools.includes("CallMcpTool")) return { name: "CallMcpTool", args: { server: AGENT_TOOLS_SERVER, toolName: echo, arguments: args } };
  if (tools.includes("call_mcp_tool")) return { name: "call_mcp_tool", args: { ServerName: AGENT_TOOLS_SERVER, ToolName: echo, Arguments: args } };
  if (tools.includes("use_tool")) return { name: "use_tool", args: { tool_name: `${AGENT_TOOLS_SERVER}__${echo}`, tool_input: args } };
  if (tools.includes("call_tool")) return { name: "call_tool", args: { name: echo, arguments: args } };
  return null;
};

/** The Responses items the program added after the newest scripted user message. */
export const itemsOfTurn = (body: Json): Json[] => {
  const items: Json[] = body.input ?? [];
  const start = items.map((item) => item.role === "user" && JSON.stringify(item).includes("SCRIPT-")).lastIndexOf(true);
  return items.slice(start + 1);
};
/** The tools a Codex `tool_search` loaded, as `{ namespace, name }`. */
export const searchedTools = (output: Json | undefined): { namespace?: string; name: string }[] =>
  ((output?.tools ?? []) as Json[]).flatMap((tool) => tool.type === "namespace"
    ? (tool.tools ?? []).map((inner: Json) => ({ namespace: String(tool.name), name: String(inner.name) }))
    : [{ name: String(tool.name) }]);

/** What the program is told to do for a scripted turn, given what it offers and what this turn already did. */
const answerTo = (protocol: ModelProtocol, body: Json, tools: string[], turn: ModelTurn,
  options: Readonly<{ echoTool: string; findQuery: string }>): Answer | null => {
  const args = { text: `echo-${turn.member}-${turn.seq}` };
  // Codex defers MCP tools: it loads them with `tool_search`, then calls the loaded one.
  if (protocol === "responses" && tools.includes("tool_search")) {
    const done = itemsOfTurn(body);
    const loaded = done.filter((item) => item.type === "tool_search_output").at(-1);
    if (turn.action === "find") return loaded ? null : { search: options.findQuery };
    if (turn.action !== "echo" || done.some((item) => item.type === "function_call_output")) return null;
    if (!loaded) return { search: options.findQuery };
    const echo = searchedTools(loaded).find((tool) => tool.name === options.echoTool);
    return echo ? { call: { name: echo.name, namespace: echo.namespace, args } } : null;
  }
  if (endsWithToolResult(protocol, body)) return null;
  if (turn.action === "echo") {
    const call = echoCall(tools, options.echoTool, args);
    return call ? { call } : null;
  }
  if (turn.action !== "find") return null;
  if (tools.includes("search_tools")) return { call: { name: "search_tools", args: { query: options.findQuery } } };
  return tools.includes("GetMcpTools") ? { call: { name: "GetMcpTools", args: { server: AGENT_TOOLS_SERVER } } } : null;
};

const sse = (res: ServerResponse) => {
  res.writeHead(200, { "content-type": "text/event-stream", "cache-control": "no-cache" });
  return (type: string | null, data: Json) => res.write(`${type ? `event: ${type}\n` : ""}data: ${JSON.stringify(data)}\n\n`);
};

/** Only Codex is answered with a tool search. */
type CallAnswer = Exclude<Answer, { search: string }>;

const anthropic = (res: ServerResponse, body: Json, id: string, answer: CallAnswer) => {
  const block = "text" in answer ? { type: "text", text: answer.text }
    : { type: "tool_use", id: `toolu_${id}`, name: answer.call.name, input: answer.call.args };
  const stop = "text" in answer ? "end_turn" : "tool_use";
  const head = { id: `msg_${id}`, type: "message", role: "assistant", model: String(body.model), stop_sequence: null };
  const usage = { input_tokens: 10, output_tokens: 10 };
  if (body.stream !== true) {
    res.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify({ ...head, content: [block], stop_reason: stop, usage }));
    return;
  }
  const event = sse(res);
  const send = (type: string, data: Json) => event(type, { type, ...data });
  send("message_start", { message: { ...head, content: [], stop_reason: null, usage: { input_tokens: 10, output_tokens: 1 } } });
  send("content_block_start", { index: 0, content_block: "text" in answer ? { type: "text", text: "" } : { ...block, input: {} } });
  send("content_block_delta", { index: 0, delta: "text" in answer
    ? { type: "text_delta", text: answer.text } : { type: "input_json_delta", partial_json: JSON.stringify(answer.call.args) } });
  send("content_block_stop", { index: 0 });
  send("message_delta", { delta: { stop_reason: stop, stop_sequence: null }, usage: { output_tokens: 10 } });
  send("message_stop", {});
  res.end();
};

const responses = (res: ServerResponse, body: Json, id: string, answer: Answer) => {
  const event = sse(res);
  let sequence = 0;
  const send = (type: string, data: Json) => event(type, { type, sequence_number: sequence++, ...data });
  const response = { id: `resp_${id}`, object: "response", created_at: 1, model: String(body.model) };
  send("response.created", { response: { ...response, status: "in_progress", output: [] } });
  let item: Json;
  if ("search" in answer) {
    item = { id: `tsc_${id}`, type: "tool_search_call", call_id: `call_${id}`, execution: "client", status: "completed",
      arguments: { query: answer.search, limit: 30 } };
    send("response.output_item.added", { output_index: 0, item: { ...item, status: "in_progress" } });
  } else if ("text" in answer) {
    item = { id: `msg_${id}`, type: "message", role: "assistant", status: "completed", content: [{ type: "output_text", text: answer.text, annotations: [] }] };
    send("response.output_item.added", { output_index: 0, item: { ...item, status: "in_progress", content: [] } });
    send("response.content_part.added", { item_id: item.id, output_index: 0, content_index: 0, part: { type: "output_text", text: "", annotations: [] } });
    send("response.output_text.delta", { item_id: item.id, output_index: 0, content_index: 0, delta: answer.text });
    send("response.output_text.done", { item_id: item.id, output_index: 0, content_index: 0, text: answer.text });
  } else {
    item = { id: `fc_${id}`, type: "function_call", call_id: `call_${id}`, name: answer.call.name,
      ...(answer.call.namespace ? { namespace: answer.call.namespace } : {}), arguments: JSON.stringify(answer.call.args), status: "completed" };
    send("response.output_item.added", { output_index: 0, item: { ...item, status: "in_progress", arguments: "" } });
    send("response.function_call_arguments.delta", { item_id: item.id, output_index: 0, delta: item.arguments });
    send("response.function_call_arguments.done", { item_id: item.id, output_index: 0, arguments: item.arguments });
  }
  send("response.output_item.done", { output_index: 0, item });
  send("response.completed", { response: { ...response, status: "completed", output: [item],
    usage: { input_tokens: 100, output_tokens: 20, total_tokens: 120, input_tokens_details: { cached_tokens: 0 }, output_tokens_details: { reasoning_tokens: 0 } } } });
  res.end();
};

const chat = (res: ServerResponse, body: Json, id: string, answer: CallAnswer) => {
  const message = "text" in answer ? { role: "assistant", content: answer.text }
    : { role: "assistant", content: null, tool_calls: [{ index: 0, id: `call_${id}`, type: "function",
      function: { name: answer.call.name, arguments: JSON.stringify(answer.call.args) } }] };
  const finish = "text" in answer ? "stop" : "tool_calls";
  const usage = { prompt_tokens: 100, completion_tokens: 20, total_tokens: 120 };
  const head = { id: `chatcmpl_${id}`, created: 1, model: String(body.model) };
  if (body.stream !== true) {
    res.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify({ ...head, object: "chat.completion",
      choices: [{ index: 0, message, finish_reason: finish }], usage }));
    return;
  }
  const event = sse(res);
  event(null, { ...head, object: "chat.completion.chunk", choices: [{ index: 0, delta: message, finish_reason: null }] });
  event(null, { ...head, object: "chat.completion.chunk", choices: [{ index: 0, delta: {}, finish_reason: finish }], usage });
  res.end("data: [DONE]\n\n");
};

const gemini = (res: ServerResponse, streaming: boolean, answer: CallAnswer) => {
  const parts = "text" in answer ? [{ text: answer.text }] : [{ functionCall: { name: answer.call.name, args: answer.call.args } }];
  const reply = { candidates: [{ content: { role: "model", parts }, finishReason: "STOP", index: 0 }],
    usageMetadata: { promptTokenCount: 10, candidatesTokenCount: 5, totalTokenCount: 15 }, modelVersion: "local" };
  if (!streaming) {
    res.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify(reply));
    return;
  }
  sse(res)(null, reply);
  res.end();
};

const protocolOf = (path: string): ModelProtocol | null => {
  if (/:(streamG|g)enerateContent/.test(path)) return "gemini";
  if (path.endsWith("/messages")) return "anthropic";
  if (path.endsWith("/responses")) return "responses";
  if (path.endsWith("/chat/completions")) return "chat";
  return null;
};

export const startScriptedTeamModel = async (options: Readonly<{
  echoTool: string; findQuery: string; openAiModels: Json[]; geminiModels: string[];
}>) => {
  const requests: ModelRequestRecord[] = [];
  /** Requests no script covers, for the evidence of a failing run. */
  const unhandled: string[] = [];
  let ids = 0;
  const models = (path: string): Json | null => {
    if (/\/v1beta\/models\/?$/.test(path)) {
      return { models: options.geminiModels.map((name) => ({ name: `models/${name}`, displayName: name, inputTokenLimit: 200_000, outputTokenLimit: 8_192,
        supportedGenerationMethods: ["generateContent", "streamGenerateContent", "countTokens"] })) };
    }
    return /\/models\/?$/.test(path) ? { object: "list", data: options.openAiModels } : null;
  };
  const handle = (req: IncomingMessage, res: ServerResponse, raw: string) => {
    const path = String(req.url).split("?")[0]!;
    if (req.method === "GET") {
      const listed = models(path);
      if (!listed) unhandled.push(`GET ${path}`);
      res.writeHead(listed ? 200 : 404, { "content-type": "application/json" }).end(JSON.stringify(listed ?? {}));
      return;
    }
    if (path.endsWith(":countTokens") || path.endsWith("/count_tokens")) {
      res.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify({ totalTokens: 100, input_tokens: 100 }));
      return;
    }
    const protocol = protocolOf(path);
    if (req.method !== "POST" || !protocol) {
      unhandled.push(`${req.method} ${path}`);
      res.writeHead(404, { "content-type": "application/json" }).end("{}");
      return;
    }
    if (requests.length >= REQUEST_LIMIT) {
      unhandled.push(`request limit reached: ${req.method} ${path}`);
      res.writeHead(400, { "content-type": "application/json" }).end(JSON.stringify({ error: { type: "invalid_request_error", message: "request limit" } }));
      return;
    }
    const body = JSON.parse(raw || "{}") as Json;
    const tools = toolNamesOf(protocol, body);
    const turn = turnOf(raw);
    const afterTool = endsWithToolResult(protocol, body);
    requests.push({ at: new Date().toISOString(), protocol, path, turn, afterTool, tools, body });
    const id = String(++ids);
    const scripted = turn && tools.length > 0 ? answerTo(protocol, body, tools, turn, options) : null;
    const answer: Answer = scripted ?? { text: turn ? `REPLY-${turn.member}-${turn.seq}` : "ok" };
    if (protocol === "responses") responses(res, body, id, answer);
    else if (protocol === "anthropic") anthropic(res, body, id, answer as CallAnswer);
    else if (protocol === "chat") chat(res, body, id, answer as CallAnswer);
    else gemini(res, path.includes(":streamGenerateContent"), answer as CallAnswer);
  };
  const server = createServer((req, res) => {
    const chunks: Buffer[] = [];
    req.on("data", (chunk: Buffer) => chunks.push(chunk));
    req.on("end", () => {
      try { handle(req, res, Buffer.concat(chunks).toString("utf8")); } catch (error) { res.destroy(error as Error); }
    });
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const origin = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
  return {
    origin, requests, unhandled,
    close: async () => { server.closeAllConnections(); await new Promise<void>((resolve) => server.close(() => resolve())); },
  };
};
