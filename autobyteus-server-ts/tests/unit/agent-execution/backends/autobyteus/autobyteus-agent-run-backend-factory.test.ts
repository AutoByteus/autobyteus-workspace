import { registerUserActionTools } from "../../../../../src/agent-tools/user-action/request-user-action-tool.js";
import { SendMessageToDispatcher } from "../../../../../src/agent-communication/services/send-message-to-dispatcher.js";
import { NO_APPLICATION_RUNS_RUNNING } from "../../../../helpers/run-routing-fakes.js";
import { GlobalAgentRunMessageRouter } from "../../../../../src/agent-communication/services/global-agent-run-message-router.js";
import { setProcessTaskDelegationToolService, TaskDelegationToolService } from "../../../../../src/agent-tools/task-delegation/task-delegation-tool-service.js";
import { NativeCommandProcessScope } from "autobyteus-ts";
import { createTeamRootExecutionIdentity, type CollaborationMemberExecutionIdentity } from "../../../../../src/agent-collaboration/execution/domain/root-execution-identity.js";
import path from "node:path";
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FILE_AND_DIRECTORY_PRACTICE_SECTION } from "../../../../../src/agent-execution/prompt/carpenter-prompt-sections.js";
import { onTestFinished } from "vitest";
import { AgentConfig, CompactionPolicy, LLMFactory } from "autobyteus-ts";
import { BaseLLM } from "autobyteus-ts/llm/base.js";
import { LLMModel } from "autobyteus-ts/llm/models.js";
import { LLMProvider } from "autobyteus-ts/llm/providers.js";
import { LLMConfig } from "autobyteus-ts/llm/utils/llm-config.js";
import { CompleteResponse, ChunkResponse } from "autobyteus-ts/llm/utils/response-types.js";
import { Message } from "autobyteus-ts/llm/utils/messages.js";
import { ToolCategory } from "autobyteus-ts/tools/tool-category.js";
import { ToolOrigin } from "autobyteus-ts/tools/tool-origin.js";
import { BaseTool } from "autobyteus-ts/tools/base-tool.js";
import { ToolDefinition } from "autobyteus-ts/tools/registry/tool-definition.js";
import { defaultToolRegistry } from "autobyteus-ts/tools/registry/tool-registry.js";
import { AgentDefinition } from "../../../../../src/agent-definition/domain/models.js";
import { AutoByteusAgentRunBackendFactory } from "../../../../../src/agent-execution/backends/autobyteus/autobyteus-agent-run-backend-factory.js";
import { AgentRunConfig } from "../../../../../src/agent-execution/domain/agent-run-config.js";
import { TeamBackendKind } from "../../../../../src/agent-team-execution/domain/team-backend-kind.js";
import { TASK_DELEGATION_TOOL_NAME_LIST } from "../../../../../src/agent-tools/task-delegation/task-delegation-tool-contract.js";
import { registerAgentCommunicationTools } from "../../../../../src/agent-tools/agent-communication/register-agent-communication-tools.js";
import { RuntimeKind } from "../../../../../src/runtime-management/runtime-kind-enum.js";
import { testMemberExecutionContext } from "../../../../fixtures/current-team-run-fixtures.js";
import { registerTools } from "autobyteus-ts/tools/register-tools.js";
import fs from "node:fs";
import os from "node:os";
import { AgentSemanticMemory } from "../../../../../src/agent-memory/services/agent-semantic-memory.js";
import { WorkspaceAccessError } from "../../../../../src/workspaces/workspace-access-error.js";
import { OFF_DISCOVERY } from "../../../../helpers/explicit-host-collaborators.js";
import { applicationSemanticSections, prepareApplicationMemory } from "../../../../helpers/application-memory-prompt.js";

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

class DummyTool extends BaseTool {
  static TOOL_NAME = "dummy";

  static getName(): string {
    return this.TOOL_NAME;
  }

  static getDescription(): string {
    return "dummy";
  }

  protected async _execute(): Promise<string> {
    return "ok";
  }
}


class AssignTaskTool extends DummyTool {
  static override TOOL_NAME = "assign_task_to";
}

// Every run creates its semantic folders (autobyteus-554): in a test-owned memory folder.
const TEST_MEMORY_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "autobyteus-factory-memory-"));
const TEST_SEMANTIC_MEMORY = new AgentSemanticMemory({ memoryDir: TEST_MEMORY_DIR });
afterAll(() => fs.rmSync(TEST_MEMORY_DIR, { recursive: true, force: true }));

const createToolDefinition = (toolClass: typeof DummyTool, category: ToolCategory) =>
  new ToolDefinition(toolClass.getName(), toolClass.getDescription(), ToolOrigin.LOCAL, category, () => null, () => null, {
    toolClass,
  });

type TaskAgentContextFacts = Readonly<{
  taskAgentRunId: string;
  taskId: string;
}>;

const createMemberExecutionContext = (
  _teamBackendKind: TeamBackendKind,
  deliverInterAgentMessage: ReturnType<typeof vi.fn> = vi
    .fn()
    .mockResolvedValue({ accepted: true }),
  taskAgentContext: TaskAgentContextFacts | null = null,
  sendMessageToEnabled = true,
) => {
  const taskCapability = Object.freeze({
    root: createTeamRootExecutionIdentity("team-1"),
    delegationSource: vi.fn(async () => ({ delegated: false as const, message: "unused" })),
    ownedTaskOf: () => null,
    submitTaskResult: vi.fn(async () => ({ accepted: true as const })),
    reviewTaskResult: vi.fn(async () => ({ accepted: true as const })),
  });
  const context = testMemberExecutionContext({
    rootTeamRunId: "team-1",
    memberAddress: "/professor",
    agentRunId: taskAgentContext?.taskAgentRunId ?? "run-professor",
    teamInstruction: "Coordinate as a team.",
    deliverInterAgentMessage: sendMessageToEnabled ? deliverInterAgentMessage : null,
    taskCapability,
  });
  return context;
};

describe("AutoByteusAgentRunBackendFactory", () => {
  const toolRegistrySnapshot = defaultToolRegistry.snapshot();

  beforeEach(() => {
    defaultToolRegistry.clear();
    registerTools();
    registerAgentCommunicationTools();
    registerUserActionTools();
    defaultToolRegistry.registerTool(createToolDefinition(AssignTaskTool, ToolCategory.TASK_MANAGEMENT));
  });

  afterEach(() => {
    vi.restoreAllMocks();
    defaultToolRegistry.restore(toolRegistrySnapshot);
  });

  it("passes raw run llmConfig to LLMFactory without wrapping it as extraParams", async () => {
    const createLLM = vi.fn(async () =>
      new DummyLLM(
        new LLMModel({
          name: "dummy-model",
          value: "dummy-model",
          canonicalName: "dummy-model",
          provider: LLMProvider.OPENAI,
        }),
        new LLMConfig(),
      ),
    );
    const factory = new AutoByteusAgentRunBackendFactory({ peerDiscovery: OFF_DISCOVERY, semanticMemory: TEST_SEMANTIC_MEMORY, nativeCommandProcessScope: new NativeCommandProcessScope(),
      agentDefinitionService: {
        getAgentDefinitionById: vi.fn(async () =>
          new AgentDefinition({
            id: "agent-1",
            name: "Professor",
            description: "Coordinates work.",
          }),
        ),
      } as any,
      createLLM,
      workspaceManager: {
        getWorkspaceById: () => null,
        getOrCreateTempWorkspace: async () => ({
          workspaceId: "workspace-1",
          getName: () => "Workspace",
          getBasePath: () => path.join("/tmp", "workspace-1"),
        }),
      } as any,
      skillService: {
        hasEffectiveSkills: () => false,
        resolveConfiguredSkillsForAgent: () => [],
      } as any,
    });
    const rawLlmConfig = {
      temperature: 0.2,
      provider_specific_flag: "kept",
    };

    const built = await (factory as any).buildAgentConfig(
      new AgentRunConfig({
        agentDefinitionId: "agent-1",
        llmModelIdentifier: "dummy-model",
        autoExecuteTools: false,
        llmConfig: rawLlmConfig,
        runtimeKind: RuntimeKind.AUTOBYTEUS,
      }),
      "run-professor", () => undefined
    );

    // The run and the host's provider relays go with it (a relayed node's LLM goes through its relay, DS-001).
    expect(createLLM).toHaveBeenCalledWith("dummy-model", rawLlmConfig,
      { run: { runId: "run-professor", agentDefinitionId: "agent-1" }, providerRelayAccess: null });
    expect(createLLM.mock.calls[0]?.[1]).toBe(rawLlmConfig);
    expect(createLLM.mock.calls[0]?.[1]).not.toBeInstanceOf(LLMConfig);
    expect(built.agentConfig.tools.map((tool: BaseTool) => tool.definition?.name)).toEqual([
      "run_bash",
      "read_file",
      "edit_file",
      "write_file",
    ]);
  });

  it("composes the selected application-owned tool through the real AutoByteus provider factory", async () => {
    const applicationToolName = "read_application_state";
    const route = Object.freeze({
      kind: "application_agent_tool" as const,
      identity: Object.freeze({
        applicationId: "app-a",
        bindingId: "binding-a",
        producer: Object.freeze({ kind: "agent" as const, agentRunId: "run-professor" }),
      }),
      declarationSnapshot: Object.freeze({
        declaration: Object.freeze({
          name: applicationToolName,
          description: "Read application state.",
          inputSchema: Object.freeze({
            type: "object" as const,
            properties: Object.freeze({}),
            required: Object.freeze([]),
          }),
        }),
        fingerprint: "application-tool-fingerprint",
      }),
    });
    const invoke = vi.fn(async () => ({
      content: [{ type: "text" as const, text: "application-state" }],
    }));
    const resolveSelectedRoutes = vi.fn(() => new Map([[applicationToolName, route]]));
    const factory = new AutoByteusAgentRunBackendFactory({ peerDiscovery: OFF_DISCOVERY, semanticMemory: TEST_SEMANTIC_MEMORY, nativeCommandProcessScope: new NativeCommandProcessScope(),
      agentDefinitionService: {
        getAgentDefinitionById: vi.fn(async () => new AgentDefinition({
          id: "agent-1",
          name: "Professor",
          description: "Reads application state.",
          toolNames: [applicationToolName],
        })),
      } as any,
      applicationAgentTools: {
        resolveSelectedRoutes,
        invoke,
        close: vi.fn(),
      },
      createLLM: vi.fn(async () => new DummyLLM(
        new LLMModel({
          name: "dummy-model",
          value: "dummy-model",
          canonicalName: "dummy-model",
          provider: LLMProvider.OPENAI,
        }),
        new LLMConfig(),
      )),
      workspaceManager: {
        getWorkspaceById: () => null,
        getOrCreateTempWorkspace: async () => ({
          workspaceId: "workspace-1",
          getName: () => "Workspace",
          getBasePath: () => path.join("/tmp", "workspace-1"),
        }),
      } as any,
      skillService: { hasEffectiveSkills: () => false, resolveConfiguredSkillsForAgent: () => [] } as any,
    });
    const applicationExecutionContext = {
      applicationId: "app-a",
      bindingId: "binding-a",
      producer: { agentRunId: "run-professor", displayName: "Professor" },
    };

    const built = await (factory as any).buildAgentConfig(
      new AgentRunConfig({
        agentDefinitionId: "agent-1",
        llmModelIdentifier: "dummy-model",
        autoExecuteTools: false,
        runtimeKind: RuntimeKind.AUTOBYTEUS,
        applicationExecutionContext,
      }),
      "run-professor", () => undefined
    );

    expect(resolveSelectedRoutes).toHaveBeenCalledWith(expect.objectContaining({
      executionContext: applicationExecutionContext,
      requestedToolNames: expect.arrayContaining([applicationToolName]),
    }));
    expect(built.agentConfig.tools.map((tool: BaseTool) => (tool as any).getName())).toEqual([
      "run_bash",
      "read_file",
      "edit_file",
      "write_file",
      applicationToolName,
    ]);
    const applicationTool = built.agentConfig.tools.at(-1) as BaseTool;
    await expect(applicationTool.execute({}, {})).resolves.toMatchObject({
      content: [{ type: "text", text: "application-state" }],
    });
    expect(invoke).toHaveBeenCalledWith({ route, arguments: {} });
  });

  it("wires one subject-scoped API-key resolver into the core factory", async () => {
    const llm = new DummyLLM(
      new LLMModel({
        name: "dummy-model",
        value: "dummy-model",
        canonicalName: "dummy-model",
        provider: LLMProvider.OPENAI,
      }),
      new LLMConfig(),
    );
    vi.spyOn(LLMFactory, "listAvailableModels").mockResolvedValue([
      { model_identifier: "dummy-model" },
    ] as any);
    vi.spyOn(LLMFactory, "requiresGeminiRuntimeResolver").mockResolvedValue(false);
    const createLLM = vi.spyOn(LLMFactory, "createLLM").mockResolvedValue(llm);
    const factory = new AutoByteusAgentRunBackendFactory({ peerDiscovery: OFF_DISCOVERY, semanticMemory: TEST_SEMANTIC_MEMORY, nativeCommandProcessScope: new NativeCommandProcessScope() });

    await expect(
      (factory as any).createLLM("dummy-model", { temperature: 0.2 }),
    ).resolves.toBe(llm);
    expect(createLLM).toHaveBeenCalledWith(
      "dummy-model",
      { temperature: 0.2 },
      expect.objectContaining({
        resolve: expect.any(Function),
      }),
      undefined,
    );
  });

  it("composes server team prompts, and injects primitive team context", async () => {
    const factory = new AutoByteusAgentRunBackendFactory({ peerDiscovery: OFF_DISCOVERY, semanticMemory: TEST_SEMANTIC_MEMORY, nativeCommandProcessScope: new NativeCommandProcessScope(),
      agentDefinitionService: {
        getAgentDefinitionById: vi.fn(async () =>
          new AgentDefinition({
            id: "agent-1",
            name: "Professor",
            description: "Coordinates work.",
            toolNames: ["send_message_to"],
          }),
        ),
      } as any,
      createLLM: vi.fn(async () =>
          new DummyLLM(
            new LLMModel({
              name: "dummy-model",
              value: "dummy-model",
              canonicalName: "dummy-model",
              provider: LLMProvider.OPENAI,
            }),
            new LLMConfig(),
          ),
      ),
      workspaceManager: {
        getWorkspaceById: () => null,
        getOrCreateTempWorkspace: async () => ({
          workspaceId: "workspace-1",
          getName: () => "Workspace",
          getBasePath: () => path.join("/tmp", "workspace-1"),
        }),
      } as any,
      skillService: {
        hasEffectiveSkills: () => false,
        resolveConfiguredSkillsForAgent: () => [],
      } as any,
    });

    const built = await (factory as any).buildAgentConfig(
      new AgentRunConfig({
        agentDefinitionId: "agent-1",
        llmModelIdentifier: "dummy-model",
        autoExecuteTools: false,
        runtimeKind: RuntimeKind.AUTOBYTEUS,
        memberExecutionContext: createMemberExecutionContext(TeamBackendKind.MIXED),
        project: { projectId: "project_a1", name: "AutoByteus" },
      }),
      "run-professor", () => undefined
    );
    expect(built.agentConfig.listedToolNames).toContain("request_user_action");

    expect(built.agentConfig).toBeInstanceOf(AgentConfig);
    expect(built.agentConfig.tools.map((tool: BaseTool) => tool.definition?.name)).toEqual([
      "run_bash",
      "read_file",
      "edit_file",
      "write_file",
      "send_message_to",
      "get_handoff_rules",
      "delegate_task",
      "request_user_action",
    ]);
    expect(built.agentConfig.systemPrompt).toContain("## Agent Identity");
    // autobyteus-649 AC-001: no Long-Running Commands section; File And Directory Practice ends the Carpenter prompt.
    expect(built.agentConfig.systemPrompt).toContain(`\n\n${FILE_AND_DIRECTORY_PRACTICE_SECTION}`);
    expect(built.agentConfig.systemPrompt).not.toContain("Long-Running Commands");
    expect(built.agentConfig.systemPrompt).toContain("## Team Instruction");
    expect(built.agentConfig.systemPrompt).toContain("## AgentTeam Addressing");
    expect(built.agentConfig.systemPrompt).toContain("## Working With Other Agents");
    expect(built.agentConfig.systemPrompt).not.toContain("## Team Runtime");
    expect(built.agentConfig.systemPrompt).toContain("## Working Environment");
    // REQ-006: a Team member of a Team run started under a Project is told the Project, before the working environment.
    expect(built.agentConfig.systemPrompt).toContain("## Project\n\nYou work in the Project AutoByteus (Project ID project_a1). Use this Project ID with the Project tools; ask the user before working on another Project.");
    expect(built.agentConfig.systemPrompt.indexOf("## Project")).toBeLessThan(built.agentConfig.systemPrompt.indexOf("## Working Environment"));
    expect(built.agentConfig.initialCustomData?.teamContext).toEqual({
      root: createTeamRootExecutionIdentity("team-1"),
      memberAddress: "/professor",
      agentRunId: "run-professor",
    });
    expect(built.agentConfig.initialCustomData?.teamContext).not.toHaveProperty("members");
    const removedNativeCommunicationField = ["communication", "Context"].join("");
    expect(built.agentConfig.initialCustomData?.teamContext).not.toHaveProperty(removedNativeCommunicationField);
  });

  it.each([false, true])("uses only the application's memory folders and catalog (catalog present: %s)", async (withCatalog) => {
    const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "autobyteus-application-memory-"));
    try {
      const { appMemory, expectCatalogIn } = await prepareApplicationMemory(dataDir, "computer-use-operator", withCatalog);
      const factory = new AutoByteusAgentRunBackendFactory({ peerDiscovery: OFF_DISCOVERY, nativeCommandProcessScope: new NativeCommandProcessScope(),
        agentDefinitionService: { getAgentDefinitionById: vi.fn(async () => new AgentDefinition({
          id: "computer-use-operator", name: "Operator", description: "Operates.", instructions: "Operate.", toolNames: [],
        })) } as any,
        createLLM: vi.fn(async () => new DummyLLM(new LLMModel({ name: "dummy-model", value: "dummy-model",
          canonicalName: "dummy-model", provider: LLMProvider.OPENAI }), new LLMConfig())),
        workspaceManager: { getWorkspaceById: () => null, getOrCreateTempWorkspace: async () => ({
          workspaceId: "workspace-1", getName: () => "Workspace", getBasePath: () => path.join("/tmp", "workspace-1") }) } as any,
        skillService: { hasEffectiveSkills: () => false, resolveConfiguredSkillsForAgent: () => [] } as any,
        semanticMemory: new AgentSemanticMemory({ memoryDir: path.join(dataDir, "memory") }),
      });
      const built = await (factory as any).buildAgentConfig(new AgentRunConfig({
        agentDefinitionId: "computer-use-operator", llmModelIdentifier: "dummy-model", autoExecuteTools: false,
        runtimeKind: RuntimeKind.AUTOBYTEUS, memoryDir: path.join(appMemory, "agents", "run-operator"),
      }), "run-operator", () => undefined);
      expectCatalogIn(built.agentConfig.systemPrompt);
      expect(built.agentConfig.systemPrompt).toContain(applicationSemanticSections(
        path.join(appMemory, "semantic", "computer-use-operator"), path.join(appMemory, "semantic-global")));
    } finally {
      fs.rmSync(dataDir, { recursive: true, force: true });
    }
  });

  it.each([undefined, false, true])("tells every agent (stored key: %s) both semantic folders between the Project and Working Environment sections, and creates them (autobyteus-554 AC-001, AC-009)", async (storedKey) => {
    const memoryDir = fs.mkdtempSync(path.join(os.tmpdir(), "autobyteus-semantic-memory-"));
    try {
      const factory = new AutoByteusAgentRunBackendFactory({ peerDiscovery: OFF_DISCOVERY, nativeCommandProcessScope: new NativeCommandProcessScope(),
        agentDefinitionService: { getAgentDefinitionById: vi.fn(async () => Object.assign(new AgentDefinition({
          id: "computer-use-operator", name: "Operator", description: "Operates.", instructions: "Operate.", toolNames: [],
        }), storedKey === undefined ? {} : { semanticMemoryEnabled: storedKey })) } as any,
        createLLM: vi.fn(async () => new DummyLLM(new LLMModel({ name: "dummy-model", value: "dummy-model",
          canonicalName: "dummy-model", provider: LLMProvider.OPENAI }), new LLMConfig())),
        workspaceManager: { getWorkspaceById: () => null, getOrCreateTempWorkspace: async () => ({
          workspaceId: "workspace-1", getName: () => "Workspace", getBasePath: () => path.join("/tmp", "workspace-1") }) } as any,
        skillService: { hasEffectiveSkills: () => false, resolveConfiguredSkillsForAgent: () => [] } as any,
        semanticMemory: new AgentSemanticMemory({ memoryDir }),
      });
      const built = await (factory as any).buildAgentConfig(new AgentRunConfig({
        agentDefinitionId: "computer-use-operator", llmModelIdentifier: "dummy-model", autoExecuteTools: false,
        runtimeKind: RuntimeKind.AUTOBYTEUS, project: { projectId: "project_a1", name: "AutoByteus" },
        memoryDir: path.join(memoryDir, "agents", "run-operator"),
      }), "run-operator", () => undefined);
      const folder = path.join(memoryDir, "semantic", "computer-use-operator");
      const globalFolder = path.join(memoryDir, "semantic-global");
      expect(built.agentConfig.systemPrompt).toContain(
        `another Project.\n\n## Semantic Memory\n\nYour semantic memory is the folder \`${folder}\`. It belongs to you and is shared by all your runs, in every Project and team. Write the reusable knowledge you learn there as documents; how you organize them is up to you and your skills.\n\n## Global Semantic Memory\n\nThe global semantic memory of this node is the folder \`${globalFolder}\`.`);
      expect(built.agentConfig.systemPrompt).toMatch(/your own semantic memory\.\n\n## Working Environment/);
      expect(fs.statSync(folder).isDirectory()).toBe(true);
      expect(fs.statSync(globalFolder).isDirectory()).toBe(true);
    } finally {
      fs.rmSync(memoryDir, { recursive: true, force: true });
    }
  });

  it("refuses a semantic memory view's workspace as the run's workspace, never falling back to the temp workspace (autobyteus-554 AC-011)", async () => {
    const getOrCreateTempWorkspace = vi.fn();
    const factory = new AutoByteusAgentRunBackendFactory({ peerDiscovery: OFF_DISCOVERY, semanticMemory: TEST_SEMANTIC_MEMORY, nativeCommandProcessScope: new NativeCommandProcessScope(),
      agentDefinitionService: { getAgentDefinitionById: vi.fn(async () => new AgentDefinition({
        id: "operator", name: "Operator", description: "Operates.", instructions: "Operate.", toolNames: [] })) } as any,
      createLLM: vi.fn(),
      workspaceManager: {
        getOrCreateRunWorkspace: async () => { throw new WorkspaceAccessError("WORKSPACE_NOT_RUNNABLE", "read-only"); },
        getRegisteredWorkspaceRootPath: async () => null,
        getOrCreateTempWorkspace,
      } as any,
      skillService: { hasEffectiveSkills: () => false, resolveConfiguredSkillsForAgent: () => [] } as any,
    });
    await expect((factory as any).buildAgentConfig(new AgentRunConfig({
      agentDefinitionId: "operator", llmModelIdentifier: "dummy-model", autoExecuteTools: false,
      runtimeKind: RuntimeKind.AUTOBYTEUS, workspaceId: "semantic_ws_operator",
    }), "run-operator", () => undefined)).rejects.toThrow("WORKSPACE_NOT_RUNNABLE");
    expect(getOrCreateTempWorkspace).not.toHaveBeenCalled();
  });

  it("advertises the strict filesystem-like logical protocol without a flat roster", async () => {
    const factory = new AutoByteusAgentRunBackendFactory({ peerDiscovery: OFF_DISCOVERY, semanticMemory: TEST_SEMANTIC_MEMORY, nativeCommandProcessScope: new NativeCommandProcessScope(),
      agentDefinitionService: {
        getAgentDefinitionById: vi.fn(async () =>
          new AgentDefinition({
            id: "agent-1",
            name: "Professor",
            description: "Coordinates exact run replies.",
            toolNames: ["send_message_to"],
          }),
        ),
      } as any,
      createLLM: vi.fn(async () =>
          new DummyLLM(
            new LLMModel({
              name: "dummy-model",
              value: "dummy-model",
              canonicalName: "dummy-model",
              provider: LLMProvider.OPENAI,
            }),
            new LLMConfig(),
          ),
      ),
      workspaceManager: {
        getWorkspaceById: () => null,
        getOrCreateTempWorkspace: async () => ({
          workspaceId: "workspace-1",
          getName: () => "Workspace",
          getBasePath: () => path.join("/tmp", "workspace-1"),
        }),
      } as any,
      skillService: {
        hasEffectiveSkills: () => false,
        resolveConfiguredSkillsForAgent: () => [],
      } as any,
    });

    const built = await (factory as any).buildAgentConfig(
      new AgentRunConfig({
        agentDefinitionId: "agent-1",
        llmModelIdentifier: "dummy-model",
        autoExecuteTools: false,
        runtimeKind: RuntimeKind.AUTOBYTEUS,
        memberExecutionContext: createMemberExecutionContext(
          TeamBackendKind.MIXED,
          vi.fn().mockResolvedValue({ accepted: true }),
          null,
          true,
        ),
      }),
      "run-professor", () => undefined
    );

    expect(built.agentConfig.tools.map((tool: BaseTool) => tool.definition?.name)).toEqual([
      "run_bash",
      "read_file",
      "edit_file",
      "write_file",
      "send_message_to",
      "get_handoff_rules",
      "delegate_task",
      "request_user_action",
    ]);
    expect(built.agentConfig.systemPrompt).toContain("filesystem-like logical addresses");
    expect(built.agentConfig.systemPrompt).not.toContain("\n/professor\n");
    expect(built.agentConfig.systemPrompt).toContain(
      "Every Agent and AgentTeam you can reach by address has one canonical absolute address beginning with `/`",
    );
    expect(built.agentConfig.systemPrompt).toContain(
      "Relative addresses, bare names, `../`, backslashes, and `/` itself are not valid recipients.",
    );
    expect(built.agentConfig.systemPrompt).not.toContain("`./architecture_reviewer`");
    const sendMessageTool = built.agentConfig.tools.find(
      (tool: BaseTool) => tool.definition?.name === "send_message_to",
    );
    expect(JSON.stringify(sendMessageTool?.definition)).toContain("target_agent_run_id");
    expect(built.agentConfig.systemPrompt).not.toContain("roster recipients");
  });

  it("keeps task-management tools for standalone AutoByteus runs without member team context", async () => {
    const factory = new AutoByteusAgentRunBackendFactory({ peerDiscovery: OFF_DISCOVERY, semanticMemory: TEST_SEMANTIC_MEMORY, nativeCommandProcessScope: new NativeCommandProcessScope(),
      agentDefinitionService: {
        getAgentDefinitionById: vi.fn(async () =>
          new AgentDefinition({
            id: "agent-1",
            name: "Professor",
            description: "Coordinates work.",
            toolNames: ["send_message_to", "assign_task_to"],
          }),
        ),
      } as any,
      createLLM: vi.fn(async () =>
          new DummyLLM(
            new LLMModel({
              name: "dummy-model",
              value: "dummy-model",
              canonicalName: "dummy-model",
              provider: LLMProvider.OPENAI,
            }),
            new LLMConfig(),
          ),
      ),
      workspaceManager: {
        getWorkspaceById: () => null,
        getOrCreateTempWorkspace: async () => ({
          workspaceId: "workspace-1",
          getName: () => "Workspace",
          getBasePath: () => path.join("/tmp", "workspace-1"),
        }),
      } as any,
      skillService: {
        hasEffectiveSkills: () => false,
        resolveConfiguredSkillsForAgent: () => [],
      } as any,
    });

    const built = await (factory as any).buildAgentConfig(
      new AgentRunConfig({
        agentDefinitionId: "agent-1",
        llmModelIdentifier: "dummy-model",
        autoExecuteTools: false,
        runtimeKind: RuntimeKind.AUTOBYTEUS,
      }),
      "run-professor", () => undefined
    );

    expect(built.agentConfig.tools.map((tool: BaseTool) => tool.definition?.name)).toEqual([
      "run_bash",
      "read_file",
      "edit_file",
      "write_file",
      "send_message_to",
      "assign_task_to",
    ]);
    // Native tool search (autobyteus-515): the base tools are listed, every other tool is searchable.
    expect(built.agentConfig.listedToolNames).toEqual(["run_bash", "read_file", "edit_file", "write_file"]);
  });

  it("routes mixed AutoByteus send_message_to through server delivery and reports rejected delivery", async () => {
    // SR-047: the composition root creates the process dispatcher; here, one with no Task relations.
    const releaseDispatcher = SendMessageToDispatcher.setProcessInstance(new SendMessageToDispatcher({
      globalRouter: new GlobalAgentRunMessageRouter({ running: NO_APPLICATION_RUNS_RUNNING, crossRun: { route: async () => null, admitPeerRun: async () => "not_peer" as const }, nodes: { check: async () => null }, outgoing: { send: async () => ({ ok: true as const, files: [] }) }, coordinators: { teamCoordinatorOf: async () => null }, channel: () => null }), tree: { collaborationTreeOf: () => ({ resolve: async () => null }) } as never }));
    onTestFinished(releaseDispatcher);
    const deliverInterAgentMessage = vi.fn().mockResolvedValue({
      accepted: false,
      code: "TARGET_MEMBER_NOT_FOUND",
      message: "Writer is unavailable.",
    });
    const factory = new AutoByteusAgentRunBackendFactory({ peerDiscovery: OFF_DISCOVERY, semanticMemory: TEST_SEMANTIC_MEMORY, nativeCommandProcessScope: new NativeCommandProcessScope(),
      agentDefinitionService: {
        getAgentDefinitionById: vi.fn(async () =>
          new AgentDefinition({
            id: "agent-1",
            name: "Professor",
            description: "Coordinates work.",
            toolNames: ["send_message_to"],
          }),
        ),
      } as any,
      createLLM: vi.fn(async () =>
          new DummyLLM(
            new LLMModel({
              name: "dummy-model",
              value: "dummy-model",
              canonicalName: "dummy-model",
              provider: LLMProvider.OPENAI,
            }),
            new LLMConfig(),
          ),
      ),
      workspaceManager: {
        getWorkspaceById: () => null,
        getOrCreateTempWorkspace: async () => ({
          workspaceId: "workspace-1",
          getName: () => "Workspace",
          getBasePath: () => path.join("/tmp", "workspace-1"),
        }),
      } as any,
      skillService: {
        hasEffectiveSkills: () => false,
        resolveConfiguredSkillsForAgent: () => [],
      } as any,
    });

    const built = await (factory as any).buildAgentConfig(
      new AgentRunConfig({
        agentDefinitionId: "agent-1",
        llmModelIdentifier: "dummy-model",
        autoExecuteTools: false,
        runtimeKind: RuntimeKind.AUTOBYTEUS,
        memberExecutionContext: createMemberExecutionContext(
          TeamBackendKind.MIXED,
          deliverInterAgentMessage,
        ),
      }),
      "run-professor", () => undefined
    );

    const sendMessageTool = built.agentConfig.tools.find(
      (tool: BaseTool) => tool.definition?.name === "send_message_to",
    ) as BaseTool<unknown, Record<string, unknown>, string>;

    await expect(
      sendMessageTool.execute({}, {
        recipient_address: "/writer",
        content: "Please investigate.",
        message_type: "direct_message",
        reference_files: ["/tmp/server-reference.md"],
      }),
    ).resolves.toBe('{"accepted":false,"code":"TARGET_MEMBER_NOT_FOUND","message":"Writer is unavailable."}');
    expect(deliverInterAgentMessage).toHaveBeenCalledWith({
        recipientAddress: "/writer",
        content: "Please investigate.",
        messageType: "direct_message",
        referenceFiles: ["/tmp/server-reference.md"],
    });
  });

  it("keeps the exact-run send_message_to selector on the canonical Team binding", async () => {
    const factory = new AutoByteusAgentRunBackendFactory({ peerDiscovery: OFF_DISCOVERY, semanticMemory: TEST_SEMANTIC_MEMORY, nativeCommandProcessScope: new NativeCommandProcessScope(),
      agentDefinitionService: {
        getAgentDefinitionById: vi.fn(async () =>
          new AgentDefinition({
            id: "agent-1",
            name: "Professor",
            description: "Coordinates work.",
            toolNames: ["send_message_to"],
          }),
        ),
      } as any,
      createLLM: vi.fn(async () =>
          new DummyLLM(
            new LLMModel({
              name: "dummy-model",
              value: "dummy-model",
              canonicalName: "dummy-model",
              provider: LLMProvider.OPENAI,
            }),
            new LLMConfig(),
          ),
      ),
      workspaceManager: {
        getWorkspaceById: () => null,
        getOrCreateTempWorkspace: async () => ({
          workspaceId: "workspace-1",
          getName: () => "Workspace",
          getBasePath: () => path.join("/tmp", "workspace-1"),
        }),
      } as any,
      skillService: {
        hasEffectiveSkills: () => false,
        resolveConfiguredSkillsForAgent: () => [],
      } as any,
    });

    const built = await (factory as any).buildAgentConfig(
      new AgentRunConfig({
        agentDefinitionId: "agent-1",
        llmModelIdentifier: "dummy-model",
        autoExecuteTools: false,
        runtimeKind: RuntimeKind.AUTOBYTEUS,
        memberExecutionContext: createMemberExecutionContext(
          TeamBackendKind.MIXED,
          vi.fn().mockResolvedValue({ accepted: true }),
          null,
          true,
        ),
      }),
      "run-professor", () => undefined
    );

    expect(built.agentConfig.tools.map((tool: BaseTool) => tool.definition?.name)).toEqual([
      "run_bash",
      "read_file",
      "edit_file",
      "write_file",
      "send_message_to",
      "get_handoff_rules",
      "delegate_task",
      "request_user_action",
    ]);
    expect(built.agentConfig.systemPrompt).not.toContain("For logical Team recipients");
    const sendMessageTool = built.agentConfig.tools.find(
      (tool: BaseTool) => tool.definition?.name === "send_message_to",
    );
    expect(JSON.stringify(sendMessageTool?.definition)).toContain("target_agent_run_id");
  });

  it("binds the exact AutoByteus task Agent identity and root capability into the task tool", async () => {
    const taskAgentContext: TaskAgentContextFacts = {
      taskAgentRunId: "team-1__professor__task_0007",
      taskId: "task_0007",
    };
    const taskCapability = Object.freeze({
      root: createTeamRootExecutionIdentity("team-1"),
      // SR-049: the root answers for its own run; the tool path delegates.
      delegationSource: vi.fn(async (caller: CollaborationMemberExecutionIdentity) => ({ sender: caller, senderRun: createTeamRootExecutionIdentity("team-1"),
        resolvePlacement: vi.fn(), peerRunLinked: vi.fn() })),
      ownedTaskOf: () => null,
    });
    const delegation = { toNewRun: vi.fn(async () => ({ delegated: true as const, delegatedRun: { kind: "agent" as const, agentRunId: "run-reviewer" } })), toExistingRun: vi.fn() };
    const releaseToolService = setProcessTaskDelegationToolService(new TaskDelegationToolService({ delegation: delegation as never, remote: { delegate: vi.fn() } as never }));
    const memberExecutionContext = testMemberExecutionContext({
      rootTeamRunId: "team-1",
      memberAddress: "/professor",
      agentRunId: taskAgentContext.taskAgentRunId,
      deliverInterAgentMessage: vi.fn().mockResolvedValue({ accepted: true }),
      taskCapability,
    });
    const factory = new AutoByteusAgentRunBackendFactory({ peerDiscovery: OFF_DISCOVERY, semanticMemory: TEST_SEMANTIC_MEMORY, nativeCommandProcessScope: new NativeCommandProcessScope(),
      agentDefinitionService: {
        getAgentDefinitionById: vi.fn(async () =>
          new AgentDefinition({
            id: "agent-1",
            name: "Professor",
            description: "Coordinates work.",
            toolNames: [
              "send_message_to",
              "delegate_task",
            ],
          }),
        ),
      } as any,
      createLLM: vi.fn(async () =>
          new DummyLLM(
            new LLMModel({
              name: "dummy-model",
              value: "dummy-model",
              canonicalName: "dummy-model",
              provider: LLMProvider.OPENAI,
            }),
            new LLMConfig(),
          ),
      ),
      workspaceManager: {
        getWorkspaceById: () => null,
        getOrCreateTempWorkspace: async () => ({
          workspaceId: "workspace-1",
          getName: () => "Workspace",
          getBasePath: () => path.join("/tmp", "workspace-1"),
        }),
      } as any,
      skillService: {
        hasEffectiveSkills: () => false,
        resolveConfiguredSkillsForAgent: () => [],
      } as any,
    });

    const built = await (factory as any).buildAgentConfig(
      new AgentRunConfig({
        agentDefinitionId: "agent-1",
        llmModelIdentifier: "dummy-model",
        autoExecuteTools: false,
        runtimeKind: RuntimeKind.AUTOBYTEUS,
        memberExecutionContext,
      }),
      "run-professor", () => undefined
    );

    const managedTeamContext = built.agentConfig.initialCustomData?.teamContext as Record<string, unknown>;
    expect(managedTeamContext).toEqual({
      root: createTeamRootExecutionIdentity("team-1"),
      memberAddress: "/professor",
      agentRunId: "team-1__professor__task_0007",
    });
    const delegateTask = built.agentConfig.tools.find(
      (tool: BaseTool) => tool.definition?.name === "delegate_task",
    );
    expect(built.agentConfig.tools
      .map((tool: BaseTool) => tool.definition?.name)
      .filter((name: string) => TASK_DELEGATION_TOOL_NAME_LIST.includes(name as never))
      .sort())
      .toEqual([...TASK_DELEGATION_TOOL_NAME_LIST].sort());
    for (const toolName of TASK_DELEGATION_TOOL_NAME_LIST) {
      expect(() => defaultToolRegistry.createTool(toolName)).toThrow(
        "bound taskDelegation ToolConfig",
      );
    }
    expect(delegateTask).toBeDefined();
    await delegateTask!.execute({}, {
      recipient_address: "/reviewer",
      description: "Review the exact task result.",
    });
    const sender = { root: createTeamRootExecutionIdentity("team-1"), memberAddress: "/professor", agentRunId: "team-1__professor__task_0007" };
    expect(taskCapability.delegationSource).toHaveBeenCalledWith(sender);
    expect(delegation.toNewRun).toHaveBeenCalledWith(expect.objectContaining({
      sender, senderRun: createTeamRootExecutionIdentity("team-1"),
      spawn: { recipient_address: "/reviewer", description: "Review the exact task result.", reference_files: [] },
    }));
    releaseToolService();
  });

  // autobyteus-965: the native agent is built with its Team's tools as well as its own.
  it("builds a Team member with the tools set on its Team", async () => {
    const factory = new AutoByteusAgentRunBackendFactory({ peerDiscovery: OFF_DISCOVERY, semanticMemory: TEST_SEMANTIC_MEMORY, nativeCommandProcessScope: new NativeCommandProcessScope(),
      agentDefinitionService: {
        getAgentDefinitionById: vi.fn(async () => new AgentDefinition({ id: "agent-1", name: "Professor", description: "Coordinates work.", instructions: "Teach." })),
      } as any,
      createLLM: vi.fn(async () => new DummyLLM(new LLMModel({
        name: "dummy-model", value: "dummy-model", canonicalName: "dummy-model", provider: LLMProvider.OPENAI,
      }), new LLMConfig())),
      workspaceManager: {
        getWorkspaceById: () => null,
        getOrCreateTempWorkspace: async () => ({
          workspaceId: "workspace-1", getName: () => "Workspace", getBasePath: () => path.join("/tmp", "workspace-1"),
        }),
      } as any,
      skillService: { hasEffectiveSkills: () => false, resolveConfiguredSkillsForAgent: () => [] } as any,
    });

    const built = await (factory as any).buildAgentConfig(
      new AgentRunConfig({
        agentDefinitionId: "agent-1", llmModelIdentifier: "dummy-model", autoExecuteTools: false, runtimeKind: RuntimeKind.AUTOBYTEUS,
        memberExecutionContext: testMemberExecutionContext({ teamToolNames: async () => ["assign_task_to"] }),
      }),
      "run-professor", () => undefined
    );

    expect(built.agentConfig.tools.map((tool: BaseTool) => tool.definition?.name)).toContain("assign_task_to");
  });

  it("enables policy-only compaction: the core summarizer always uses the agent's own model", async () => {
    const factory = new AutoByteusAgentRunBackendFactory({ peerDiscovery: OFF_DISCOVERY, semanticMemory: TEST_SEMANTIC_MEMORY, nativeCommandProcessScope: new NativeCommandProcessScope(),
      agentDefinitionService: {
        getAgentDefinitionById: vi.fn(async () =>
          new AgentDefinition({
            id: "agent-1",
            name: "Professor",
            description: "Coordinates work.",
            instructions: "Coordinate.",
          }),
        ),
      } as any,
      createLLM: vi.fn(async () =>
          new DummyLLM(
            new LLMModel({
              name: "dummy-model",
              value: "dummy-model",
              canonicalName: "dummy-model",
              provider: LLMProvider.OPENAI,
            }),
            new LLMConfig(),
          ),
      ),
      workspaceManager: {
        getWorkspaceById: () => null,
        getOrCreateTempWorkspace: async () => ({
          workspaceId: "workspace-1",
          getName: () => "Workspace",
          getBasePath: () => path.join("/tmp", "workspace-1"),
        }),
      } as any,
      skillService: {
        hasEffectiveSkills: () => false,
        resolveConfiguredSkillsForAgent: () => [],
      } as any,
    });

    const built = await (factory as any).buildAgentConfig(
      new AgentRunConfig({
        agentDefinitionId: "agent-1",
        llmModelIdentifier: "dummy-model",
        autoExecuteTools: false,
        runtimeKind: RuntimeKind.AUTOBYTEUS,
      }),
      "run-professor", () => undefined
    );

    expect(built.agentConfig.memoryCompaction).toEqual({
      kind: "enabled",
      policy: expect.any(CompactionPolicy),
    });
    expect(built.agentConfig).not.toHaveProperty("compactionAgentRunner");
    expect(built.resolvedRunConfig.runtimeKind).toBe(RuntimeKind.AUTOBYTEUS);
  });


});
