import type { RootExecutionIdentity } from "../agent-collaboration/execution/domain/root-execution-identity.js";

/** What the node says about the agent that asks for an instance, passed in by the composition. */
export type InstanceCallerSources = Readonly<{
  /** The live root the agent runs in (`RunningAgents.rootOf`); `null`: no live root of this node runs it. */
  liveRootOf: (runId: string) => RootExecutionIdentity | null;
  /** An application's agent (`RunningAgents.isOutsideCollaboration`). */
  isApplicationAgent: (runId: string) => boolean;
  /** The Org run that has this root as one of its units; `null`: none. */
  orgHolding: (root: RootExecutionIdentity) => Promise<RootExecutionIdentity | null>;
  /** Whether the run history still has this root as `present` (`RootHistory.stateOf`). */
  isPresent: (root: RootExecutionIdentity) => Promise<boolean>;
}>;

/** Which conversation an evaluation instance belongs to (autobyteus-927). */
export class EvaluationInstanceCaller {
  constructor(private readonly sources: InstanceCallerSources) {}

  /** The run or Team the calling agent runs in, or the Org around it; `null`: this agent may not start an instance. */
  async rootOf(runId: string): Promise<RootExecutionIdentity | null> {
    if (this.sources.isApplicationAgent(runId)) return null;
    const root = this.sources.liveRootOf(runId);
    return root ? (await this.sources.orgHolding(root)) ?? root : null;
  }

  /** The conversation was stopped, archived or deleted. */
  async hasEnded(root: RootExecutionIdentity): Promise<boolean> {
    return !(await this.sources.isPresent(root));
  }
}
