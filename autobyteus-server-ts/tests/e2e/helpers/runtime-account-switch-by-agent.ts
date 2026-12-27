/**
 * What the tests of an agent's own account switch share (autobyteus-979): what the stand-in vendor programs recorded, an
 * agent's window, and the node's Agent Tools MCP server called as the agent's own program calls it.
 */
import { randomUUID } from "node:crypto";
import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";
import { expect } from "vitest";
import type { fakeRuntimeState } from "./agent-runtimes-e2e-harness.js";
import { until } from "./agy-runtime-error-fixture.js";
import type { runtimeAccountsClient } from "./runtime-accounts-e2e-node.js";

export const CODEX = "codex_app_server";
export const CLAUDE = "claude_agent_sdk";
export const ANTIGRAVITY = "antigravity_cli";
export const CODEX_MODEL = "gpt-5.6-luna";
export const CLAUDE_MODEL = "claude-fake-sonnet";
export const ANTIGRAVITY_MODEL = "gemini-3.8-flash-low";
export const LIST = "list_available_agent_runtimes";
export const SWITCH = "switch_agent_runtime_account";
export const HANDOVER = "runtime hand-over";
export const NOTICE = "[Platform notice — account change]";

export type Turn = { account: string; text: unknown };
type Node = ReturnType<typeof runtimeAccountsClient>;
type Frame = { type: string; payload: Record<string, any> };

export const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
export const lastStatus = (frames: readonly Frame[]) => frames.filter((f) => f.type === "AGENT_STATUS").at(-1)?.payload.status;
export const interrupted = (agent: { frames: readonly Frame[] }) => agent.frames.filter((f) => f.type === "TURN_INTERRUPTED");

/** The node's Agent Tools MCP server, called as the agent's own program calls it. */
export const toolsAt = async (url: string) => {
  const client = new Client({ name: "account-switch-by-agent", version: "1.0.0" });
  await client.connect(new StreamableHTTPClientTransport(new URL(url)));
  return {
    names: async () => (await client.listTools()).tools.map((tool) => tool.name),
    call: async (name: string, args: Record<string, unknown> = {}) => {
      const reply = await client.callTool({ name, arguments: args });
      const text = (reply.content as { text: string }[])[0]!.text;
      return { text, refused: reply.isError === true, answer: reply.isError === true ? null : JSON.parse(text) };
    },
    close: () => client.close(),
  };
};
export type AgentTools = Awaited<ReturnType<typeof toolsAt>>;

/** `node`: the client of the node process that runs now (a restart answers a new one). */
export const agentSwitchKit = (states: ReturnType<typeof fakeRuntimeState>, node: () => Node) => {
  const lines = (file: string) => (states.read(file) ?? "").split("\n").filter(Boolean);
  const turns = (file = "turns.jsonl") => lines(file).map((line) => JSON.parse(line) as Turn);
  const turnsWith = (words: string, file = "turns.jsonl") => turns(file).filter((turn) => JSON.stringify(turn.text).includes(words));
  const notices = (file = "turns.jsonl") => turnsWith(NOTICE, file);

  /** The tool server's address as each program was given it, for the agent whose program started last. */
  const codexToolServer = () => JSON.parse(lines("codex-thread-start-configs.jsonl").at(-1)!).mcp_servers.autobyteus_agent_tools.url as string;
  const claudeToolServer = () => /"url":"([^"]+)"/.exec(lines("cli-calls.log").filter((line) => line.includes("--mcp-config")).at(-1)!)![1]!;
  const antigravityToolServer = () => JSON.parse(lines("agy-tool-server-configs.jsonl").at(-1)!).mcpServers.autobyteus_agent_tools.serverUrl as string;

  const newDefinition = async (toolNames: string[], name = "Agent " + randomUUID().slice(0, 8)) => (await node().client.post(
    "mutation($input:CreateAgentDefinitionInput!){createAgentDefinition(input:$input){id}}",
    { input: { name, role: "assistant", instructions: "Help.", description: "Test", toolNames } })).data.createAgentDefinition.id as string;
  /** A new agent with these tools and a window on it. */
  const agentWith = async (runtimeKind: string, llmModelIdentifier: string, toolNames: string[]) => {
    const definition = await newDefinition(toolNames);
    const made = (await node().client.post("mutation($input:CreateAgentRunInput!){createAgentRun(input:$input){success message runId}}", { input: {
      agentDefinitionId: definition, workspaceRootPath: node().newFolder(), runtimeKind, llmModelIdentifier, autoExecuteTools: true } }))
      .data.createAgentRun;
    expect(made.runId, made.message).toBeTruthy();
    return { runId: made.runId as string, ...await node().agentWindow(made.runId) };
  };
  /** Sends a message and waits until the program has its turn, on the expected account. */
  const hears = async (agent: { send: (content: string) => void }, words: string, account: string, file = "turns.jsonl"): Promise<Turn> => {
    agent.send(words);
    await until(() => turnsWith(words, file).length > 0, words + " reaches the program", 30_000);
    expect(turnsWith(words, file)[0]!.account, words).toBe(account);
    return turnsWith(words, file)[0]!;
  };
  const answered = (agent: { frames: readonly Frame[]; status: () => unknown }, what: string) =>
    until(() => agent.frames.some((f) => f.type === "TURN_COMPLETED") && agent.status() === "idle", what, 30_000);
  const accountInUse = async (kind: string) =>
    (await node().row(kind)).accounts.filter((one: { active: boolean }) => one.active).map((one: { id: string }) => one.id);
  const terminate = async (runId: string) =>
    node().client.post("mutation($id:String!){terminateAgentRun(agentRunId:$id){success}}", { id: runId });

  return { lines, turns, turnsWith, notices, codexToolServer, claudeToolServer, antigravityToolServer,
    newDefinition, agentWith, hears, answered, accountInUse, terminate };
};
