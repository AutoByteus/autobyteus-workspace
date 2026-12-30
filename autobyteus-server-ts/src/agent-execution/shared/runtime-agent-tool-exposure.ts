import type { AgentRunConfig } from "../domain/agent-run-config.js";
import { REQUEST_USER_ACTION_TOOL_NAME } from "../../agent-tools/user-action/request-user-action-tool-contract.js";
import { isProjectTaskToolName } from "../../agent-tools/project-tasks/project-task-tool-contract.js";
import { BROWSER_TOOL_NAMES } from "../../agent-tools/browser/browser-tool-contract.js";
import { MEDIA_TOOL_NAMES } from "../../agent-tools/media/media-tool-contract.js";
import {
  DELEGATE_TASK_TOOL_NAME,
  TASK_DELEGATION_TOOL_NAMES,
} from "../../agent-tools/task-delegation/task-delegation-tool-contract.js";
import { PUBLISH_ARTIFACTS_TOOL_NAME } from "../../services/published-artifacts/published-artifact-tool-contract.js";
import { SEND_MESSAGE_TO_TOOL_NAME } from "../../agent-communication/services/send-message-to-tool-contract.js";
import { GET_HANDOFF_RULES_TOOL_NAME } from "../../agent-communication/services/get-handoff-rules-tool-contract.js";
import { LIST_AVAILABLE_AGENTS_TOOL_NAME } from "../../agent-tools/agent-discovery/list-available-agents-contract.js";
import { LIST_PEER_NODES_TOOL_NAME } from "../../agent-tools/agent-discovery/list-peer-nodes-contract.js";
import { LIST_RUNNING_AGENTS_TOOL_NAME } from "../../agent-tools/agent-discovery/list-running-agents-contract.js";
import { SEARCH_MEMORY_TOOL_NAME } from "../../agent-tools/memory/memory-tool-contract.js";
import type { MemberExecutionContext } from "../../agent-collaboration/execution/domain/member-execution-context.js";

/**
 * Tools the platform gives every run on every runtime, whether or not its definition lists them
 * (autobyteus-496: `search_memory`).
 */
export const PLATFORM_GIVEN_TOOL_NAMES: readonly string[] = Object.freeze([SEARCH_MEMORY_TOOL_NAME]);

/**
 * Collaboration tools every member context always gets: `send_message_to` and `delegate_task` for every
 * member, plus `get_handoff_rules` only for Team-scoped members (REQ-012). Task tools (`create_task`,
 * `update_task`) are never automatic: an agent has them only when its configuration lists them.
 */
export const automaticCollaborationToolNames = (
  context: MemberExecutionContext | null | undefined,
): readonly string[] => {
  if (!context) return [];
  const always = [SEND_MESSAGE_TO_TOOL_NAME, DELEGATE_TASK_TOOL_NAME];
  return context.teamScoped ? [GET_HANDOFF_RULES_TOOL_NAME, ...always] : always;
};

const asTrimmedToolName = (value: unknown): string | null =>
  typeof value === "string" && value.trim().length > 0 ? value.trim() : null;

export type RuntimeAgentToolExposure = {
  requestedToolNames: string[];
  /**
   * The extensions the definition has ticked, in that order: the run also gets their tools whose names none of its own
   * tools has. Which tools those are is read from the Agent Kits when tools are resolved, never stored.
   */
  extensionIds: string[];
  enabledBrowserToolNames: string[];
  enabledMediaToolNames: string[];
  enabledTaskDelegationToolNames: string[];
  enabledProjectTaskToolNames: string[];
  requestUserActionEnabled: boolean;
  sendMessageToEnabled: boolean;
  getHandoffRulesEnabled: boolean;
  publishArtifactsEnabled: boolean;
  /** Opt-in only: selected by the agent definition (REQ-001), never added automatically. */
  listAvailableAgentsEnabled: boolean;
  /** Opt-in only (autobyteus-261 DEC-401): selected by the agent definition, never added automatically. */
  listPeerNodesEnabled: boolean;
  /** Opt-in only (autobyteus-492 REQ-001): selected by the agent definition, never added automatically. */
  listRunningAgentsEnabled: boolean;
};

/** Whether two exposures select the same tools. */
export const isSameRuntimeAgentToolExposure = (
  left: RuntimeAgentToolExposure,
  right: RuntimeAgentToolExposure,
): boolean => {
  const leftNames = [...new Set(left.requestedToolNames)].sort();
  const rightNames = [...new Set(right.requestedToolNames)].sort();
  return leftNames.length === rightNames.length
    && leftNames.every((name, index) => name === rightNames[index])
    // The order of the ticks decides which of two extensions gets a name.
    && left.extensionIds.length === right.extensionIds.length
    && left.extensionIds.every((id, index) => id === right.extensionIds[index])
    && left.requestUserActionEnabled === right.requestUserActionEnabled
    && left.sendMessageToEnabled === right.sendMessageToEnabled
    && left.getHandoffRulesEnabled === right.getHandoffRulesEnabled
    && left.publishArtifactsEnabled === right.publishArtifactsEnabled
    && left.listAvailableAgentsEnabled === right.listAvailableAgentsEnabled
    && left.listPeerNodesEnabled === right.listPeerNodesEnabled
    && left.listRunningAgentsEnabled === right.listRunningAgentsEnabled;
};

/** The tool names a run selects: the agent's own, then its Team's as the Team has them now. */
export const selectedToolNames = async (
  ownToolNames: readonly string[] | null | undefined,
  memberExecutionContext: MemberExecutionContext | null | undefined,
): Promise<string[]> => [
  ...(ownToolNames ?? []),
  ...(memberExecutionContext?.teamToolNames ? await memberExecutionContext.teamToolNames() : []),
];

export type ToolRunConfig = Pick<AgentRunConfig, "memberExecutionContext" | "applicationExecutionContext">;

export const resolveRuntimeAgentToolExposure = async (agentDefinition: {
  toolNames?: string[] | null;
  extensionIds?: readonly string[] | null;
} | null, config: ToolRunConfig | null = null): Promise<RuntimeAgentToolExposure> =>
  buildRuntimeAgentToolExposure(
    await selectedToolNames(agentDefinition?.toolNames, config?.memberExecutionContext),
    config,
    agentDefinition?.extensionIds,
  );

export const buildRuntimeAgentToolExposure = (
  toolNames: Iterable<unknown> | null | undefined,
  config: ToolRunConfig | null = null,
  extensionIds?: readonly string[] | null,
): RuntimeAgentToolExposure => {
  const requestUserActionEnabled = !!config?.memberExecutionContext && !config.applicationExecutionContext;
  const normalizedConfiguredNames = Array.from(toolNames ?? [])
    .map((value) => asTrimmedToolName(value))
    .filter((value): value is string => Boolean(value));
  const requestedToolNames = Array.from(new Set([
    ...normalizedConfiguredNames,
    ...automaticCollaborationToolNames(config?.memberExecutionContext),
    ...(requestUserActionEnabled ? [REQUEST_USER_ACTION_TOOL_NAME] : []),
    ...PLATFORM_GIVEN_TOOL_NAMES,
  ]));
  const requestedToolNameSet = new Set(requestedToolNames);

  return {
    requestedToolNames,
    requestUserActionEnabled,
    extensionIds: Array.from(new Set(extensionIds ?? [])),
    enabledBrowserToolNames: requestedToolNames.filter((toolName) =>
      BROWSER_TOOL_NAMES.has(toolName),
    ),
    enabledMediaToolNames: requestedToolNames.filter((toolName) =>
      MEDIA_TOOL_NAMES.has(toolName),
    ),
    enabledTaskDelegationToolNames: requestedToolNames.filter((toolName) =>
      TASK_DELEGATION_TOOL_NAMES.has(toolName),
    ),
    enabledProjectTaskToolNames: requestedToolNames.filter((name) => isProjectTaskToolName(name)),
    sendMessageToEnabled: requestedToolNameSet.has(SEND_MESSAGE_TO_TOOL_NAME),
    getHandoffRulesEnabled: requestedToolNameSet.has(GET_HANDOFF_RULES_TOOL_NAME),
    publishArtifactsEnabled: requestedToolNameSet.has(PUBLISH_ARTIFACTS_TOOL_NAME),
    listAvailableAgentsEnabled: requestedToolNameSet.has(LIST_AVAILABLE_AGENTS_TOOL_NAME),
    listPeerNodesEnabled: requestedToolNameSet.has(LIST_PEER_NODES_TOOL_NAME),
    listRunningAgentsEnabled: requestedToolNameSet.has(LIST_RUNNING_AGENTS_TOOL_NAME),
  };
};

export const toRuntimeAgentToolNameSet = (
  exposure: RuntimeAgentToolExposure,
): Set<string> => new Set(exposure.requestedToolNames);
