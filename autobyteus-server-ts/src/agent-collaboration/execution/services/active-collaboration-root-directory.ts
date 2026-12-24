import type { AgentOperationResult } from "../../../agent-execution/domain/agent-operation-result.js";
import { cloneRootExecutionIdentity, rootExecutionIdentityKey, sameRootExecutionIdentity, type CollaborationMemberExecutionIdentity, type RootExecutionIdentity } from "../domain/root-execution-identity.js";

export type ActiveRootMessageSender = Readonly<{
  kind: "agent";
  identity: CollaborationMemberExecutionIdentity;
  displayName: string;
}>;

export type ExactAgentMessageInput = Readonly<{
  sender: ActiveRootMessageSender;
  targetAgentRunId: string;
  content: string;
  messageType?: string | null;
  referenceFiles?: readonly string[] | null;
}>;

export interface ActiveRootMessageBoundary {
  /** Whether the agent is one of this run's own agents (restart-resume placement reads it too). */
  hasAgentExecution(agentRunId: string): boolean;
  /**
   * Whether a message by run ID to this agent goes through this root (CR-001): its own agents, and in a Team run also a
   * member that left the team, which the root refuses by name. Org and standalone roots answer `hasAgentExecution`.
   */
  ownsAgentRun(agentRunId: string): boolean;
  /**
   * autobyteus-587 RF-14 (`PeerRunNodes`): the peer node this root links the run on (a run it delegated there, or a
   * peer-started root's delegator), or null.
   */
  remoteNodeOf(agentRunId: string): string | null;
  /** DS-2: this root as the sender of a message to another run (its own log only). */
  prepareSendToRun?(input: import("../communication/root-communication-engine.js").RunSendInput): import("../communication/root-communication-engine.js").PreparedRunSend;
  commitSentToRun?(message: import("../communication/collaboration-communication-message.js").CollaborationCommunicationMessage,
    counterpart: import("../communication/collaboration-communication-message.js").MessageCounterpart | null): Promise<void>;
  deliverExactAgentMessage(input: ExactAgentMessageInput): Promise<AgentOperationResult>;
  /**
   * autobyteus-492 DS-004: `send_message_to(node, run ID)` from an agent of this root to an agent of a peer node, named by
   * its run ID only: the sender's check and lease here, the endpoint choice and the order in `RemoteMessageSend`.
   */
  deliverToPeerRun(input: PeerRunMessageInput): Promise<AgentOperationResult>;
  /** The coordinator agent run of this team run, or of a peer team run it delegated to; `null` otherwise. Reads only. */
  teamCoordinatorOf?(teamRunId: string): string | null;
}

/** A message from an agent of a root to an agent of a peer node, by the peer's node ID and the agent's run ID (DS-004). */
export type PeerRunMessageInput = Readonly<{
  sender: ActiveRootMessageSender;
  nodeId: string;
  targetAgentRunId: string;
  content: string;
  messageType?: string | null;
  /** The sender's own paths (its log keeps them, RF-9). */
  referenceFiles?: readonly string[] | null;
  /** autobyteus-587: those files as the other node already holds them (uploaded first, SR-010 R1). */
  files: readonly import("../remote/transferred-files.js").TransferredFile[];
}>

/** Where a live agent run sits in its own root: a standalone run's agent, or a Team or Org member (autobyteus-461 DS-9). */
export type CollaborationRunPlace = "host" | "member";

export type ActiveRootRegistrationReservation = Readonly<{
  root: RootExecutionIdentity;
  commit(): void;
  release(): void;
}>;

/** Process-owned compound tagged-root lookup. It owns neither lifecycle nor persistence. */
export class ActiveCollaborationRootDirectory {
  private readonly active = new Map<string, Readonly<{
    root: RootExecutionIdentity;
    boundary: ActiveRootMessageBoundary;
  }>>();
  private readonly reserved = new Set<string>();
  private readonly registrationListeners = new Map<string, Set<(registered: boolean) => void>>();

  /**
   * Told when a run's root is registered (it became managed) or unregistered (it ended), by the run's identity: an open
   * view follows its run's lifecycle this way without holding the root (autobyteus-461 SR-046).
   */
  onRegistrationChanged(rootInput: RootExecutionIdentity, listener: (registered: boolean) => void): () => void {
    const key = rootExecutionIdentityKey(rootInput);
    const listeners = this.registrationListeners.get(key) ?? new Set<(registered: boolean) => void>();
    listeners.add(listener);
    this.registrationListeners.set(key, listeners);
    return () => {
      listeners.delete(listener);
      if (!listeners.size && this.registrationListeners.get(key) === listeners) this.registrationListeners.delete(key);
    };
  }

  private notifyRegistration(key: string, registered: boolean): void {
    for (const listener of [...this.registrationListeners.get(key) ?? []]) {
      try { listener(registered); } catch (error) { console.warn("A root registration listener failed:", error); }
    }
  }

  reserve(
    rootInput: RootExecutionIdentity,
    boundary: ActiveRootMessageBoundary,
  ): ActiveRootRegistrationReservation {
    const root = cloneRootExecutionIdentity(rootInput);
    const key = rootExecutionIdentityKey(root);
    if (this.active.has(key) || this.reserved.has(key)) {
      throw new Error(`Collaboration root '${root.rootSubjectKind}:${root.rootRunId}' is already active or reserved.`);
    }
    if (!boundary || typeof boundary.deliverExactAgentMessage !== "function" || typeof boundary.hasAgentExecution !== "function"
      || typeof boundary.ownsAgentRun !== "function"
      || typeof boundary.remoteNodeOf !== "function") {
      throw new Error("Active root message boundary is required.");
    }
    this.reserved.add(key);
    let state: "reserved" | "committed" | "released" = "reserved";
    return Object.freeze({
      root,
      commit: () => {
        if (state !== "reserved" || !this.reserved.delete(key)) {
          throw new Error(`Collaboration root '${root.rootSubjectKind}:${root.rootRunId}' is not reserved.`);
        }
        this.active.set(key, Object.freeze({ root, boundary }));
        state = "committed";
        this.notifyRegistration(key, true);
      },
      release: () => {
        if (state === "released") return;
        if (state === "reserved") this.reserved.delete(key);
        else this.unregister(root, boundary);
        state = "released";
      },
    });
  }

  resolve(root: RootExecutionIdentity): ActiveRootMessageBoundary | null {
    const entry = this.active.get(rootExecutionIdentityKey(root));
    return entry && sameRootExecutionIdentity(entry.root, root) ? entry.boundary : null;
  }

  /** Every registered root, by identity (autobyteus-492: `RunningAgents` and the running-agents listing). Reads only. */
  liveRoots(): readonly RootExecutionIdentity[] {
    return Object.freeze([...this.active.values()].map(({ root }) => cloneRootExecutionIdentity(root)));
  }

  /**
   * The coordinator agent run of the team run with this ID, as an active root knows it (its own, or a peer team run it
   * delegated to), for `send_message_to` guidance (it reaches agents only); `null` when no active root knows it.
   */
  findTeamCoordinator(teamRunId: string): string | null {
    for (const { boundary } of this.active.values()) {
      const coordinator = boundary.teamCoordinatorOf?.(teamRunId) ?? null;
      if (coordinator) return coordinator;
    }
    return null;
  }

  /**
   * The active root holding this agent run and its place there (autobyteus-285, restart resume); `null` when no
   * active root holds it (application- or system-owned runs). Reads only. One root holds a run; if several boundaries
   * claim it, that is logged and the run's own agent's claim wins.
   */
  placeOf(agentRunId: string): Readonly<{ root: RootExecutionIdentity; place: CollaborationRunPlace }> | null {
    return this.claimOn(agentRunId, (boundary, id) => boundary.hasAgentExecution(id));
  }

  /**
   * The active root this agent run belongs to, as `placeOf`, and also for a member that left its Team and still works
   * (autobyteus-687 C-5a: its usage counts for the Team). Reads only.
   */
  rootOwning(agentRunId: string): RootExecutionIdentity | null {
    return this.claimOn(agentRunId, (boundary, id) => boundary.ownsAgentRun(id))?.root ?? null;
  }

  private claimOn(agentRunIdInput: string, holds: (boundary: ActiveRootMessageBoundary, agentRunId: string) => boolean):
    Readonly<{ root: RootExecutionIdentity; place: CollaborationRunPlace }> | null {
    const agentRunId = agentRunIdInput.trim();
    const claims = [...this.active.values()]
      .filter(({ boundary }) => holds(boundary, agentRunId))
      .map(({ root, boundary }) => Object.freeze({
        root: cloneRootExecutionIdentity(root),
        place: root.rootSubjectKind === "agent" && root.rootRunId === agentRunId ? "host" as const : "member" as const,
      }));
    if (claims.length > 1) {
      console.warn(`Agent run '${agentRunId}' is claimed by ${claims.length} active roots: `
        + claims.map((claim) => `${claim.root.rootSubjectKind}:${claim.root.rootRunId}`).join(", "));
    }
    const rank = { host: 0, member: 1 } as const;
    return [...claims].sort((a, b) => rank[a.place] - rank[b.place])[0] ?? null;
  }

  unregister(root: RootExecutionIdentity, expected: ActiveRootMessageBoundary): boolean {
    const key = rootExecutionIdentityKey(root);
    const current = this.active.get(key);
    if (!current || current.boundary !== expected || !sameRootExecutionIdentity(current.root, root)) return false;
    this.active.delete(key);
    this.notifyRegistration(key, false);
    return true;
  }

  clear(): void {
    this.active.clear();
    this.reserved.clear();
  }
}

let processDirectory: ActiveCollaborationRootDirectory | null = null;
export const getActiveCollaborationRootDirectory = (): ActiveCollaborationRootDirectory =>
  processDirectory ??= new ActiveCollaborationRootDirectory();
