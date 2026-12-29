/**
 * A real HTTP node with stand-in vendor programs for the account tests (autobyteus-498): the page's account actions, a
 * sign-in through its terminal by a person who types, and an agent's conversation. The programs come from the test file's own hoisted `prepareFakeRuntimes`.
 */
import fs from "node:fs";
import path from "node:path";
import WebSocket from "ws";
import { expect } from "vitest";
import { AgentRunManager } from "../../../src/agent-execution/services/agent-run-manager.js";
import { appConfigProvider } from "../../../src/config/app-config-provider.js";
import { agentStreamFramesOf, waitConnected, type AgentStreamFrame } from "./agent-stream-frames.js";
import { createGraphqlClient, fakeRuntimeState, installVendorSourceStub, type prepareFakeRuntimes } from "./agent-runtimes-e2e-harness.js";
import { until } from "./agy-runtime-error-fixture.js";
import { startStudioE2eRuntimeServer } from "./studio-runtime-test-server.js";
import { openFixtureKeyrings } from "./test-keyrings.js";
import { sendE2eSendMessageCommand } from "./websocket-command-helpers.js";

export type AccountActionResult = { code: string | null; accountId: string | null; agentsNotStopped: number | null };

type Client = ReturnType<typeof createGraphqlClient>;

/** What a person does on the page of the node at `mainUrl`. `kinds`: the runtimes whose reading a check waits for. */
export const runtimeAccountsClient = (fake: ReturnType<typeof prepareFakeRuntimes>, mainUrl: URL, client: Client, kinds: readonly string[] = []) => {
  const socketUrl = (route: string) => new URL(route, mainUrl.href.replace(/^http/, "ws"));
  const row = async (kind: string) => (await client.rows())[kind]!;

  const recheck = async () => {
    const before = await client.rows();
    expect(await client.mutate("checkAgentRuntimes")).toEqual({ data: { checkAgentRuntimes: true } });
    await until(async () => {
      const rows = await client.rows();
      return kinds.every((kind) => !rows[kind]!.checkInProgress && rows[kind]!.checkedAt !== before[kind]!.checkedAt);
    }, "account readings finished", 60_000);
  };

  const actionsFor = (kind: string) => async (verb: "add" | "use" | "remove", id?: string): Promise<AccountActionResult> => {
    const args = { runtimeKind: kind, ...(id && { accountId: id }) };
    const keys = Object.keys(args);
    const stops = verb === "use" ? " agentsNotStopped" : "";
    const response = await client.post(`mutation(${keys.map((k) => "$" + k + ": String!").join(",")}) {
      result: ${verb}AgentRuntimeAccount(${keys.map((k) => k + ": $" + k).join(",")}) { code accountId${stops} }
    }`, args);
    expect(response.errors).toBeUndefined();
    return response.data.result;
  };

  /** One window on the sign-in terminal. */
  const attach = (kind: string) => {
    const socket = new WebSocket(socketUrl("/ws/agent-runtimes/" + kind + "/sign-in"));
    const result = { socket, text: "", ended: false };
    socket.on("message", (data) => {
      const frame = JSON.parse(String(data));
      if (frame.type === "output") result.text += Buffer.from(frame.data, "base64").toString();
      if (frame.type === "ended") result.ended = true;
    });
    return result;
  };

  /** Adds an account, or signs in again on `accountId`'s line, through three windows; answers the account it is about. */
  const login = async (kind: string, accountId: string | null = null, outcome = "added"): Promise<string> => {
    if (accountId === null) expect(await actionsFor(kind)("add")).toMatchObject({ code: null, accountId: null });
    else expect(await client.mutate("startAgentRuntimeSignIn", kind, accountId))
      .toMatchObject({ data: { startAgentRuntimeSignIn: { code: null } } });
    expect((await row(kind)).operation).toMatchObject({ kind: "SIGN_IN", state: "RUNNING", accountId });
    const first = attach(kind);
    try {
      await until(() => first.text.includes("FAKE-SECRET-pty-prompt"), "interactive prompt");
      first.socket.send(JSON.stringify({ type: "resize", cols: 97, rows: 35 }));
      await until(() => first.text.includes("size:97x35"), "resize reached program");
    } finally { first.socket.close(); }
    const second = attach(kind);
    const observer = attach(kind);
    try {
      await until(() => [second, observer].every((w) => w.text.includes(first.text)), "reattach and replay");
      second.socket.send(JSON.stringify({ type: "input", data: Buffer.from("FAKE-SECRET-input\r").toString("base64") }));
      await until(() => second.ended && observer.ended, "terminal ended");
      for (const w of [second, observer]) expect(w.text).toContain("login finished");
    } finally {
      second.socket.close();
      observer.socket.close();
    }
    await until(async () => (await row(kind)).operation?.state !== "RUNNING", "login checked", 30_000);
    const op = (await row(kind)).operation;
    expect(op).toMatchObject({ state: "FINISHED", outcome });
    return op!.outcomeAccountId!;
  };

  let count = 0;
  /** The next free number: a client opened after a restart of the node finds the folders of the one before it. */
  const newFolder = () => {
    let folder: string;
    do { folder = path.join(fake.root, "workspace-" + ++count); } while (fs.existsSync(folder));
    fs.mkdirSync(folder);
    return folder;
  };
  const newDefinition = async (name: string) => (await client.post(
    "mutation($input:CreateAgentDefinitionInput!){createAgentDefinition(input:$input){id}}",
    { input: { name: name + " " + count, role: "assistant", instructions: "Help.", description: "Test", toolNames: [] } })).data.createAgentDefinition.id as string;
  /** A window on a run's stream. */
  const open = async (route: string) => {
    const socket = new WebSocket(socketUrl(route));
    const frames: AgentStreamFrame[] = [];
    socket.on("message", (data) => frames.push(...agentStreamFramesOf(JSON.parse(String(data)))));
    await waitConnected(frames);
    return { socket, frames };
  };
  /** A window on one agent, and what a person does in it. */
  const agentWindow = async (runId: string) => {
    const { socket, frames } = await open("/ws/agent/" + runId);
    return {
      socket, frames,
      send: (content: string) => sendE2eSendMessageCommand(socket, { agent_run_id: runId, content }),
      status: () => frames.filter((f) => f.type === "AGENT_STATUS").at(-1)?.payload.status,
    };
  };
  const chatOf = async (runId: string) =>
    JSON.stringify((await client.post("query($id:String!){agentRunHistoryPage(agentRunId:$id){frames}}", { id: runId })).data.agentRunHistoryPage.frames);
  const singleAgent = async (runtimeKind: string, llmModelIdentifier: string) => {
    const workspaceRootPath = newFolder();
    const made = await client.post("mutation($input:CreateAgentRunInput!){createAgentRun(input:$input){success message runId}}", { input: {
      agentDefinitionId: await newDefinition("Solo"), workspaceRootPath, runtimeKind, llmModelIdentifier, autoExecuteTools: true } });
    const runId = made.data.createAgentRun.runId as string;
    expect(runId, made.data.createAgentRun.message).toBeTruthy();
    return {
      runId, ...await agentWindow(runId),
      chat: () => chatOf(runId),
      stop: async () => (await client.post("mutation($id:String!){terminateAgentRun(agentRunId:$id){success message}}", { id: runId })).data.terminateAgentRun,
    };
  };

  return { client, row, recheck, actionsFor, attach, login, socketUrl, newFolder, newDefinition, open, agentWindow, chatOf, singleAgent };
};

/** The page's client on a node in this process. `settings`: further lines of the node's settings file. */
export const startRuntimeAccountsNode = async (fake: ReturnType<typeof prepareFakeRuntimes>, kinds: readonly string[], settings: readonly string[] = []) => {
  fs.writeFileSync(path.join(fake.dataDir, ".env"), ["AUTOBYTEUS_SERVER_HOST=http://localhost:8000", "APP_ENV=test", "ENABLE_UPDATE_CHECKS=false", ...settings, ""].join("\n"));
  fakeRuntimeState(fake.stateDir).set("interactive", "yes");
  appConfigProvider.config.setCustomAppDataDir(fake.dataDir);
  const closeKeys = await openFixtureKeyrings();
  const sources = installVendorSourceStub();
  const started = await startStudioE2eRuntimeServer("127.0.0.1");
  const client = createGraphqlClient(started.mainUrl, sources.realFetch);
  const page = runtimeAccountsClient(fake, started.mainUrl, client, kinds);
  const close = async () => {
    try {
      await started.fastify.close();
      await closeKeys();
    } finally { sources.restore(); }
  };
  await page.recheck();
  const singleAgent = async (runtimeKind: string, llmModelIdentifier: string) => {
    const agent = await page.singleAgent(runtimeKind, llmModelIdentifier);
    return { ...agent, isLive: () => AgentRunManager.getInstance().listActiveRuns().includes(agent.runId) };
  };
  return { ...page, singleAgent, close };
};
export type RuntimeAccountsNode = Awaited<ReturnType<typeof startRuntimeAccountsNode>>;
