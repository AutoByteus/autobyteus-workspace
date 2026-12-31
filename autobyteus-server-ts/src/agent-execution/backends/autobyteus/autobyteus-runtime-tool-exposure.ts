import type { AgentDefinition } from "../../../agent-definition/domain/models.js";
import { REQUEST_USER_ACTION_TOOL_NAME } from "../../../agent-tools/user-action/request-user-action-tool-contract.js";
import {
  buildRuntimeAgentToolExposure,
  selectedToolNames,
  type RuntimeAgentToolExposure,
  type ToolRunConfig,
} from "../../shared/runtime-agent-tool-exposure.js";

export const AUTOBYTEUS_DEFAULT_TOOL_NAMES = [
  "run_bash",
  "read_file",
  "edit_file",
  "write_file",
] as const;

export const listedToolNames = (exposure: RuntimeAgentToolExposure) => exposure.requestUserActionEnabled
  ? [...AUTOBYTEUS_DEFAULT_TOOL_NAMES, REQUEST_USER_ACTION_TOOL_NAME] : AUTOBYTEUS_DEFAULT_TOOL_NAMES;

/**
 * Resolves the native runtime's effective exposure without changing persisted
 * agent configuration. Which names a run selects (its own, then its Team's) and
 * their normalization with the collaboration tools stay with the runtime-neutral
 * exposure module.
 */
export const resolveAutoByteusRuntimeAgentToolExposure = async (
  agentDefinition: Pick<AgentDefinition, "id" | "toolNames" | "extensionIds"> | null,
  config: ToolRunConfig | null = null,
): Promise<RuntimeAgentToolExposure> =>
  buildRuntimeAgentToolExposure(
    [
      ...AUTOBYTEUS_DEFAULT_TOOL_NAMES,
      ...await selectedToolNames(agentDefinition?.toolNames, config?.memberExecutionContext),
    ],
    config,
    agentDefinition?.extensionIds,
  );
