import { AgentRunManager } from "../agent-execution/services/agent-run-manager.js";
import { busyStatusOf } from "../agent-execution/services/busy-runs.js";
import { RuntimeAccountRunStopper } from "../agent-execution/services/runtime-account-run-stopper.js";
import type { RuntimeAccounts } from "../runtime-management/runtime-accounts/runtime-accounts.js";

/** The process's stopper, told by `accounts` when a reading made runs outdated. Its stop is bound once the runs' owners exist. */
export function composeRuntimeAccountRunStopper(accounts: RuntimeAccounts) {
  const stopper = new RuntimeAccountRunStopper({
    liveRuns: () => {
      const manager = AgentRunManager.getInstance();
      return manager.listActiveRuns().flatMap((id) => manager.getActiveRun(id) ?? []);
    },
    busyStatusOf,
  });
  accounts.onOutdated((kind) => {
    void stopper.stopOutdatedRuns(kind).catch((error) => console.warn("RUNTIME_ACCOUNT_STOP_FAILED", { kind, reason: String(error) }));
  });
  return stopper;
}
