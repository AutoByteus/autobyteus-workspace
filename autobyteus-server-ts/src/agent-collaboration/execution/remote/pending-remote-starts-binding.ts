import type { PendingRemoteStarts } from "./pending-remote-starts.js";

let configured: PendingRemoteStarts | null = null;

/** Binds the node's held delegations until `close()` (the collaboration composition, before GraphQL is registered). */
export const configurePendingRemoteStarts = (starts: PendingRemoteStarts): Readonly<{ close(): void }> => {
  if (configured) throw new Error("Pending remote starts are already configured.");
  configured = starts;
  return Object.freeze({ close: () => { if (configured === starts) configured = null; } });
};

/** The node's held delegations; throws on a server that did not compose them (never answered silently). */
export const requirePendingRemoteStarts = (): PendingRemoteStarts => {
  if (!configured) throw new Error("Delegation cards are not available on this server.");
  return configured;
};
