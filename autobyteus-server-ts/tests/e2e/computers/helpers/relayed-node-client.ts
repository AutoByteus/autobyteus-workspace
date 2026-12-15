/**
 * A node as its owner drives it in the keyless relay test (autobyteus-27, API-13): one native turn over the agent's
 * WebSocket, and the relay node's own log of the calls it forwarded for its peers.
 */
import { createHash, randomUUID } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import WebSocket from "ws";
import { until, wait, type Json } from "./engine-test-node.js";
import type { ScriptedAnthropicProvider } from "./scripted-anthropic-provider.js";

export const RELAY_MODEL = "claude-haiku-5-5";

export type NodeTurn = Readonly<{ completed: boolean; frames: string; errors: string[] }>;

export const nodeClient = (url: string, credential: string) => {
  const gql = async (query: string, variables: Json = {}): Promise<Json> => {
    const response = await fetch(`${url}/graphql`, { method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${credential}` }, body: JSON.stringify({ query, variables }) });
    const body = await response.json() as Json;
    if (body.errors?.length) throw new Error(`GraphQL: ${body.errors.map((e: Json) => e.message).join("; ").slice(0, 400)}`);
    return body.data;
  };
  const nativeModels = async (): Promise<string[]> => (await gql(
    "mutation($p: String!, $r: String) { ensureProviderModelCatalog(providerId: $p, runtimeKind: $r) { llmModels { modelIdentifier } } }",
    { p: "ANTHROPIC", r: "autobyteus" })).ensureProviderModelCatalog.llmModels.map((m: Json) => m.modelIdentifier);
  /** A new native agent with no tools, and a run of it on this node's Haiku. */
  const nativeRun = async (name: string, workspace: string): Promise<string> => {
    const definition = (await gql("mutation($input: CreateAgentDefinitionInput!) { createAgentDefinition(input: $input) { id } }", {
      input: { name: `${name}-${randomUUID().slice(0, 6)}`, role: "assistant", description: "keyless relay live e2e",
        instructions: "Answer in one short line.", category: "test", toolNames: [], skillNames: [] } })).createAgentDefinition.id as string;
    const created = (await gql("mutation($input: CreateAgentRunInput!) { createAgentRun(input: $input) { success message runId } }", {
      input: { agentDefinitionId: definition, workspaceRootPath: workspace, llmModelIdentifier: RELAY_MODEL,
        autoExecuteTools: true, runtimeKind: "autobyteus", llmConfig: null } })).createAgentRun;
    if (!created.success) throw new Error(`run refused: ${String(created.message).slice(0, 300)}`);
    return created.runId as string;
  };
  const turn = async (runId: string, content: string, timeoutMs = 240_000): Promise<NodeTurn> => {
    const frames: Json[] = [];
    const ws = new WebSocket(`${url.replace("http", "ws")}/ws/agent/${runId}?access_token=${encodeURIComponent(credential)}`);
    ws.on("message", (data) => { try { frames.push(JSON.parse(String(data)) as Json); } catch { /* not a frame */ } });
    await new Promise((resolve, reject) => { ws.once("open", resolve); ws.once("error", reject); });
    const id = `rly-${randomUUID()}`;
    ws.send(JSON.stringify({ type: "SEND_MESSAGE", payload: { message_id: id, dedupe_key: `agent_run_input:rly:${id}`,
      context_file_paths: [], image_urls: [], content } }));
    const deadline = Date.now() + timeoutMs;
    const failed = () => frames.filter((f) => f.type === "ERROR" && f.payload?.error_effect !== "diagnostic");
    while (!frames.some((f) => f.type === "TURN_COMPLETED") && failed().length === 0 && Date.now() < deadline) await wait(200);
    ws.close();
    return { completed: frames.some((f) => f.type === "TURN_COMPLETED"), frames: JSON.stringify(frames),
      errors: failed().map((f) => `${f.payload?.code}: ${String(f.payload?.message ?? "").slice(0, 200)}`) };
  };
  return { url, gql, nativeModels, nativeRun, turn };
};

/** The relay node's log of the calls it forwarded or refused for its peers (value-free by its own design). */
export const relayActivity = (dataDir: string): Json[] => {
  const file = path.join(dataDir, "provider-relays", "activity.jsonl");
  return fs.existsSync(file) ? fs.readFileSync(file, "utf8").split("\n").filter(Boolean).map((line) => JSON.parse(line)) : [];
};

/**
 * What one stretch of work did at both ends of the relay: the requests the scripted provider got and the lines the relay
 * node logged. The log is written as a reply starts, so it is read until it holds as many lines as requests.
 */
export const relayWindow = (provider: ScriptedAnthropicProvider, dataDir: string) => {
  const requestsFrom = provider.requests.length;
  const linesFrom = relayActivity(dataDir).length;
  return async () => {
    await until(() => relayActivity(dataDir).length - linesFrom >= provider.requests.length - requestsFrom, "the relay log", 30_000, 200);
    await wait(1_000);
    return { upstream: provider.requests.slice(requestsFrom), relay: relayActivity(dataDir).slice(linesFrom) };
  };
};

/**
 * Waits for the delegated agent's reply to reach the delegating run with its file, and reads that file through the
 * delegating node: what the person sees of work done on a peer node.
 */
export const replyWithFile = async (node: Readonly<{ url: string; gql: (query: string, variables?: Json) => Promise<Json> }>, runId: string, token: string) => {
  let message: Json | null = null;
  await until(async () => {
    const page = (await node.gql("query($k: String!, $r: String!, $a: String!) { collaborationParticipantMessages(rootKind: $k, rootRunId: $r, agentRunId: $a) }",
      { k: "agent", r: runId, a: runId })).collaborationParticipantMessages as Json;
    message = page.messages.find((m: Json) => m.receiverAgentRunId === runId && m.referenceFiles.some((f: string) => f.includes(token))) ?? null;
    return message !== null;
  }, "the delegated agent's reply with its file", 300_000);
  const reference = message!.referenceFiles.find((f: string) => f.includes(token)) as string;
  const referenceId = createHash("sha256").update(`${message!.messageId}\0${reference}`).digest("hex");
  const content = await fetch(`${node.url}/rest/collaboration-messages/agent/${runId}/messages/${message!.messageId}/references/${referenceId}/content`);
  return { content: String(message!.content), files: message!.referenceFiles.length as number, status: content.status, text: await content.text() };
};

/** The task the delegating agent gives; the scripted provider carries it out with `write_file` and `send_message_to`. */
export const writeTask = (file: string, line: string): string =>
  `Write a file at ${file} whose whole content is the single line ${line}. Then reply to the run that delegated this task `
  + "with send_message_to, with the content 'done' and that file's path in reference_files. Do nothing else.";

/** A folder holding one importable agent package: one native agent with `write_file` on the relayed Haiku. */
export const writeAgentPackage = (folder: string, agentName: string): string => {
  const agentDir = path.join(folder, "agents", agentName.toLowerCase().replace(/\s+/g, "-"));
  fs.mkdirSync(agentDir, { recursive: true });
  fs.writeFileSync(path.join(agentDir, "agent.md"), `---\nname: ${agentName}\ndescription: Does one small task and reports it.\n`
    + "category: test\nrole: worker\n---\n\nDo the task you are given exactly. Use your tools for files and messages.\n");
  fs.writeFileSync(path.join(agentDir, "agent-config.json"), JSON.stringify({ toolNames: ["write_file"], skillNames: [],
    defaultLaunchConfig: { runtimeKind: "autobyteus", llmModelIdentifier: RELAY_MODEL, llmConfig: null } }));
  return folder;
};
