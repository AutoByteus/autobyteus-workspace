import type { RuntimeAccountEnvironment } from "../../../../runtime-management/runtime-accounts/runtime-account-types.js";
import type { IntegrationRunAccess } from "../../../../credential-proxy/integration-run-access.js";
import type { ProviderRelayAccess } from "../../../../credential-proxy/provider-relays/provider-relay-access.js";
import { prepareRunProviderRelay } from "../../shared/run-provider-relay.js";
import type { ClaudeRunContext } from "../backend/claude-agent-run-context.js";
import type { ClaudeAgentToolsMcpSessionState } from "../agent-tools-mcp/claude-agent-tools-mcp-session-state.js";
import type { ClaudeSdkSessionBinding } from "../../../../runtime-management/claude/client/claude-sdk-session-binding.js";
import type { ClaudeSdkHooks, ClaudeSdkStreamingSessionOptions } from "../../../../runtime-management/claude/client/claude-sdk-client.js";
import { claudeSessionReasoningOptions } from "./claude-session-config.js";
import type { ClaudeProcessDiagnostics } from "./claude-process-diagnostics.js";
import { buildClaudeSessionMcpServerConfig } from "./claude-session-mcp-server-config.js";
import type { ClaudeSessionToolUseCoordinator } from "./claude-session-tool-use-coordinator.js";
import { isEnabledClaudeAgentToolsMcpTool, resolveClaudeSessionToolingOptions } from "./claude-session-tooling-options.js";

/** The SDK query options for one CLI process generation of a Claude run session. */
export const resolveClaudeSessionQueryOptions = async (input: {
  runContext: ClaudeRunContext;
  binding: ClaudeSdkSessionBinding;
  diagnostics: ClaudeProcessDiagnostics;
  agentToolsMcpSessionState: ClaudeAgentToolsMcpSessionState;
  toolingCoordinator: ClaudeSessionToolUseCoordinator;
  /** The session's own tool hooks. */
  hooks: ClaudeSdkHooks;
  integrationRunAccess: IntegrationRunAccess | null;
  /** The account this process starts on; the session holds it from this call on. Not asked for a relayed run. */
  takeAccount(): RuntimeAccountEnvironment;
  /** Decides where the run's model calls go (`null`: this host runs no credential proxy). */
  providerRelayAccess: ProviderRelayAccess | null;
}): Promise<ClaudeSdkStreamingSessionOptions> => {
  const { runContext } = input;
  const sessionConfig = runContext.runtimeContext.sessionConfig;
  const toolingInput = {
    runtimeToolExposure: runContext.runtimeContext.runtimeToolExposure,
    // Read per CLI process generation: a skill linked mid-run counts from the next generation.
    hasMaterializedSkills: runContext.runtimeContext.requireWorkspaceSkills().hasSkills(),
    memberExecutionContext: runContext.config.memberExecutionContext,
  };
  // Every run has an Agent Tools MCP session, even with an empty tool list,
  // so a tool added during the run is reachable without a restart.
  const agentToolsMcpDescriptor = input.agentToolsMcpSessionState.ensureDescriptor(runContext);
  const toolingOptions = resolveClaudeSessionToolingOptions({
    ...toolingInput,
    agentToolsMcpEnabledToolNames: agentToolsMcpDescriptor.enabledTools,
  });
  // A tool in the run's current Agent Tools list is allowed as `allowedTools` allowed it before;
  // the list is read per call because it can change during the run.
  const autoApproveReason = (toolName: string): string | null =>
    isEnabledClaudeAgentToolsMcpTool(input.agentToolsMcpSessionState.ensureDescriptor(runContext).enabledTools, toolName)
      ? "agent_tools_enabled"
      : null;
  const mcpServers = await buildClaudeSessionMcpServerConfig({ agentToolsMcpDescriptor });
  // The run's integration variables for the CLI's shell; the run keeps one pass across process generations.
  const run = { runId: runContext.runId, agentDefinitionId: runContext.config.agentDefinitionId };
  const extraEnvironment = (await input.integrationRunAccess?.environmentForRun(run, process.env)) ?? {};
  // On a relayed node: the run's pass for the Anthropic relay instead of Claude's own sign-in.
  const providerRelay = await prepareRunProviderRelay(input.providerRelayAccess, "claude_agent_sdk", run);
  return {
    account: providerRelay ? null : input.takeAccount(),
    systemPrompt: runContext.runtimeContext.carpenterSystemPrompt,
    sessionBinding: input.binding,
    model: sessionConfig.model,
    workingDirectory: sessionConfig.workingDirectory,
    ...(sessionConfig.additionalDirectories.length > 0 ? { additionalDirectories: sessionConfig.additionalDirectories } : {}),
    mcpServers,
    allowedTools: toolingOptions.allowedTools,
    permissionMode: sessionConfig.permissionMode,
    ...claudeSessionReasoningOptions(sessionConfig),
    ...(Object.keys(extraEnvironment).length > 0 ? { extraEnvironment } : {}),
    ...(providerRelay ? { providerRelay } : {}),
    stderr: (data: string) => input.diagnostics.append(data),
    hooks: input.hooks,
    canUseTool: (toolName, toolInput, toolOptions) =>
      input.toolingCoordinator.handleToolPermissionCheck(runContext, toolName, toolInput, toolOptions, {
        autoApproveReason: autoApproveReason(toolName),
      }),
  };
};
