import type { AgentRunBackendFactory } from "../backends/agent-run-backend-factory.js";
import type { AgentRun } from "../domain/agent-run.js";
import type { AgentRunConfig } from "../domain/agent-run-config.js";
import type { AgentRunInputPreface } from "../domain/agent-run-input-preface.js";
import type { AgentRunLifecycleObserver } from "../domain/agent-run-lifecycle-observer.js";
import type { AgentToolMcpRunSessionDeactivator } from "../../agent-tools/mcp/agent-tool-mcp-session-authority.js";
import type { ApplicationExecutionContext } from "../../application-orchestration/domain/models.js";
import type { PublishedArtifactSummary } from "../../services/published-artifacts/published-artifact-types.js";
import { AgentCreationError } from "../errors.js";
import { RuntimeKind } from "../../runtime-management/runtime-kind-enum.js";

/**
 * Which rules a run runs with (autobyteus-80, DEC-007): `general` for the runs a person starts, `application` for the
 * runs an application started (and the members of its teams). Fixed for the run's whole life.
 */
export type AgentRunExecutionProfileKind = "general" | "application";

/**
 * Delivers an application's run's published artifacts to the application: while the run is live through its resource
 * attachment, after it through the publisher (the run's record names the application and binding).
 */
export type AgentRunArtifactRelay = Readonly<{
  attachToRun(run: AgentRun): () => void;
  relayArtifactForExecutionContext(input: Readonly<{
    runId: string;
    applicationExecutionContext: ApplicationExecutionContext;
    artifact: PublishedArtifactSummary;
  }>): Promise<void>;
}>;

/** One backend factory per runtime kind the node runs. */
export type AgentRunBackendFactories = Readonly<Record<RuntimeKind, AgentRunBackendFactory>>;

/**
 * The rules a run runs with: how its runtime session is built (with or without the node's integrations, with or
 * without an application's tools), its Agent Tools MCP sessions, the relay of its published artifacts, and the platform
 * notices that ride along with its next input. Data only; the `AgentRunManager` chooses a run's profile by
 * `profileKindOf(config)` and the resource manager attaches and releases with it.
 */
export type AgentRunExecutionProfile = Readonly<{
  kind: AgentRunExecutionProfileKind;
  backendFactories: AgentRunBackendFactories;
  /** The run's Agent Tools MCP sessions, ended when the run is released (or its activation fails). */
  runSessions: AgentToolMcpRunSessionDeactivator;
  /** Delivers the run's published artifacts to the application that started it; `null` for the General profile. */
  artifactRelay: AgentRunArtifactRelay | null;
  inputPreface: AgentRunInputPreface;
  lifecycleObserver: AgentRunLifecycleObserver;
}>;

/**
 * The one rule (autobyteus-80): a run started for an application's binding (its config, persisted in its metadata,
 * carries `applicationExecutionContext`) runs with the Application profile; every other run with the General profile.
 * The run's own record decides, never the caller, so a restore can never pick the other profile.
 */
export const profileKindOf = (
  config: Pick<AgentRunConfig, "applicationExecutionContext">,
): AgentRunExecutionProfileKind => config.applicationExecutionContext ? "application" : "general";

/** An application's run was activated while no Application profile is attached (the application platform is not running). */
export class ApplicationExecutionUnavailableError extends AgentCreationError {
  constructor(readonly agentRunId: string | null) {
    super(agentRunId ? `The application platform is not running; agent run '${agentRunId}' belongs to an application.`
      : "The application platform is not running.");
    this.name = "ApplicationExecutionUnavailableError";
  }
}

/** Builds the factories record from the factory set a provider builder makes. */
export const backendFactoriesOf = (factories: Readonly<{
  autoByteus: AgentRunBackendFactory;
  codex: AgentRunBackendFactory;
  claude: AgentRunBackendFactory;
  antigravity: AgentRunBackendFactory;
  grok: AgentRunBackendFactory;
  deepSeekHarness: AgentRunBackendFactory;
}>): AgentRunBackendFactories => Object.freeze({
  [RuntimeKind.AUTOBYTEUS]: factories.autoByteus,
  [RuntimeKind.CODEX_APP_SERVER]: factories.codex,
  [RuntimeKind.CLAUDE_AGENT_SDK]: factories.claude,
  [RuntimeKind.ANTIGRAVITY_CLI]: factories.antigravity,
  [RuntimeKind.GROK_BUILD]: factories.grok,
  [RuntimeKind.DEEPSEEK_HARNESS]: factories.deepSeekHarness,
});
