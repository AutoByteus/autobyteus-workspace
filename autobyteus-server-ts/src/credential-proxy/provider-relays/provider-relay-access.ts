import { SecretVaultError } from "autobyteus-ts/secrets/vault/secret-vault-types.js";
import type { KeyProblem } from "autobyteus-ts/secrets/key-problem.js";
import { keyProblemText } from "autobyteus-ts/secrets/key-problem.js";
import type { RunKeys } from "../../secret-management/run-keys.js";
import type { SecretManagementService } from "../../secret-management/services/secret-management-service.js";
import type { RunPassRegistry } from "../run-pass-registry.js";
import type { ProviderCallListener, ProviderCallObservation } from "./provider-call-observation.js";
import {
  isLoginTokenRuntimeKind,
  type LoginTokenRuntimeKind,
  type RelayCredentialKind,
  type RelayedNodeSettings,
} from "./provider-relay-settings.js";
import {
  providerRelayBaseUrl,
  providerRelayKeyErrorText,
  type ProviderRelay,
  type ProviderRelays,
} from "./provider-relays.js";
import { hasRuntimeAuthChoice, runtimeAuthChoice, RUNTIME_AUTH_SETTINGS, type RuntimeAuthChoice } from "./runtime-auth-setting.js";

export type ProviderRelayRunIdentity = Readonly<{ runId: string; agentDefinitionId: string }>;

/** The external runtimes; each can call its provider through a relay. */
export type RelayedRuntimeKind = LoginTokenRuntimeKind | "antigravity_cli" | "deepseek_harness";

/** The relay each external runtime calls its provider through. */
const RUNTIME_RELAY: Readonly<Record<RelayedRuntimeKind, string>> = Object.freeze({
  claude_agent_sdk: "anthropic",
  codex_app_server: "openai",
  grok_build: "xai",
  antigravity_cli: "gemini",
  deepseek_harness: "deepseek",
});

/** The relay each native (AutoByteus) provider calls through on a relayed node; other providers are local. */
const NATIVE_PROVIDER_RELAY: Readonly<Record<string, string>> = Object.freeze({
  ANTHROPIC: "anthropic", OPENAI: "openai", GROK: "xai", DEEPSEEK: "deepseek", GEMINI: "gemini",
  KIMI: "kimi", GLM: "glm", QWEN: "qwen", MISTRAL: "mistral", MINIMAX: "minimax",
});

/**
 * How one runtime (or native provider) reaches its model provider on this node: `direct` (its own sign-in), through a relay with the relay credential kind its calls declare, or not at all (a relayed node
 * whose relay node offers no credential for it).
 */
export type ProviderRelayRoute =
  | Readonly<{ kind: "direct" }>
  | Readonly<{ kind: "relay"; relayId: string; relayCredentialKind: RelayCredentialKind }>
  | Readonly<{ kind: "unavailable"; reason: string }>;

/** A run's (or the node's) access to a relay: the relay's base URL, the pass for the runtime's credential header, the kind. */
export type ProviderRelayAccessGrant = Readonly<{ baseUrl: string; pass: string; relayCredentialKind: RelayCredentialKind }>;

/** `keyId`: this node's key the run works with; `null` on a relayed node, which does not know its relay node's key. */
export type ProviderRelayRunAccess = ProviderRelayAccessGrant & Readonly<{ keyId: string | null }>;

/** The sign-in state of a runtime that calls through a relay: the key or C1 decides, not the runtime's own login. */
export type RelayedRuntimeStatus = Readonly<{ state: "signedIn" }> | Readonly<{ state: "signedOut" | "unknown"; detail: string }>;

/** C9 for the Agent Runtimes page: the owner's choice and the provider's key in use, or why there is none. */
export type RuntimeAuth = Readonly<{
  setting: string;
  choice: RuntimeAuthChoice;
  providerName: string;
  keyLabel: string | null;
  keyProblem: KeyProblem | null;
}>;

/** This node has no key for the relay: the run cannot start (C11's text says why and what to do). */
export class ProviderRelayKeyMissingError extends Error {
  readonly code = "RELAY_KEY_NOT_SET";
  readonly keyProblem?: KeyProblem;

  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = "ProviderRelayKeyMissingError";
    if (options?.cause instanceof SecretVaultError) this.keyProblem = options.cause.keyProblem;
  }
}

/** A relayed launch that cannot use its relay: the relay node offers no credential for it, or this host has no relay. */
export class ProviderRelayUnavailableError extends Error {
  constructor(readonly code: "RELAY_NOT_LISTED" | "PROVIDER_RELAY_UNAVAILABLE", message: string) {
    super(`${code}: ${message}`);
    this.name = "ProviderRelayUnavailableError";
  }
}

/**
 * The credential proxy's provider relays as runtime backends, status and discovery use them, and the only owner of
 * where a runtime's model calls go: the relay node (C1), this node's key (C9) or the runtime's own sign-in; which
 * relay and relay credential kind each runtime uses, the run and node passes, and the relay's reports about a run's
 * calls. A pass ends through `RunPassRevocation`.
 */
export interface ProviderRelayAccess {
  /** Whether this node sends model calls through a relay node (C1 set). */
  isRelayed(): boolean;
  /** An external runtime's route: by C1 on a relayed node, else by the owner's choice (DeepSeek Harness: always a key). */
  routeFor(runtimeKind: RelayedRuntimeKind): ProviderRelayRoute;
  /** A native provider's route (`provider`: autobyteus-ts `LLMProvider`); always `apiKey` through a relay. */
  routeForNativeProvider(provider: string): ProviderRelayRoute;
  /** The sign-in state of a runtime that calls through a relay; `null` when it uses its own sign-in. */
  statusOf(runtimeKind: RelayedRuntimeKind): Promise<RelayedRuntimeStatus | null>;
  /** The owner's choice for this runtime (C9); `null` where there is nothing to choose. */
  authOf(runtimeKind: RelayedRuntimeKind): Promise<RuntimeAuth | null>;
  /**
   * Grants the relay on the run's pass for its kind. Unrelayed: takes the run's key (`RunKeys`), refused with
   * `ProviderRelayKeyMissingError` when there is none. Relayed: refused with `ProviderRelayUnavailableError` when C1 offers no credential for it.
   * `runtimeKind` `autobyteus` is the native runtime (always `apiKey`).
   */
  prepareForRun(run: ProviderRelayRunIdentity, relayId: string, runtimeKind: RelayedRuntimeKind | "autobyteus"): Promise<ProviderRelayRunAccess>;
  /** The node pass for a relay, for model discovery and shared processes outside a run; needs no key to be issued. */
  prepareForNode(relayId: string, runtimeKind: RelayedRuntimeKind): ProviderRelayAccessGrant;
  /** The relay's base URL (throws while the proxy is not listening yet). */
  relayBaseUrl(relayId: string): string;
  /**
   * Delivers the run's provider call observations to this listener until the returned function is called; that
   * function removes exactly this registration and nothing registered later.
   */
  observe(runId: string, listener: ProviderCallListener): () => void;
}

/** Per-run, per-registration listeners of provider call observations. */
export class ProviderCallObservers {
  private readonly byRunId = new Map<string, Set<{ listener: ProviderCallListener }>>();

  add(runId: string, listener: ProviderCallListener): () => void {
    const registration = { listener };
    const registrations = this.byRunId.get(runId) ?? new Set();
    registrations.add(registration);
    this.byRunId.set(runId, registrations);
    return () => {
      const current = this.byRunId.get(runId);
      if (!current?.delete(registration)) return;
      if (current.size === 0) this.byRunId.delete(runId);
    };
  }

  notify(runId: string, observation: ProviderCallObservation): void {
    for (const { listener } of [...(this.byRunId.get(runId) ?? [])]) {
      try { listener(observation); } catch { /* A listener never breaks the forwarded call. */ }
    }
  }
}

export class DefaultProviderRelayAccess implements ProviderRelayAccess {
  constructor(private readonly deps: Readonly<{
    /** C1 of this node (`null`: not relayed), read once at start. */
    relayed: RelayedNodeSettings | null;
    relays: ProviderRelays;
    passes: Pick<RunPassRegistry, "grantProviderRelay" | "grantNodeProviderRelay">;
    observers: ProviderCallObservers;
    management: () => Pick<SecretManagementService, "describeKey">;
    runKeys: Pick<RunKeys, "keyFor">;
    proxyBaseUrl: () => string;
    /** Reads C9 of a runtime; the server settings by default. */
    authChoice?: typeof runtimeAuthChoice;
  }>) {}

  isRelayed(): boolean {
    return this.deps.relayed !== null;
  }

  routeFor(runtimeKind: RelayedRuntimeKind): ProviderRelayRoute {
    const relayId = RUNTIME_RELAY[runtimeKind];
    const relayed = this.deps.relayed;
    if (!relayed) {
      const signsIn = hasRuntimeAuthChoice(runtimeKind) && this.authChoice(runtimeKind) === "sign-in";
      return signsIn ? { kind: "direct" } : { kind: "relay", relayId, relayCredentialKind: "apiKey" };
    }
    // The C1 rule (AR-003): listed for a login token → loginToken; else apiKey when the relay is listed.
    if (isLoginTokenRuntimeKind(runtimeKind) && relayed.loginTokenRuntimes.has(runtimeKind)) {
      return { kind: "relay", relayId, relayCredentialKind: "loginToken" };
    }
    if (relayed.relays.has(relayId)) return { kind: "relay", relayId, relayCredentialKind: "apiKey" };
    return { kind: "unavailable", reason: this.notListedText(relayId) };
  }

  routeForNativeProvider(provider: string): ProviderRelayRoute {
    const relayed = this.deps.relayed;
    if (!relayed) return { kind: "direct" };
    const relayId = NATIVE_PROVIDER_RELAY[provider.toUpperCase()];
    if (!relayId) return { kind: "direct" };
    return relayed.relays.has(relayId)
      ? { kind: "relay", relayId, relayCredentialKind: "apiKey" }
      : { kind: "unavailable", reason: this.notListedText(relayId) };
  }

  async statusOf(runtimeKind: RelayedRuntimeKind): Promise<RelayedRuntimeStatus | null> {
    const route = this.routeFor(runtimeKind);
    if (route.kind === "direct") return null;
    if (route.kind === "unavailable") return { state: "signedOut", detail: route.reason };
    if (this.deps.relayed) return { state: "signedIn" };
    const relay = this.requireRelay(route.relayId);
    try {
      const key = await this.deps.management().describeKey(relay.routes.apiKey.source.consumer);
      return "problem" in key ? { state: "signedOut", detail: keyProblemText(key.problem) } : { state: "signedIn" };
    } catch (error) {
      return { state: "unknown", detail: providerRelayKeyErrorText(relay, error) };
    }
  }

  async authOf(runtimeKind: RelayedRuntimeKind): Promise<RuntimeAuth | null> {
    if (this.deps.relayed || !hasRuntimeAuthChoice(runtimeKind)) return null;
    const relay = this.requireRelay(RUNTIME_RELAY[runtimeKind]);
    // A vault that gives no answer is shown by the Key Vault page itself; here there is then no key to name.
    const key = await this.deps.management().describeKey(relay.routes.apiKey.source.consumer).catch(() => null);
    return Object.freeze({
      setting: RUNTIME_AUTH_SETTINGS[runtimeKind],
      choice: this.authChoice(runtimeKind),
      providerName: relay.providerName,
      keyLabel: key && "label" in key ? key.label : null,
      keyProblem: key && "problem" in key ? key.problem : null,
    });
  }

  async prepareForRun(
    run: ProviderRelayRunIdentity,
    relayId: string,
    runtimeKind: RelayedRuntimeKind | "autobyteus",
  ): Promise<ProviderRelayRunAccess> {
    const relay = this.requireRelay(relayId);
    const baseUrl = this.relayBaseUrl(relayId);
    const kind = this.kindFor(relayId, runtimeKind);
    const keyId = this.deps.relayed ? null : await this.runKeyId(run, relay);
    return Object.freeze({ baseUrl, pass: this.deps.passes.grantProviderRelay(run, relay.id, kind), relayCredentialKind: kind, keyId });
  }

  prepareForNode(relayId: string, runtimeKind: RelayedRuntimeKind): ProviderRelayAccessGrant {
    this.requireRelay(relayId);
    const kind = this.kindFor(relayId, runtimeKind);
    return Object.freeze({
      baseUrl: this.relayBaseUrl(relayId),
      pass: this.deps.passes.grantNodeProviderRelay(relayId, kind),
      relayCredentialKind: kind,
    });
  }

  relayBaseUrl(relayId: string): string {
    return providerRelayBaseUrl(this.deps.proxyBaseUrl(), relayId);
  }

  observe(runId: string, listener: ProviderCallListener): () => void {
    return this.deps.observers.add(runId, listener);
  }

  /** The key the run works with, taken now: its runtime is bound to it. */
  private async runKeyId(run: ProviderRelayRunIdentity, relay: ProviderRelay): Promise<string> {
    try {
      return (await this.deps.runKeys.keyFor(run.runId, relay.routes.apiKey.source.consumer)).keyId;
    } catch (error) {
      throw new ProviderRelayKeyMissingError(providerRelayKeyErrorText(relay, error), { cause: error });
    }
  }

  private authChoice(runtimeKind: Parameters<typeof runtimeAuthChoice>[0]): RuntimeAuthChoice {
    return (this.deps.authChoice ?? runtimeAuthChoice)(runtimeKind);
  }

  private requireRelay(relayId: string): ProviderRelay {
    const relay = this.deps.relays.get(relayId);
    if (!relay) throw new Error(`PROVIDER_RELAY_UNKNOWN: ${relayId}`);
    return relay;
  }

  /** The kind a launch declares for this relay; refused when the runtime's calls do not go through it. */
  private kindFor(relayId: string, runtimeKind: RelayedRuntimeKind | "autobyteus"): RelayCredentialKind {
    const route = runtimeKind === "autobyteus"
      ? (this.deps.relayed?.relays.has(relayId) ? { kind: "relay" as const, relayId, relayCredentialKind: "apiKey" as const }
        : { kind: "unavailable" as const, reason: this.notListedText(relayId) })
      : this.routeFor(runtimeKind);
    if (route.kind === "relay" && route.relayId === relayId) return route.relayCredentialKind;
    throw new ProviderRelayUnavailableError("RELAY_NOT_LISTED",
      route.kind === "unavailable" ? route.reason : this.notListedText(relayId));
  }

  private notListedText(relayId: string): string {
    const name = this.deps.relays.get(relayId)?.providerName ?? relayId;
    return `The relay node offers no ${name} credential to this node (${relayId} is not in AUTOBYTEUS_PROVIDER_RELAYS).`;
  }
}
