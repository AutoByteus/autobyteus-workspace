/**
 * AC-015: a fresh built node and empty CLI homes. A real tool must put a
 * nonce in the workspace; a model claiming it has done so is insufficient.
 * Missing keys: deterministic. One paid turn per explicitly selected runtime:
 * RUN_VAULT_TOOL_E2E=claude_agent_sdk (or codex_app_server, grok_build,
 * antigravity_cli) plus AUTOBYTEUS_TEST_VAULT and its private access file.
 */
import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import WebSocket from "ws";
import { expect, it, vi } from "vitest";
import {
  executeGraphql, removeOwnedTestRuntime, startBuiltTestServer, testRuntimeRoot,
} from "../../../../../test-support/live-e2e/test-runtime-bootstrap.mjs";
import { capturedTestVaultSetting } from "../../../../../test-support/test-vault/test-vault-selection.js";
import { agentRunLaunch, expectAgyLaunch, requireOfferedAgyModel } from "../../helpers/agy-live-model.js";
import { prepareLiveHome } from "../../helpers/live-test-home.js";
import { sendE2eSendMessageCommand } from "../../helpers/websocket-command-helpers.js";

const settings = {
  claude_agent_sdk: "AUTOBYTEUS_CLAUDE_AUTH",
  codex_app_server: "AUTOBYTEUS_CODEX_AUTH",
  grok_build: "AUTOBYTEUS_GROK_AUTH",
  antigravity_cli: "AUTOBYTEUS_ANTIGRAVITY_AUTH",
};
type Kind = keyof typeof settings;
type Json = Record<string, any>;
const selected = process.env.RUN_VAULT_TOOL_E2E;
const kinds = Object.keys(settings) as Kind[];
const rows = "{agentRuntimes { runtimeKind installed accounts { state } auth { setting choice keyLabel keyProblem { problem } } }}";

// Never log arbitrary provider text, URLs, credentials or application messages.
function diagnosticTags(message: unknown) {
  const pattern = /\b(?:400|401|402|403|404|405|429|500|502|503|529|RESOURCE_EXHAUSTED|ACP_MCP_SERVER_NOT_READY|ACP_MCP_SERVER_UNAVAILABLE|usage limits|quota|authentication|permission|unsupported|timed out)\b/gi;
  return String(message).match(pattern) ?? [];
}

async function withStudio(kind: Kind | undefined, test: (url: string, dir: string) => Promise<void>) {
  const root = path.join(testRuntimeRoot, "vault-tool-" + randomUUID());
  const home = path.join(root, "home");
  const workspace = path.join(root, "workspace");
  const address = kind ? capturedTestVaultSetting() : undefined;
  if (kind && !address) throw new Error("AC-015 requires the test sharing address");
  fs.mkdirSync(home, { recursive: true, mode: 0o700 });
  fs.mkdirSync(workspace);
  try {
    if (kind) prepareLiveHome(home);
    // Codex requires an existing directory for an explicit CODEX_HOME.
    fs.mkdirSync(path.join(home, "codex"), { mode: 0o700 });
    const server = await startBuiltTestServer({
      runtimeRoot: root, testVaultSetting: address ?? undefined,
      environment: {
        HOME: home, CLAUDE_CONFIG_DIR: path.join(home, "claude"), CODEX_HOME: path.join(home, "codex"),
        OLLAMA_HOSTS: "http://127.0.0.1:9", LMSTUDIO_HOSTS: "http://127.0.0.1:9",
        ...Object.fromEntries((kind ? [kind] : kinds).map(runtime => [settings[runtime], "api-key"])),
      },
    });
    try { await test(server.serverUrl, workspace); } finally { await server.stop(); }
  } finally { await removeOwnedTestRuntime(root); }
}

it("AC-015: all four API key choices say why a new node has no key; no sign-in fallback", async () => {
  await withStudio(undefined, async url => {
    const { agentRuntimes } = await executeGraphql<{ agentRuntimes: Json[] }>(url, rows);
    for (const kind of kinds) {
      const row = agentRuntimes.find(item => item.runtimeKind === kind)!;
      expect(row.auth, kind).toMatchObject({
        setting: settings[kind], choice: "api-key", keyLabel: null, keyProblem: { problem: "NO_KEY_IN_USE" },
      });
    }
  });
}, 150_000);

it.runIf(selected)("AC-015: a live API-key runtime completes a tool turn without a login", async () => {
  const kind = kinds.find(item => item === selected);
  if (!kind) throw new Error("Select exactly one runtime for RUN_VAULT_TOOL_E2E");
  await withStudio(kind, async (url, workspaceRootPath) => {
    const gql = (query: string, variables?: Json) => executeGraphql<Json>(url, query, variables);
    const row = ((await gql(rows)).agentRuntimes as Json[]).find(item => item.runtimeKind === kind);
    expect(row?.auth?.choice).toBe("api-key");
    expect(Boolean(row?.auth?.keyLabel), "no shared key available for " + kind).toBe(true);
    const models = (await gql("query($r:String){providerModelCatalogSnapshots(runtimeKind:$r){llmModels{modelIdentifier}}}",
      { r: kind })).providerModelCatalogSnapshots.flatMap((s: Json) => s.llmModels.map((m: Json) => m.modelIdentifier)) as string[];
    const model = kind === "antigravity_cli" ? await requireOfferedAgyModel(gql)
      : kind === "codex_app_server" ? models.find(id => id === "gpt-6.1-terra")
      : kind === "claude_agent_sdk" ? models.find(id => id.includes("haiku"))
      : models.find(id => id === "grok-4.7");
    expect(model, kind + " economical model not offered").toBeTruthy();
    const definition = await gql("mutation($input:CreateAgentDefinitionInput!){createAgentDefinition(input:$input){id}}",
      { input: { name: "VaultTool" + randomUUID().slice(0, 8), role: "assistant", description: "Test", category: "runtime-e2e",
        instructions: "Only create the requested file in this workspace. Do not read files. Answer briefly.", toolNames: [] } });
    const creation = await gql("mutation($input:CreateAgentRunInput!){createAgentRun(input:$input){success message runId}}",
      { input: { agentDefinitionId: definition.createAgentDefinition.id, workspaceRootPath, llmModelIdentifier: model,
        runtimeKind: kind, autoExecuteTools: true, llmConfig: kind === "codex_app_server" ? { reasoning_effort: "medium" } : null } });
    if (!creation.createAgentRun.success) {
      console.info("AC-015 launch refused", kind, model, diagnosticTags(creation.createAgentRun.message));
    }
    expect(creation.createAgentRun.success, kind + " launch").toBe(true);
    const runId = creation.createAgentRun.runId;
    const ws = new WebSocket(url.replace("http:", "ws:") + "/ws/agent/" + runId);
    let limited = false;
    const issues: string[] = [];
    const seen = new Set<string>();
    ws.on("message", data => {
      const frame = JSON.parse(data.toString());
      seen.add(frame.type);
      if (["ERROR", "TURN_FAILED"].includes(frame.type)) {
        const { code, key_problem, message } = frame.payload;
        const tags = diagnosticTags(message);
        if (/429|RESOURCE_EXHAUSTED/i.test(String(message))) limited = true;
        issues.push([frame.type, /^[A-Z0-9_]{1,60}$/.test(code) ? code : "unknown code", key_problem?.problem, tags].join(":"));
      }
    });
    try {
      await vi.waitFor(() => expect(seen.has("CONNECTED")).toBe(true), { timeout: 20_000 });
      const launch = await agentRunLaunch(gql, runId);
      if (kind === "antigravity_cli") expectAgyLaunch(launch, "AC-015", model);
      else expect(launch).toMatchObject({ runtimeKind: kind, llmModelIdentifier: model });
      const nonce = randomUUID();
      sendE2eSendMessageCommand(ws, {
        content: "Use one file-writing tool to create receipt.txt in the workspace containing only " + nonce + ". Then reply OK.",
      });
      await vi.waitFor(() => expect(["TURN_COMPLETED", "TURN_FAILED", "ERROR"].some(type => seen.has(type))).toBe(true),
        { interval: 200, timeout: 150_000 });
      console.info("AC-015 observation", kind, model, [...seen].join(","), issues);
      if (limited) throw new Error("AC-015 provider limit 429");
      expect(seen.has("TURN_FAILED") || seen.has("ERROR"), kind + " failed").toBe(false);
      expect(seen.has("TURN_COMPLETED")).toBe(true);
      const receipt = path.join(workspaceRootPath, "receipt.txt");
      expect(fs.lstatSync(receipt).isFile()).toBe(true);
      expect(fs.readFileSync(receipt, "utf8").trim() === nonce).toBe(true);
      console.info("AC-015", kind, model, "API key; turn completed, tool receipt verified");
    } finally {
      ws.close();
      await gql("mutation($id:String!){terminateAgentRun(agentRunId:$id){success}}", { id: runId });
    }
  });
}, 300_000);
