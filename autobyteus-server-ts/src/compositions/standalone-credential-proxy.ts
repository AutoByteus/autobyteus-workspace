import { createProviderOnlyProxy } from "../credential-proxy/credential-proxy-host.js";
import type { ProviderRelayAccess } from "../credential-proxy/provider-relays/provider-relay-access.js";
import { setProcessProviderRelayAccess } from "../credential-proxy/provider-relays/provider-relay-process-access.js";
import { relayedNodeSettings } from "../credential-proxy/provider-relays/provider-relay-settings.js";
import { RegistryRunPassRevocation, type RunPassRevocation } from "../credential-proxy/run-pass-revocation.js";
import { RunPassRegistry } from "../credential-proxy/run-pass-registry.js";
import { getSecretVaultRuntime } from "../secret-management/secret-vault-runtime.js";

export type StandaloneCredentialProxy = Readonly<{
  /** `null` on a relayed node: this host has no peers, so its runtimes are refused before they start. */
  providerRelayAccess: ProviderRelayAccess | null;
  runPasses: RunPassRevocation;
  listen(): Promise<void>;
  close(): Promise<void>;
}>;

/**
 * The standalone application host's credential proxy: its runs' model calls with the vault's keys, as in the studio.
 * It offers no integrations.
 */
export const composeStandaloneCredentialProxy = (): StandaloneCredentialProxy => {
  if (relayedNodeSettings()) {
    return Object.freeze({
      providerRelayAccess: null,
      runPasses: new RegistryRunPassRevocation(new RunPassRegistry(), getSecretVaultRuntime().runKeys),
      listen: async () => undefined,
      close: async () => undefined,
    });
  }
  const host = createProviderOnlyProxy();
  setProcessProviderRelayAccess(host.providerRelayAccess);
  return Object.freeze({
    providerRelayAccess: host.providerRelayAccess,
    runPasses: host.runPasses,
    listen: () => host.listen(),
    close: () => {
      setProcessProviderRelayAccess(null);
      return host.close();
    },
  });
};
