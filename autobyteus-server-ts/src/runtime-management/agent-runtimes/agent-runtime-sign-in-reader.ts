import type { RuntimeIdentity } from "../runtime-accounts/runtime-account-identity.js";
import { type RuntimeAccountEnvironment } from "../runtime-accounts/runtime-accounts.js";
import type { ReadDeadline } from "../read-deadline.js";
import type { AgentRuntimeStrategy } from "./agent-runtime-strategy.js";
import type { AgentRuntimeKind } from "./agent-runtime-types.js";
import type { ProviderRelayAccess, RuntimeKey } from "../../credential-proxy/provider-relays/provider-relay-access.js";
import { relayedNodeSettings } from "../../credential-proxy/provider-relays/provider-relay-settings.js";

/**
 * A runtime's sign-in report. `detail` stays on the server: application launch readiness uses it
 * in its reason text; it never reaches GraphQL or logs (REQ-008).
 */
export type SignInReading =
  | Readonly<{ state: "signedIn"; identity?: RuntimeIdentity }>
  | Readonly<{ state: "signedOut"; detail: string }>
  /** Codex with no account and an OpenAI sign-in that is not required (custom provider, DEC-008). */
  | Readonly<{ state: "notRequired" }>
  /** The report could not be obtained (command or protocol failure). */
  | Readonly<{ state: "unknown"; detail: string }>;

/**
 * The one owner of "is this runtime signed in", for the Agent Runtimes page and application launch readiness alike:
 * the provider relays answer for a runtime that calls through them (an API key, a relayed node), else the runtime
 * itself. Stateless.
 */
export class AgentRuntimeSignInReader {
  private readonly strategies: ReadonlyMap<AgentRuntimeKind, AgentRuntimeStrategy>;

  /** `providerRelays`: the process's provider relays (read on use: the composition sets them before it serves). */
  constructor(
    strategies: readonly AgentRuntimeStrategy[],
    private readonly providerRelays: () => Pick<ProviderRelayAccess, "routeFor" | "statusOf" | "keyOf"> | null,
  ) {
    this.strategies = new Map(strategies.map((strategy) => [strategy.runtimeKind, strategy]));
  }

  /**
   * `cwd`: the folder the runtime reads its project config from (Codex): a workspace, or the home folder.
   * `deadline`: the end time of the read step (the available-agent-runtimes read); without it, the usual time-outs.
   */
  async read(runtimeKind: AgentRuntimeKind, input: Readonly<{ cwd: string; account: RuntimeAccountEnvironment; deadline?: ReadDeadline }>): Promise<SignInReading> {
    const strategy = this.strategies.get(runtimeKind);
    if (!strategy) throw new Error(`No agent runtime strategy for '${runtimeKind}'.`);
    const access = this.providerRelays();
    if (!access && relayedNodeSettings()) {
      return { state: "signedOut", detail: "This node is relayed, but this process runs no AutoByteus credential proxy." };
    }
    return await access?.statusOf(runtimeKind)
      ?? await strategy.readSignIn(strategy.resolveExecutable(), input.cwd, { deadline: input.deadline, account: input.account });
  }

  /** The node's key for this runtime, if it uses one. */
  async readKey(runtimeKind: AgentRuntimeKind): Promise<RuntimeKey | null> {
    return await this.providerRelays()?.keyOf(runtimeKind) ?? null;
  }

  /** Whether the runtime works on an API key, which has no usage limits of an account to read. */
  usesApiKey(runtimeKind: AgentRuntimeKind): boolean {
    const route = this.providerRelays()?.routeFor(runtimeKind);
    return route?.kind === "relay" && route.relayCredentialKind === "apiKey";
  }
}
