import { RuntimeAccountError } from "../runtime-accounts/runtime-account-types.js";
import type { AgentRuntimeKind } from "./agent-runtime-types.js";
import type { AgentRuntimeStatusServiceDependencies, RuntimeStatusRow } from "./agent-runtime-status-service.js";
import { OPERATION_TIMEOUT_MS, RuntimeProcessOperation } from "./runtime-process-operation.js";

/** Only one action may validate or change the same runtime's selection during a sign-out. */
export class RuntimeAccountActions {
  constructor(protected readonly dependencies: AgentRuntimeStatusServiceDependencies) {}

  protected async change<T>(row: RuntimeStatusRow, work: () => Promise<T>) {
    if (!row.readings.supportsAccounts) throw new RuntimeAccountError("ACCOUNT_NOT_FOUND");
    row.changingAccount = true;
    try { return await work(); }
    finally { row.changingAccount = false; }
  }

  protected async signOutAndRemove(row: RuntimeStatusRow, kind: AgentRuntimeKind, id: string) {
    const { accounts, endIdleRunsOn } = this.dependencies;
    accounts.assertRemovable(kind, id);
    accounts.assertHistoryShared(kind, id);
    if (!await endIdleRunsOn(kind, id)) throw new RuntimeAccountError("ACCOUNT_HAS_WORKING_AGENTS");
    const account = accounts.environmentOf(kind, id);
    try {
      const argv = row.strategy.signOutArgv!(row.strategy.resolveExecutable());
      const options = { timeoutMs: OPERATION_TIMEOUT_MS, env: account.build(process.env), discardOutput: true };
      const job = this.dependencies.createProcess?.(argv, options) ?? new RuntimeProcessOperation(argv, options);
      const result = await job.finished;
      if (result.exitCode !== 0) console.warn("RUNTIME_SIGN_OUT_FAILED", kind, id);
    } catch { console.warn("RUNTIME_SIGN_OUT_FAILED", kind, id); }
    accounts.remove(kind, id);
  }
}
