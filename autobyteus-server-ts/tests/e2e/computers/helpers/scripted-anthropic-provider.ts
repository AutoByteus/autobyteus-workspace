/**
 * A scripted stand-in for Anthropic's Messages API on loopback (autobyteus-27, DEC-017): the upstream a test points the
 * relay node's relays at (`keyless-relay-seam.mjs`). It is not provider inference. It answers from the request alone:
 *
 * - a user message holding `RLY-REQUEST-<tag>` is answered with the text `RLY-REPLY-<tag>`;
 * - a delegated task from an agent on a peer node ("… sender run id "<id>" on node "<node>"", with "Write a file at
 *   <path> whose whole content is the single line <line>") is carried out as two tool calls, `write_file` then
 *   `send_message_to` (the reply with that file; through `call_tool` when the runtime declares the tool that way), then
 *   the text "done";
 * - anything else is answered "ok".
 *
 * It records each request without its values: which credential header came (`synthetic`: the seam's non-secret; `other`;
 * `none`). The synthetic values themselves are held in memory only, for value scans.
 */
import http from "node:http";

export type ScriptedRequest = Readonly<{
  at: string;
  method: string;
  path: string;
  credential: "synthetic" | "other" | "none";
  authorizationHeader: boolean;
  autobyteusHeaders: string[];
  model: string | null;
  stream: boolean;
  tools: string[];
  script: "turn" | "task-write" | "task-send" | "task-done" | "other" | "not-messages";
  tag: string | null;
  toolErrors: number;
  status: number;
}>;

type Json = Record<string, any>;

const textsOf = (content: unknown): string[] => (typeof content === "string" ? [content]
  : Array.isArray(content) ? content.filter((block: Json) => block?.type === "text").map((block: Json) => String(block.text)) : []);

export class ScriptedAnthropicProvider {
  readonly requests: ScriptedRequest[] = [];
  private readonly values = new Set<string>();
  private server: http.Server | null = null;
  private counter = 0;
  origin = "";

  async start(): Promise<string> {
    this.server = http.createServer((request, response) => {
      const chunks: Buffer[] = [];
      request.on("data", (chunk: Buffer) => chunks.push(chunk));
      request.on("end", () => this.handle(request, Buffer.concat(chunks).toString("utf8"), response));
    });
    await new Promise<void>((resolve) => this.server!.listen(0, "127.0.0.1", resolve));
    this.origin = `http://127.0.0.1:${(this.server.address() as { port: number }).port}`;
    return this.origin;
  }

  async stop(): Promise<void> {
    const server = this.server;
    this.server = null;
    if (!server) return;
    server.closeAllConnections();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }

  /** The synthetic values that arrived, for value scans. Never printed or written. */
  needles(): Buffer[] {
    return [...this.values].flatMap((value) => [value, Buffer.from(value).toString("base64"), Buffer.from(value).toString("base64url")])
      .map((form) => Buffer.from(form));
  }

  private handle(request: http.IncomingMessage, raw: string, response: http.ServerResponse): void {
    const path = String(request.url).split("?")[0]!;
    const key = String(request.headers["x-api-key"] ?? "");
    const credential = key.startsWith("keyless-synthetic-") ? "synthetic" : key ? "other" : "none";
    if (credential === "synthetic") this.values.add(key);
    let body: Json = {};
    try { body = raw ? JSON.parse(raw) : {}; } catch { body = {}; }
    const messages: Json[] = Array.isArray(body.messages) ? body.messages : [];
    const tools: string[] = Array.isArray(body.tools) ? body.tools.map((tool: Json) => String(tool.name)) : [];
    const note = (script: ScriptedRequest["script"], status: number, tag: string | null = null, toolErrors = 0) => this.requests.push({
      at: new Date().toISOString(), method: String(request.method), path, credential,
      authorizationHeader: request.headers.authorization !== undefined,
      autobyteusHeaders: Object.keys(request.headers).filter((name) => name.startsWith("x-autobyteus")),
      model: typeof body.model === "string" ? body.model : null, stream: body.stream === true, tools, script, tag, toolErrors, status,
    });
    if (request.method !== "POST" || path !== "/v1/messages") {
      note("not-messages", 404);
      response.writeHead(404, { "content-type": "application/json" });
      response.end(JSON.stringify({ type: "error", error: { type: "not_found_error", message: "not scripted" } }));
      return;
    }
    const userTexts = messages.filter((m) => m.role === "user").flatMap((m) => textsOf(m.content));
    const results: Json[] = messages.flatMap((m) => (Array.isArray(m.content) ? m.content.filter((b: Json) => b?.type === "tool_result") : []));
    const toolErrors = results.filter((block) => block.is_error === true).length;
    const all = userTexts.join("\n");
    const from = all.match(/sender run id "([^"]+)" on node "([^"]+)"/);
    const work = all.match(/Write a file at (\S+) whose whole content is the single line (\S+?)\./);
    const tag = (userTexts.at(-1) ?? "").match(/RLY-REQUEST-([A-Za-z0-9]+)/)?.[1] ?? null;
    /** The native runtime declares a searchable tool only through `call_tool` `{name, arguments}`. */
    const send = tools.includes("send_message_to") ? "declared" : tools.includes("call_tool") ? "searchable" : null;
    if (from && work && tools.includes("write_file") && send) {
      const [, file, line] = work;
      if (results.length === 0) {
        note("task-write", 200, line!, toolErrors);
        return this.reply(response, body, { tool: "write_file", input: { path: file, content: `${line}\n` } });
      }
      if (results.length === 1) {
        note("task-send", 200, line!, toolErrors);
        const message = { target_agent_run_id: from[1], node: from[2], content: "done", reference_files: [file] };
        return this.reply(response, body, send === "declared" ? { tool: "send_message_to", input: message }
          : { tool: "call_tool", input: { name: "send_message_to", arguments: message } });
      }
      note("task-done", 200, line!, toolErrors);
      return this.reply(response, body, { text: "done" });
    }
    if (tag) {
      note("turn", 200, tag, toolErrors);
      return this.reply(response, body, { text: `RLY-REPLY-${tag}` });
    }
    note("other", 200, null, toolErrors);
    return this.reply(response, body, { text: "ok" });
  }

  /** One Messages reply: server-sent events when the request streams, one JSON message when it does not. */
  private reply(response: http.ServerResponse, body: Json, out: Readonly<{ text: string }> | Readonly<{ tool: string; input: Json }>): void {
    const n = ++this.counter;
    const block = "text" in out ? { type: "text", text: out.text } : { type: "tool_use", id: `toolu_scripted_${n}`, name: out.tool, input: out.input };
    const stopReason = "text" in out ? "end_turn" : "tool_use";
    const head = { id: `msg_scripted_${n}`, type: "message", role: "assistant", model: String(body.model), stop_sequence: null };
    if (body.stream !== true) {
      response.writeHead(200, { "content-type": "application/json" });
      response.end(JSON.stringify({ ...head, content: [block], stop_reason: stopReason, usage: { input_tokens: 10, output_tokens: 10 } }));
      return;
    }
    response.writeHead(200, { "content-type": "text/event-stream", "cache-control": "no-cache" });
    const event = (type: string, data: Json) => response.write(`event: ${type}\ndata: ${JSON.stringify({ type, ...data })}\n\n`);
    event("message_start", { message: { ...head, content: [], stop_reason: null, usage: { input_tokens: 10, output_tokens: 1 } } });
    event("content_block_start", { index: 0, content_block: "text" in out ? { type: "text", text: "" } : { ...block, input: {} } });
    event("content_block_delta", { index: 0, delta: "text" in out
      ? { type: "text_delta", text: out.text } : { type: "input_json_delta", partial_json: JSON.stringify(out.input) } });
    event("content_block_stop", { index: 0 });
    event("message_delta", { delta: { stop_reason: stopReason, stop_sequence: null }, usage: { output_tokens: 10 } });
    event("message_stop", {});
    response.end();
  }
}
