import { AgentRunManager } from "../agent-execution/services/agent-run-manager.js";
import { backgroundWorkOf, busyStatusOf } from "../agent-execution/services/busy-runs.js";
import { RuntimeAccountRunMover } from "../agent-execution/services/runtime-account-run-mover.js";
import { getRuntimeAccounts } from "../runtime-management/runtime-accounts/runtime-accounts.js";

export function composeRuntimeAccountMover() {
  return new RuntimeAccountRunMover(getRuntimeAccounts(), backgroundWorkOf, () => {
    const manager = AgentRunManager.getInstance();
    return manager.listActiveRuns().flatMap(id => manager.getActiveRun(id) ?? []);
  }, busyStatusOf);
}
