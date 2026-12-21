import { isDeepStrictEqual } from "node:util";
import type { TeamRunExecutionTreeStore } from "../../run-history/store/team-run-execution-tree-store.js";
import type { TeamRunPackageCatalog } from "../../run-history/services/team-run-package-catalog.js";
import type { RunModelSelectionValidator } from "../../llm-management/services/run-model-selection-service.js";
import { teamModelConfigUpdateResult, type TeamModelConfigUpdateResult } from "./team-model-config-update-result.js";
import { applyTeamRunSelectionPatches } from "./team-run-selection-mutator.js";
import { planTeamLaunchSave, type TeamLaunchSaveRequest } from "./team-launch-save-plan.js";

/** Only inside the manager's root transition, once the team has no live root. Re-read after stopping. */
export const saveStoppedTeamLaunches = async (
  request: TeamLaunchSaveRequest, directory: string, store: Pick<TeamRunExecutionTreeStore, "read" | "write">,
  catalog: Pick<TeamRunPackageCatalog, "awaitReady" | "isAdmitted">, validator: RunModelSelectionValidator,
): Promise<TeamModelConfigUpdateResult> => {
  const { teamRunId, selectionPatches, launchSource } = request;
  const tree = await store.read(directory, teamRunId);
  if (!tree) return teamModelConfigUpdateResult("NOT_FOUND", "Team run was not found.", null, false);
  await catalog.awaitReady();
  if (!catalog.isAdmitted(teamRunId)) return teamModelConfigUpdateResult("NOT_FOUND", "Team run is not an admitted current package.", tree, false);
  if (tree.archivedAt) return teamModelConfigUpdateResult("RUN_ARCHIVED", "Archived Team runs cannot be edited.", tree, false, true);
  const plan = await planTeamLaunchSave({ tree, configuredPatches: selectionPatches, validator });
  if (plan.kind === "refused") return teamModelConfigUpdateResult(plan.outcome, plan.message, tree, false, false, plan.fieldErrors);
  const next = applyTeamRunSelectionPatches(tree, plan.targets, launchSource);
  if (isDeepStrictEqual(next, tree)) return teamModelConfigUpdateResult("UNCHANGED", "Team model settings are already up to date.", tree, false);
  const write = await store.write(directory, next);
  const canonical = await store.read(directory, teamRunId).catch(() => null);
  if (write.outcome === "finalization_indeterminate" || (write.outcome === "committed" && !canonical)) {
    return teamModelConfigUpdateResult("PERSISTENCE_INDETERMINATE",
      "Update outcome is being verified. Refresh the Team configuration before saving again.", canonical ?? tree, false);
  }
  if (write.outcome !== "committed" || !canonical || !isDeepStrictEqual(canonical, next)) {
    return teamModelConfigUpdateResult("PERSISTENCE_FAILED", "Team model settings were not saved.", canonical ?? tree, false);
  }
  return teamModelConfigUpdateResult("UPDATED", "Team model settings updated. They will be used when this team resumes.", canonical, false);
};
