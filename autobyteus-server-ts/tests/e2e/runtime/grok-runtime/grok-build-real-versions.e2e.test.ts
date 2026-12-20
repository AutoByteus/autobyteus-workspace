import "reflect-metadata";
import { execFile } from "node:child_process";
import { randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import WebSocket from "ws";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { appConfigProvider } from "../../../../src/config/app-config-provider.js";
import { startStudioE2eRuntimeServer } from "../../helpers/studio-runtime-test-server.js";
import { sendE2eSendMessageCommand } from "../../helpers/websocket-command-helpers.js";
import { agentStreamFramesOf, contentTextOf, waitConnected, type AgentStreamFrame } from "../../helpers/agent-stream-frames.js";
import { offeredTools, startGrokLocalModel } from "../../../support/grok-local-model.js";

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

async function definition(name: string, instructions: string) {
  const data = await graphql<{ createAgentDefinition: { id: string } }>(
    "mutation($input: CreateAgentDefinitionInput!) { createAgentDefinition(input: $input) { id } }",
    { input: { name, instructions, category: "runtime-e2e", role: "assistant", description: "Local Grok fixture",
      toolNames: ["list_available_agents"] } });
  return data.createAgentDefinition.id;
}

async function runAgent(agentDefinitionId: string) {
  const workspaceRootPath = await fs.mkdtemp(path.join(root, "workspace-"));
  const data = await graphql<{ createAgentRun: { success: boolean; message: string; runId: string | null } }>(
    "mutation($input: CreateAgentRunInput!) { createAgentRun(input: $input) { success message runId } }",
    { input: { agentDefinitionId, workspaceRootPath, llmModelIdentifier: "grok-4.7", autoExecuteTools: true, runtimeKind: "grok_build" } });
  const { success, message, runId } = data.createAgentRun;
  if (!success || !runId) throw new Error("createAgentRun: " + message);
  return runId;
}

async function turn(runId: string, content: string) {
  const socket = new WebSocket("ws://" + server.mainUrl.host + "/ws/agent/" + runId);
  const frames: AgentStreamFrame[] = [];
  socket.on("message", raw => frames.push(...agentStreamFramesOf(JSON.parse(String(raw)))));
  try {
    await waitConnected(frames);
    sendE2eSendMessageCommand(socket, { agent_run_id: runId, content });
    await vi.waitFor(() => {
      const error = frames.find(f => f.type === "ERROR" || f.type === "TURN_FAILED");
      if (error) throw new Error(JSON.stringify(error.payload));
      expect(frames.some(f => f.type === "TURN_COMPLETED"), frames.map(f => f.type).slice(-8).join(",")).toBe(true);
    }, { timeout: 45_000, interval: 100 });
    return frames;
  } finally {
    socket.close();
  }
}

if (enabled) {
  beforeAll(async () => {
    root = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), "grok-versions-")));
    vi.stubEnv("HOME", root);
    model = await startGrokLocalModel();
    vi.stubEnv("XAI_API_KEY", "invented-local-model-only");
    vi.stubEnv("GROK_XAI_API_BASE_URL", model.url);
    vi.stubEnv("GROK_DISABLE_AUTOUPDATER", "1");
    vi.stubEnv("GROK_BUILD_COMMAND", path.join(root, "not-installed"));
    await fs.writeFile(path.join(root, ".env"), "AUTOBYTEUS_SERVER_HOST=http://localhost:8000\nAPP_ENV=test\n");
    appConfigProvider.config.setCustomAppDataDir(root);
    server = await startStudioE2eRuntimeServer();
  }, 120_000);

  afterAll(async () => {
    try {
      await server?.fastify.close();
    } finally {
      vi.unstubAllEnvs();
      await model?.close();
      if (root) await fs.rm(root, { recursive: true, force: true });
    }
  });
}

for (const { line, installer } of versions) {
  describe.runIf(enabled)("Grok " + line, () => {
    beforeAll(async () => {
      const { home, executable } = await install(root, line, installer);
      vi.stubEnv("HOME", home);
      vi.stubEnv("GROK_BUILD_COMMAND", executable);
    }, 330_000);

    it("starts with AutoByteus tools and answers after a tool call", async () => {
      const marker = "INSTRUCTION-" + randomUUID();
      const peer = "Target-" + randomUUID().slice(0, 8);
      await definition(peer, "Test collaborator.");
      const id = await definition("Caller-" + randomUUID().slice(0, 8), "Follow this rule: " + marker);
      const runId = await runAgent(id);
      try {
        model.requests.length = 0;
        model.steps.length = 0;
        model.steps.push(request => offeredTools(request).includes("CallMcpTool")
          ? { name: "CallMcpTool", args: { server: "autobyteus_agent_tools", toolName: "list_available_agents", arguments: {} } }
          : { name: "use_tool", args: { tool_name: "autobyteus_agent_tools__list_available_agents", tool_input: {} } },
        "LOCAL-ANSWER");
        const frames = await turn(runId, "List available agents, then answer.");
        expect(model.requests).toHaveLength(2);
        const [first, second] = model.requests;
        expect(JSON.stringify(first).split(marker)).toHaveLength(2);
        expect(JSON.stringify(first)).not.toContain(peer);
        expect(JSON.stringify(second)).toContain(peer);
        expect(contentTextOf(frames)).toContain("LOCAL-ANSWER");
        console.info("GROK_AGENT " + line + " instructions once; list_available_agents returned fixture; answer received");
      } finally {
        await graphql("mutation($id: String!) { terminateAgentRun(agentRunId: $id) { success } }", { id: runId });
      }
    }, 120_000);
  });
}
