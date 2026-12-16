import type { SwitchProposals } from "./switch-proposals.js";

type Switching = Readonly<{ proposals: SwitchProposals }>;
let configured: Switching | null = null;

/** The proposal reader is bound by startSwitching, after Studio constructs its application services. */
export const configureSwitchProposals = (switching: Switching): Readonly<{ close(): void }> => {
  if (configured) throw new Error("Switch proposals are already configured.");
  configured = switching;
  return Object.freeze({ close: () => { if (configured === switching) configured = null; } });
};

export class SwitchingNotComposed extends Error {
  constructor() { super("Model Routing is not composed on this server"); }
}

const requireSwitching = (): Switching => {
  if (!configured) throw new SwitchingNotComposed();
  return configured;
};

export const requireSwitchProposals = (): SwitchProposals => requireSwitching().proposals;
