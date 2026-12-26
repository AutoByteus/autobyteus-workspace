/** An application execution scope over fake process run machinery; a test swaps in the reads it needs. */
import { vi } from "vitest";
import type { AgentProviderFactoryBuilder } from "../../src/agent-execution/providers/agent-provider-factory-builder.js";
import type { AgentRunExecutionProfile } from "../../src/agent-execution/runtime/agent-run-execution-profile.js";
import type { ApplicationRunAccess } from "../../src/agent-execution/runtime/application-run-access.js";
import type {
  AgentToolMcpSessionAuthorityFactory,
  ScopedAgentToolMcpSessionAuthority,
} from "../../src/agent-tools/mcp/agent-tool-mcp-session-authority.js";
import type { ApplicationAgentToolCapability } from "../../src/application-agent-tools/services/application-agent-tool-capability.js";
import { ApplicationExecutionScope } from "../../src/application-platform/execution/application-execution-scope.js";
import { OFF_DISCOVERY } from "./explicit-host-collaborators.js";

/**
 * The process's run machinery as the application platform sees it (autobyteus-80 SR-005): one port, no run owners of
 * the platform's own. `live` holds the application agent runs the one manager has live.
 */
export const createRunAccess = () => {
  const order: string[] = [];
  const live = new Map<string, "application" | "general">();
  const detach = vi.fn(() => { order.push("detach"); });
  const access = {
    agentRuns: {
      createAgentRun: vi.fn(),
      resolveInputReadyAgentRun: vi.fn(),
      observeAgentRunLifecycle: vi.fn(),
      terminateAgentRunAsOwner: vi.fn(async () => true),
      recordRunTitle: vi.fn(async () => undefined),
    },
    teamRuns: {
      createTeamRun: vi.fn(),
      createTeamRunFromRootConfig: vi.fn(),
      resolveActiveTeamRun: vi.fn(),
      getActiveTeamRun: vi.fn(),
      observeTeamRunLifecycle: vi.fn(),
      terminateTeamRunAsOwner: vi.fn(async () => true),
      recordRunTitle: vi.fn(async () => undefined),
    },
    agentRunReads: {
      listActiveRuns: () => [...live.keys()],
      getActiveRun: (runId: string) => (live.has(runId) ? { executionProfileKind: live.get(runId) } : null),
      terminateAgentRun: vi.fn(async (runId: string) => { order.push(`stop:${runId}`); live.delete(runId); return true; }),
    },
    teamRunReads: { getActiveTeamRun: vi.fn(), listActiveTeamRuns: () => [], terminateTeamRun: vi.fn() },
    publisher: { publishManyForRun: vi.fn() },
    projections: {},
    memoryLocations: { resolveTeamMemberLocation: vi.fn() },
    runRows: { rows: "process" },
    attachApplicationProfile: vi.fn((_profile: AgentRunExecutionProfile) => detach),
  };
  return { access: access as never as ApplicationRunAccess & typeof access, live, order, detach };
};

export const createScope = (runAccess = createRunAccess()) => {
  const closeAuthority = vi.fn();
  const blockNewSessions = vi.fn();
  const runSessions = Object.freeze({ activateForRun: vi.fn(), deactivateForRun: vi.fn(() => 0) });
  const authority = {
    scopeIdentity: "application:test", runSessions, assertReady: vi.fn(), blockNewSessions, close: closeAuthority,
  } as never as ScopedAgentToolMcpSessionAuthority;
  const complete = vi.fn(() => authority);
  const abort = vi.fn();
  const authorityFactory: AgentToolMcpSessionAuthorityFactory = {
    begin: vi.fn(() => ({ scopeIdentity: "application:test", runSessions, complete, abort })) as never,
  };
  const factories = Object.fromEntries(["autoByteus", "codex", "claude", "antigravity", "grok", "deepSeekHarness"]
    .map((name) => [name, { beginPreparation: vi.fn() }]));
  const createForExecution = vi.fn(() => Object.freeze(factories));
  const providerBuilder = { createForExecution } as never as AgentProviderFactoryBuilder;
  const applicationAgentTools = Object.freeze({ resolveSelectedRoutes: vi.fn(() => new Map()), invoke: vi.fn(), close: vi.fn() }) as never as ApplicationAgentToolCapability;
  const agentDefinitionService = { getAgentDefinitionById: vi.fn() };
  const scope = ApplicationExecutionScope.create({
    scopeIdentity: "application:test",
    runAccess: runAccess.access,
    agentDefinitionService: agentDefinitionService as never,
    agentToolMcpSessionAuthorities: authorityFactory,
    agentProviderFactoryBuilder: providerBuilder,
    bindingReader: { getBinding: vi.fn(async () => null) },
    artifactDeliverySink: { accept: vi.fn(async () => undefined) },
    applicationAgentTools,
    providerRelayAccess: null,
    peerDiscovery: OFF_DISCOVERY, platformNoticeSources: [],
  });
  return { scope, runAccess, authority, agentDefinitionService, createForExecution, applicationAgentTools, complete, blockNewSessions, closeAuthority, abort };
};
