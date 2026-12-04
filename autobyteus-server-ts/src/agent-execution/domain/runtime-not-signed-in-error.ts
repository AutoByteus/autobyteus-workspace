import { agentRuntimeName } from "@autobyteus/agent-presentation-contracts";
import type { RuntimeKind } from "../../runtime-management/runtime-kind-enum.js";
import { AgentCreationError } from "../errors.js";

/**
 * The run `ERROR` code for a run that failed because its runtime is not signed in on the node it runs on
 * (autobyteus-22 B). Set by the backends during a turn (Codex, Claude); a failed start carries the message only.
 */
export const RUNTIME_NOT_SIGNED_IN = "RUNTIME_NOT_SIGNED_IN";

/**
 * The one text every client shows for a run or start. It names the runtime by its glossary name (DEC-011) and the
 * node relatively ("the node this agent runs on"): true for a standalone run, a team member on a peer and a phone view
 * alike (DEC-003).
 */
export const runtimeNotSignedInText = (runtimeKind: RuntimeKind): string => {
  const name = agentRuntimeName(runtimeKind);
  return `${name} isn't signed in on the node this agent runs on. Sign in to ${name} in Settings → Agent Runtimes for that node.`;
};

/**
 * The launch check's detail for a signed-out runtime, before a run exists (SR-004, DEC-010). One sentence ending with
 * its period: the frames that embed it (delegation refusals, collaborator add, launch fallback notes) strip the period
 * and may append text, so the hint sits in parentheses.
 */
export const runtimeSignedOutDetail = (runtimeKind: RuntimeKind): string => {
  const name = agentRuntimeName(runtimeKind);
  return `${name} isn't signed in on the node the agent would run on (sign in to ${name} in Settings → Agent Runtimes for that node).`;
};

/**
 * A run start refused because the runtime is not signed in (Grok Build, Antigravity CLI). A start failure reaches the
 * user as a message only, so the runtime's own text closes the message (DEC-008). It deliberately has no `code`: the
 * activation paths then show the message unchanged, with no code in front of it.
 */
export class RuntimeNotSignedInStartError extends AgentCreationError {
  constructor(runtimeKind: RuntimeKind, runtimeText: string | null) {
    const said = runtimeText?.trim().replace(/[.\s]+$/, "");
    super(said
      ? `${runtimeNotSignedInText(runtimeKind)} (${agentRuntimeName(runtimeKind)} said: ${said}.)`
      : runtimeNotSignedInText(runtimeKind));
    this.name = "RuntimeNotSignedInStartError";
  }
}
