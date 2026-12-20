import {
  ProviderRelayUnavailableError,
  type ProviderRelayAccess,
  type ProviderRelayAccessGrant,
  type RelayedRuntimeKind,
} from "./provider-relay-access.js";
import { relayedNodeSettings } from "./provider-relay-settings.js";
import { hasRuntimeAuthChoice, runtimeAuthChoice } from "./runtime-auth-setting.js";

let processAccess: ProviderRelayAccess | null = null;

/**
 * The process's provider relays, set only by the composition that owns the credential proxy host (the studio), when it
 * creates the host and before it listens; `null` when it closes it. Process singletons without injected dependencies
 * (the model catalog, runtime availability, the Claude client, the Codex app-servers, Grok discovery) read it;
 * everything else gets the access injected.
 */
export const setProcessProviderRelayAccess = (access: ProviderRelayAccess | null): void => {
  processAccess = access;
};

/** The process's provider relays, or `null` when this process runs no credential proxy. */
export const getProcessProviderRelayAccess = (): ProviderRelayAccess | null => processAccess;

/**
 * For a process singleton's launch: the node pass for the relay its runtime uses, on a relayed node (C1, read-only
 * configuration) and where the runtime's setting is "API key" (C9); `null` where the runtime uses its own sign-in.
 * Without the process's relays, or when the relay node offers no credential for this runtime, it refuses loudly: it
 * never launches with another credential than the chosen one.
 */
export const processNodeRelayAccess = (relayId: string, runtimeKind: RelayedRuntimeKind): ProviderRelayAccessGrant | null => {
  const relayed = relayedNodeSettings() !== null;
  if (!relayed && hasRuntimeAuthChoice(runtimeKind) && runtimeAuthChoice(runtimeKind) === "sign-in") return null;
  if (!processAccess) {
    throw new ProviderRelayUnavailableError("PROVIDER_RELAY_UNAVAILABLE", relayed
      ? "This node is relayed, but this process runs no AutoByteus credential proxy."
      : "This runtime is set to an API key, but this process runs no AutoByteus credential proxy.");
  }
  return processAccess.prepareForNode(relayId, runtimeKind);
};
