import type { RuntimeAccounts } from "../runtime-accounts/runtime-accounts.js";
import type { AgentRuntimeStrategy, RuntimeClientHold } from "./agent-runtime-strategy.js";
import type { AgentRuntimeSignInReader } from "./agent-runtime-sign-in-reader.js";
import type { AgentRuntimeAccountEntry, AgentRuntimeAccountState } from "./agent-runtime-types.js";
import { createReadDeadline } from "../read-deadline.js";
import { storesAccountsHere, usesLocalAccounts } from "./runtime-read-account.js";

type Reading = Pick<AgentRuntimeAccountEntry, "state" | "usage">;
const noUsage = { state: "not_reported", limits: [] } as const;
const unknownUsage = { state: "unknown", limits: [] } as const;

/** Live vendor readings belong to a row, not to the stored list. */
export class RuntimeAccountReadings {
  private readings = new Map<string, Reading>();
  private fallback: AgentRuntimeAccountState = "notApplicable";
  constructor(private readonly accounts: RuntimeAccounts, private readonly reader: Pick<AgentRuntimeSignInReader, "read">,
    private readonly strategy: AgentRuntimeStrategy, private readonly home: string) {}

  get local() { return usesLocalAccounts(this.strategy.runtimeKind); }
  get supportsAccounts() { return this.local && this.accounts.supports(this.strategy.runtimeKind); }

  reset(state: AgentRuntimeAccountState) {
    this.readings.clear();
    this.fallback = state;
  }

  list(): AgentRuntimeAccountEntry[] {
    const kind = this.strategy.runtimeKind;
    const local = this.local;
    const stored = storesAccountsHere(kind);
    let entries;
    try { entries = stored ? this.accounts.list(kind) : [{ id: "default", label: null, active: true }]; }
    catch {
      // No invented Default: an unreadable selection leaves only this row's account data unknown.
      this.reset("unknown");
      return [];
    }
    return entries.map(item => ({
      ...item, signInCommand: local ? this.accounts.signInCommandOf(kind, item.id) : null,
      ...(stored && !local ? { state: "notApplicable" as const, usage: noUsage }
        : this.readings.get(item.id) ?? { state: this.fallback, usage: noUsage }),
    }));
  }

  async confirmed(id: string) {
    const { state } = await this.signIn(id);
    if (state === "signedIn") return true;
    this.readings.set(id, { state: state === "notRequired" ? "notApplicable" : state, usage: noUsage });
    return false;
  }

  private async signIn(id: string) {
    const kind = this.strategy.runtimeKind;
    return this.reader.read(kind, { cwd: this.home, account: this.accounts.environmentOf(kind, id) });
  }

  async check(id: string, current: () => boolean) {
    if (!this.local && storesAccountsHere(this.strategy.runtimeKind)) return "notApplicable";
    const pending: Reading = { ...this.readings.get(id) ?? { state: "checking", usage: noUsage } };
    this.readings.set(id, pending);
    const kind = this.strategy.runtimeKind;
    let hold: RuntimeClientHold | null | undefined;
    let reading: Reading = { state: "unknown", usage: unknownUsage };
    try {
      const account = this.accounts.environmentOf(kind, id);
      if (this.local) hold = this.strategy.holdClient?.(this.home, account);
      const result = await this.reader.read(kind, { cwd: this.home, account });
      const state = result.state === "notRequired" ? "notApplicable" : result.state;
      reading = { state, usage: noUsage };
      if (state === "signedIn" && this.local) {
        reading = { state, usage: unknownUsage };
        const usage = await this.strategy.readUsageLimits(this.strategy.resolveExecutable(), this.home,
          { deadline: createReadDeadline(20_000), account });
        reading = { state, usage: usage.state === "read" ? usage : noUsage };
      }
    } catch { /* No command text or output in the status. */ }
    finally { await hold?.release().catch(() => undefined); }
    if (current() && this.readings.get(id) === pending) this.readings.set(id, reading);
    return reading.state;
  }
}
