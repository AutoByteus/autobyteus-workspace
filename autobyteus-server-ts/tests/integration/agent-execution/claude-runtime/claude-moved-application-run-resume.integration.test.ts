import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ClaudeAgentRunBackendFactory } from "../../../../src/agent-execution/backends/claude/backend/claude-agent-run-backend-factory.js";
import { ClaudeSessionBootstrapper } from "../../../../src/agent-execution/backends/claude/backend/claude-session-bootstrapper.js";
import { ClaudeSessionManager } from "../../../../src/agent-execution/backends/claude/session/claude-session-manager.js";
import { StandaloneAgentRunLifecycleService } from "../../../../src/agent-execution/services/standalone-agent-run-lifecycle-service.js";
import { AgentSemanticMemory } from "../../../../src/agent-memory/services/agent-semantic-memory.js";
import { definitionFolderName } from "../../../../src/agent-memory/store/definition-folder-name.js";
import {
  ApplicationMemoryFoldersMigration,
} from "../../../../src/app-data-migrations/migrations/application-memory-folders/application-memory-folders-migration.js";
import {
  buildCanonicalApplicationId,
  buildCanonicalApplicationOwnedAgentId,
} from "../../../../src/application-bundles/utils/application-bundle-identity.js";
import { ClaudeSdkClient } from "../../../../src/runtime-management/claude/client/claude-sdk-client.js";
import { RuntimeKind } from "../../../../src/runtime-management/runtime-kind-enum.js";
import { testExecutionProfile } from "../../../fixtures/agent-run-execution-profile-fixtures.js";
import { runMachinery } from "../../../fixtures/application-agent-run-fixtures.js";
import { createNoopWorkspaceSkillMaterializer } from "../../../fixtures/run-workspace-skills-fixtures.js";
import { createAgentToolMcpRunSessionsStub } from "../../../helpers/agent-tool-mcp-run-sessions-stub.js";
import { applicationSemanticSections } from "../../../helpers/application-memory-prompt.js";
import { OFFERED_STORED_MODEL_CHECKS } from "../../../helpers/explicit-host-collaborators.js";

/**
 * A Claude run of an application's agent that began before the application had a memory of its own (autobyteus-978
 * DEC-002, DEC-005). Its record lies in the platform's memory; the migration moves it; the product's own activation reads
 * it there and resumes the conversation through the Claude factory, session and SDK client. Only the SDK's `query` is a
 * stand-in, which records what AutoByteus passes. What Claude Code then shows the model of a resumed conversation is its
 * own behavior (DEC-005) and is not asserted here.
 */
const APPLICATION = buildCanonicalApplicationId("studio-package", "brief-studio");
const AGENT = buildCanonicalApplicationOwnedAgentId("studio-package", "brief-studio", "researcher");
const RUN_ID = "app-claude-run";
const SESSION_ID = "6f0c2a3e-5b1d-4c8e-9a7f-1234567890ab";

let appDataDir: string;
const platformMemory = (...parts: string[]) => path.join(appDataDir, "memory", ...parts);
const applicationMemory = (...parts: string[]) => path.join(appDataDir, "applications", "brief-studio", "memory", ...parts);

const write = (file: string, content: string): void => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
};

type SdkCall = { options: Record<string, unknown> };
/** The SDK's `query`, standing in: it records what it is given and opens a conversation that says nothing until closed. */
const recordingQuery = (calls: SdkCall[]) => (call: SdkCall) => {
  calls.push(call);
  let close!: () => void;
  const closed = new Promise<void>((resolve) => { close = resolve; });
  return {
    async *[Symbol.asyncIterator]() { await closed; },
    initializationResult: async () => ({ commands: [], models: [] }),
    interrupt: async () => undefined,
    close: () => close(),
  };
};

/** The server's own path from a stored run to the SDK, over the app data's memory folder. */
const server = (sdkCalls: SdkCall[]) => {
  const sdkClient = new ClaudeSdkClient();
  sdkClient.setCachedModuleForTesting({ query: recordingQuery(sdkCalls) });
  const workspaceManager = { ensureWorkspaceByRootPath: async () => ({ workspaceId: "workspace-1" }) };
  const bootstrapper = new ClaudeSessionBootstrapper(
    { resolveWorkingDirectory: async () => path.join(appDataDir, "workspace") } as never,
    createNoopWorkspaceSkillMaterializer() as never,
    { getAgentDefinitionById: async () => ({ name: "Researcher", description: "Researches.", instructions: "Research.",
      skillNames: [], toolNames: [] }) } as never,
    { resolveConfiguredSkillBindingsForAgent: () => [], resolveSkillScope: () => "CONFIGURED" } as never,
    new AgentSemanticMemory({ memoryDir: platformMemory() }),
  );
  const factory = new ClaudeAgentRunBackendFactory(
    new ClaudeSessionManager(createAgentToolMcpRunSessionsStub(), workspaceManager as never, sdkClient), bootstrapper);
  const { manager } = runMachinery();
  manager.attachApplicationProfile(testExecutionProfile({ kind: "application",
    factories: { [RuntimeKind.CLAUDE_AGENT_SDK]: factory } }));
  return new StandaloneAgentRunLifecycleService(platformMemory(), {
    agentRunManager: manager,
    workspaceManager: workspaceManager as never,
    storedModelChecks: OFFERED_STORED_MODEL_CHECKS,
    modelSelectionValidator: { validate: vi.fn(), validateMany: vi.fn() },
    tokenUsageReadiness: { assertCurrentSchemaReady: vi.fn(), assertExistingRunRestoreReady: vi.fn() } as never,
  });
};

beforeEach(() => {
  appDataDir = fs.mkdtempSync(path.join(os.tmpdir(), "claude-moved-application-run-"));
  fs.mkdirSync(path.join(appDataDir, "workspace"), { recursive: true });
  // As the released server left a started run of an application's agent, and what the agent had learned.
  write(platformMemory("agents", RUN_ID, "run_metadata.json"), JSON.stringify({
    runId: RUN_ID, agentDefinitionId: AGENT, workspaceRootPath: path.join(appDataDir, "workspace"),
    memoryDir: platformMemory("agents", RUN_ID), llmModelIdentifier: "haiku", llmConfig: null, autoExecuteTools: true,
    runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK, platformAgentRunId: SESSION_ID, startedAt: "2026-03-04T05:06:07.000Z",
    applicationExecutionContext: { applicationId: APPLICATION, bindingId: "binding-1",
      producer: { agentRunId: RUN_ID, displayName: null } },
  }));
  // Something was said: only such a run has a conversation to resume, any other starts plain (autobyteus-98).
  write(platformMemory("agents", RUN_ID, "raw_traces_active.jsonl"),
    `${JSON.stringify({ id: "rt_1", ts: 1, trace_type: "user", content: "hello" })}\n`);
  write(platformMemory("semantic", definitionFolderName(AGENT), "notes.md"), "# Notes\n");
});
afterEach(() => {
  vi.restoreAllMocks();
  fs.rmSync(appDataDir, { recursive: true, force: true });
});

describe("a Claude run of an application's agent that began before the update (autobyteus-978)", () => {
  it("resumes with the application's knowledge folders, in DEC-002's text, passed to the Claude Agent SDK", async () => {
    const migrated = await new ApplicationMemoryFoldersMigration(appDataDir, platformMemory(),
      { memoryHomesChanged: vi.fn() }).execute();
    expect(migrated.status).toBe("SUCCEEDED");
    const sdkCalls: SdkCall[] = [];

    const run = await server(sdkCalls).resolveInputReadyAgentRun(RUN_ID);

    try {
      expect(sdkCalls).toHaveLength(1);
      const options = sdkCalls[0]!.options as { resume?: string; sessionId?: string; systemPrompt: string; additionalDirectories?: string[] };
      expect(options.resume, "the same conversation").toBe(SESSION_ID);
      expect(options.sessionId).toBeUndefined();
      const agentFolder = applicationMemory("semantic", definitionFolderName(AGENT));
      const globalFolder = applicationMemory("semantic-global");
      expect(options.systemPrompt).toContain(applicationSemanticSections(agentFolder, globalFolder));
      expect(options.systemPrompt, "no platform folder is named").not.toContain(platformMemory());
      expect(options.additionalDirectories).toEqual([agentFolder, globalFolder]);
      expect(fs.readFileSync(path.join(agentFolder, "notes.md"), "utf8"), "what the agent had learned").toBe("# Notes\n");
    } finally {
      await run.terminate();
    }
  });
});
