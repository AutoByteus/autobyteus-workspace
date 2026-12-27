/**
 * A local OpenAI-compatible model (as LM Studio offers one) that makes the native runtime call real tools: only the
 * model is scripted, the tools run as they do for a user.
 *
 * A message that holds `TOOL_STEPS:[{"name":…,"arguments":{…}}, …]` on one line is answered with those calls, one per
 * request, each after the last one's result; then with `DONE`. Anything else is answered `Noted.`. In the arguments,
 * `{SEMANTIC}` and `{GLOBAL}` stand for the two knowledge folders the run's own system prompt names, which is where an
 * agent gets them.
 */
import { createServer } from "node:http";
import { once } from "node:events";
import { randomUUID } from "node:crypto";

type Json = Record<string, any>;
export type ToolStep = Readonly<{ name: string; arguments: Json }>;

export const TOOL_STAND_IN_MODEL = "tool-fixture";
export const toolSteps = (steps: readonly ToolStep[]): string => `TOOL_STEPS:${JSON.stringify(steps)}`;

const textOf = (content: unknown): string => typeof content === "string" ? content
  : Array.isArray(content) ? content.map((part: Json) => part?.text ?? "").join("\n") : "";

/** The knowledge folders a system prompt names, by their place below a memory folder. */
export const knowledgeFoldersIn = (messages: Json[]): Readonly<{ semantic: string; global: string }> => {
  const system = messages.filter((message) => message.role === "system" || message.role === "developer").map((message) => textOf(message.content)).join("\n");
  const named = (pattern: RegExp) => pattern.exec(system)?.[0].replace(/[.]+$/, "") ?? "";
  return { semantic: named(/\/[^\s`'"()]+\/semantic\/[A-Za-z0-9_.%#-]+/), global: named(/\/[^\s`'"()]+\/semantic-global/) };
};

const stepsOfTurn = (messages: Json[]): Readonly<{ steps: ToolStep[]; done: number }> | null => {
  let asked = -1;
  messages.forEach((message, index) => { if (message.role === "user" && textOf(message.content).includes("TOOL_STEPS:")) asked = index; });
  if (asked < 0) return null;
  // A later user message without steps is a new turn: the steps belong to the earlier one.
  if (messages.slice(asked + 1).some((message) => message.role === "user")) return null;
  const line = textOf(messages[asked]!.content).split("TOOL_STEPS:")[1]!.split("\n")[0]!.trim();
  return { steps: JSON.parse(line) as ToolStep[], done: messages.slice(asked + 1).filter((message) => message.role === "tool").length };
};

export const startToolCallingModelStandIn = async () => {
  const requests: Json[] = [];
  const server = createServer((req, res) => {
    const chunks: Buffer[] = [];
    req.on("data", (chunk: Buffer) => chunks.push(chunk));
    req.on("end", () => {
      if (req.url === "/api/v1/models") {
        res.setHeader("content-type", "application/json");
        res.end(JSON.stringify({ models: [{ key: TOOL_STAND_IN_MODEL, max_context_length: 65_536,
          loaded_instances: [{ config: { context_length: 65_536 } }] }] }));
        return;
      }
      if (req.url !== "/v1/chat/completions") { res.writeHead(404); res.end(); return; }
      const body = JSON.parse(Buffer.concat(chunks).toString("utf8")) as Json;
      requests.push(body);
      const messages = (body.messages ?? []) as Json[];
      const turn = stepsOfTurn(messages);
      const step = turn && Array.isArray(body.tools) && body.tools.length > 0 ? turn.steps[turn.done] : undefined;
      const folders = knowledgeFoldersIn(messages);
      const delta = step
        ? { role: "assistant", tool_calls: [{ index: 0, id: `call_${randomUUID()}`, type: "function", function: { name: step.name,
          arguments: JSON.stringify(step.arguments).replaceAll("{SEMANTIC}", folders.semantic).replaceAll("{GLOBAL}", folders.global) } }] }
        : { role: "assistant", content: turn ? "DONE" : "Noted." };
      res.writeHead(200, { "content-type": "text/event-stream" });
      const base = { id: randomUUID(), object: "chat.completion.chunk", created: 1, model: TOOL_STAND_IN_MODEL };
      for (const choice of [{ index: 0, delta, finish_reason: null }, { index: 0, delta: {}, finish_reason: step ? "tool_calls" : "stop" }]) {
        res.write(`data: ${JSON.stringify({ ...base, choices: [choice] })}\n\n`);
      }
      res.end("data: [DONE]\n\n");
    });
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  return {
    origin: `http://127.0.0.1:${(server.address() as { port: number }).port}`,
    requests,
    close: async () => { server.closeAllConnections(); await new Promise<void>((resolve) => server.close(() => resolve())); },
  };
};
