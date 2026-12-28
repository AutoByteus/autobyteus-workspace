import type { AgentDefinition } from "../../../agent-definition/domain/models.js";
import type { MemberExecutionContext } from "../../../agent-collaboration/execution/domain/member-execution-context.js";
import {
  buildRuntimeAgentToolExposure,
  selectedToolNames,
  type RuntimeAgentToolExposure,
} from "../../shared/runtime-agent-tool-exposure.js";

export const AUTOBYTEUS_DEFAULT_TOOL_NAMES = [
  "run_bash",
  "read_file",
  "edit_file",
  "write_file",
] as const;

/**
 * Resolves the native runtime's effective exposure without changing persisted
 * agent configuration. Which names a run selects (its own, then its Team's) and
 * their normalization with the collaboration tools stay with the runtime-neutral
 * exposure module.
 */
export const resolveAutoByteusRuntimeAgentToolExposure = async (
  agentDefinition: Pick<AgentDefinition, "id" | "toolNames" | "extensionIds"> | null,
  memberExecutionContext?: MemberExecutionContext | null,
): Promise<RuntimeAgentToolExposure> =>
  buildRuntimeAgentToolExposure(
    [
      ...AUTOBYTEUS_DEFAULT_TOOL_NAMES,
      ...await selectedToolNames(agentDefinition?.toolNames, memberExecutionContext),
    ],
    memberExecutionContext,
    agentDefinition?.extensionIds,
  );
