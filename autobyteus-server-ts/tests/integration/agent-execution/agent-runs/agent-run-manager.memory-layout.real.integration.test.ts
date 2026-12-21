import { keepAccount } from "../../../helpers/runtime-account-fixtures.js";
import { NativeCommandProcessScope } from "autobyteus-ts";
import { createNoopAgentToolMcpRunSessionDeactivator } from "../../../fixtures/agent-tool-mcp-run-session-deactivator-fixtures.js";
import { createAgentRunManagerInfrastructureFixture } from "../../../fixtures/agent-run-manager-infrastructure-fixtures.js";
import fs from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { AutoByteusAgentRunBackendFactory } from "../../../../src/agent-execution/backends/autobyteus/autobyteus-agent-run-backend-factory.js";
import type { AgentRunBackendFactory } from "../../../../src/agent-execution/backends/agent-run-backend-factory.js";
import { AgentRunManager } from "../../../../src/agent-execution/services/agent-run-manager.js";
import { AgentRunService } from "../../../../src/agent-execution/services/agent-run-service.js";
import { StandaloneAgentRunLifecycleService } from "../../../../src/agent-execution/services/standalone-agent-run-lifecycle-service.js";
import { AgentDefinition } from "../../../../src/agent-definition/domain/models.js";
import { AgentFactory, AgentInputUserMessage } from "autobyteus-ts";
import { BaseLLM } from "autobyteus-ts/llm/base.js";
import { LLMModel } from "autobyteus-ts/llm/models.js";
import { LLMProvider } from "autobyteus-ts/llm/providers.js";
import { LLMConfig } from "autobyteus-ts/llm/utils/llm-config.js";
import { CompleteResponse, ChunkResponse } from "autobyteus-ts/llm/utils/response-types.js";
import { Message } from "autobyteus-ts/llm/utils/messages.js";
import { createStandaloneRunRootsFixture } from "../../../fixtures/standalone-run-roots-fixture.js";
import { OFFERED_STORED_MODEL_CHECKS, OFF_DISCOVERY } from "../../../helpers/explicit-host-collaborators.js";
import { factoriesOf, testExecutionProfile } from "../../../fixtures/agent-run-execution-profile-fixtures.js";
import { NO_ROUTED_RUNS } from "../../../helpers/run-routing-fakes.js";

const unavailableBackendFactory: AgentRunBackendFactory = Object.freeze({
  createBackend: () => Promise.reject(new Error("Backend factory is outside this test scenario.")),
  restoreBackend: () => Promise.reject(new Error("Backend factory is outside this test scenario.")),
});

class DummyLLM extends BaseLLM {
  protected async _sendMessagesToLLM(_messages: Message[]): Promise<CompleteResponse> {
    return new CompleteResponse({ content: "ok" });
  }

  protected async *_streamMessagesToLLM(
    _messages: Message[],
  ): AsyncGenerator<ChunkResponse, void, unknown> {
    yield new ChunkResponse({ content: "ok", is_complete: true });
  }
}

const waitFor = async (
  predicate: () => Promise<boolean> | boolean,
  timeoutMs = 8000,
  intervalMs = 50,
): Promise<void> => {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (await predicate()) {
      return;
    }
    await new Promise((resolve) => setTimeout(resolve, intervalMs));
  }
  throw new Error(`Condition not met within ${timeoutMs}ms.`);
};

describe("AgentRunService real memory layout integration", () => {
  let memoryDir = "";
  let workspaceDir = "";
  let previousMemoryDir: string | undefined;
  let manager: AgentRunManager;
  let runService: AgentRunService;

  beforeEach(async () => {
    previousMemoryDir = process.env.AUTOBYTEUS_MEMORY_DIR;
    memoryDir = await fs.mkdtemp(path.join(os.tmpdir(), "autobyteus-server-memory-layout-"));
    workspaceDir = await fs.mkdtemp(path.join(os.tmpdir(), "autobyteus-server-workspace-layout-"));
    process.env.AUTOBYTEUS_MEMORY_DIR = memoryDir;

    const model = new LLMModel({
      name: "dummy-real-memory-layout",
      value: "dummy-real-memory-layout",
      canonicalName: "dummy-real-memory-layout",
      provider: LLMProvider.OPENAI,
    });

    const factory = new AgentFactory();
    const activeIds = factory.listActiveAgentIds();
    await Promise.all(activeIds.map((id) => factory.removeAgent(id).catch(() => false)));

    const autoByteusBackendFactory = new AutoByteusAgentRunBackendFactory({ peerDiscovery: OFF_DISCOVERY, nativeCommandProcessScope: new NativeCommandProcessScope(),
      agentFactory: factory as any,
      agentDefinitionService: {
        getAgentDefinitionById: async () =>
          new AgentDefinition({
            id: "def-real-memory-layout",
            name: "RealMemoryLayoutAgent",
            role: "Tester",
            description: "real integration for memory layout",
          }),
      } as any,
      createLLM: async () =>
        new DummyLLM(model, new LLMConfig({ systemMessage: "test" })),
      workspaceManager: {
        getWorkspaceById: (workspaceId: string) =>
          workspaceId === "workspace-real-layout"
            ? {
                workspaceId,
                getName: () => "workspace-real-layout",
                getBasePath: () => workspaceDir,
              }
            : null,
        // A run's workspace is opened through the run-workspace check (autobyteus-554); an unknown, unregistered id
        // falls back to the temp workspace, as in WorkspaceManager.
        getOrCreateRunWorkspace: async (workspaceId: string) => {
          if (workspaceId !== "workspace-real-layout") throw new Error(`Workspace '${workspaceId}' not found.`);
          return { workspaceId, getName: () => "workspace-real-layout", getBasePath: () => workspaceDir };
        },
        getRegisteredWorkspaceRootPath: async () => null,
        getOrCreateTempWorkspace: async () => ({
          workspaceId: "temp_ws_real_layout",
          getName: () => "Temp Workspace",
          getBasePath: () => workspaceDir,
        }),
      } as any,
      skillService: {
        getSkill: () => null,
        hasEffectiveSkills: () => false,
      } as any,
    });
    const deactivator = createNoopAgentToolMcpRunSessionDeactivator();
    const infrastructure = createAgentRunManagerInfrastructureFixture();
    manager = new AgentRunManager({
      general: testExecutionProfile({ factories: factoriesOf({ autoByteus: autoByteusBackendFactory, codex: unavailableBackendFactory, claude: unavailableBackendFactory, antigravity: unavailableBackendFactory, grok: unavailableBackendFactory, deepSeekHarness: unavailableBackendFactory }), runSessions: deactivator }),
      activationRegistry: infrastructure.activationRegistry,
      providerInputNormalizer: infrastructure.providerInputNormalizer,
      runPasses: null,
    });
    const workspaceManager = {
      ensureWorkspaceByRootPath: async (workspaceRootPath: string) => ({
        workspaceId: "workspace-real-layout",
        getName: () => "workspace-real-layout",
        getBasePath: () => workspaceRootPath,
      }),
      getWorkspaceById: (workspaceId: string) =>
        workspaceId === "workspace-real-layout"
          ? {
              workspaceId,
              getName: () => "workspace-real-layout",
              getBasePath: () => workspaceDir,
            }
          : null,
    } as any;
    const lifecycleService = new StandaloneAgentRunLifecycleService(memoryDir, { accountMover: keepAccount, placeOf: () => null, storedModelChecks: OFFERED_STORED_MODEL_CHECKS,
      agentRunManager: manager,
      workspaceManager,
      modelSelectionValidator: {
        validate: async ({ selection }) => ({ kind: "valid", selection }),
      },
    });
    runService = new AgentRunService(memoryDir, { ...NO_ROUTED_RUNS,
      agentRunManager: manager,
      workspaceManager,
      lifecycleService,
      standaloneRuns: createStandaloneRunRootsFixture({ memoryDir, lifecycleService, agentRunManager: manager }),
      agentRunIdentityAllocator: {
        allocateForAgentDefinition: async () =>
          "real_memory_layout_agent_00000000000000000000000000000001",
      },
    });
  });

  afterEach(async () => {
    const activeIds = manager.listActiveRuns();
    await Promise.all(activeIds.map((id) => manager.terminateAgentRun(id).catch(() => false)));
    await fs.rm(memoryDir, { recursive: true, force: true });
    await fs.rm(workspaceDir, { recursive: true, force: true });
    if (previousMemoryDir === undefined) {
      delete process.env.AUTOBYTEUS_MEMORY_DIR;
    } else {
      process.env.AUTOBYTEUS_MEMORY_DIR = previousMemoryDir;
    }
  });

  it("persists single-agent traces only under memory/agents/<runId> for create + restore", async () => {
    const runId = await runService.createAgentRun({
      runtimeKind: "autobyteus",
      agentDefinitionId: "def-real-memory-layout",
      workspaceRootPath: workspaceDir,
      llmModelIdentifier: "dummy-model",
      autoExecuteTools: false,
      llmConfig: null,
    });

    const createdRun = manager.getActiveRun(runId.runId);
    expect(createdRun).toBeTruthy();
    const firstMessageResult = await createdRun?.postUserMessage(
      new AgentInputUserMessage("first real turn"),
    );
    expect(firstMessageResult?.accepted).toBe(true);
    await waitFor(() => createdRun?.getStatusSnapshot().status === "idle");

    const runRawTracePath = path.join(memoryDir, "agents", runId.runId, "raw_traces_active.jsonl");
    const rootRawTracePath = path.join(memoryDir, "raw_traces_active.jsonl");

    await waitFor(async () => {
      try {
        const content = await fs.readFile(runRawTracePath, "utf-8");
        return content.includes("first real turn");
      } catch {
        return false;
      }
    });

    await expect(fs.access(rootRawTracePath)).rejects.toThrow();

    const terminated = await manager.terminateAgentRun(runId.runId);
    expect(terminated).toBe(true);

    const restoredRunId = await runService.restoreAgentRun(runId.runId);
    expect(restoredRunId.run.runId).toBe(runId.runId);

    const restoredRun = manager.getActiveRun(runId.runId);
    expect(restoredRun).toBeTruthy();
    const secondMessageResult = await restoredRun?.postUserMessage(
      new AgentInputUserMessage("second real turn"),
    );
    expect(secondMessageResult?.accepted).toBe(true);
    await waitFor(() => restoredRun?.getStatusSnapshot().status === "idle");

    await waitFor(async () => {
      try {
        const content = await fs.readFile(runRawTracePath, "utf-8");
        return content.includes("second real turn");
      } catch {
        return false;
      }
    });

    await expect(fs.access(rootRawTracePath)).rejects.toThrow();
  });
});
