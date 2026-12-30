import type { DelegationIndex } from "../agent-collaboration/delegation/delegation-index.js";
import type { OrgContainerPort } from "../agent-collaboration/domain/org-container-port.js";
import { sameRootExecutionIdentity } from "../agent-collaboration/execution/domain/root-execution-identity.js";
import type { RemoteStartedRunRef } from "../agent-collaboration/execution/remote/remote-run-channel.js";
import { runReferenceOf } from "../agent-collaboration/execution/task/task-execution-resource-port.js";
import type { OpenUserActionRequest, UserActionRequests } from "./user-action-requests.js";

/** One open request as the windows see it: who asked, and every run whose row it marks. */
export type ListedUserActionRequest = Readonly<{
  requestId: string;
  agentRunId: string;
  /** The run the agent is in, every run above it, and the Org of each; the order has no meaning. */
  runIds: readonly string[];
}>;

/** `/ws/user-action-requests`, node → client: the whole list, on connect and on every change. */
export type UserActionRequestsMessage = Readonly<{
  type: "USER_ACTION_REQUESTS";
  payload: Readonly<{ requests: readonly ListedUserActionRequest[] }>;
}>;

/**
 * The open requests a window shows, derived from the stored ones (DS-002). Hide a request while its Task or
 * an ancestor's is closed here or by the delegating node, or while the agent is outside its Team or the unit
 * outside its Org. The run list decides which top-level runs have rows. No tree reads when no request is open.
 */
export class UserActionRequestsFeed {
  private readonly listeners = new Set<(message: UserActionRequestsMessage) => void>();
  private listed: readonly ListedUserActionRequest[] = [];
  private sent = JSON.stringify([]);
  private stale = false;
  private computing: Promise<void> | null = null;
  private offs: readonly (() => void)[] = [];

  constructor(private readonly dependencies: Readonly<{
    requests: Pick<UserActionRequests, "open" | "onChange">;
    tree: Pick<DelegationIndex, "chainOf" | "parentOf" | "currentTaskOf" | "standingOf" | "subscribe" | "subscribeChildRows">;
    containers: Pick<OrgContainerPort, "containedInOf" | "placementsOf">;
    closedDelegations: {
      has(run: RemoteStartedRunRef): boolean;
      onChange(listener: () => void): () => void;
    };
  }>) {}

  /** Hears every change and computes the first list: called once the composition is complete, before a window connects. */
  start(): Promise<void> {
    const changed = (): void => { void this.changed(); };
    const { requests, tree, closedDelegations } = this.dependencies;
    this.offs = [requests.onChange(changed), closedDelegations.onChange(changed), tree.subscribe(changed), tree.subscribeChildRows(changed)];
    return this.changed();
  }

  close(): void {
    for (const off of this.offs) off();
    this.offs = [];
    this.listeners.clear();
  }

  /** Whether an open request marks this run (a run ID names one run over every kind). */
  has(runId: string): boolean {
    return this.listed.some((request) => request.runIds.includes(runId));
  }

  current(): UserActionRequestsMessage {
    return Object.freeze({ type: "USER_ACTION_REQUESTS", payload: Object.freeze({ requests: this.listed }) });
  }

  /** Sends the current list at once, then every changed one, until the returned function is called. */
  subscribe(listener: (message: UserActionRequestsMessage) => void): () => void {
    this.listeners.add(listener);
    listener(this.current());
    return () => { this.listeners.delete(listener); };
  }

  /** One computation at a time; a change during one computes once more. */
  private changed(): Promise<void> {
    if (!this.computing && !this.listed.length && !this.dependencies.requests.open().length) return Promise.resolve();
    this.stale = true;
    this.computing ??= this.recompute();
    return this.computing;
  }

  private async recompute(): Promise<void> {
    try {
      while (this.stale) {
        this.stale = false;
        try {
          this.publish(await this.compute());
        } catch (error) {
          // The last list stays; the next change computes again.
          console.warn(`The open user action requests were not listed again: ${error instanceof Error ? error.name : "UNKNOWN"}`);
        }
      }
    } finally {
      this.computing = null;
    }
  }

  private async compute(): Promise<readonly ListedUserActionRequest[]> {
    const listed: ListedUserActionRequest[] = [];
    for (const request of this.dependencies.requests.open()) {
      const runIds = await this.markedRunsOf(request);
      if (runIds) listed.push(Object.freeze({ requestId: request.requestId, agentRunId: request.agentRunId, runIds }));
    }
    return Object.freeze(listed);
  }

  /** The runs the request marks, or `null` while it is to be left out. */
  private async markedRunsOf(request: OpenUserActionRequest): Promise<readonly string[] | null> {
    const { tree, containers, closedDelegations } = this.dependencies;
    const ids = new Set([request.agentRunId]);
    let member = request.agentRunId;
    for (const link of tree.chainOf(request.run)) {
      if (link.rootSubjectKind !== "agent_org" && closedDelegations.has({ kind: link.rootSubjectKind, runId: link.rootRunId })) return null;
      const execution = runReferenceOf(link);
      if (execution && tree.currentTaskOf(execution)?.open === false) return null;
      ids.add(link.rootRunId);
      if (link.rootSubjectKind === "agent_team") {
        const standing = await tree.standingOf(link);
        if (standing && ![...standing.agents.values()].includes(member)) return null;
      }
      const parent = execution && tree.parentOf(execution);
      if (parent) {
        member = parent.delegatorAgentRunId;
        ids.add(member);
      }
      const containedIn = await containers.containedInOf(link);
      if (!containedIn) continue;
      const placements = await containers.placementsOf(containedIn.orgRunId);
      if (!placements.some((placement) => sameRootExecutionIdentity(placement.run, link))) return null;
      ids.add(containedIn.orgRunId);
    }
    return Object.freeze([...ids]);
  }

  private publish(listed: readonly ListedUserActionRequest[]): void {
    this.listed = listed;
    const serialized = JSON.stringify(listed);
    if (serialized === this.sent) return;
    this.sent = serialized;
    const message = this.current();
    for (const listener of [...this.listeners]) {
      try { listener(message); }
      catch { /* A failed connection does not stop the others. */ }
    }
  }
}
