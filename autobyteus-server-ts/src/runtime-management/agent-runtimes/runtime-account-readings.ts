import type { RuntimeAccountEnvironment, RuntimeAccounts } from "../runtime-accounts/runtime-accounts.js";
import type { AgentRuntimeStrategy } from "./agent-runtime-strategy.js";
import type { AgentRuntimeSignInReader, SignInReading } from "./agent-runtime-sign-in-reader.js";
import type { AgentRuntimeAccountEntry, AgentRuntimeAccountState } from "./agent-runtime-types.js";
import { usesLocalAccounts } from "./runtime-read-account.js";

/** Only sign-in state lives on a row. Its last identity is owned by RuntimeAccounts. */
export class RuntimeAccountReadings {
  private states = new Map<string, AgentRuntimeAccountState>();
  private latest = new Map<string, symbol>();
  constructor(private readonly accounts: RuntimeAccounts, private readonly reader: Pick<AgentRuntimeSignInReader, "read">,
    private readonly strategy: AgentRuntimeStrategy, private readonly home: string) {}

  get local() { return usesLocalAccounts(this.strategy.runtimeKind); }
  get mode() { return this.local ? this.accounts.accountsMode(this.strategy.runtimeKind) : "STATE_ONLY"; }

  reset() {
    this.states.clear();
    this.latest.clear();
  }

  /** Only a completed reading can say that an installed runtime needs no sign-in. */
  list(installed = true): AgentRuntimeAccountEntry[] {
    try {
      const entries = this.local ? this.accounts.list(this.strategy.runtimeKind) :
        [{ id: "default", active: true, email: null, organization: null }];
      return entries.map(({ id, email, organization, active }) => ({
        id, own: id === "default", active, email, organization, state: this.states.get(id) ?? (installed ? "checking" : "notApplicable"),
      }));
    } catch { return []; }
  }

  identities() {
    if (!this.local) return [];
    try {
      return this.accounts.list(this.strategy.runtimeKind).map(({ id, ...identity }) =>
        ({ ...identity, signedOut: this.states.get(id) === "signedOut" }));
    } catch { return []; }
  }

  remember(id: string, state: AgentRuntimeAccountState) {
    this.latest.delete(id);
    this.states.set(id, state);
  }

  async read(account: RuntimeAccountEnvironment): Promise<SignInReading> {
    try { return await this.reader.read(this.strategy.runtimeKind, { cwd: this.home, account }); }
    catch { return { state: "unknown", detail: "Could not check the sign-in." }; }
  }

  async check(id: string, current: () => boolean) {
    const request = Symbol();
    this.latest.set(id, request);
    const kind = this.strategy.runtimeKind;
    const account = this.local ? this.accounts.environmentOf(kind, id) : this.accounts.unscopedEnvironment(kind);
    const reading = await this.read(account);
    const stale = { state: "unknown" as const, duplicate: undefined, changed: false };
    if (!current() || this.latest.get(id) !== request) return stale;
    const state = reading.state === "notRequired" ? "notApplicable" : reading.state;
    let result;
    if (this.local && reading.state === "signedIn") {
      result = this.accounts.recordIdentity(account, reading.identity);
      if (result.ignored) return stale;
    } else if (this.local && !this.accounts.isLatest(account, kind)) return stale;
    this.remember(id, state);
    return { state, duplicate: result?.duplicate, changed: !!result?.changed };
  }
}
