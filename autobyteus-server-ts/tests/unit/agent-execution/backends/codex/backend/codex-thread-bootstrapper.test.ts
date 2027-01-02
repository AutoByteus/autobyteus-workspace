import type { IntegrationRunAccess } from "../../../../../../src/credential-proxy/integration-run-access.js";
import { testCodexLeaseManager } from "../../../../../fixtures/agent-run-preparation-fixtures.js";
import { createAgentRootExecutionIdentity, createCollaborationMemberExecutionIdentity } from "../../../../../../src/agent-collaboration/execution/domain/root-execution-identity.js";
import path from "node:path";
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AgentRunConfig } from "../../../../../../src/agent-execution/domain/agent-run-config.js";
import { AgentRunContext } from "../../../../../../src/agent-execution/domain/agent-run-context.js";
import {
  CodexThreadBootstrapper,
  normalizeSandboxMode,
  resolveEffectiveCodexSandboxMode,
} from "../../../../../../src/agent-execution/backends/codex/backend/codex-thread-bootstrapper.js";
import { CodexAgentRunContext } from "../../../../../../src/agent-execution/backends/codex/backend/codex-agent-run-context.js";
import { CodexApprovalPolicy } from "../../../../../../src/agent-execution/backends/codex/thread/codex-thread-config.js";
import {
  BROWSER_BRIDGE_BASE_URL_ENV,
  BROWSER_BRIDGE_TOKEN_ENV,
} from "../../../../../../src/agent-tools/browser/browser-tool-contract.js";
import { RuntimeKind } from "../../../../../../src/runtime-management/runtime-kind-enum.js";
import { MemberCollaborationContext, MemberExecutionContext } from "../../../../../../src/agent-collaboration/execution/domain/member-execution-context.js";
import { Skill } from "../../../../../../src/skills/domain/models.js";
import type { WorkspaceSkillMaterializer } from "../../../../../../src/agent-execution/backends/shared/workspace-skill-materializer.js";
import type { ConfiguredAgentSkillBinding } from "../../../../../../src/skills/domain/configured-agent-skill-binding.js";
import type { CodexWorkspaceResolver } from "../../../../../../src/agent-execution/backends/codex/codex-workspace-resolver.js";
import type { AgentDefinitionService } from "../../../../../../src/agent-definition/services/agent-definition-service.js";
import type { SkillService } from "../../../../../../src/skills/services/skill-service.js";
import type { CodexAppServerClientManager } from "../../../../../../src/runtime-management/codex/client/codex-app-server-client-manager.js";
import type { AgentToolMcpRunSessionActivator } from "../../../../../../src/agent-tools/mcp/agent-tool-mcp-session-authority.js";
import type { AgentToolMcpDescriptor } from "../../../../../../src/agent-tools/mcp/agent-tool-mcp-session.js";
import { testMemberExecutionContext } from "../../../../../fixtures/current-team-run-fixtures.js";
import type { ApplicationExecutionContext } from "@autobyteus/application-sdk-contracts";
import fs from "node:fs";
import os from "node:os";
import { AgentSemanticMemory } from "../../../../../../src/agent-memory/services/agent-semantic-memory.js";
import { createTestRunWorkspaceSkills, testPreparationGuard } from "../../../../../fixtures/run-workspace-skills-fixtures.js";
import { applicationSemanticSections, prepareApplicationMemory } from "../../../../../helpers/application-memory-prompt.js";

const WORKING_DIRECTORY = "/tmp/codex-workspace";
/** Every run creates its semantic folders (autobyteus-554): tests without their own memory folder use this one. */
const DEFAULT_MEMORY_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "codex-bootstrapper-memory-"));
afterAll(() => fs.rmSync(DEFAULT_MEMORY_DIR, { recursive: true, force: true }));
const resolvedBinding = (skill: Skill): ConfiguredAgentSkillBinding => ({ kind: "resolved", skill });

const createRunContext = (input: {
  llmConfig?: Record<string, unknown> | null;
  autoExecuteTools?: boolean;
  memberExecutionContext?: MemberExecutionContext | null;
  llmModelIdentifier?: string;
  applicationExecutionContext?: ApplicationExecutionContext | null;
  project?: { projectId: string; name: string } | null;
  /** The memory folder of the semantic memory the bootstrapper was made with. */
  memoryDir?: string;
} = {}) =>
  new AgentRunContext({
    runId: "run-1",
    config: new AgentRunConfig({
      runtimeKind: RuntimeKind.CODEX_APP_SERVER,
      agentDefinitionId: "agent-def",
      llmModelIdentifier: input.llmModelIdentifier ?? "gpt-test",
      autoExecuteTools: input.autoExecuteTools ?? false,
      workspaceId: "workspace-id",
      // A run's own folder lies in a memory home; its semantic folders are that home's.
      memoryDir: path.join(input.memoryDir ?? DEFAULT_MEMORY_DIR, "agents", "run-1"),
      llmConfig: input.llmConfig ?? null,
      memberExecutionContext: input.memberExecutionContext ?? null,
      project: input.project ?? null,
      applicationExecutionContext: input.applicationExecutionContext ?? null,
    }),
    runtimeContext: null,
  });

const createRestoreRunContext = (input: {
  llmConfig?: Record<string, unknown> | null;
  autoExecuteTools?: boolean;
  memberExecutionContext?: MemberExecutionContext | null;
  project?: { projectId: string; name: string } | null;
  memoryDir?: string;
} = {}) =>
  new AgentRunContext({
    runId: "run-restore",
    config: new AgentRunConfig({
      runtimeKind: RuntimeKind.CODEX_APP_SERVER,
      agentDefinitionId: "agent-def",
      llmModelIdentifier: "gpt-test",
      autoExecuteTools: input.autoExecuteTools ?? false,
      workspaceId: "workspace-id",
      // A run's own folder lies in a memory home; its semantic folders are that home's.
      memoryDir: path.join(input.memoryDir ?? DEFAULT_MEMORY_DIR, "agents", "run-1"),
      llmConfig: input.llmConfig ?? null,
      memberExecutionContext: input.memberExecutionContext ?? null,
      project: input.project ?? null,
    }),
    runtimeContext: new CodexAgentRunContext({ workspaceSkills: createTestRunWorkspaceSkills(),
      codexThreadConfig: {
        provider: null,
        model: "gpt-test",
        workingDirectory: WORKING_DIRECTORY,
        reasoningEffort: "medium",
        serviceTier: null,
        approvalPolicy: CodexApprovalPolicy.ON_REQUEST,
        sandbox: "workspace-write",
        baseInstructions: null,
        developerInstructions: null,
        dynamicTools: null,
      },
      threadId: "thread-existing",
    }),
  });

const createMemberExecutionContext = () =>
  testMemberExecutionContext({
    teamRunId: "team-1",
    rootTeamRunId: "team-1",
    teamDefinitionId: "team-def-1",
    memberAddress: "/ping",
    coordinatorAddress: "/ping",
    agentRunId: "ping-run-1",
    runtimeKind: RuntimeKind.CODEX_APP_SERVER,
    deliverInterAgentMessage: vi.fn(async () => undefined) as any,
  });

const createSkill = (name: string) =>
  new Skill({
    name,
    description: `${name} description`,
    content: `# ${name}`,
    rootPath: path.join("/tmp", name),
  });

const SUPPORTED_AGENT_TOOLS_MCP_TEST_NAMES = new Set([
  "send_message_to",
  "open_tab",
  "read_page",
  "generate_image",
  "generate_speech",
  "publish_artifacts",
  "read_application_state",
]);

const createAgentToolMcpDescriptor = (enabledTools: string[] = ["send_message_to"]): AgentToolMcpDescriptor => ({
  name: "autobyteus_agent_tools",
  transport: "streamable_http",
  serverUrl: "http://127.0.0.1:3000/mcp/agent-tools/session-codex",
  enabledTools,
});

const createMaterializerMock = () => ({
  materializeConfiguredWorkspaceSkills: vi.fn(async (input: {
    workingDirectory: string;
    requests?: Array<{ kind: string; skill?: Skill }> | null;
  }) =>
    ({ effectiveRequests: input.requests ?? [], materializedSkills: (input.requests ?? []).filter((request) => request.kind === "expose-resolved").map((request) => ({
      name: request.skill!.name,
      sourceRootPath: request.skill!.rootPath,
      materializedRootPath: path.join(input.workingDirectory, ".codex", "skills", request.skill!.name),
      registryKey: `${input.workingDirectory}::${request.skill!.rootPath}`,
    })) })),
  linkPath: (workingDirectory: string, skillName: string) => path.join(workingDirectory, ".codex", "skills", skillName),
}) as unknown as WorkspaceSkillMaterializer;

const createBootstrapper = (input: {
  skills: Skill[];
  bindings?: ConfiguredAgentSkillBinding[];
  requestImplementation: () => Promise<unknown>;
  toolNames?: string[];
  agentToolsDescriptor?: AgentToolMcpDescriptor;
  materializeImplementation?: WorkspaceSkillMaterializer["materializeConfiguredWorkspaceSkills"];
  skillScope?: "CONFIGURED" | "ALL_INSTALLED";
  integrationRunAccess?: IntegrationRunAccess | null;
  /** The memory folder, and the retired `semanticMemoryEnabled` key a definition file may still hold (ignored). */
  semanticMemory?: { memoryDir: string; storedKey?: boolean };
}) => {
  const workspaceSkillMaterializer = createMaterializerMock();
  if (input.materializeImplementation) {
    workspaceSkillMaterializer.materializeConfiguredWorkspaceSkills = vi.fn(
      input.materializeImplementation,
    );
  }
  const workspaceResolver = {
    resolveWorkingDirectory: vi.fn(async () => WORKING_DIRECTORY),
  } as unknown as CodexWorkspaceResolver;
  const agentDefinitionService = {
    getAgentDefinitionById: vi.fn(async () => ({
      skillNames: (input.bindings ?? input.skills.map(resolvedBinding))
        .map((binding) => binding.kind === "resolved" ? binding.skill.name : binding.name),
      toolNames: input.toolNames ?? [],
      name: "Codex test agent",
      instructions: "Run the test.",
      description: "Test agent",
      id: "agent-def",
      ...(input.semanticMemory?.storedKey === undefined ? {} : { semanticMemoryEnabled: input.semanticMemory.storedKey }),
    })),
  } as unknown as AgentDefinitionService;
  const skillService = {
    resolveSkillScope: () => input.skillScope ?? "CONFIGURED", resolveConfiguredSkillBindingsForAgent: vi.fn(() =>
      input.bindings ?? input.skills.map(resolvedBinding)),
  } as unknown as SkillService;
  const client = {
    request: vi.fn(input.requestImplementation),
  };
  const clientManager = testCodexLeaseManager({
    acquireClient: vi.fn(async () => client),
    releaseClient: vi.fn(async () => undefined),
  }) as unknown as CodexAppServerClientManager;
  const agentToolMcpRunSessions = {
    activateForRun: vi.fn((issueInput) => {
      const descriptor = input.agentToolsDescriptor ?? createAgentToolMcpDescriptor(
        (input.toolNames ?? []).filter((toolName) => SUPPORTED_AGENT_TOOLS_MCP_TEST_NAMES.has(toolName)),
      );
      return {
        kind: "active" as const,
        sessionId: "session-codex",
        owner: issueInput.owner,
        descriptor,
      };
    }),
  } as AgentToolMcpRunSessionActivator;
  const bootstrapper = new CodexThreadBootstrapper(
    agentToolMcpRunSessions,
    workspaceSkillMaterializer,
    workspaceResolver,
    agentDefinitionService,
    skillService,
    clientManager,
    input.integrationRunAccess ?? null,
    new AgentSemanticMemory({ memoryDir: input.semanticMemory?.memoryDir ?? DEFAULT_MEMORY_DIR }),
  );

  return {
    bootstrapper,
    workspaceSkillMaterializer,
    client,
    clientManager,
    agentToolMcpRunSessions,
  };
};

describe("CodexThreadBootstrapper", () => {
  const originalBrowserBridgeBaseUrl = process.env[BROWSER_BRIDGE_BASE_URL_ENV];
  const originalBrowserBridgeToken = process.env[BROWSER_BRIDGE_TOKEN_ENV];
  const originalCodexSandboxMode = process.env.CODEX_APP_SERVER_SANDBOX;
  const originalCodexApprovalPolicy = process.env.CODEX_APP_SERVER_APPROVAL_POLICY;

  beforeEach(() => {
    delete process.env[BROWSER_BRIDGE_BASE_URL_ENV];
    delete process.env[BROWSER_BRIDGE_TOKEN_ENV];
    delete process.env.CODEX_APP_SERVER_SANDBOX;
    delete process.env.CODEX_APP_SERVER_APPROVAL_POLICY;
  });

  afterEach(() => {
    if (typeof originalBrowserBridgeBaseUrl === "string") {
      process.env[BROWSER_BRIDGE_BASE_URL_ENV] = originalBrowserBridgeBaseUrl;
    } else {
      delete process.env[BROWSER_BRIDGE_BASE_URL_ENV];
    }
    if (typeof originalBrowserBridgeToken === "string") {
      process.env[BROWSER_BRIDGE_TOKEN_ENV] = originalBrowserBridgeToken;
    } else {
      delete process.env[BROWSER_BRIDGE_TOKEN_ENV];
    }
    if (typeof originalCodexSandboxMode === "string") {
      process.env.CODEX_APP_SERVER_SANDBOX = originalCodexSandboxMode;
    } else {
      delete process.env.CODEX_APP_SERVER_SANDBOX;
    }
    if (typeof originalCodexApprovalPolicy === "string") {
      process.env.CODEX_APP_SERVER_APPROVAL_POLICY = originalCodexApprovalPolicy;
    } else {
      delete process.env.CODEX_APP_SERVER_APPROVAL_POLICY;
    }
  });

  it.each(["team", "standalone", "no-context"] as const)(
    "projects work-request guidance through %s create and restore bootstrap",
    async (scope) => {
      const root = createAgentRootExecutionIdentity("host-run");
      const memberExecutionContext = scope === "team" ? createMemberExecutionContext()
        : scope === "standalone" ? new MemberExecutionContext({
          identity: createCollaborationMemberExecutionIdentity({
            root, memberAddress: "/collaborator", agentRunId: "run-1",
          }),
          teamScoped: false, collaborationRole: "standalone_agent", inOrganization: false,
          teamToolNames: null,
          collaboration: new MemberCollaborationContext({
            deliverLogicalMessage: async () => ({ accepted: true }),
          }),
          tasks: {
            root,
            delegationSource: async () => ({ delegated: false, message: "unused" }),
            ownedTaskOf: () => null,
          },
        }) : null;
      const { bootstrapper } = createBootstrapper({
        skills: [], requestImplementation: async () => ({ data: [] }),
      });
      const created = await bootstrapper.bootstrapForCreate(createRunContext({ memberExecutionContext }), testPreparationGuard(bootstrapper));
      const restored = await bootstrapper.bootstrapForRestore(createRestoreRunContext({ memberExecutionContext }), testPreparationGuard(bootstrapper));
      for (const context of [created, restored]) {
        const prompt = context.runtimeContext.codexThreadConfig.baseInstructions!;
        expect(prompt.split("## Working With Other Agents")).toHaveLength(scope === "no-context" ? 1 : 2);
        if (scope !== "no-context") {
          expect(prompt).toContain("On receiving a request, follow your own instructions and skills.");
          expect(prompt).toContain("Don't send acknowledgements, status chatter or promises to work.");
          expect(prompt).toContain("`delegate_task`");
        }
        if (scope !== "team") expect(prompt).not.toContain("get_handoff_rules");
      }
      expect(restored.runtimeContext.threadId).toBe("thread-existing");
    },
  );

  // autobyteus-965: a member's Team tools are part of the run's Agent Tools on this runtime, on create and restore.
  it("gives a Team member the tools set on its Team", async () => {
    const memberExecutionContext = testMemberExecutionContext({ agentRunId: "ping-run-1", teamToolNames: async () => ["open_tab"] });
    const { bootstrapper, agentToolMcpRunSessions } = createBootstrapper({ skills: [], requestImplementation: async () => ({ data: [] }) });
    await bootstrapper.bootstrapForCreate(createRunContext({ memberExecutionContext }), testPreparationGuard(bootstrapper));
    await bootstrapper.bootstrapForRestore(createRestoreRunContext({ memberExecutionContext }), testPreparationGuard(bootstrapper));
    const activations = vi.mocked(agentToolMcpRunSessions.activateForRun).mock.calls;
    expect(activations).toHaveLength(2);
    for (const [activation] of activations) expect(activation.runtimeExposure.requestedToolNames).toContain("open_tab");
  });

  it("tells a run started under a Project its Project on create and restore (REQ-006, DS-005)", async () => {
    const { bootstrapper } = createBootstrapper({ skills: [], requestImplementation: async () => ({ data: [] }) });
    const project = { projectId: "project_a1", name: "AutoByteus" };
    const created = await bootstrapper.bootstrapForCreate(createRunContext({ project }), testPreparationGuard(bootstrapper));
    const restored = await bootstrapper.bootstrapForRestore(createRestoreRunContext({ project }), testPreparationGuard(bootstrapper));
    for (const context of [created, restored]) expect(context.runtimeContext.codexThreadConfig.baseInstructions).toContain("## Project\n\nYou work in the Project AutoByteus (Project ID project_a1). Use this Project ID with the Project tools; ask the user before working on another Project.");
    const plain = await bootstrapper.bootstrapForCreate(createRunContext(), testPreparationGuard(bootstrapper));
    expect(plain.runtimeContext.codexThreadConfig.baseInstructions).not.toContain("## Project");
  });

  it("resolves Codex sandbox mode from the shared setting normalizer", () => {
    process.env.CODEX_APP_SERVER_SANDBOX = " read-only ";
    expect(normalizeSandboxMode()).toBe("read-only");

    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    process.env.CODEX_APP_SERVER_SANDBOX = "invalid-mode";

    expect(normalizeSandboxMode()).toBe("workspace-write");
    expect(warnSpy).toHaveBeenCalledWith(
      "Invalid CODEX_APP_SERVER_SANDBOX 'invalid-mode', falling back to 'workspace-write'.",
    );

    warnSpy.mockRestore();
  });

  describe("integration variables (DS-002, DEC-011)", () => {
    const API_URL = "http://127.0.0.1:5555/r/rp_test-dummy/github/api";
    const access: IntegrationRunAccess = {
      environmentForRun: vi.fn(async () => ({ AUTOBYTEUS_GITHUB_API_URL: API_URL, GIT_TERMINAL_PROMPT: "0" })),
      integrationsStartingOnRestart: async () => [],
    };
    const guard = { assertAccepting: () => undefined, workspaceSkills: createTestRunWorkspaceSkills(), ownCodexClient: () => undefined };

    it("sets the run's shell variables and opens the workspace-write sandbox's network, on create and restore", async () => {
      process.env.CODEX_APP_SERVER_SANDBOX = "workspace-write";
      const { bootstrapper } = createBootstrapper({ skills: [], requestImplementation: async () => ({ data: [] }), integrationRunAccess: access });

      for (const runContext of [
        await bootstrapper.bootstrapForCreate(createRunContext({ autoExecuteTools: false }), guard),
        await bootstrapper.bootstrapForRestore(createRestoreRunContext({ autoExecuteTools: false }), guard),
      ]) {
        expect(runContext.runtimeContext.codexThreadConfig.appServerConfig).toMatchObject({
          mcp_servers: expect.any(Object),
          shell_environment_policy: { set: { AUTOBYTEUS_GITHUB_API_URL: API_URL, GIT_TERMINAL_PROMPT: "0" } },
          sandbox_workspace_write: { network_access: true },
        });
      }
    });

    it("leaves full access and read-only sandboxes as they are, and runs without variables unchanged", async () => {
      process.env.CODEX_APP_SERVER_SANDBOX = "read-only";
      const withAccess = createBootstrapper({ skills: [], requestImplementation: async () => ({ data: [] }), integrationRunAccess: access });
      const auto = await withAccess.bootstrapper.bootstrapForCreate(createRunContext({ autoExecuteTools: true }), guard);
      const readOnly = await withAccess.bootstrapper.bootstrapForCreate(createRunContext({ autoExecuteTools: false }), guard);
      for (const runContext of [auto, readOnly]) {
        expect(runContext.runtimeContext.codexThreadConfig.appServerConfig).toHaveProperty("shell_environment_policy");
        expect(runContext.runtimeContext.codexThreadConfig.appServerConfig).not.toHaveProperty("sandbox_workspace_write");
      }

      process.env.CODEX_APP_SERVER_SANDBOX = "workspace-write";
      const without = createBootstrapper({ skills: [], requestImplementation: async () => ({ data: [] }),
        integrationRunAccess: { environmentForRun: async () => ({}), integrationsStartingOnRestart: async () => [] } });
      const plain = await without.bootstrapper.bootstrapForCreate(createRunContext({ autoExecuteTools: false }), guard);
      // No variables: no network and no shell policy; the writable roots are the run's semantic folders (autobyteus-554).
      expect(Object.keys(plain.runtimeContext.codexThreadConfig.appServerConfig ?? {})).toEqual(["mcp_servers", "sandbox_workspace_write"]);
      expect(plain.runtimeContext.codexThreadConfig.appServerConfig).not.toHaveProperty("sandbox_workspace_write.network_access");
    });
  });

  describe("semantic memory, every agent (autobyteus-554 AC-001, AC-009)", () => {
    const guard = { assertAccepting: () => undefined, workspaceSkills: createTestRunWorkspaceSkills(), ownCodexClient: () => undefined };
    let memoryDir: string;
    beforeEach(() => { memoryDir = fs.mkdtempSync(path.join(os.tmpdir(), "codex-semantic-memory-")); });
    afterEach(() => fs.rmSync(memoryDir, { recursive: true, force: true }));
    const agentFolder = () => path.join(memoryDir, "semantic", "agent-def");
    const globalFolder = () => path.join(memoryDir, "semantic-global");

    it.each([undefined, false, true])("tells an agent (stored key: %s) both folders and makes both writable roots of the workspace-write sandbox, on create and restore", async (storedKey) => {
      process.env.CODEX_APP_SERVER_SANDBOX = "workspace-write";
      const { bootstrapper } = createBootstrapper({ skills: [], requestImplementation: async () => ({ data: [] }),
        semanticMemory: { memoryDir, storedKey } });
      for (const runContext of [
        await bootstrapper.bootstrapForCreate(createRunContext({ autoExecuteTools: false, memoryDir }), guard),
        await bootstrapper.bootstrapForRestore(createRestoreRunContext({ autoExecuteTools: false, memoryDir }), guard),
      ]) {
        const instructions = runContext.runtimeContext.codexThreadConfig.baseInstructions ?? "";
        expect(instructions).toContain(`## Semantic Memory\n\nYour semantic memory is the folder \`${agentFolder()}\`. It belongs to you`);
        expect(instructions).toContain(`## Global Semantic Memory\n\nThe global semantic memory of this node is the folder \`${globalFolder()}\`.`);
        expect(runContext.runtimeContext.codexThreadConfig.appServerConfig).toMatchObject({
          sandbox_workspace_write: { writable_roots: [agentFolder(), globalFolder()] },
        });
        expect(runContext.runtimeContext.codexThreadConfig.appServerConfig).not.toHaveProperty("sandbox_workspace_write.network_access");
      }
      expect(fs.statSync(agentFolder()).isDirectory()).toBe(true);
      expect(fs.statSync(globalFolder()).isDirectory()).toBe(true);
    });

    it("keeps network access next to the writable roots for a run with integration variables (one owner of the key)", async () => {
      process.env.CODEX_APP_SERVER_SANDBOX = "workspace-write";
      const { bootstrapper } = createBootstrapper({ skills: [], requestImplementation: async () => ({ data: [] }),
        semanticMemory: { memoryDir },
        integrationRunAccess: { environmentForRun: async () => ({ GIT_TERMINAL_PROMPT: "0" }), integrationsStartingOnRestart: async () => [] } });
      const runContext = await bootstrapper.bootstrapForCreate(createRunContext({ autoExecuteTools: false, memoryDir }), guard);
      expect(runContext.runtimeContext.codexThreadConfig.appServerConfig).toMatchObject({
        sandbox_workspace_write: { network_access: true, writable_roots: [agentFolder(), globalFolder()] },
      });
    });

    it("starts a run whose own folder cannot be created: no section, only the global folder as a writable root, logged (AC-014)", async () => {
      process.env.CODEX_APP_SERVER_SANDBOX = "workspace-write";
      fs.writeFileSync(path.join(memoryDir, "semantic"), "a file where semantic/ belongs\n");
      const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
      try {
        const { bootstrapper } = createBootstrapper({ skills: [], requestImplementation: async () => ({ data: [] }), semanticMemory: { memoryDir } });
        const runContext = await bootstrapper.bootstrapForCreate(createRunContext({ autoExecuteTools: false, memoryDir }), guard);
        const instructions = runContext.runtimeContext.codexThreadConfig.baseInstructions ?? "";
        expect(instructions).not.toContain("## Semantic Memory\n");
        expect(instructions).toContain(`## Global Semantic Memory\n\nThe global semantic memory of this node is the folder \`${globalFolder()}\`.`);
        expect(runContext.runtimeContext.codexThreadConfig.appServerConfig).toMatchObject({ sandbox_workspace_write: { writable_roots: [globalFolder()] } });
        expect(warn).toHaveBeenCalledWith("SEMANTIC_MEMORY_PREPARE_FAILED", expect.objectContaining({ definitionId: "agent-def", folder: "agent" }));
      } finally {
        warn.mockRestore();
      }
    });

    it.each([false, true])("uses only the application's memory folders and catalog (catalog present: %s)", async (withCatalog) => {
      process.env.CODEX_APP_SERVER_SANDBOX = "workspace-write";
      // `memoryDir` is the test's data folder here: the node's memory and an application's lie side by side in it.
      const { appMemory, expectCatalogIn } = await prepareApplicationMemory(memoryDir, "agent-def", withCatalog);
      const { bootstrapper } = createBootstrapper({ skills: [], requestImplementation: async () => ({ data: [] }),
        semanticMemory: { memoryDir: path.join(memoryDir, "memory") } });
      const folders = [path.join(appMemory, "semantic", "agent-def"), path.join(appMemory, "semantic-global")] as const;
      for (const runContext of [
        await bootstrapper.bootstrapForCreate(createRunContext({ autoExecuteTools: false, memoryDir: appMemory }), guard),
        await bootstrapper.bootstrapForRestore(createRestoreRunContext({ autoExecuteTools: false, memoryDir: appMemory }), guard),
      ]) {
        expectCatalogIn(runContext.runtimeContext.codexThreadConfig.baseInstructions!);
        expect(runContext.runtimeContext.codexThreadConfig.baseInstructions).toContain(applicationSemanticSections(...folders));
        expect(runContext.runtimeContext.codexThreadConfig.appServerConfig).toMatchObject({ sandbox_workspace_write: { writable_roots: [...folders] } });
      }
    });

    it("leaves read-only read-only and full access as it is", async () => {
      process.env.CODEX_APP_SERVER_SANDBOX = "read-only";
      const { bootstrapper } = createBootstrapper({ skills: [], requestImplementation: async () => ({ data: [] }),
        semanticMemory: { memoryDir } });
      for (const autoExecuteTools of [false, true]) {
        const runContext = await bootstrapper.bootstrapForCreate(createRunContext({ autoExecuteTools, memoryDir }), guard);
        expect(runContext.runtimeContext.codexThreadConfig.appServerConfig).not.toHaveProperty("sandbox_workspace_write");
        expect(runContext.runtimeContext.codexThreadConfig.baseInstructions).toContain("## Global Semantic Memory");
        // autobyteus-649 AC-001: no Long-Running Commands section; the global semantic memory section ends the instructions.
        const instructions = runContext.runtimeContext.codexThreadConfig.baseInstructions ?? "";
        expect(instructions.slice(instructions.lastIndexOf("\n\n## ") + 5)).toMatch(/^Global Semantic Memory\n/);
        expect(instructions).not.toContain("Long-Running Commands");
      }
    });
  });

  it("uses danger-full-access as the effective Codex sandbox for auto-approved runs", async () => {
    process.env.CODEX_APP_SERVER_SANDBOX = "workspace-write";

    expect(resolveEffectiveCodexSandboxMode(false)).toBe("workspace-write");
    expect(resolveEffectiveCodexSandboxMode(true)).toBe("danger-full-access");

    const { bootstrapper } = createBootstrapper({
      skills: [],
      requestImplementation: async () => ({ data: [] }),
    });
    const runContext = await bootstrapper.bootstrapForCreate(
      createRunContext({ autoExecuteTools: true }), testPreparationGuard(bootstrapper),
    );

    expect(runContext.runtimeContext.codexThreadConfig.approvalPolicy).toBe("never");
    expect(runContext.runtimeContext.codexThreadConfig.sandbox).toBe("danger-full-access");
  });

  it("keeps danger-full-access as the effective Codex sandbox when restoring auto-approved runs", async () => {
    process.env.CODEX_APP_SERVER_SANDBOX = "workspace-write";

    const { bootstrapper } = createBootstrapper({
      skills: [],
      requestImplementation: async () => ({ data: [] }),
    });
    const runContext = await bootstrapper.bootstrapForRestore(createRestoreRunContext({ autoExecuteTools: true }), testPreparationGuard(bootstrapper));

    expect(runContext.runtimeContext.threadId).toBe("thread-existing");
    expect(runContext.runtimeContext.codexThreadConfig.approvalPolicy).toBe("never");
    expect(runContext.runtimeContext.codexThreadConfig.sandbox).toBe("danger-full-access");
  });

  it("gives Codex team-member auto mode the high-trust thread config for create and restore", async () => {
    process.env.CODEX_APP_SERVER_SANDBOX = "workspace-write";
    process.env.CODEX_APP_SERVER_APPROVAL_POLICY = "untrusted";

    const { bootstrapper } = createBootstrapper({
      skills: [],
      requestImplementation: async () => ({ data: [] }),
    });
    const memberExecutionContext = createMemberExecutionContext();

    const createdRunContext = await bootstrapper.bootstrapForCreate(
      createRunContext({ autoExecuteTools: true, memberExecutionContext }), testPreparationGuard(bootstrapper),
    );
    const restoredRunContext = await bootstrapper.bootstrapForRestore(createRestoreRunContext({ autoExecuteTools: true, memberExecutionContext }), testPreparationGuard(bootstrapper));

    expect(createdRunContext.runtimeContext.codexThreadConfig.approvalPolicy).toBe("never");
    expect(createdRunContext.runtimeContext.codexThreadConfig.sandbox).toBe("danger-full-access");
    expect(createdRunContext.runtimeContext.codexThreadConfig.baseInstructions).toContain(
      "## AgentTeam Addressing",
    );
    expect(createdRunContext.runtimeContext.codexThreadConfig.baseInstructions).toContain(
      "## Working With Other Agents",
    );
    expect(createdRunContext.runtimeContext.codexThreadConfig.baseInstructions).not.toContain(
      "## Team Runtime",
    );
    expect(createdRunContext.runtimeContext.codexThreadConfig.baseInstructions).not.toContain(
      "## Working Environment",
    );
    expect(createdRunContext.runtimeContext.codexThreadConfig.baseInstructions).not.toContain(
      "## Bash Operating Practice",
    );
    expect(createdRunContext.runtimeContext.codexThreadConfig.baseInstructions).not.toContain(
      "## File And Directory Practice",
    );
    expect(restoredRunContext.runtimeContext.threadId).toBe("thread-existing");
    expect(restoredRunContext.runtimeContext.codexThreadConfig.approvalPolicy).toBe("never");
    expect(restoredRunContext.runtimeContext.codexThreadConfig.sandbox).toBe("danger-full-access");
    expect(restoredRunContext.runtimeContext.codexThreadConfig.baseInstructions).toBe(
      createdRunContext.runtimeContext.codexThreadConfig.baseInstructions,
    );
  });

  it("keeps configured approval and sandbox settings for Codex team-member manual mode", async () => {
    process.env.CODEX_APP_SERVER_SANDBOX = "read-only";
    process.env.CODEX_APP_SERVER_APPROVAL_POLICY = "untrusted";

    const { bootstrapper } = createBootstrapper({
      skills: [],
      requestImplementation: async () => ({ data: [] }),
    });
    const memberExecutionContext = createMemberExecutionContext();

    const createdRunContext = await bootstrapper.bootstrapForCreate(
      createRunContext({ autoExecuteTools: false, memberExecutionContext }), testPreparationGuard(bootstrapper),
    );

    expect(createdRunContext.runtimeContext.codexThreadConfig.approvalPolicy).toBe("untrusted");
    expect(createdRunContext.runtimeContext.codexThreadConfig.sandbox).toBe("read-only");
  });

  it("reconciles a configured skill when Codex discovers exactly the catalog's copy", async () => {
    const skill = createSkill("installed_skill");
    const { bootstrapper, workspaceSkillMaterializer, clientManager } = createBootstrapper({
      skills: [skill],
      requestImplementation: async () => ({
        data: [
          {
            cwd: WORKING_DIRECTORY,
            skills: [
              {
                name: "installed_skill",
                enabled: true,
                path: path.join(skill.rootPath, "SKILL.md"),
                scope: "user",
              },
            ],
            errors: [],
          },
        ],
      }),
    });

    const runContext = await bootstrapper.bootstrapForCreate(createRunContext(), testPreparationGuard(bootstrapper));

    expect(
      workspaceSkillMaterializer.materializeConfiguredWorkspaceSkills,
    ).toHaveBeenCalledWith(
      expect.objectContaining({
        workingDirectory: WORKING_DIRECTORY,
        runId: "run-1",
        requests: [{ kind: "reconcile-discoverable", skill }],
      }),
    );
    expect(runContext.runtimeContext.workspaceSkills?.hasSkills()).toBe(false);
    expect(clientManager.releaseClient).toHaveBeenCalledWith(WORKING_DIRECTORY);
  });

  it("exposes the catalog's copy and logs codex-runtime-duplicate when Codex lists another copy (D-19)", async () => {
    const skill = createSkill("installed_skill");
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const { bootstrapper, workspaceSkillMaterializer } = createBootstrapper({
      skills: [skill],
      requestImplementation: async () => ({
        data: [{
          cwd: WORKING_DIRECTORY,
          skills: [
            { name: "installed_skill", enabled: true, path: "/Users/someone/.codex/skills/installed_skill/SKILL.md", scope: "user" },
            { name: "installed_skill", enabled: true, path: path.join(skill.rootPath, "SKILL.md"), scope: "repo" },
          ],
          errors: [],
        }],
      }),
    });

    await bootstrapper.bootstrapForCreate(createRunContext(), testPreparationGuard(bootstrapper));

    expect(workspaceSkillMaterializer.materializeConfiguredWorkspaceSkills).toHaveBeenCalledWith(
      expect.objectContaining({ requests: [{ kind: "expose-resolved", skill }] }));
    const duplicate = warn.mock.calls.map(([message]) => String(message)).find((message) => message.startsWith("codex-runtime-duplicate"));
    expect(duplicate).toContain("skill='installed_skill'");
    expect(duplicate).toContain("codexPaths='/Users/someone/.codex/skills/installed_skill'");
    expect(duplicate).toContain(`chosenPath='${path.resolve(skill.rootPath)}'`);
    warn.mockRestore();
  });

  it("maps every binding exactly once while discovery changes only resolved request intent", async () => {
    const installed = createSkill("installed_skill");
    const missing = createSkill("missing_skill");
    const bindings: ConfiguredAgentSkillBinding[] = [
      resolvedBinding(installed),
      { kind: "unresolved", name: "unresolved_skill" },
      resolvedBinding(missing),
    ];
    const { bootstrapper, workspaceSkillMaterializer } = createBootstrapper({
      skills: [installed, missing],
      bindings,
      requestImplementation: async () => ({
        data: [{ cwd: WORKING_DIRECTORY, skills: [{ name: installed.name, enabled: true, path: path.join(installed.rootPath, "SKILL.md") }], errors: [] }],
      }),
    });

    const runContext = await bootstrapper.bootstrapForCreate(createRunContext(), testPreparationGuard(bootstrapper));

    expect(workspaceSkillMaterializer.materializeConfiguredWorkspaceSkills).toHaveBeenCalledWith(expect.objectContaining({
      runId: "run-1",
      workingDirectory: WORKING_DIRECTORY,
      requests: [
        { kind: "reconcile-discoverable", skill: installed },
        { kind: "reconcile-unresolved", name: "unresolved_skill" },
        { kind: "expose-resolved", skill: missing },
      ],
      workspaceCollisionPolicy: "fail",
    }));
    expect(runContext.runtimeContext.workspaceSkills?.hasSkills()).toBe(true);
  });

  it("prefers user-owned workspace entries for an ALL_INSTALLED definition (D-15 Rule 1)", async () => {
    const installed = createSkill("installed_skill");
    const { bootstrapper, workspaceSkillMaterializer } = createBootstrapper({
      skills: [installed],
      skillScope: "ALL_INSTALLED",
      requestImplementation: async () => ({ data: [{ cwd: WORKING_DIRECTORY, skills: [], errors: [] }] }),
    });

    await bootstrapper.bootstrapForCreate(createRunContext(), testPreparationGuard(bootstrapper));

    expect(workspaceSkillMaterializer.materializeConfiguredWorkspaceSkills).toHaveBeenCalledWith(
      expect.objectContaining({ workspaceCollisionPolicy: "prefer_workspace", requests: [{ kind: "expose-resolved", skill: installed }] }));
  });

  it("normalizes llmConfig service_tier into Codex thread serviceTier", async () => {
    const { bootstrapper } = createBootstrapper({
      skills: [],
      requestImplementation: async () => ({ data: [] }),
    });

    const runContext = await bootstrapper.bootstrapForCreate(
      createRunContext({
        llmConfig: {
          reasoning_effort: "high",
          service_tier: " FAST ",
        },
      }), testPreparationGuard(bootstrapper),
    );

    expect(runContext.runtimeContext.codexThreadConfig.reasoningEffort).toBe("high");
    expect(runContext.runtimeContext.codexThreadConfig.serviceTier).toBe("fast");
  });

  it("passes gpt-5.6-luna to Codex thread configuration unchanged", async () => {
    const { bootstrapper } = createBootstrapper({
      skills: [],
      requestImplementation: async () => ({ data: [] }),
    });

    const runContext = await bootstrapper.bootstrapForCreate(createRunContext({
      llmModelIdentifier: "gpt-5.6-luna",
    }), testPreparationGuard(bootstrapper));

    expect(runContext.runtimeContext.codexThreadConfig.model).toBe("gpt-5.6-luna");
  });

  it.each([
    ["max", "max"],
    [" ultra ", "ultra"],
    [" Future-Custom ", "Future-Custom"],
  ])(
    "preserves open reasoning effort %j in Codex thread config",
    async (submittedEffort, expectedEffort) => {
      const { bootstrapper } = createBootstrapper({
        skills: [],
        requestImplementation: async () => ({ data: [] }),
      });

      const runContext = await bootstrapper.bootstrapForCreate(
        createRunContext({
          llmConfig: {
            reasoning_effort: submittedEffort,
          },
        }), testPreparationGuard(bootstrapper),
      );

      expect(runContext.runtimeContext.codexThreadConfig.reasoningEffort).toBe(
        expectedEffort,
      );
    },
  );

  it.each([
    ["unset", null],
    ["whitespace-only", { reasoning_effort: "   " }],
    ["non-string", { reasoning_effort: 42 }],
  ])(
    "keeps %s reasoning effort unset in Codex thread config",
    async (_label, llmConfig) => {
      const { bootstrapper } = createBootstrapper({
        skills: [],
        requestImplementation: async () => ({ data: [] }),
      });

      const runContext = await bootstrapper.bootstrapForCreate(
        createRunContext({ llmConfig }), testPreparationGuard(bootstrapper),
      );

      expect(
        runContext.runtimeContext.codexThreadConfig.reasoningEffort,
      ).toBeNull();
    },
  );

  it("falls back to workspace materialization when the discoverable-skill probe fails", async () => {
    const skill = createSkill("missing_skill");
    const { bootstrapper, workspaceSkillMaterializer, clientManager } = createBootstrapper({
      skills: [skill],
      bindings: [
        resolvedBinding(skill),
        { kind: "unresolved", name: "still_missing" },
      ],
      requestImplementation: async () => {
        throw new Error("skills/list failed");
      },
    });

    const runContext = await bootstrapper.bootstrapForCreate(createRunContext(), testPreparationGuard(bootstrapper));

    expect(
      workspaceSkillMaterializer.materializeConfiguredWorkspaceSkills,
    ).toHaveBeenCalledWith(
      expect.objectContaining({
        workingDirectory: WORKING_DIRECTORY,
        runId: "run-1",
        requests: [
          { kind: "expose-resolved", skill },
          { kind: "reconcile-unresolved", name: "still_missing" },
        ],
      }),
    );
    expect(runContext.runtimeContext.workspaceSkills?.hasSkills()).toBe(true);
    expect(clientManager.releaseClient).toHaveBeenCalledWith(WORKING_DIRECTORY);
  });

  it("does not materialize Agent Tools MCP browser config unless browser tools are available", async () => {
    process.env[BROWSER_BRIDGE_BASE_URL_ENV] = "http://127.0.0.1:39001";
    process.env[BROWSER_BRIDGE_TOKEN_ENV] = "browser-token";

    const { bootstrapper: noBrowserToolBootstrapper } = createBootstrapper({
      skills: [],
      toolNames: [],
      requestImplementation: async () => ({ data: [] }),
    });

    const noBrowserToolRunContext = await noBrowserToolBootstrapper.bootstrapForCreate(
      createRunContext(), testPreparationGuard(noBrowserToolBootstrapper),
    );

    expect(noBrowserToolRunContext.runtimeContext.codexThreadConfig.dynamicTools).toBeNull();

    delete process.env[BROWSER_BRIDGE_BASE_URL_ENV];
    delete process.env[BROWSER_BRIDGE_TOKEN_ENV];

    const { bootstrapper: noBridgeBootstrapper } = createBootstrapper({
      skills: [],
      toolNames: ["open_tab"],
      agentToolsDescriptor: createAgentToolMcpDescriptor([]),
      requestImplementation: async () => ({ data: [] }),
    });

    const noBridgeRunContext = await noBridgeBootstrapper.bootstrapForCreate(createRunContext(), testPreparationGuard(noBridgeBootstrapper));

    expect(noBridgeRunContext.runtimeContext.codexThreadConfig.dynamicTools).toBeNull();
  });

  it("materializes standalone send_message_to through Agent Tools MCP thread config", async () => {
    const { bootstrapper, agentToolMcpRunSessions } = createBootstrapper({
      skills: [],
      toolNames: ["send_message_to"],
      requestImplementation: async () => ({ data: [] }),
    });

    const runContext = await bootstrapper.bootstrapForCreate(createRunContext(), testPreparationGuard(bootstrapper));

    expect(runContext.runtimeContext.codexThreadConfig.dynamicTools).toBeNull();
    expect(runContext.runtimeContext.codexThreadConfig.appServerConfig).toMatchObject({
      mcp_servers: {
        autobyteus_agent_tools: {
          url: "http://127.0.0.1:3000/mcp/agent-tools/session-codex",
          enabled_tools: ["send_message_to"],
          startup_timeout_sec: 5,
        },
      },
    });
    expect(agentToolMcpRunSessions.activateForRun).toHaveBeenCalledWith(
      expect.objectContaining({
        owner: { runId: "run-1" },
        sender: expect.objectContaining({
          senderRunId: "run-1",
          senderName: "agent-def",
          runtimeKind: RuntimeKind.CODEX_APP_SERVER,
          memberExecutionContext: null,
        }),
      }),
    );
  });

  it("forwards the immutable application execution context into the Codex MCP session", async () => {
    const applicationExecutionContext = Object.freeze({
      applicationId: "app-a",
      bindingId: "binding-a",
      producer: Object.freeze({ agentRunId: "run-1", displayName: "Codex app agent" }),
    });
    const { bootstrapper, agentToolMcpRunSessions } = createBootstrapper({
      skills: [],
      toolNames: ["read_application_state"],
      requestImplementation: async () => ({ data: [] }),
    });

    const runContext = await bootstrapper.bootstrapForCreate(createRunContext({
      applicationExecutionContext,
    }), testPreparationGuard(bootstrapper));

    expect(agentToolMcpRunSessions.activateForRun).toHaveBeenCalledWith(
      expect.objectContaining({
        runtimeKind: RuntimeKind.CODEX_APP_SERVER,
        executionContext: expect.objectContaining({ applicationExecutionContext }),
      }),
    );
    expect(runContext.runtimeContext.codexThreadConfig.appServerConfig).toMatchObject({
      mcp_servers: {
        autobyteus_agent_tools: {
          enabled_tools: ["read_application_state"],
        },
      },
    });
  });

  it("recreates Agent Tools MCP thread config on restore instead of reusing persisted descriptors", async () => {
    const { bootstrapper, agentToolMcpRunSessions } = createBootstrapper({
      skills: [],
      toolNames: ["send_message_to"],
      agentToolsDescriptor: {
        ...createAgentToolMcpDescriptor(),
        serverUrl: "http://127.0.0.1:3000/mcp/agent-tools/session-restored",
      },
      requestImplementation: async () => ({ data: [] }),
    });

    const runContext = await bootstrapper.bootstrapForRestore(createRestoreRunContext(), testPreparationGuard(bootstrapper));

    expect(runContext.runtimeContext.threadId).toBe("thread-existing");
    expect(agentToolMcpRunSessions.activateForRun).toHaveBeenCalledTimes(1);
    expect(runContext.runtimeContext.codexThreadConfig.appServerConfig).toMatchObject({
      mcp_servers: {
        autobyteus_agent_tools: {
          url: "http://127.0.0.1:3000/mcp/agent-tools/session-restored",
          enabled_tools: ["send_message_to"],
        },
      },
    });
  });

  it("leaves the activated run resource for the run owner when later workspace preparation fails", async () => {
    const skill = createSkill("post_issue_failure");
    const { bootstrapper, agentToolMcpRunSessions } = createBootstrapper({
      skills: [skill],
      toolNames: ["send_message_to"],
      requestImplementation: async () => ({ data: [] }),
      materializeImplementation: async () => {
        throw new Error("workspace materialization failed after issue");
      },
    });

    await expect(bootstrapper.bootstrapForCreate(createRunContext(), testPreparationGuard(bootstrapper))).rejects.toThrow(
      "workspace materialization failed after issue",
    );
    expect(agentToolMcpRunSessions.activateForRun).toHaveBeenCalledTimes(1);
    expect(agentToolMcpRunSessions.activateForRun).toHaveBeenCalledWith(
      expect.objectContaining({ owner: { runId: "run-1" } }),
    );
  });

  it("configures the Agent Tools MCP server with an empty list when no configured tool is available", async () => {
    const { bootstrapper, agentToolMcpRunSessions } = createBootstrapper({
      skills: [],
      toolNames: ["open_tab"],
      agentToolsDescriptor: createAgentToolMcpDescriptor([]),
      requestImplementation: async () => ({ data: [] }),
    });

    const runContext = await bootstrapper.bootstrapForCreate(createRunContext(), testPreparationGuard(bootstrapper));

    expect(runContext.runtimeContext.codexThreadConfig.appServerConfig).toMatchObject({
      mcp_servers: {
        autobyteus_agent_tools: {
          url: "http://127.0.0.1:3000/mcp/agent-tools/session-codex",
          enabled_tools: [],
          startup_timeout_sec: 5,
        },
      },
    });
    expect(agentToolMcpRunSessions.activateForRun).toHaveBeenCalledTimes(1);
  });

  it("exposes configured browser tools only through Agent Tools MCP when allowed", async () => {
    process.env[BROWSER_BRIDGE_BASE_URL_ENV] = "http://127.0.0.1:39001";
    process.env[BROWSER_BRIDGE_TOKEN_ENV] = "browser-token";

    const { bootstrapper } = createBootstrapper({
      skills: [],
      toolNames: ["send_message_to", "open_tab", "read_page"],
      requestImplementation: async () => ({ data: [] }),
    });

    const runContext = await bootstrapper.bootstrapForCreate(createRunContext(), testPreparationGuard(bootstrapper));
    expect(runContext.runtimeContext.codexThreadConfig.dynamicTools).toBeNull();
    expect(runContext.runtimeContext.codexThreadConfig.appServerConfig).toMatchObject({
      mcp_servers: {
        autobyteus_agent_tools: {
          url: "http://127.0.0.1:3000/mcp/agent-tools/session-codex",
          enabled_tools: ["send_message_to", "open_tab", "read_page"],
        },
      },
    });
  });

  it("exposes publish_artifacts only through Agent Tools MCP when the agent config allows it", async () => {
    const { bootstrapper } = createBootstrapper({
      skills: [],
      toolNames: ["publish_artifacts"],
      requestImplementation: async () => ({ data: [] }),
    });

    const runContext = await bootstrapper.bootstrapForCreate(createRunContext(), testPreparationGuard(bootstrapper));

    expect(runContext.runtimeContext.codexThreadConfig.dynamicTools).toBeNull();
    expect(runContext.runtimeContext.codexThreadConfig.appServerConfig).toMatchObject({
      mcp_servers: {
        autobyteus_agent_tools: {
          enabled_tools: ["publish_artifacts"],
        },
      },
    });
  });

  it("exposes only configured media tools through Agent Tools MCP for Codex", async () => {
    const { bootstrapper } = createBootstrapper({
      skills: [],
      toolNames: ["generate_image", "generate_speech", "read_file"],
      requestImplementation: async () => ({ data: [] }),
    });

    const runContext = await bootstrapper.bootstrapForCreate(createRunContext(), testPreparationGuard(bootstrapper));

    expect(runContext.runtimeContext.codexThreadConfig.dynamicTools).toBeNull();
    expect(runContext.runtimeContext.codexThreadConfig.appServerConfig).toMatchObject({
      mcp_servers: {
        autobyteus_agent_tools: {
          enabled_tools: ["generate_image", "generate_speech"],
        },
      },
    });
  });

  it("does not expose artifact publication for old singular-only Codex configs", async () => {
    const { bootstrapper } = createBootstrapper({
      skills: [],
      toolNames: ["publish_artifact"],
      requestImplementation: async () => ({ data: [] }),
    });

    const runContext = await bootstrapper.bootstrapForCreate(createRunContext(), testPreparationGuard(bootstrapper));

    expect(runContext.runtimeContext.codexThreadConfig.dynamicTools).toBeNull();
  });

  it("exposes only the plural artifact Agent Tools MCP tool for mixed old/new Codex configs", async () => {
    const { bootstrapper } = createBootstrapper({
      skills: [],
      toolNames: ["publish_artifacts", "publish_artifact"],
      requestImplementation: async () => ({ data: [] }),
    });

    const runContext = await bootstrapper.bootstrapForCreate(createRunContext(), testPreparationGuard(bootstrapper));

    expect(runContext.runtimeContext.codexThreadConfig.dynamicTools).toBeNull();
    expect(runContext.runtimeContext.codexThreadConfig.appServerConfig).toMatchObject({
      mcp_servers: {
        autobyteus_agent_tools: {
          enabled_tools: ["publish_artifacts"],
        },
      },
    });
  });

});
