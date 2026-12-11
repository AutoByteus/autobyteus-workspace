import type { AgentInputUserMessage } from "autobyteus-ts/agent/message/agent-input-user-message.js";
import type { RootExecutionIdentity } from "../domain/root-execution-identity.js";
import type { AgentRuntimeSwitchOutcome, AgentRuntimeSwitchRequest, NoticePostOutcome } from "../domain/agent-runtime-switch-request.js";
import type { ActiveCollaborationRootDirectory } from "./active-collaboration-root-directory.js";

/**
 * A live root that can act on one of its agents: an Agent root (its own agent) or a Team root (a member). It switches the
 * agent's runtime in place, and posts a notice to it as an input shown as a notice (autobyteus-83). Model Routing's
 * lookup of the root that holds the agent of a usage-limit event, which is always a live run's (`LiveAgentRoots`); the
 * user's Continue delivers through the root its handler restored (`AgentInputTarget`), never through this lookup.
 */
export type LiveAgentRoot = Readonly<{
  switchAgentRuntime(agentRunId: string, request: AgentRuntimeSwitchRequest): Promise<AgentRuntimeSwitchOutcome>;
  /** Posts `notice` (an input tagged `present_as_notice`, with its `message_id`) to the agent, in the root's own gate. */
  postNotice(agentRunId: string, notice: AgentInputUserMessage): Promise<NoticePostOutcome>;
}>;

/**
 * The switch action (autobyteus-646 R-1): finds the live root holding the agent (`placeOf`: a standalone, delegated or
 * Org-unit Agent root, or a Team root; an Org container claims no unit agent, units are roots of their own) and asks it
 * to switch that agent, inside the root's own gate. A run no live root holds is not switched.
 */
export class LiveAgentRoots {
  constructor(private readonly dependencies: Readonly<{
    roots: Pick<ActiveCollaborationRootDirectory, "placeOf">;
    /** The live root object of a root identity, when it can switch an agent's runtime; null otherwise. */
    liveRoot(root: RootExecutionIdentity): LiveAgentRoot | null;
  }>) {}

  async switchAgentRuntime(agentRunId: string, request: AgentRuntimeSwitchRequest): Promise<AgentRuntimeSwitchOutcome> {
    const placed = this.dependencies.roots.placeOf(agentRunId);
    if (!placed) return { kind: "failed", reason: "no live run on this node holds the agent" };
    const root = this.dependencies.liveRoot(placed.root);
    if (!root) return { kind: "failed", reason: `its ${placed.root.rootSubjectKind} root cannot switch an agent's runtime` };
    return root.switchAgentRuntime(agentRunId, request);
  }

  /** Posts a notice to the agent through the live root that holds it; a run no live root holds takes none. */
  async postNotice(agentRunId: string, notice: AgentInputUserMessage): Promise<NoticePostOutcome> {
    const placed = this.dependencies.roots.placeOf(agentRunId);
    if (!placed) return { accepted: false, reason: "no live run on this node holds the agent" };
    const root = this.dependencies.liveRoot(placed.root);
    if (!root) return { accepted: false, reason: `its ${placed.root.rootSubjectKind} root cannot take a notice` };
    return root.postNotice(agentRunId, notice);
  }
}
