import {
  ProviderRelayUnavailableError,
  type ProviderRelayAccess,
  type ProviderRelayAccessGrant,
  type RelayedRuntimeKind,
} from "./provider-relay-access.js";
import { relayedNodeSettings } from "./provider-relay-settings.js";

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

/** Shared processes and discovery need a node pass only on a relayed node. */
export const processNodeRelayAccess = (relayId: string, runtimeKind: RelayedRuntimeKind): ProviderRelayAccessGrant | null => {
  if (!relayedNodeSettings()) return null;
  if (!processAccess) {
    throw new ProviderRelayUnavailableError("PROVIDER_RELAY_UNAVAILABLE",
      "This node is relayed, but this process runs no AutoByteus credential proxy.");
  }
  return processAccess.prepareForNode(relayId, runtimeKind);
};
