import type { ApplicationOwnedRun, ApplicationRunOf } from "../../runtime-management/domain/application-owned-run.js";
import type { ApplicationRunBindingStore } from "../stores/application-run-binding-store.js";
import type { ApplicationRunLookupStore } from "../stores/application-run-lookup-store.js";
import type { ApplicationOrchestrationHostService } from "./application-orchestration-host-service.js";

/**
 * `applicationRunOf` for the studio's run services (autobyteus-732, SR-007): a run the run lookup maps to an app's
 * open binding (TERMINATED and ORPHANED bindings answer null). The binding's own run is stopped as the host's `endRunBinding` (`terminateRunBinding` without the
 * availability check), which reads the observer's working state (record D) before it ends it; a member of an app's team
 * run is the team's to stop.
 */
export const createApplicationRunOf = (dependencies: Readonly<{
  lookupStore: Pick<ApplicationRunLookupStore, "getLookupByRunId">;
  bindingStore: Pick<ApplicationRunBindingStore, "getBinding">;
  host: Pick<ApplicationOrchestrationHostService, "endRunBinding">;
}>): ApplicationRunOf => async (runId) => {
  const lookup = dependencies.lookupStore.getLookupByRunId(runId.trim());
  if (!lookup) return null;
  const binding = await dependencies.bindingStore.getBinding(lookup.applicationId, lookup.bindingId);
  // The lookup keeps an ended binding's runs (SR-008); an ended run has nothing to stop, as for any ended run.
  if (!binding || binding.status === "TERMINATED" || binding.status === "ORPHANED") return null;
  const bindingRunId = binding.runtime.subject === "AGENT_RUN" ? binding.runtime.agentRunId : binding.runtime.teamRunId;
  if (bindingRunId !== runId.trim()) return Object.freeze({ kind: "member_run" }) satisfies ApplicationOwnedRun;
  return Object.freeze({
    kind: "binding_run",
    terminate: async () =>
      (await dependencies.host.endRunBinding(lookup.applicationId, lookup.bindingId, "user_stopped"))?.status === "TERMINATED",
  }) satisfies ApplicationOwnedRun;
};
