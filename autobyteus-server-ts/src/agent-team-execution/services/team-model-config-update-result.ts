import {
  teamRunModelConfigEditability,
  type RunModelConfigUpdateResult,
} from "../../run-history/domain/run-model-config.js";
import type { TeamRunExecutionTreeSnapshot } from "../domain/team-run-execution-tree.js";

export type TeamModelConfigUpdateResult = RunModelConfigUpdateResult<TeamRunExecutionTreeSnapshot | null> & Readonly<{
  runningMemberAddresses: readonly string[];
  stopped: Readonly<{ team: boolean; interruptedAddresses: readonly string[] }>;
}>;

export const NO_TEAM_STOPS = Object.freeze({ team: false, interruptedAddresses: Object.freeze([]) });

/** The answer of a Team run's model-settings Save (moved out of `AgentTeamRunManager` for its size). */
export const teamModelConfigUpdateResult = (
  outcome: TeamModelConfigUpdateResult["outcome"],
  message: string,
  tree: TeamRunExecutionTreeSnapshot | null,
  isActive: boolean,
  archived = false,
  fieldErrors: TeamModelConfigUpdateResult["fieldErrors"] = [],
  runningMemberAddresses: readonly string[] = [],
): TeamModelConfigUpdateResult => Object.freeze({
  success: outcome === "UPDATED" || outcome === "UNCHANGED",
  outcome,
  message,
  isActive,
  editability: teamRunModelConfigEditability({ archived, available: outcome !== "NOT_FOUND" }),
  canonical: tree,
  stopped: NO_TEAM_STOPS,
  fieldErrors: Object.freeze([...fieldErrors]),
  runningMemberAddresses: Object.freeze([...runningMemberAddresses]),
});
