import {
  ProviderRelayKeyMissingError,
  ProviderRelayUnavailableError,
  type ProviderRelayAccess,
  type ProviderRelayAccessGrant,
  type ProviderRelayRunIdentity,
  type RelayedRuntimeKind,
} from "../../../credential-proxy/provider-relays/provider-relay-access.js";
import { relayedNodeSettings } from "../../../credential-proxy/provider-relays/provider-relay-settings.js";
import { AgentCreationError } from "../../errors.js";

/**
 * The run's access to its runtime's provider relay, or `null` when the runtime works on its own sign-in (`routeFor`
 * decides). A run that needs the relay never launches without it: no key in use, a relay node without a credential and
 * a relayed host without a credential proxy refuse the start with their reason. `access` `null`: this host runs no
 * credential proxy.
 */
export const prepareRunProviderRelay = async (
  access: ProviderRelayAccess | null,
  runtimeKind: RelayedRuntimeKind,
  run: ProviderRelayRunIdentity,
): Promise<ProviderRelayAccessGrant | null> => {
  if (!access) {
    if (!relayedNodeSettings()) return null;
    throw new AgentCreationError(
      "PROVIDER_RELAY_UNAVAILABLE: this node is relayed, but this host runs no AutoByteus credential proxy.");
  }
  const route = access.routeFor(runtimeKind);
  if (route.kind === "direct") return null;
  if (route.kind === "unavailable") throw new AgentCreationError(`RELAY_NOT_LISTED: ${route.reason}`);
  try {
    return await access.prepareForRun(run, route.relayId, runtimeKind);
  } catch (error) {
    if (error instanceof ProviderRelayKeyMissingError) throw new AgentCreationError(error.message, error.keyProblem);
    if (error instanceof ProviderRelayUnavailableError) throw new AgentCreationError(error.message);
    throw error;
  }
};
