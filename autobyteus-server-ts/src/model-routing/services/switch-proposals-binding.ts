import type { PersonSwitchRecorder } from "./person-switch-recorder.js";
import type { SwitchProposals } from "./switch-proposals.js";

type Switching = Readonly<{ proposals: SwitchProposals; personSwitches: PersonSwitchRecorder }>;
let configured: Switching | null = null;

/** Both readers are bound together by startSwitching, after Studio constructs its application services. */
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
export const requirePersonSwitchRecorder = (): PersonSwitchRecorder => requireSwitching().personSwitches;
