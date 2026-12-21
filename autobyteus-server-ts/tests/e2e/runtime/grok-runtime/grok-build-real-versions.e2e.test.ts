/**
 * Real agent contract (no account). From autobyteus-server-ts after installing and preparing shared packages:
 *   dir=$(mktemp -d)
 *   env -i HOME="$dir" TMPDIR="$dir" PATH="$PATH" RUN_GROK_VERSIONS_E2E=1 \
 *     node_modules/.bin/vitest run tests/e2e/runtime/grok-runtime/grok-build-real-versions.e2e.test.ts --no-watch
 *   rm -r "$dir"
 * Run the complete file, in order. Only the model and upstream origin are local fixtures. Installs the public
 * stable and unified CLIs in separate temporary homes. A missing download is a failure. The smoke check reads
 * GROK_VERSION_ROW, the describe names and the first test title. No account, external model or provider keys.
 */
import "reflect-metadata";
import { execFile } from "node:child_process";
import { randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import WebSocket from "ws";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { appConfigProvider } from "../../../../src/config/app-config-provider.js";
import { startStudioE2eRuntimeServer } from "../../helpers/studio-runtime-test-server.js";
import { sendE2eSendMessageCommand } from "../../helpers/websocket-command-helpers.js";
import { agentStreamFramesOf, contentTextOf, waitConnected, type AgentStreamFrame } from "../../helpers/agent-stream-frames.js";
import { flattenE2eConfiguredAgentExecutions } from "../../helpers/team-run-metadata-helpers.js";
import { AcpAgentSession } from "../../../../src/agent-execution/backends/acp/session/acp-agent-session.js";
import { AcpAgentProcess } from "../../../../src/runtime-management/acp/acp-agent-process.js";
import { AcpClientConnection } from "../../../../src/runtime-management/acp/acp-client-connection.js";
import { AgentToolsMcpMethodDispatcher } from "../../../../src/agent-tools/mcp/agent-tools-mcp-method-dispatcher.js";
import { AgentToolsMcpLocalServer } from "../../../../src/agent-tools/mcp/agent-tools-mcp-local-server.js";
import { restoreStoppedAgentRun } from "../../helpers/restore-agent-run.js";
import { releaseAgent, releaseTurn } from "../../helpers/grok-release-turn.js";
import { expectClosed, providerTurns } from "../../helpers/grok-provider-turns.js";
import { offeredTools, startGrokLocalModel } from "../../../support/grok-local-model.js";

import { capturedTestVaultSetting } from "../../../../../test-support/test-vault/test-vault-selection.js";
import { openFixtureKeyrings } from "../../helpers/test-keyrings.js";
import { addKey } from "../../helpers/key-vault.js";

const target = vi.hoisted(() => ({ origin: "" }));
const relayKey = "synthetic-relay-" + randomUUID();
vi.mock("../../../../src/credential-proxy/provider-relays/provider-relays.js", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../../../../src/credential-proxy/provider-relays/provider-relays.js")>();
  class LocalRelays extends actual.ProviderRelays {
    constructor(relays?: ConstructorParameters<typeof actual.ProviderRelays>[0]) {
      super(relays ?? actual.createProviderRelayTable(origin => origin === "https://api.x.ai" ? target.origin : origin));
    }
  }
  return { ...actual, ProviderRelays: LocalRelays };
});

// RUN_GROK_VERSIONS_E2E=1, under env -i with a temporary HOME. No account or real provider.
// The smoke check consumes the version rows, suite names and first case title. A download failure is a failure.
const enabled = process.env.RUN_GROK_VERSIONS_E2E === "1";
const versions = [
  { line: "1.x", installer: "https://x.ai/cli/install.sh" },
  { line: "2.x", installer: "https://x.ai/cli/unified/install.sh" },
];
const exec = promisify(execFile);

async function install(root: string, line: string, installer: string) {
  const home = path.join(root, line);
  await fs.mkdir(home);
  const options = { cwd: home, timeout: 150_000, env: {
    HOME: home, TMPDIR: root, PATH: "/usr/bin:/bin:/usr/sbin:/sbin", SHELL: "/bin/bash",
    TERM: "dumb", GROK_DISABLE_AUTOUPDATER: "1",
  } };
  await exec("curl", ["-fsSL", installer, "-o", "install.sh"], options);
  await exec("bash", ["install.sh"], options);
  const executable = path.join(home, ".grok/bin/grok");
  expect((await fs.realpath(executable)).startsWith(home + path.sep)).toBe(true);
  const result = await exec(executable, ["--version"], options);
  const version = result.stdout.match(/\bgrok (\d+\.\d+\.\d+)\b/)?.[1];
  expect(version, "Wrong Grok line for " + installer).toMatch(new RegExp("^" + line[0] + "\\."));
  console.info("GROK_VERSION_ROW " + JSON.stringify({ line, version }));
  return { home, executable };
}

let root: string;
let model: Awaited<ReturnType<typeof startGrokLocalModel>>;
let server: Awaited<ReturnType<typeof startStudioE2eRuntimeServer>>;

async function graphql<T>(query: string, variables: object): Promise<T> {
  const response = await fetch(new URL("/graphql", server.mainUrl), {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ query, variables }),
  });
  const result = await response.json() as { data?: T; errors?: Array<{ message: string }> };
  if (!response.ok || result.errors?.length || !result.data) throw new Error(JSON.stringify(result.errors));
  return result.data;
}

async function definition(name: string, instructions: string, toolNames = ["list_available_agents"]) {
  const data = await graphql<{ createAgentDefinition: { id: string } }>(
    "mutation($input: CreateAgentDefinitionInput!) { createAgentDefinition(input: $input) { id } }",
    { input: { name, instructions, category: "runtime-e2e", role: "assistant", description: "Local Grok fixture",
      toolNames } });
  return data.createAgentDefinition.id;
}

async function runAgent(agentDefinitionId: string, overrides: object = {}) {
  const workspaceRootPath = await fs.mkdtemp(path.join(root, "workspace-"));
  const data = await graphql<{ createAgentRun: { success: boolean; message: string; runId: string | null } }>(
    "mutation($input: CreateAgentRunInput!) { createAgentRun(input: $input) { success message runId } }",
    { input: { agentDefinitionId, workspaceRootPath, llmModelIdentifier: "grok-4.7", autoExecuteTools: true, runtimeKind: "grok_build", ...overrides } });
  const { success, message, runId } = data.createAgentRun;
  if (!success || !runId) throw new Error("createAgentRun: " + message);
  return runId;
}

type TurnOptions = {
  team?: string;
  ends?: number;
  interruptOn?: string;
  deny?: string;
};
async function turn(runId: string, content: string, options: TurnOptions = {}) {
  const route = options.team ? "agent-team/" + options.team : "agent/" + runId;
  const socket = new WebSocket("ws://" + server.mainUrl.host + "/ws/" + route);
  const frames: AgentStreamFrame[] = [];
  const rootFrames: AgentStreamFrame[] = [];
  const member = options.team ? new WebSocket("ws://" + server.mainUrl.host + "/ws/agent/" + runId +
    "?root_kind=agent_team&root_run_id=" + options.team) : undefined;
  if (member) socket.on("message", raw => rootFrames.push(...agentStreamFramesOf(JSON.parse(String(raw)))));
  let interrupted = false;
  (member ?? socket).on("message", raw => {
    for (const frame of agentStreamFramesOf(JSON.parse(String(raw)))) {
      frames.push(frame);
      if (frame.type === "TOOL_APPROVAL_REQUESTED") {
        socket.send(JSON.stringify({ type: frame.payload.tool_name === options.deny ? "DENY_TOOL" : "APPROVE_TOOL",
          payload: { invocation_id: frame.payload.invocation_id } }));
      }
      if (!interrupted && frame.type === options.interruptOn) {
        interrupted = true;
        socket.send(JSON.stringify({ type: "INTERRUPT_GENERATION", payload: { command_id: randomUUID() } }));
      }
    }
  });
  try {
    if (member) await waitConnected(rootFrames);
    await waitConnected(frames);
    sendE2eSendMessageCommand(socket, { agent_run_id: runId, content });
    const deadline = Date.now() + 40_000;
    while (true) {
      const error = frames.find(f => f.type === "ERROR" || f.type === "TURN_FAILED"
        || (f.type === "AGENT_COMMAND_ACK" && f.payload.accepted === false));
      if (error) throw new Error(JSON.stringify(error.payload));
      if (frames.filter(f => f.type === (options.interruptOn ? "TURN_INTERRUPTED" : "TURN_COMPLETED")).length >= (options.ends ?? 1)) {
        expectClosed(frames);
        return frames;
      }
      if (Date.now() > deadline) throw new Error("Missing turn end: " + frames.map(f => f.type).slice(-16).join(","));
      await new Promise(resolve => setTimeout(resolve, 40));
    }
  } finally {
    member?.close();
    socket.close();
  }
}

function succeeded(frames: AgentStreamFrame[], tool: string, args: object = {}) {
  const start = frames.find(f => f.type === "TOOL_EXECUTION_STARTED" && f.payload.tool_name === tool);
  expect(start, frames.map(f => f.type + ":" + f.payload.tool_name).join(",")).toBeDefined();
  expect(start!.payload.arguments).toMatchObject(args);
  const end = frames.find(f => f.type === "TOOL_EXECUTION_SUCCEEDED" && f.payload.invocation_id === start!.payload.invocation_id);
  expect(end, tool + " not successful").toBeDefined();
  return end!.payload;
}

function mcp(unified: boolean, toolName: string) {
  return unified ? { name: "CallMcpTool", args: { server: "autobyteus_agent_tools", toolName, arguments: {} } }
    : { name: "use_tool", args: { tool_name: "autobyteus_agent_tools__" + toolName, tool_input: {} } };
}

async function noAgent() {
  await vi.waitFor(async () => {
    const { stdout } = await exec("ps", ["-A", "-o", "pid=,command="], { maxBuffer: 8 * 1024 * 1024 });
    const owned = stdout.split("\n").filter(row => row.includes(root + "/") && row.includes("/.grok/"));
    expect(owned.map(row => row.trim().split(" ")[0])).toEqual([]);
  }, { interval: 200, timeout: 5000 });
}

async function stop(runId: string) {
  const data = await graphql<{ terminateAgentRun: { success: boolean } }>(
    "mutation($id: String!) { terminateAgentRun(agentRunId: $id) { success } }", { id: runId });
  expect(data.terminateAgentRun.success).toBe(true);
}

async function change(runId: string, llmModelIdentifier: string, effort?: string) {
  const data = await graphql<{ updateStoppedAgentRunSelection: { success: boolean; message: string } }>(
    "mutation($input: UpdateStoppedAgentRunSelectionInput!) { updateStoppedAgentRunSelection(input:$input){success message} }",
    { input: { agentRunId: runId, runtimeKind: "grok_build", llmModelIdentifier,
      llmConfig: effort ? { reasoning_effort: effort } : null } });
  expect(data.updateStoppedAgentRunSelection.success, data.updateStoppedAgentRunSelection.message).toBe(true);
}

async function tokens(runId: string, calls: number, counted: number, unified: boolean) {
  await vi.waitFor(async () => {
    const result = await graphql<{ getAgentRunTokenUsageSummary: object }>(
      "query($id:String!) { getAgentRunTokenUsageSummary(runId:$id){ totalTokens grossInputTokens cacheReadInputTokens outputTokens usageReportCount latestModelIdentifier latestRuntimeKind latestPromptTokens } }",
      { id: runId });
    expect(result.getAgentRunTokenUsageSummary).toMatchObject({
      totalTokens: calls * 120, grossInputTokens: calls * 100, cacheReadInputTokens: calls * 40, outputTokens: calls * 20,
      usageReportCount: counted, latestRuntimeKind: "grok_build", latestModelIdentifier: expect.stringMatching(/^grok/),
      latestPromptTokens: unified ? null : 100,
    });
  }, { timeout: 5000 });
}

const name = () => "Test-" + randomUUID().slice(0, 8);
const homes = new Map<string, { home: string; executable: string }>();
function useLine(line: string, homeLine = line) {
  vi.stubEnv("HOME", homes.get(homeLine)!.home);
  vi.stubEnv("GROK_BUILD_COMMAND", homes.get(line)!.executable);
}

async function checkRequest(runId: string, marker: string, modelId: string, effort?: string) {
  model.requests.length = 0;
  model.steps.push("Second answer");
  await turn(runId, "Continue now");
  expect(model.requests).toHaveLength(1);
  const [request] = model.requests;
  expect(request.model).toBe(modelId);
  expect(request.reasoning?.effort ?? request.reasoning_effort).toBe(effort);
  const sent = JSON.stringify(request);
  expect(sent.split(marker)).toHaveLength(2);
  expect(sent).toContain("first-question");
}

if (enabled) {
  // A WS client can disconnect before a late provider wake. Session cleanup must not hide a missing turn end.
  let closeFixture: (() => Promise<void>) | undefined;
  const unclosed: string[] = [];
  const close = AcpAgentSession.prototype.close;
  const guard = vi.spyOn(AcpAgentSession.prototype, "close").mockImplementation(function(this: AcpAgentSession) {
    if (this.activeTurnId) unclosed.push(this.activeTurnId);
    return close.call(this);
  });
  beforeAll(async () => {
    if (capturedTestVaultSetting()) throw new Error("Use a disposable vault only.");
    root = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), "grok-versions-")));
    vi.stubEnv("HOME", root);
    model = await startGrokLocalModel(relayKey);
    target.origin = new URL(model.url).origin;
    vi.stubEnv("XAI_API_KEY", "invented-local-model-only");
    vi.stubEnv("GROK_XAI_API_BASE_URL", model.url);
    vi.stubEnv("GROK_DISABLE_AUTOUPDATER", "1");
    vi.stubEnv("GROK_BUILD_COMMAND", path.join(root, "not-installed"));
    await fs.writeFile(path.join(root, ".env"), "AUTOBYTEUS_SERVER_HOST=http://localhost:8000\nAPP_ENV=test\n");
    appConfigProvider.config.setCustomAppDataDir(root);
    closeFixture = await openFixtureKeyrings(); // refuses a testTarget; disposable DB for both CLI lines
    server = await startStudioE2eRuntimeServer();
    const ring = await addKey(server.mainUrl.origin, "provider.grok.api-key", relayKey);
    expect(ring.inUse).toBe(ring.keys[0]!.id);
  }, 120_000);

  afterAll(async () => {
    try {
      await server?.fastify.close();
      expect(unclosed, "Open Grok turns at session teardown").toEqual([]);
      if (root) await noAgent();
    } finally {
      guard.mockRestore();
      await closeFixture?.();
      vi.unstubAllEnvs();
      await model?.close();
      if (root) await fs.rm(root, { recursive: true, force: true });
    }
  });
}

for (const { line, installer } of versions) {
  describe.runIf(enabled)("Grok " + line, () => {
    const unified = line === "2.x";
    beforeAll(async () => {
      homes.set(line, await install(root, line, installer));
      useLine(line);
    }, 330_000);

    beforeEach(() => { model.steps.length = 0; model.requests.length = 0; });

    it("starts with AutoByteus tools and answers after a tool call", async () => {
      const marker = "INSTRUCTION-" + randomUUID();
      const peer = "Target-" + randomUUID().slice(0, 8);
      await definition(peer, "Test collaborator.");
      const id = await definition("Caller-" + randomUUID().slice(0, 8), "Follow this rule: " + marker);
      const runId = await runAgent(id);
      try {
        model.steps.push(mcp(unified, "list_available_agents"), "LOCAL-ANSWER");
        const frames = await turn(runId, "List available agents, then answer.");
        expect(model.requests).toHaveLength(2);
        const [first, second] = model.requests;
        expect(offeredTools(first)).toContain(unified ? "CallMcpTool" : "use_tool");
        succeeded(frames, "list_available_agents");
        expect(JSON.stringify(first).split(marker)).toHaveLength(2);
        expect(JSON.stringify(first)).not.toContain(peer);
        expect(JSON.stringify(second)).toContain(peer);
        expect(contentTextOf(frames)).toContain("LOCAL-ANSWER");
        await tokens(runId, 2, unified ? 0 : 2, unified);
        console.info("GROK_AGENT " + line + " instructions once; list_available_agents returned fixture; answer received");
      } finally {
        await graphql("mutation($id: String!) { terminateAgentRun(agentRunId: $id) { success } }", { id: runId });
      }
    }, 120_000);

    if (unified) it.each([
      "exact", "before tool", "after marker", "missing marker", "empty", "empty twice", "denied", "no tool", "wrong ledger",
    ])("release proof control: %s", async scenario => {
      const { marker, instructions, toolNames } = releaseAgent();
      const workspaceRootPath = await fs.mkdtemp(path.join(root, "proof-"));
      const id = await definition(name(), instructions, toolNames);
      const run = await runAgent(id, { workspaceRootPath, autoExecuteTools: false });
      try {
        const denied = scenario === "denied";
        const failed = scenario === "empty twice";
        const tool = !denied && scenario !== "no tool";
        if (denied) {
          model.steps.push({ name: "Write", args: { path: path.join(workspaceRootPath, "denied.txt"), contents: "test" } });
        } else {
          if (tool) model.steps.push({ ...mcp(true, "list_available_agents"),
            preface: scenario === "before tool" ? "I will check." : undefined });
          // Grok 2.0.25 retries an empty answer. Exercise both a default reply and another empty reply.
          if (failed) model.steps.push("", "");
          else if (scenario === "empty") model.steps.push("");
          else model.steps.push(scenario === "missing marker" ? "Finished."
            : scenario === "after marker" ? marker + " Done." : marker);
        }
        // Only the negative ledger control changes the reader, after the real HTTP result.
        const badLedger = async (query: string, variables: object) => {
          const result = await graphql<{ getAgentRunTokenUsageSummary: { totalTokens: number; usageReportCount: number } }>(query, variables);
          result.getAgentRunTokenUsageSummary.totalTokens++;
          return result;
        };
        const proof = await releaseTurn(server.mainUrl.host, run, marker, scenario === "wrong ledger" ? badLedger : graphql, 40000);
        console.info("GROK_CONTROL", scenario, JSON.stringify(proof));
        if (failed || scenario === "empty") expect(model.requests).toHaveLength(3);
        expect(JSON.stringify(model.requests[0]).split(marker)).toHaveLength(2);
        expect(proof).toEqual({
          markerPresent: !failed && !["empty", "missing marker", "denied"].includes(scenario),
          textBefore: scenario === "before tool", textAfter: scenario === "after marker",
          otherText: ["before tool", "after marker", "missing marker", "empty"].includes(scenario),
          toolNames: tool ? ["list_available_agents"] : [], denied: denied ? ["write_file"] : [],
          toolPassed: tool, totalEqual: scenario !== "wrong ledger", noCallCount: true,
          terminal: failed ? "TURN_FAILED" : "TURN_COMPLETED", stopReason: denied ? "cancelled" : failed ? "error" : "end_turn",
          passed: ["exact", "before tool", "after marker"].includes(scenario),
        });
      } finally { await stop(run); }
    }, 75000);

    it("restores history, instructions and model settings, then accepts model changes", async () => {
      const marker = randomUUID();
      const id = await definition(name(), marker);
      const run = await runAgent(id, { llmModelIdentifier: "grok-4.5", llmConfig: { reasoning_effort: "medium" } });
      try {
        model.requests.length = 0;
        await turn(run, "first-question");
        const [request] = model.requests;
        expect(request.model).toBe("grok-4.5");
        expect(request.reasoning?.effort ?? request.reasoning_effort).toBe("medium");
        expect(JSON.stringify(request).split(marker)).toHaveLength(2);
        await stop(run);
        await checkRequest(run, marker, "grok-4.5", "medium");
        await tokens(run, 2, unified ? 0 : 2, unified);
        for (const [modelId, saved, expected] of [
          ["grok-4.7", undefined, "high"], ["grok-4.5", "low", "low"], ["grok-4.7", undefined, "high"],
          ["grok-plain", undefined, undefined],
        ] as const) {
          await stop(run);
          await change(run, modelId, saved);
          await checkRequest(run, marker, modelId, expected);
        }
      } finally { await stop(run); }
    }, 180_000);

    it("resets an obsolete effort and renews a lost conversation", async () => {
      const id = await definition(name(), name());
      const run = await runAgent(id, { llmConfig: { reasoning_effort: "medium" } });
      await turn(run, "Use defaults");
      await stop(run);
      const [request] = model.requests;
      expect(request.reasoning?.effort ?? request.reasoning_effort).toBe("high");
      const session = async () => {
        const data = await graphql<{ getAgentRunResumeConfig: { metadataConfig: { runtimeReference: { sessionId: string } } } }>(
          "query($runId:String!){getAgentRunResumeConfig(runId:$runId){metadataConfig{runtimeReference{sessionId}}}}", { runId: run });
        return data.getAgentRunResumeConfig.metadataConfig.runtimeReference.sessionId;
      };
      const prior = await session();
      expect(prior).toBeTruthy();
      vi.stubEnv("HOME", await fs.mkdtemp(path.join(root, "empty-")));
      try {
        const renewed = await restoreStoppedAgentRun(run);
        expect(renewed.success, renewed.message).toBe(true);
        const current = await session();
        expect(current).toBeTruthy();
        expect(current).not.toBe(prior);
        await stop(run);
      } finally { useLine(line); }
    }, 60_000);

    it("refuses a model not offered by Grok", async () => {
      const id = await definition(name(), name());
      await expect(runAgent(id, { llmModelIdentifier: "grok-not-a-model" })).rejects.toThrow(/unknown model id|grok-not-a-model/i);
    }, 45_000);

    it("uses a team tool as the coordinator", async () => {
      const agentDefinitionId = await definition(name(), "Coordinate.", ["get_handoff_rules"]);
      const created = await graphql<{ createAgentTeamDefinition: { id: string } }>(
        "mutation($input: CreateAgentTeamDefinitionInput!) { createAgentTeamDefinition(input:$input){id} }",
        { input: { name: name(), description: "Local team", instructions: "Read the rules.", coordinatorMemberName: "ping",
          nodes: [{ memberName: "ping", ref: agentDefinitionId, refScope: "SHARED" }] } });
      const config = { workspaceRootPath: await fs.mkdtemp(path.join(root, "team-")), autoExecuteTools: true,
        llmModelIdentifier: "grok-4.7", runtimeKind: "grok_build" };
      const result = await graphql<{ createAgentTeamRun: { success: boolean; message: string; teamRunId: string } }>(
        "mutation($input: CreateAgentTeamRunInput!) { createAgentTeamRun(input:$input){success message teamRunId} }",
        { input: { teamDefinitionId: created.createAgentTeamDefinition.id, teamConfigs: [{ teamAddress: "/", ...config }],
          memberConfigs: [{ memberAddress: "/ping", agentDefinitionId, ...config }] } });
      const { teamRunId, success, message } = result.createAgentTeamRun;
      expect(success, message).toBe(true);
      try {
        const resume = await graphql<{ getTeamRunResumeConfig: { executionTree: Record<string, unknown> } }>(
          "query($teamRunId:String!){getTeamRunResumeConfig(teamRunId:$teamRunId){executionTree}}", { teamRunId });
        const [member] = flattenE2eConfiguredAgentExecutions(resume.getTeamRunResumeConfig.executionTree);
        model.steps.push(mcp(unified, "get_handoff_rules"), "RULES-READ");
        const frames = await turn(member.agentRunId, "Read handoffs", { team: teamRunId });
        succeeded(frames, "get_handoff_rules");
        expect(contentTextOf(frames)).toContain("RULES-READ");
      } finally {
        await graphql("mutation($id:String!){terminateAgentTeamRun(teamRunId:$id){success}}", { id: teamRunId });
      }
    }, 90_000);

    const shell = (command: string, extra = {}) => ({ name: unified ? "Shell" : "run_terminal_command",
      args: { command, description: "local test", ...extra } });

    it("projects approved file changes and shell result; denial does not run", async () => {
      const workspaceRootPath = await fs.mkdtemp(path.join(root, "tools-"));
      const id = await definition(name(), "Use tools.");
      const run = await runAgent(id, { workspaceRootPath, autoExecuteTools: false });
      const file_path = path.join(workspaceRootPath, "note.txt");
      try {
        model.steps.push({ name: unified ? "Write" : "write", args: unified ? { path: file_path, contents: "alpha\n" } : { file_path, content: "alpha\n" } },
          { name: unified ? "StrReplace" : "search_replace", args: { ...(unified ? { path: file_path } : { file_path }), old_string: "alpha", new_string: "beta" } },
          shell("echo abc123"), "TOOLS-DONE");
        const frames = await turn(run, "Write then edit and run.");
        succeeded(frames, "write_file", { file_path });
        succeeded(frames, "edit_file", { file_path });
        expect(JSON.stringify(succeeded(frames, "run_bash", { command: "echo abc123" }))).toContain("abc123");
        expect(await fs.readFile(file_path, "utf8")).toBe("beta\n");
        expect(frames.some(f => f.type === "TOOL_APPROVED")).toBe(true);
        model.steps.push(shell("rm -rf note.txt"), "NOT-RUN");
        const denial = await turn(run, "Deny overwrite.", { deny: "run_bash" });
        expect(denial.some(f => f.type === "TOOL_DENIED")).toBe(true);
        expect(denial.some(f => f.type === "TOOL_EXECUTION_SUCCEEDED")).toBe(false);
        expect(await fs.readFile(file_path, "utf8")).toBe("beta\n");
      } finally { await stop(run); }
    }, 100_000);

    it("interrupts a running shell and counts its model usage once", async () => {
      const run = await runAgent(await definition(name(), "Stop test"));
      try {
        model.steps.push(shell("sleep 12"));
        const frames = await turn(run, "Sleep", { interruptOn: "TOOL_EXECUTION_STARTED" });
        expect(frames.some(f => f.type === "TOOL_EXECUTION_STARTED" && f.payload.tool_name === "run_bash")).toBe(true);
        expect(frames.some(f => f.type === "TOOL_EXECUTION_SUCCEEDED")).toBe(false);
        await tokens(run, 1, unified ? 0 : 1, unified);
      } finally { await stop(run); }
    }, 70_000);

    it("shows a turn started by Grok when a background command ends", async () => {
      const id = await definition(name(), "Background test");
      const spawned = vi.spyOn(AcpAgentProcess, "spawn");
      const { run, owned } = await runAgent(id).then(run => ({ run, owned: spawned.mock.results.at(-1)!.value as AcpAgentProcess }))
        .finally(() => spawned.mockRestore());
      let completed = false;
      try {
        model.steps.push(shell("sleep 3; echo finished", { block_until_ms: 0 }), "STARTED", "FINISHED");
        const frames = await turn(run, "Run a background command", { ends: 2 });
        succeeded(frames, "run_bash");
        expect(contentTextOf(frames)).toMatch(/STARTED.*FINISHED/s);
        const starts = frames.filter(f => f.type === "TURN_STARTED").map(f => f.payload.turn_id);
        expect(new Set(starts).size).toBe(2);
        expect(frames.filter(f => f.type === "TURN_COMPLETED").map(f => f.payload.turn_id)).toEqual(starts);
        await tokens(run, 3, unified ? 0 : 3, unified);
        completed = true;
      } finally {
        // A missing second turn end can also wedge stop. Never leave a real CLI running after the assertion fails.
        let forced = false;
        const emergency = setTimeout(() => { forced = true; void owned.stop(); }, 6000);
        try { await stop(run); } finally { clearTimeout(emergency); }
        if (completed) expect(forced).toBe(false);
        if (forced) console.warn("GROK_TEST_CLEANUP", line, "forced stop after 6000ms");
      }
    }, 75_000);

    providerTurns({ unified, model: () => model, host: () => server.mainUrl.host, stop, tokens,
      start: async () => runAgent(await definition(name(), "Provider turn test")) });

    it("waits for a late tool read; retries a failed reopen without accepting a previous read", async () => {
      const marker = randomUUID();
      const id = await definition(name(), marker, []);
      const proto = AgentToolsMcpMethodDispatcher.prototype;
      const dispatch = proto.dispatch;
      let read = false;
      const slow = vi.spyOn(proto, "dispatch").mockImplementation(async function(this: AgentToolsMcpMethodDispatcher, input) {
        if ((input.payload as { method?: string }).method === "tools/list") {
          await new Promise(resolve => setTimeout(resolve, 2100));
          read = true;
        }
        return dispatch.call(this, input);
      });
      const run = await runAgent(id).finally(() => slow.mockRestore());
      try {
        expect(read).toBe(true);
        await turn(run, "first-question");
        const peer = name();
        await definition(peer, "Added peer");
        await graphql("mutation($input:UpdateAgentDefinitionInput!){updateAgentDefinition(input:$input){id}}",
          { input: { id, toolNames: ["list_available_agents"] } });
        const blocked = vi.spyOn(AgentToolsMcpMethodDispatcher.prototype, "dispatch").mockImplementation(async function(this: AgentToolsMcpMethodDispatcher, input) {
          if ((input.payload as { method?: string }).method === "tools/list") return { kind: "empty", statusCode: 202 };
          return dispatch.call(this, input);
        });
        try {
          await expect(turn(run, "Should not run")).rejects.toThrow(/did not load its AutoByteus tools/);
          expect(model.requests).toHaveLength(1);
        } finally { blocked.mockRestore(); }
        model.steps.push(mcp(unified, "list_available_agents"), "REOPENED");
        const frames = await turn(run, "Retry");
        succeeded(frames, "list_available_agents");
        expect(JSON.stringify(model.requests[1]).split(marker)).toHaveLength(2);
        expect(JSON.stringify(model.requests[1])).toContain("first-question");
        expect(JSON.stringify(model.requests[2])).toContain(peer);
      } finally { await stop(run); }
    }, 100_000);

    it("fails after the 15 second tool deadline and leaves no service", async () => {
      const id = await definition(name(), name());
      const offline = vi.spyOn(AgentToolsMcpLocalServer.prototype, "requireBaseUrl").mockReturnValue(model.url + "/offline");
      const wait = vi.spyOn(AcpAgentSession.prototype, "awaitToolListRead");
      try {
        const start = Date.now();
        await expect(runAgent(id)).rejects.toThrow(/Grok Build did not load its AutoByteus tools within 15 seconds/);
        expect(wait).toHaveBeenCalledWith(expect.anything(), 15000);
        const elapsed = Date.now() - start;
        expect(elapsed).toBeGreaterThanOrEqual(14950);
        console.info("GROK_TIMEOUT", line, elapsed);
        await noAgent();
      } finally { offline.mockRestore(); wait.mockRestore(); }
    }, 60_000);

    it.each(["start", "wait"])("reports that Grok stopped during %s without waiting out the deadline", async phase => {
      const id = await definition(name(), name());
      const offline = vi.spyOn(AgentToolsMcpLocalServer.prototype, "requireBaseUrl").mockReturnValue(model.url + "/offline");
      const spawn = vi.spyOn(AcpAgentProcess, "spawn");
      let killed = 0;
      const kill = () => {
        const agent = spawn.mock.results.at(-1)?.value as AcpAgentProcess;
        killed = Date.now();
        void agent.stop();
      };
      const wait = AcpAgentSession.prototype.awaitToolListRead;
      const initialize = AcpClientConnection.prototype.initialize;
      const hook = phase === "wait"
        ? vi.spyOn(AcpAgentSession.prototype, "awaitToolListRead").mockImplementationOnce(function(this: AcpAgentSession, ...args) {
          const pending = wait.apply(this, args);
          kill();
          return pending;
        })
        : vi.spyOn(AcpClientConnection.prototype, "initialize").mockImplementationOnce(function(this: AcpClientConnection, ...args) {
          const pending = initialize.apply(this, args);
          kill();
          return pending;
        });
      try {
        await expect(runAgent(id)).rejects.toThrow(/Grok Build stopped unexpectedly/);
        expect(Date.now() - killed).toBeLessThan(5000);
        console.info("GROK_EXIT", line, phase, Date.now() - killed);
        await noAgent();
      } finally { hook.mockRestore(); spawn.mockRestore(); offline.mockRestore(); }
    }, 40_000);
    it("routes a provider-key turn through the node's xAI relay", async () => {
      const relay = server.credentialProxyHost.providerRelayAccess;
      const choose = (value: "api-key" | "sign-in") => graphql(
        'mutation($value:String!){updateServerSetting(key:"AUTOBYTEUS_GROK_AUTH", value:$value)}', { value });
      expect(relay.routeFor("grok_build").kind).toBe("direct");
      try {
        await choose("api-key");
        expect(relay.routeFor("grok_build")).toEqual({ kind: "relay", relayId: "xai", relayCredentialKind: "apiKey" });
        model.relayCalls.length = 0;
        const run = await runAgent(await definition(name(), "Use relay"));
        try {
          model.steps.push("RELAY-ANSWER");
          const frames = await turn(run, "Relay test");
          expect(contentTextOf(frames)).toContain("RELAY-ANSWER");
          expect(model.relayCalls).toEqual([true]);
        } finally { await stop(run); }
      } finally { await choose("sign-in"); }
      expect(relay.routeFor("grok_build").kind).toBe("direct");
    }, 70_000);
    it("loads workspace skills without enabling native orchestration and ignores zero usage", async () => {
      const workspaceRootPath = await fs.mkdtemp(path.join(root, "skills-"));
      const skill = path.join(workspaceRootPath, ".grok", "skills", "fixture-skill");
      await fs.mkdir(skill, { recursive: true });
      await fs.writeFile(path.join(skill, "SKILL.md"), "---\nname: fixture-skill\ndescription: Check the amber lantern.\n---\nRead locally.\n");
      const run = await runAgent(await definition(name(), "Use skills."), { workspaceRootPath });
      try {
        model.options.zero = true;
        await turn(run, "Check skills");
        const [request] = model.requests;
        expect(JSON.stringify(request).includes("fixture-skill")).toBe(true);
        const tools = offeredTools(request).map(t => t?.toLowerCase().replaceAll("_", ""));
        expect(tools.filter(t => ["task", "workflow", "askuserquestion"].includes(t ?? ""))).toEqual([]);
        const data = await graphql<{ getAgentRunTokenUsageSummary: { revision: number } | null }>(
          "query($id:String!) { getAgentRunTokenUsageSummary(runId:$id){revision} }", { id: run });
        expect(Number(data.getAgentRunTokenUsageSummary?.revision ?? 0)).toBe(0);
        expect(model.requests).toHaveLength(1);
      } finally { model.options.zero = false; await stop(run); }
    }, 60_000);

    it("labels /compact with or without instructions as manual and continues after each", async () => {
      const run = await runAgent(await definition(name(), "Compact history"));
      try {
        await turn(run, "Start a thread");
        for (const command of ["/compact", "/compact keep the file names", ...(unified ? ["interrupt"] : [])]) {
          const interrupt = command === "interrupt";
          // Grok 1.x rejects very short summaries as degenerate, even for a tiny conversation.
          if (!unified) model.options.defaultAnswer = [
            "The user started a test thread and asked to continue work on the same files.",
            "The assistant acknowledged the request and retained the original file names.",
            "No changes have been made to the workspace. There are no pending tool calls.",
            "The next step is to continue the thread using the original instructions.",
          ].join(" ").repeat(4);
          model.options.holdSummary = interrupt;
          const frames = await turn(run, interrupt ? "/compact" : command, interrupt ? { interruptOn: "COMPACTION_STATUS" } : {});
          const events = frames.filter(f => f.type === "COMPACTION_STATUS");
          expect(events.map(f => f.payload.status)).toEqual([
            ...(unified ? ["compacting"] : []), interrupt ? "failed" : "compacted",
          ]);
          for (const event of events) expect(event.payload.trigger).toBe("manual");
          model.options.holdSummary = false;
          model.steps.push("RESUMED");
          expect(contentTextOf(await turn(run, "Continue"))).toContain("RESUMED");
        }
        if (unified) {
          model.options.nextInputTokens = 252000;
          await turn(run, "Fill the context");
          const auto = (await turn(run, "Continue now")).filter(f => f.type === "COMPACTION_STATUS");
          expect(auto.map(f => [f.payload.status, f.payload.trigger])).toEqual([["compacting", "auto"], ["compacted", "auto"]]);
        }
      } finally {
        model.options.defaultAnswer = "Local model";
        model.options.holdSummary = false;
        model.options.nextInputTokens = 100;
        await stop(run);
      }
    }, 125_000);
  });
}

it.runIf(enabled)("restores a 1.x conversation on 2.x without duplicating instructions or retaining prompt size", async () => {
  useLine("1.x");
  const marker = randomUUID();
  const id = await definition(name(), marker);
  const run = await runAgent(id, { llmModelIdentifier: "grok-4.5", llmConfig: { reasoning_effort: "medium" } });
  await turn(run, "first-question");
  await stop(run);
  useLine("2.x", "1.x");
  try {
    await checkRequest(run, marker, "grok-4.5", "medium");
    await tokens(run, 2, 1, true);
  } finally { await stop(run); }
}, 90_000);
