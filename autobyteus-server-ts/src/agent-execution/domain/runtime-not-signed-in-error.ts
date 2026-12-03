import { AgentCreationError } from "../errors.js";

/**
 * The run `ERROR` code for a run that failed because its runtime is not signed in on the node it runs on
 * (autobyteus-22 B). Set by the backends during a turn (Codex, Claude); a failed start carries the message only.
 */
export const RUNTIME_NOT_SIGNED_IN = "RUNTIME_NOT_SIGNED_IN";

export type NotSignedInRuntime = "codex" | "claude" | "grok" | "antigravity";

/** The names the Agent Runtimes page shows. */
const RUNTIME_DISPLAY_NAMES: Readonly<Record<NotSignedInRuntime, string>> = Object.freeze({
  codex: "Codex",
  claude: "Claude",
  grok: "Grok",
  antigravity: "Antigravity",
});

/**
 * The one text every client shows. It names the node relatively ("the node this agent runs on"): that is true for a
 * standalone run, a team member on a peer and a phone view alike (DEC-003).
 */
export const runtimeNotSignedInText = (runtime: NotSignedInRuntime): string => {
  const name = RUNTIME_DISPLAY_NAMES[runtime];
  return `${name} isn't signed in on the node this agent runs on. Sign in to ${name} in Settings → Agent Runtimes for that node.`;
};

/**
 * A run start refused because the runtime is not signed in (Grok, Antigravity). A start failure reaches the user as a
 * message only, so the runtime's own text closes the message (DEC-008). It deliberately has no `code`: the activation
 * paths then show the message unchanged, with no code in front of it.
 */
export class RuntimeNotSignedInStartError extends AgentCreationError {
  constructor(readonly runtime: NotSignedInRuntime, runtimeText: string | null) {
    const said = runtimeText?.trim().replace(/[.\s]+$/, "");
    super(said
      ? `${runtimeNotSignedInText(runtime)} (${RUNTIME_DISPLAY_NAMES[runtime]} said: ${said}.)`
      : runtimeNotSignedInText(runtime));
    this.name = "RuntimeNotSignedInStartError";
  }
}
