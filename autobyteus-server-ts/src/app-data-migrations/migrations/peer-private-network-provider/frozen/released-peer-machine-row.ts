// Historical, migration-only (autobyteus-737). A row of `<data>/remote-collaboration/peers.json` as released from
// autobyteus-661 (node keys) through v1.5.15: `nodeId`, `name`, `publicKey`, `address`, `machine`, `account`,
// `relation`, `sandbox` (when set), `addedAt`; or the shorter row `20261201_peers_to_node_keys` wrote (no `publicKey`,
// `machine`, `account`, `relation`). Owned by `20261206_peer_private_network_provider`; current runtime must not import it.

/**
 * Whether a released row was paired over the private network and names no provider: `machine` a non-empty string, and
 * no `provider` (absent or `null`). Such a row was made through the only released provider, the Tailscale extension.
 * Every other row (by plain address, `machine` absent or `null`; or one that already names its provider) is not one.
 */
export const isReleasedMachineRowWithoutProvider = (value: unknown): value is Record<string, unknown> => {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const row = value as Record<string, unknown>;
  return typeof row.machine === "string" && row.machine.length > 0 && (row.provider === undefined || row.provider === null);
};
