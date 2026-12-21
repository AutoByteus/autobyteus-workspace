import type { RootExecutionIdentity } from "../domain/root-execution-identity.js";
import type { AgentRuntimeSwitchOutcome, AgentRuntimeSwitchRequest } from "../domain/agent-runtime-switch-request.js";
import type { ActiveCollaborationRootDirectory } from "./active-collaboration-root-directory.js";

/**
 * A live root that can switch or stop one of its agents: an Agent root (its own agent) or a Team root (a member). Model Routing's
 * lookup of the root that holds the agent of a usage-limit event, which is always a live run's (`LiveAgentRoots`); the
 * user's Continue acts through the root its handler restored (`AgentInputTarget`), never through this lookup.
 */
export type LiveAgentRoot = Readonly<{
  /** Stops one agent that is on an outdated account; `true` when it no longer runs there. The root stays live. */
  stopAgent(agentRunId: string): Promise<boolean>;
  switchAgentRuntime(agentRunId: string, request: AgentRuntimeSwitchRequest): Promise<AgentRuntimeSwitchOutcome>;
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

  /** The stop of an agent on an outdated account, by the root that holds it; `null` when no live root does. */
  async stopAgent(agentRunId: string): Promise<boolean | null> {
    const placed = this.dependencies.roots.placeOf(agentRunId);
    if (!placed) return null;
    return await this.dependencies.liveRoot(placed.root)?.stopAgent(agentRunId) ?? false;
  }

  async switchAgentRuntime(agentRunId: string, request: AgentRuntimeSwitchRequest): Promise<AgentRuntimeSwitchOutcome> {
    const placed = this.dependencies.roots.placeOf(agentRunId);
    if (!placed) return { kind: "failed", reason: "no live run on this node holds the agent" };
    const root = this.dependencies.liveRoot(placed.root);
    if (!root) return { kind: "failed", reason: `its ${placed.root.rootSubjectKind} root cannot switch an agent's runtime` };
    return root.switchAgentRuntime(agentRunId, request);
  }
}
