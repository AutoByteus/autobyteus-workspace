import os from "node:os";
import { RuntimeAccountError, type RuntimeAccountEnvironment } from "../runtime-accounts/runtime-account-types.js";
import type { AgentRuntimeKind, AgentRuntimeOperation, SignInOutcome } from "./agent-runtime-types.js";
import type { AgentRuntimeStatusServiceDependencies, RuntimeStatusRow } from "./runtime-status-row.js";
import { OPERATION_TIMEOUT_MS, RuntimeProcessOperation } from "./runtime-process-operation.js";
import { RuntimeSignInTerminal, type SignInTerminal } from "./runtime-sign-in-terminal.js";

/** One sign-in per runtime. Its terminal outlives the window and is independent of the installer. */
export class RuntimeAccountActions {
  protected closed = false;
  constructor(protected readonly dependencies: AgentRuntimeStatusServiceDependencies) {}

  protected async change<T>(row: RuntimeStatusRow, work: () => Promise<T>) {
    const mode = row.readings.mode;
    if (mode !== "SEVERAL") throw new RuntimeAccountError(mode === "UNREADABLE" ||
      (mode === "OWN_ONLY" && this.dependencies.accounts.supports(row.strategy.runtimeKind)) ? "ACCOUNTS_UNREADABLE" : "ACCOUNT_NOT_FOUND");
    if (row.operation?.kind === "signIn" && row.operation.state === "finished") row.operation = null;
    row.changingAccount = true;
    try { return await work(); }
    finally { row.changingAccount = false; }
  }

  protected async signOutAndRemove(row: RuntimeStatusRow, kind: AgentRuntimeKind, id: string) {
    const { accounts, restartOutdatedRuns } = this.dependencies;
    accounts.assertRemovable(kind, id);
    if ((await restartOutdatedRuns(kind)).notStopped > 0) throw new RuntimeAccountError("ACCOUNT_AGENTS_NOT_STOPPED");
    await this.signOut(row, accounts.environmentOf(kind, id));
    accounts.remove(kind, id);
  }

  protected async discard(row: RuntimeStatusRow, add: RuntimeAccountEnvironment) {
    await this.signOut(row, add);
    this.dependencies.accounts.discardAdd(add);
  }

  private async signOut(row: RuntimeStatusRow, account: RuntimeAccountEnvironment) {
    try {
      const argv = row.strategy.signOutArgv!(row.strategy.resolveExecutable());
      const options = { timeoutMs: OPERATION_TIMEOUT_MS, env: account.build(process.env), discardOutput: true };
      const job = this.dependencies.createProcess?.(argv, options) ?? new RuntimeProcessOperation(argv, options);
      const result = await job.finished;
      if (result.exitCode === 0) return;
    } catch { /* No output, paths or exceptions in the log. */ }
    console.warn("RUNTIME_SIGN_OUT_FAILED", account.runtimeKind, account.accountId);
  }

  protected beginLogin(row: RuntimeStatusRow, id: string | null) {
    const { strategy } = row;
    const { accounts, homeDirectory, createTerminal } = this.dependencies;
    const kind = strategy.runtimeKind;
    const argv = strategy.signInArgv!(strategy.resolveExecutable());
    const account = id === null ? accounts.beginAdd(kind) : accounts.launchFor(kind, id);
    const cwd = homeDirectory ?? os.homedir();
    let terminal: SignInTerminal;
    try {
      const env = account.build(process.env);
      terminal = createTerminal?.(argv, cwd, env) ?? new RuntimeSignInTerminal(argv, cwd, env);
    } catch {
      if (id === null) accounts.discardAdd(account);
      throw new Error("Could not start sign-in.");
    }
    row.terminal = terminal;
    row.operation = { kind: "signIn", accountId: id, state: "running" };
    row.login = this.complete(row, terminal, account, id).then(operation => {
      row.operation = row.closing || this.closed ? null : operation;
      if (row.operation?.state !== "didNotFinish") row.terminal = null;
      row.closing = false;
      row.login = null;
    });
  }

  private async complete(row: RuntimeStatusRow, terminal: SignInTerminal, account: RuntimeAccountEnvironment,
    id: string | null): Promise<AgentRuntimeOperation | null> {
    const { accounts } = this.dependencies;
    const { runtimeKind: kind } = account;
    const incomplete = { kind: "signIn", accountId: id, state: "didNotFinish" } as const;
    const done = (outcome: SignInOutcome, outcomeAccountId = id) =>
      ({ kind: "signIn", accountId: id, state: "finished", outcome, outcomeAccountId } as const);
    const { reason, gone } = await terminal.finished;
    if (!gone) {
      console.warn("RUNTIME_LOGIN_STILL_RUNNING", kind);
      return incomplete;
    }
    if (this.closed) return null;
    if (id !== null) {
      accounts.signInEnded(kind, id);
      try {
        const reading = await row.readings.check(id, () => !this.closed);
        if (reading.state === "unknown") return done("notConfirmed");
        if (reading.state !== "signedIn") return incomplete;
        return done(reading.duplicate ? "listedTwice" : reading.changed ? "signedInAsOther" : "signedIn");
      } catch { return done("notConfirmed"); }
      finally { await this.dependencies.restartOutdatedRuns(kind); } // However it ended, the runs from before it are outdated.
    }
    let outcome: AgentRuntimeOperation = incomplete;
    try {
      if (!row.closing && reason === "exited") {
        const result = await row.readings.read(account);
        if (this.closed) return null;
        if (!row.closing && result.state === "signedIn") {
          const { duplicate } = accounts.finishAdd(account, result.identity);
          if (!duplicate) {
            row.readings.remember(account.accountId, "signedIn");
            return done("added", account.accountId);
          }
          const existing = row.readings.list().find(a => a.id === duplicate);
          outcome = done(existing?.state === "signedOut" ? "alreadyListedSignedOut" : "alreadyListed", duplicate);
        } else if (result.state === "unknown") outcome = done("notConfirmed");
      }
    } catch { outcome = done("notConfirmed"); }
    try { await this.discard(row, account); }
    catch { console.warn("RUNTIME_ADD_DISCARD_FAILED", kind); }
    return outcome;
  }
}
