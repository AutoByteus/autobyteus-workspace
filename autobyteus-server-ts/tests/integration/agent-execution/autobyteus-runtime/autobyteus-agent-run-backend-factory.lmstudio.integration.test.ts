import { NativeCommandProcessScope } from "autobyteus-ts";
import { createNoopAgentToolMcpRunSessionDeactivator } from "../../../fixtures/agent-tool-mcp-run-session-deactivator-fixtures.js";
import { createAgentRunManagerInfrastructureFixture } from "../../../fixtures/agent-run-manager-infrastructure-fixtures.js";
import fs from "node:fs";
import fsPromises from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { AgentFactory, AgentInputUserMessage } from "autobyteus-ts";
import { LLMFactory } from "autobyteus-ts/llm/llm-factory.js";
import { LLMRuntime } from "autobyteus-ts/llm/runtimes.js";
import { registerWriteFileTool } from "autobyteus-ts/tools/file/write-file.js";
import { AgentDefinition } from "../../../../src/agent-definition/domain/models.js";
import { registerPublishArtifactsTool } from "../../../../src/agent-tools/published-artifacts/publish-artifacts-tool.js";
import { AutoByteusAgentRunBackendFactory } from "../../../../src/agent-execution/backends/autobyteus/autobyteus-agent-run-backend-factory.js";
import type { AgentRunBackendFactory } from "../../../../src/agent-execution/backends/agent-run-backend-factory.js";
import { AgentRunConfig } from "../../../../src/agent-execution/domain/agent-run-config.js";
import {
  AgentRunEventType,
  type AgentRunEvent,
} from "../../../../src/agent-execution/domain/agent-run-event.js";
import { AgentRunManager } from "../../../../src/agent-execution/services/agent-run-manager.js";
import { PublishedArtifactProjectionStore } from "../../../../src/services/published-artifacts/published-artifact-projection-store.js";
import { PublishedArtifactSnapshotStore } from "../../../../src/services/published-artifacts/published-artifact-snapshot-store.js";
import { getWorkspaceManager } from "../../../../src/workspaces/workspace-manager.js";
import { getModelCatalogService } from "../../../../src/llm-management/services/model-catalog-service.js";
import { RuntimeKind } from "../../../../src/runtime-management/runtime-kind-enum.js";
import { OFF_DISCOVERY } from "../../../helpers/explicit-host-collaborators.js";
import { factoriesOf, testExecutionProfile } from "../../../fixtures/agent-run-execution-profile-fixtures.js";
import { testPublishedArtifactPublisher } from "../../../helpers/published-artifact-publisher.js";

const unavailableBackendFactory: AgentRunBackendFactory = Object.freeze({
  beginPreparation: () => { throw new Error("Backend factory is outside this test scenario."); },
});

// The small, fast local model TESTING.md names for this suite; LMSTUDIO_TARGET_TEXT_MODEL or LMSTUDIO_MODEL_ID override it.
const DEFAULT_LMSTUDIO_TEXT_MODEL = "qwen/qwen3.6-35b-a3b";
const LMSTUDIO_MODEL_ENV_VAR = "LMSTUDIO_MODEL_ID";
const FLOW_TEST_TIMEOUT_MS = Number(process.env.LMSTUDIO_FLOW_TEST_TIMEOUT_MS || 180_000);
const EVENT_WAIT_TIMEOUT_MS = Number(process.env.LMSTUDIO_EVENT_WAIT_TIMEOUT_MS || 120_000);
const FILE_WAIT_TIMEOUT_MS = Number(process.env.LMSTUDIO_FILE_WAIT_TIMEOUT_MS || 120_000);
const runLiveIntegration = process.env.RUN_LMSTUDIO_E2E === "1" ? describe : describe.skip;

let cachedLmstudioModelIdentifier: string | null = null;

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const createLiveRunId = (slug: string): string => `${slug}_${randomUUID().replace(/-/g, "")}`;

const waitFor = async (
  predicate: () => Promise<boolean> | boolean,
  timeoutMs = EVENT_WAIT_TIMEOUT_MS,
  intervalMs = 100,
): Promise<void> => {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (await predicate()) {
      return;
    }
    await delay(intervalMs);
  }
  throw new Error(`Condition not met within ${timeoutMs}ms.`);
};

const waitForFile = async (
  filePath: string,
  timeoutMs = FILE_WAIT_TIMEOUT_MS,
  intervalMs = 100,
): Promise<boolean> => {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (fs.existsSync(filePath)) {
      return true;
    }
    await delay(intervalMs);
  }
  return false;
};

const waitForEvent = async (
  events: AgentRunEvent[],
  predicate: (event: AgentRunEvent) => boolean,
  timeoutMs = EVENT_WAIT_TIMEOUT_MS,
): Promise<AgentRunEvent> => {
  let matched: AgentRunEvent | undefined;
  await waitFor(() => {
    matched = events.find(predicate);
    return Boolean(matched);
  }, timeoutMs);
  return matched as AgentRunEvent;
};

const resolveInvocationId = (payload: Record<string, unknown>): string | null => {
  const candidates = [
    payload.invocation_id,
    payload.tool_invocation_id,
    payload.toolInvocationId,
    payload.id,
  ];
  for (const candidate of candidates) {
    if (typeof candidate === "string" && candidate.trim().length > 0) {
      return candidate;
    }
  }
  return null;
};

const resolveLmstudioModelIdentifier = async (): Promise<string | null> => {
  if (cachedLmstudioModelIdentifier) {
    return cachedLmstudioModelIdentifier;
  }

  const manualModelId = process.env[LMSTUDIO_MODEL_ENV_VAR];
  if (manualModelId) {
    cachedLmstudioModelIdentifier = manualModelId;
    return manualModelId;
  }

  // LM Studio models are discovered by the server's model catalog (LMSTUDIO_HOSTS, default 127.0.0.1:1234), which
  // registers them with LLMFactory; LLMFactory itself no longer discovers them.
  await getModelCatalogService().reloadProviderModelCatalog("LMSTUDIO", RuntimeKind.AUTOBYTEUS);
  const models = await LLMFactory.listModelsByRuntime(LLMRuntime.LMSTUDIO);
  if (!models.length) {
    return null;
  }

  const targetTextModel = process.env.LMSTUDIO_TARGET_TEXT_MODEL ?? DEFAULT_LMSTUDIO_TEXT_MODEL;
  const selected =
    models.find(
      (model) =>
        model.active_context_tokens !== null &&
        model.active_context_tokens !== undefined &&
        model.model_identifier.includes(targetTextModel),
    ) ??
    models.find(
      (model) =>
        model.active_context_tokens !== null &&
        model.active_context_tokens !== undefined &&
        !model.model_identifier.toLowerCase().includes("vl"),
    ) ??
    models.find((model) => model.model_identifier.includes(targetTextModel)) ??
    models.find((model) => !model.model_identifier.toLowerCase().includes("vl")) ??
    models[0];

  cachedLmstudioModelIdentifier = selected.model_identifier;
  return cachedLmstudioModelIdentifier;
};

const createToolRequiredLlm = async (modelIdentifier: string, config?: unknown) => {
  const llm = await LLMFactory.createLLM(modelIdentifier, config as any);
  const originalStream = llm.streamUserMessage.bind(llm);
  (llm as any).streamUserMessage = async function* (
    userMessage: unknown,
    kwargs: Record<string, unknown> = {},
  ) {
    yield* originalStream(userMessage as any, {
      ...kwargs,
      tool_choice: "required",
    });
  };
  return llm;
};

runLiveIntegration("AutoByteusAgentRunBackendFactory live LM Studio integration", () => {
  let previousMemoryDir: string | undefined;
  let previousAgentRunManagerInstance: AgentRunManager | null | undefined;
  let agentRunManagerOverridden = false;
  let memoryDir = "";
  let workspaceDir = "";
  let agentFactory: AgentFactory;
  let backendFactory: AutoByteusAgentRunBackendFactory;

  const createPreparedConfig = (
    runId: string,
    modelIdentifier: string,
    autoExecuteTools: boolean,
  ): AgentRunConfig =>
    new AgentRunConfig({
      runtimeKind: RuntimeKind.AUTOBYTEUS,
      agentDefinitionId: "def-live-autobyteus-backend",
      llmModelIdentifier: modelIdentifier,
      autoExecuteTools,
      memoryDir: path.join(memoryDir, "agents", runId),
    });

  beforeEach(async () => {
    previousMemoryDir = process.env.AUTOBYTEUS_MEMORY_DIR;
    previousAgentRunManagerInstance = (AgentRunManager as any).instance;
    agentRunManagerOverridden = false;

    memoryDir = await fsPromises.mkdtemp(path.join(os.tmpdir(), "autobyteus-live-backend-memory-"));
    workspaceDir = await fsPromises.mkdtemp(
      path.join(os.tmpdir(), "autobyteus-live-backend-workspace-"),
    );
    process.env.AUTOBYTEUS_MEMORY_DIR = memoryDir;

    registerWriteFileTool();
    // The tool publishes for the runs of the process manager this suite installs (read on use).
    registerPublishArtifactsTool(testPublishedArtifactPublisher({
      activeRunReader: { getActiveRun: (runId) => AgentRunManager.getInstance().getActiveRun(runId) },
    }));

    agentFactory = new AgentFactory();
    const activeIds = agentFactory.listActiveAgentIds();
    await Promise.all(activeIds.map((id) => agentFactory.removeAgent(id).catch(() => false)));

    backendFactory = new AutoByteusAgentRunBackendFactory({ peerDiscovery: OFF_DISCOVERY, nativeCommandProcessScope: new NativeCommandProcessScope(),
      agentFactory: agentFactory as any,
      agentDefinitionService: {
        getAgentDefinitionById: async () =>
          new AgentDefinition({
            id: "def-live-autobyteus-backend",
            name: "LiveAutoByteusBackendAgent",
            role: "Tool User",
            description: "Live AutoByteus backend integration test",
            instructions:
              "When the user asks you to write a file, call the write_file tool exactly once. " +
              "Use the provided relative path and exact file content. Do not answer with plain text.",
            toolNames: ["write_file"],
          }),
      } as any,
      createLLM: createToolRequiredLlm,
      workspaceManager: {
        getWorkspaceById: () => null,
        getOrCreateTempWorkspace: async () => ({
          workspaceId: "temp_ws_live_backend_integration",
          getName: () => "Temp Workspace",
          getBasePath: () => workspaceDir,
        }),
      } as any,
      skillService: {
        getSkill: () => null,
        hasEffectiveSkills: () => false,
      } as any,
    });
  });

  afterEach(async () => {
    const activeIds = agentFactory.listActiveAgentIds();
    await Promise.all(activeIds.map((id) => agentFactory.removeAgent(id).catch(() => false)));
    await fsPromises.rm(memoryDir, { recursive: true, force: true });
    await fsPromises.rm(workspaceDir, { recursive: true, force: true });

    if (previousMemoryDir === undefined) {
      delete process.env.AUTOBYTEUS_MEMORY_DIR;
    } else {
      process.env.AUTOBYTEUS_MEMORY_DIR = previousMemoryDir;
    }

    if (agentRunManagerOverridden) {
      (AgentRunManager as any).instance = previousAgentRunManagerInstance ?? null;
      agentRunManagerOverridden = false;
    }
  }, FLOW_TEST_TIMEOUT_MS);

  it(
    "converts approval and tool lifecycle events through the backend event stream",
    async () => {
      const modelIdentifier = await resolveLmstudioModelIdentifier();
      expect(modelIdentifier).toBeTruthy();
      const runId = createLiveRunId("live_autobyteus_backend_agent");

      const backend = await backendFactory.beginPreparation({
        kind: "new",
        runId: runId,
        config: createPreparedConfig(runId, modelIdentifier as string, false),
      }).prepare();

      const events: AgentRunEvent[] = [];
      const unsubscribe = backend.subscribeToSourceEventBatches((batch) => {
        events.push(...batch);
      });

      try {
        const targetRelativePath = "approval-flow-test.txt";
        const targetContent = "line one\nline two";

        const sendResult = await backend.dispatchUserInput({
          kind: "start_turn",
          message: new AgentInputUserMessage(
            `Create ${targetRelativePath} with exactly two lines: ` +
              `"line one" and "line two". Use write_file exactly once with path ${targetRelativePath}, ` +
              `base_dir ${workspaceDir}, and exact content ${targetContent}. Do not answer with plain text.`,
          ),
        });
        expect(sendResult).toMatchObject({ forwarded: true });

        const approvalRequested = await waitForEvent(
          events,
          (event) => event.eventType === AgentRunEventType.TOOL_APPROVAL_REQUESTED,
        );
        const invocationId = resolveInvocationId(approvalRequested.payload);
        expect(invocationId).toBeTruthy();

        const approveResult = await backend.approveToolInvocation(
          invocationId as string,
          true,
          "approved by LM Studio integration test",
        );
        expect(approveResult.accepted).toBe(true);

        await waitForEvent(
          events,
          (event) =>
            event.eventType === AgentRunEventType.TOOL_APPROVED &&
            resolveInvocationId(event.payload) === invocationId,
        );
        await waitForEvent(
          events,
          (event) =>
            event.eventType === AgentRunEventType.TOOL_EXECUTION_STARTED &&
            resolveInvocationId(event.payload) === invocationId,
        );
        await waitForEvent(
          events,
          (event) =>
            event.eventType === AgentRunEventType.TOOL_EXECUTION_SUCCEEDED &&
            resolveInvocationId(event.payload) === invocationId,
        );
        await waitForEvent(
          events,
          (event) => event.eventType === AgentRunEventType.ASSISTANT_COMPLETE,
        );
        await waitFor(
          () => events.some((event) => event.eventType === AgentRunEventType.AGENT_STATUS),
          EVENT_WAIT_TIMEOUT_MS,
        );
        await waitFor(() => backend.getLifecycleSnapshot().phase === "idle");

        const targetPath = path.join(workspaceDir, targetRelativePath);
        expect(await waitForFile(targetPath)).toBe(true);
        expect(await fsPromises.readFile(targetPath, "utf8")).toBe(targetContent);

        expect(events.some((event) => event.statusHint === "ACTIVE")).toBe(true);
        expect(events.some((event) => event.statusHint === "IDLE")).toBe(true);
      } finally {
        unsubscribe();
        const terminateResult = await backend.terminate();
        expect(terminateResult.accepted).toBe(true);
      }
    },
    FLOW_TEST_TIMEOUT_MS,
  );

  it(
    "converts a denied approval into TOOL_DENIED and leaves the file absent",
    async () => {
      const modelIdentifier = await resolveLmstudioModelIdentifier();
      expect(modelIdentifier).toBeTruthy();
      const runId = createLiveRunId("live_autobyteus_backend_agent");

      const backend = await backendFactory.beginPreparation({
        kind: "new",
        runId: runId,
        config: createPreparedConfig(runId, modelIdentifier as string, false),
      }).prepare();

      const events: AgentRunEvent[] = [];
      const unsubscribe = backend.subscribeToSourceEventBatches((batch) => {
        events.push(...batch);
      });

      try {
        const targetRelativePath = "denied-flow-test.txt";
        const sendResult = await backend.dispatchUserInput({
          kind: "start_turn",
          message: new AgentInputUserMessage(
            `Create ${targetRelativePath} with exactly two lines: ` +
              `"line one" and "line two". Use a relative path and do not answer with plain text.`,
          ),
        });
        expect(sendResult).toMatchObject({ forwarded: true });

        const approvalRequested = await waitForEvent(
          events,
          (event) => event.eventType === AgentRunEventType.TOOL_APPROVAL_REQUESTED,
        );
        const invocationId = resolveInvocationId(approvalRequested.payload);
        expect(invocationId).toBeTruthy();

        const denyResult = await backend.approveToolInvocation(
          invocationId as string,
          false,
          "denied by LM Studio integration test",
        );
        expect(denyResult.accepted).toBe(true);

        await waitForEvent(
          events,
          (event) =>
            event.eventType === AgentRunEventType.TOOL_DENIED &&
            resolveInvocationId(event.payload) === invocationId,
        );
        await waitFor(() => backend.getLifecycleSnapshot().phase === "idle");

        const targetPath = path.join(workspaceDir, targetRelativePath);
        expect(fs.existsSync(targetPath)).toBe(false);
      } finally {
        unsubscribe();
        const terminateResult = await backend.terminate();
        expect(terminateResult.accepted).toBe(true);
      }
    },
    FLOW_TEST_TIMEOUT_MS,
  );

  it(
    "auto-executes tools without approval and still emits converted execution events",
    async () => {
      const modelIdentifier = await resolveLmstudioModelIdentifier();
      expect(modelIdentifier).toBeTruthy();
      const runId = createLiveRunId("live_autobyteus_backend_agent");

      const backend = await backendFactory.beginPreparation({
        kind: "new",
        runId: runId,
        config: createPreparedConfig(runId, modelIdentifier as string, true),
      }).prepare();

      const events: AgentRunEvent[] = [];
      const unsubscribe = backend.subscribeToSourceEventBatches((batch) => {
        events.push(...batch);
      });

      try {
        const targetRelativePath = "auto-exec-flow-test.txt";
        const targetContent = "line one\nline two";

        const sendResult = await backend.dispatchUserInput({
          kind: "start_turn",
          message: new AgentInputUserMessage(
            `Create ${targetRelativePath} with exactly two lines: ` +
              `"line one" and "line two". Use a relative path and do not answer with plain text.`,
          ),
        });
        expect(sendResult).toMatchObject({ forwarded: true });

        await waitForEvent(
          events,
          (event) => event.eventType === AgentRunEventType.TOOL_EXECUTION_STARTED,
        );
        await waitForEvent(
          events,
          (event) => event.eventType === AgentRunEventType.TOOL_EXECUTION_SUCCEEDED,
        );
        await waitForEvent(
          events,
          (event) => event.eventType === AgentRunEventType.ASSISTANT_COMPLETE,
        );
        await waitFor(() => backend.getLifecycleSnapshot().phase === "idle");

        expect(
          events.some((event) => event.eventType === AgentRunEventType.TOOL_APPROVAL_REQUESTED),
        ).toBe(false);

        const targetPath = path.join(workspaceDir, targetRelativePath);
        expect(await waitForFile(targetPath)).toBe(true);
        expect(await fsPromises.readFile(targetPath, "utf8")).toBe(targetContent);
      } finally {
        unsubscribe();
        const terminateResult = await backend.terminate();
        expect(terminateResult.accepted).toBe(true);
      }
    },
    FLOW_TEST_TIMEOUT_MS,
  );

  it(
    "publishes an existing workspace file through the live AutoByteus publish_artifacts tool path",
    async () => {
      const modelIdentifier = await resolveLmstudioModelIdentifier();
      expect(modelIdentifier).toBeTruthy();

      const workspace = await getWorkspaceManager().ensureWorkspaceByRootPath(workspaceDir);
      const runId = createLiveRunId("live_autobyteus_publish_artifacts_agent");
      const artifactRelativePath = path.posix.join("reports", "live-artifact.md");
      const artifactDescription = "Live AutoByteus publish artifact integration";
      const artifactBody = `# Live artifact\n\nToken: ${randomUUID()}`;
      const artifactAbsolutePath = path.join(workspaceDir, "reports", "live-artifact.md");
      await fsPromises.mkdir(path.dirname(artifactAbsolutePath), { recursive: true });
      await fsPromises.writeFile(artifactAbsolutePath, artifactBody, "utf8");

      const publishBackendFactory = new AutoByteusAgentRunBackendFactory({ peerDiscovery: OFF_DISCOVERY, nativeCommandProcessScope: new NativeCommandProcessScope(),
        agentFactory: agentFactory as any,
        agentDefinitionService: {
          getAgentDefinitionById: async () =>
            new AgentDefinition({
              id: "def-live-autobyteus-publish-artifacts",
              name: "LiveAutoByteusPublishArtifactsAgent",
              role: "Tool User",
              description: "Live AutoByteus publish_artifacts integration test",
              instructions:
                "When the user asks you to publish an artifact, call the publish_artifacts tool exactly once. " +
                "Use the provided relative path and exact description. Do not answer with plain text.",
              toolNames: ["publish_artifacts"],
            }),
        } as any,
        createLLM: createToolRequiredLlm,
        workspaceManager: getWorkspaceManager(),
        skillService: {
          getSkill: () => null,
          hasEffectiveSkills: () => false,
        } as any,
      });

      const deactivator = createNoopAgentToolMcpRunSessionDeactivator();
      const infrastructure = createAgentRunManagerInfrastructureFixture();
      const runManager = new AgentRunManager({
        general: testExecutionProfile({ factories: factoriesOf({ autoByteus: publishBackendFactory, codex: unavailableBackendFactory, claude: unavailableBackendFactory, antigravity: unavailableBackendFactory, grok: unavailableBackendFactory, deepSeekHarness: unavailableBackendFactory }), runSessions: deactivator }),
        activationRegistry: infrastructure.activationRegistry,
        providerInputNormalizer: infrastructure.providerInputNormalizer,
        runPasses: null,
      });
      (AgentRunManager as any).instance = runManager;
      agentRunManagerOverridden = true;

      const run = (await runManager.beginActivation({
        kind: "new",
        runId,
        config: new AgentRunConfig({
          agentDefinitionId: "def-live-autobyteus-publish-artifacts",
          llmModelIdentifier: modelIdentifier as string,
          autoExecuteTools: true,
          runtimeKind: RuntimeKind.AUTOBYTEUS,
          workspaceId: workspace.workspaceId,
          memoryDir: path.join(memoryDir, "agents", runId),
        }),
      }).prepare()).commitPublication();

      const events: AgentRunEvent[] = [];
      const unsubscribe = run.subscribeToEvents((event) => {
        if (event && typeof event === "object") {
          events.push(event as AgentRunEvent);
        }
      });

      try {
        const sendResult = await run.postUserMessage(
          new AgentInputUserMessage(
            `The file ${artifactRelativePath} already exists in the workspace. ` +
              `Call publish_artifacts exactly once with arguments {"artifacts":[{"path":"${artifactRelativePath}","description":"${artifactDescription}"}]}. Do not call any other tool. ` +
              "Do not answer with plain text.",
          ),
        );
        expect(sendResult.accepted).toBe(true);

        await waitForEvent(
          events,
          (event) =>
            event.eventType === AgentRunEventType.TOOL_EXECUTION_SUCCEEDED &&
            event.payload.tool_name === "publish_artifacts",
        );
        const persisted = await waitForEvent(
          events,
          (event) => event.eventType === AgentRunEventType.ARTIFACT_PERSISTED,
        );
        await waitForEvent(
          events,
          (event) => event.eventType === AgentRunEventType.ASSISTANT_COMPLETE,
        );
        await waitFor(() => run.getStatusSnapshot().status === "idle");

        expect(
          events.some((event) => event.eventType === AgentRunEventType.TOOL_APPROVAL_REQUESTED),
        ).toBe(false);

        const projectionStore = new PublishedArtifactProjectionStore();
        const snapshotStore = new PublishedArtifactSnapshotStore();
        const projection = await projectionStore.readProjection(run.config.memoryDir as string);
        const canonicalArtifactPath = await fsPromises.realpath(artifactAbsolutePath);
        expect(projection.summaries).toHaveLength(1);
        expect(projection.revisions).toHaveLength(1);
        expect(projection.summaries[0]).toMatchObject({
          runId: run.runId,
          path: canonicalArtifactPath,
          type: "file",
          status: "available",
          description: artifactDescription,
        });
        expect(persisted.payload).toMatchObject(projection.summaries[0] as Record<string, unknown>);
        await expect(
          snapshotStore.readRevisionText(
            run.config.memoryDir as string,
            projection.revisions[0]!.snapshotRelativePath,
          ),
        ).resolves.toBe(artifactBody);
      } finally {
        unsubscribe();
        const terminateResult = await runManager.terminateAgentRun(run.runId);
        expect(terminateResult).toBe(true);
      }
    },
    FLOW_TEST_TIMEOUT_MS,
  );
});
