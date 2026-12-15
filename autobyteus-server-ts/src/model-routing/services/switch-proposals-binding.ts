import type { SwitchProposals } from "./switch-proposals.js";

let configured: SwitchProposals | null = null;

/**
 * Binds the node's switch proposals until `close()` (`startSwitching`, before GraphQL is registered): the card's
 * `switchProposal` query reads them through it.
 */
export const configureSwitchProposals = (proposals: SwitchProposals): Readonly<{ close(): void }> => {
  if (configured) throw new Error("Switch proposals are already configured.");
  configured = proposals;
  return Object.freeze({ close: () => { if (configured === proposals) configured = null; } });
};

/** The node's switch proposals; throws on a server that did not compose them (never answered silently). */
export const requireSwitchProposals = (): SwitchProposals => {
  if (!configured) throw new Error("Model Routing is not composed on this server");
  return configured;
};
