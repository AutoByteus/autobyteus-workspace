import type { AgentRunBackendFactory } from "../../src/agent-execution/backends/agent-run-backend-factory.js";
import type { AgentRunInputPreface } from "../../src/agent-execution/domain/agent-run-input-preface.js";
import type { AgentRunLifecycleObserver } from "../../src/agent-execution/domain/agent-run-lifecycle-observer.js";
import type { AgentRunExecutionProfileKind } from "../../src/agent-execution/domain/agent-run-config.js";
import type { AgentRunExecutionProfile } from "../../src/agent-execution/runtime/agent-run-execution-profile.js";
import type { AgentToolMcpRunSessionDeactivator } from "../../src/agent-tools/mcp/agent-tool-mcp-session-authority.js";
import { RuntimeKind } from "../../src/runtime-management/runtime-kind-enum.js";

export const noInputPreface: AgentRunInputPreface = Object.freeze({
  takePreface: async () => null,
  prefaceDelivered: () => undefined,
  prefaceReturned: () => undefined,
});

export const noLifecycleObserver: AgentRunLifecycleObserver = Object.freeze({
  runPublished: () => undefined,
  runReleased: () => undefined,
});

const unusedBackendFactory = (kind: RuntimeKind): AgentRunBackendFactory => ({
  beginPreparation: () => { throw new Error(`No ${kind} backend in this test.`); },
});

/**
 * A test execution profile: `factories` names the runtimes the test uses (the others throw when used); `runSessions`
 * is ended on release; the observer and preface default to none.
 */
export const testExecutionProfile = (input: Readonly<{
  kind?: AgentRunExecutionProfileKind;
  factories?: Partial<Record<RuntimeKind, AgentRunBackendFactory>>;
  runSessions?: AgentToolMcpRunSessionDeactivator;
  artifactRelay?: AgentRunExecutionProfile["artifactRelay"];
  inputPreface?: AgentRunInputPreface;
  lifecycleObserver?: AgentRunLifecycleObserver;
}> = {}): AgentRunExecutionProfile => Object.freeze({
  kind: input.kind ?? "general",
  backendFactories: Object.freeze(Object.fromEntries(Object.values(RuntimeKind).map((kind) => [
    kind, input.factories?.[kind] ?? unusedBackendFactory(kind),
  ])) as Record<RuntimeKind, AgentRunBackendFactory>),
  runSessions: input.runSessions ?? { deactivateForRun: () => 0 },
  artifactRelay: input.artifactRelay ?? null,
  inputPreface: input.inputPreface ?? noInputPreface,
  lifecycleObserver: input.lifecycleObserver ?? noLifecycleObserver,
});

/** The six old factory names, for tests that give every runtime the same or a few factories. */
export const factoriesOf = (input: Readonly<{
  autoByteus?: AgentRunBackendFactory;
  codex?: AgentRunBackendFactory;
  claude?: AgentRunBackendFactory;
  antigravity?: AgentRunBackendFactory;
  grok?: AgentRunBackendFactory;
  deepSeekHarness?: AgentRunBackendFactory;
}>): Partial<Record<RuntimeKind, AgentRunBackendFactory>> => ({
  ...(input.autoByteus ? { [RuntimeKind.AUTOBYTEUS]: input.autoByteus } : {}),
  ...(input.codex ? { [RuntimeKind.CODEX_APP_SERVER]: input.codex } : {}),
  ...(input.claude ? { [RuntimeKind.CLAUDE_AGENT_SDK]: input.claude } : {}),
  ...(input.antigravity ? { [RuntimeKind.ANTIGRAVITY_CLI]: input.antigravity } : {}),
  ...(input.grok ? { [RuntimeKind.GROK_BUILD]: input.grok } : {}),
  ...(input.deepSeekHarness ? { [RuntimeKind.DEEPSEEK_HARNESS]: input.deepSeekHarness } : {}),
});
