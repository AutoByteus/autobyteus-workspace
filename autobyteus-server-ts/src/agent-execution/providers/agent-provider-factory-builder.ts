import type { NativeCommandProcessScope } from "autobyteus-ts";
import type { PeerDiscoveryAccess } from "../../agent-collaboration/execution/remote/peer-discovery-channel.js";
import type { AgentDefinitionService } from "../../agent-definition/services/agent-definition-service.js";
import type { SkillService } from "../../skills/services/skill-service.js";
import type { WorkspaceManager } from "../../workspaces/workspace-manager.js";
import type { AgentToolMcpRunSessionAuthority } from "../../agent-tools/mcp/agent-tool-mcp-session-authority.js";
import {
  AutoByteusAgentRunBackendFactory,
  type AutoByteusAgentFactoryLike,
  type AutoByteusAgentIdleWaiter,
  type AutoByteusLlmFactory,
  type ProcessorRegistries,
} from "../backends/autobyteus/autobyteus-agent-run-backend-factory.js";
import { CodexAgentRunBackendFactory } from "../backends/codex/backend/codex-agent-run-backend-factory.js";
import { CodexThreadBootstrapper } from "../backends/codex/backend/codex-thread-bootstrapper.js";
import type { CodexWorkspaceResolver } from "../backends/codex/codex-workspace-resolver.js";
import type { CodexThreadManager } from "../backends/codex/thread/codex-thread-manager.js";
import type { WorkspaceSkillMaterializer } from "../backends/shared/workspace-skill-materializer.js";
import type { CodexAppServerClientManager } from "../../runtime-management/codex/client/codex-app-server-client-manager.js";
import { AgyAgentRunBackendFactory } from "../backends/antigravity/backend/agy-agent-run-backend-factory.js";
import type { AcpAgentRunBackendFactory } from "../backends/acp/backend/acp-agent-run-backend-factory.js";
import { createGrokBuildAgentRunBackendFactory } from "../backends/grok/grok-build-agent-run-backend-factory.js";
import { createDeepSeekHarnessAgentRunBackendFactory } from "../backends/deepseek-harness/deepseek-harness-agent-run-backend-factory.js";
import { ClaudeWorkspaceResolver } from "../backends/claude/claude-workspace-resolver.js";
import { ClaudeAgentRunBackendFactory } from "../backends/claude/backend/claude-agent-run-backend-factory.js";
import { ClaudeSessionBootstrapper } from "../backends/claude/backend/claude-session-bootstrapper.js";
import { ClaudeSessionManager } from "../backends/claude/session/claude-session-manager.js";
import type { ClaudeSdkClient } from "../../runtime-management/claude/client/claude-sdk-client.js";
import type { ApplicationAgentToolCapability } from "../../application-agent-tools/services/application-agent-tool-capability.js";
import type { IntegrationRunAccess } from "../../credential-proxy/integration-run-access.js";
import type { ProviderRelayAccess } from "../../credential-proxy/provider-relays/provider-relay-access.js";

export type AgentProviderFactoryBuilderProcessInput = Readonly<{
  workspaceManager: WorkspaceManager;
  skillService: SkillService;
  autoByteus: Readonly<{
    nativeCommandProcessScope: NativeCommandProcessScope;
    agentFactory: AutoByteusAgentFactoryLike;
    createLlm: AutoByteusLlmFactory;
    processorRegistries: Readonly<ProcessorRegistries>;
    waitForIdle: AutoByteusAgentIdleWaiter;
  }>;
  codex: Readonly<{
    workspaceSkillMaterializer: WorkspaceSkillMaterializer;
    workspaceResolver: CodexWorkspaceResolver;
    clientManager: CodexAppServerClientManager;
    threadManager: CodexThreadManager;
  }>;
  claude: Readonly<{
    workspaceResolver: ClaudeWorkspaceResolver;
    workspaceSkillMaterializer: WorkspaceSkillMaterializer;
    sdkClient: ClaudeSdkClient;
  }>;
}>;

export type AgentProviderFactorySet = Readonly<{
  autoByteus: AutoByteusAgentRunBackendFactory;
  codex: CodexAgentRunBackendFactory;
  claude: ClaudeAgentRunBackendFactory;
  antigravity: AgyAgentRunBackendFactory;
  grok: AcpAgentRunBackendFactory;
  deepSeekHarness: AcpAgentRunBackendFactory;
}>;

export interface AgentProviderFactoryBuilder {
  createForExecution(input: Readonly<{
    agentDefinitionService: AgentDefinitionService;
    agentToolMcpRunSessions: AgentToolMcpRunSessionAuthority;
    applicationAgentTools: ApplicationAgentToolCapability | null;
    /** The runs' integration access (`null`: this host's runs get none). */
    integrationRunAccess: IntegrationRunAccess | null;
    /** The runs' provider relays (`null`: this host runs no credential proxy, so relay runtimes are refused). */
    providerRelayAccess: ProviderRelayAccess | null;
    /** The host's discovery for the discovery tools (autobyteus-500 FU-011). */
    peerDiscovery: PeerDiscoveryAccess;
  }>): AgentProviderFactorySet;
}

const requireRecord = (
  value: unknown,
  field: string,
): Record<string, unknown> => {
  if (!value || typeof value !== "object") {
    throw new Error(`Agent provider factory builder ${field} is required.`);
  }
  return value as Record<string, unknown>;
};

const requireLeaf = (value: unknown, field: string): void => {
  if (value == null) {
    throw new Error(`Agent provider factory builder ${field} is required.`);
  }
};

const freezeProcessInput = (
  input: AgentProviderFactoryBuilderProcessInput,
): AgentProviderFactoryBuilderProcessInput => {
  requireRecord(input, "input");
  requireLeaf(input.workspaceManager, "workspaceManager");
  requireLeaf(input.skillService, "skillService");
  const autoByteus = requireRecord(input.autoByteus, "autoByteus");
  const registries = requireRecord(
    autoByteus.processorRegistries,
    "autoByteus.processorRegistries",
  );
  for (const field of [
    "nativeCommandProcessScope",
    "agentFactory",
    "createLlm",
    "waitForIdle",
  ] as const) {
    requireLeaf(autoByteus[field], `autoByteus.${field}`);
  }
  for (const field of [
    "input",
    "llmResponse",
    "toolExecutionResult",
    "toolInvocationPreprocessor",
    "lifecycle",
  ] as const) {
    requireLeaf(registries[field], `autoByteus.processorRegistries.${field}`);
  }
  const codex = requireRecord(input.codex, "codex");
  for (const field of [
    "workspaceSkillMaterializer",
    "workspaceResolver",
    "clientManager",
    "threadManager",
  ] as const) {
    requireLeaf(codex[field], `codex.${field}`);
  }
  const claude = requireRecord(input.claude, "claude");
  for (const field of [
    "workspaceResolver",
    "workspaceSkillMaterializer",
    "sdkClient",
  ] as const) {
    requireLeaf(claude[field], `claude.${field}`);
  }

  return Object.freeze({
    workspaceManager: input.workspaceManager,
    skillService: input.skillService,
    autoByteus: Object.freeze({
      ...input.autoByteus,
      processorRegistries: Object.freeze({
        ...input.autoByteus.processorRegistries,
      }),
    }),
    codex: Object.freeze({ ...input.codex }),
    claude: Object.freeze({ ...input.claude }),
  });
};

export const createAgentProviderFactoryBuilder = (
  rawInput: AgentProviderFactoryBuilderProcessInput,
): AgentProviderFactoryBuilder => {
  const process = freezeProcessInput(rawInput);
  return Object.freeze({
    createForExecution: (input: Readonly<{
      agentDefinitionService: AgentDefinitionService;
      agentToolMcpRunSessions: AgentToolMcpRunSessionAuthority;
      applicationAgentTools: ApplicationAgentToolCapability | null;
      integrationRunAccess: IntegrationRunAccess | null;
      providerRelayAccess: ProviderRelayAccess | null;
      peerDiscovery: PeerDiscoveryAccess;
    }>): AgentProviderFactorySet => {
      requireRecord(input, "execution input");
      requireLeaf(input.agentDefinitionService, "agentDefinitionService");
      requireLeaf(input.agentToolMcpRunSessions, "agentToolMcpRunSessions");
      if (!("applicationAgentTools" in input) || input.applicationAgentTools === undefined) {
        throw new Error(
          "Agent provider factory builder applicationAgentTools disposition is required.",
        );
      }
      if (!("integrationRunAccess" in input) || input.integrationRunAccess === undefined) {
        throw new Error(
          "Agent provider factory builder integrationRunAccess disposition is required.",
        );
      }
      if (!("providerRelayAccess" in input) || input.providerRelayAccess === undefined) {
        throw new Error(
          "Agent provider factory builder providerRelayAccess disposition is required.",
        );
      }
      requireLeaf(input.peerDiscovery, "peerDiscovery");
      const integrationRunAccess = input.integrationRunAccess;

      const codexBootstrapper = new CodexThreadBootstrapper(
        input.agentToolMcpRunSessions,
        process.codex.workspaceSkillMaterializer,
        process.codex.workspaceResolver,
        input.agentDefinitionService,
        process.skillService,
        process.codex.clientManager,
        integrationRunAccess,
        undefined,
        input.providerRelayAccess,
      );
      const claudeSessionManager = new ClaudeSessionManager(
        input.agentToolMcpRunSessions,
        process.workspaceManager,
        process.claude.sdkClient,
        integrationRunAccess,
        input.providerRelayAccess,
      );
      return Object.freeze({
        autoByteus: new AutoByteusAgentRunBackendFactory({
          nativeCommandProcessScope: process.autoByteus.nativeCommandProcessScope,
          agentFactory: process.autoByteus.agentFactory,
          agentDefinitionService: input.agentDefinitionService,
          createLLM: process.autoByteus.createLlm,
          workspaceManager: process.workspaceManager,
          skillService: process.skillService,
          registries: process.autoByteus.processorRegistries,
          waitForIdle: process.autoByteus.waitForIdle,
          applicationAgentTools: input.applicationAgentTools,
          integrationRunAccess,
          providerRelayAccess: input.providerRelayAccess,
          peerDiscovery: input.peerDiscovery,
        }),
        codex: new CodexAgentRunBackendFactory(
          process.codex.threadManager,
          codexBootstrapper,
          input.agentToolMcpRunSessions,
        ),
        antigravity: new AgyAgentRunBackendFactory(
          input.agentDefinitionService, process.skillService,
          new ClaudeWorkspaceResolver(process.workspaceManager), input.agentToolMcpRunSessions,
          integrationRunAccess, undefined, input.providerRelayAccess,
        ),
        grok: createGrokBuildAgentRunBackendFactory({
          definitions: input.agentDefinitionService, skills: process.skillService,
          workspaces: new ClaudeWorkspaceResolver(process.workspaceManager),
          mcpSessions: input.agentToolMcpRunSessions,
          integrationRunAccess,
          providerRelayAccess: input.providerRelayAccess,
        }),
        deepSeekHarness: createDeepSeekHarnessAgentRunBackendFactory({
          definitions: input.agentDefinitionService, skills: process.skillService,
          workspaces: new ClaudeWorkspaceResolver(process.workspaceManager),
          mcpSessions: input.agentToolMcpRunSessions,
          integrationRunAccess,
          providerRelayAccess: input.providerRelayAccess,
        }),
        claude: new ClaudeAgentRunBackendFactory(
          claudeSessionManager,
          new ClaudeSessionBootstrapper(
            process.claude.workspaceResolver,
            process.claude.workspaceSkillMaterializer,
            input.agentDefinitionService,
            process.skillService,
          ),
        ),
      });
    },
  });
};
