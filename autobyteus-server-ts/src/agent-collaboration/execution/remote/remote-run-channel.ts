import type { RuntimeChoice } from "../../runtime-choice/runtime-choice.js";
import type { AvailableAgentRuntimesReport } from "../../../available-agent-runtimes/available-agent-runtimes-report.js";
import type { LaunchSuggestion } from "../../collaborators/collaborator-errors.js";
import type { AgentPresentationMessage } from "@autobyteus/agent-presentation-contracts";
import type { RunAgentStatusEntry } from "./run-agent-access.js";
import type { DelegatingRunRef } from "../../../run-history/store/agent-run-metadata-types.js";
import type { RemoteAgentLaunch } from "../../../run-history/domain/run-execution-tree-shared-records.js";
import type { DelegationWork } from "../../../model-routing/domain/model-routing-types.js";
import type { SentFile, SharedFileQuestion } from "./transferred-files.js";

/** A registered peer as roots see it: its pinned server ID and this owner's label for it. */
export type PeerNodeRef = Readonly<{ nodeId: string; name: string }>;

/** A refusal by this node's channel or by the peer; `message` is the text the agent reads. */
export type RemoteChannelRefusal = Readonly<{ accepted: false; code: string; message: string }>;

/**
 * One agent a peer's refused start needs a launch for (autobyteus-771 SR-010, SR-015): owned with the channel port so
 * the delegating node's collaboration code and remote collaboration share it.
 */
export type NeedsLaunchEntry = Readonly<{
  address: string;
  name: string;
  why: "no_usable_default" | "router_failed" | "auto_approve_off";
  /** The called node's words; empty when there is nothing to add. */
  detail: string;
  /** The called node's proposal: its router's (auto-approve off there), or its history pick; null when none. */
  suggestion: LaunchSuggestion | null;
}>;

/** A peer refused a start for want of a launch: every agent that needs one (the delegating node's card asks for each). */
export type RemoteLaunchRefusal = RemoteChannelRefusal & Readonly<{ needsLaunch: readonly NeedsLaunchEntry[] }>;

/** The root that receives a message on the other node: a standalone, Team or Org run, by its run ID. */
export type RemoteTargetRoot = DelegatingRunRef;

/** A member of a Team run the peer started: its address and the run ID the peer allocated. */
export type RemoteStartedTeamMember = Readonly<{ address: string; agentRunId: string }>;

export type { RemoteAgentLaunch };

/** What the peer started: an Agent run, or a Team run with its coordinator and every member; each agent's launch. */
export type RemoteStartedRun =
  | Readonly<{ accepted: true; kind: "agent"; agentRunId: string; launches: readonly RemoteAgentLaunch[] }>
  | Readonly<{
      accepted: true; kind: "agent_team"; teamRunId: string; coordinatorAddress: string; members: readonly RemoteStartedTeamMember[];
      launches: readonly RemoteAgentLaunch[];
    }>
  | RemoteLaunchRefusal
  | RemoteChannelRefusal;
export type RemoteDeliveryReceipt = Readonly<{ accepted: true }> | RemoteChannelRefusal;
/**
 * A message the peer accepted (autobyteus-565): `receiverAddress` is the receiving agent's address in its own run, as that
 * node answers it (null for a work packet, or when it has none).
 */
export type RemoteMessageReceipt = Readonly<{ accepted: true; receiverAddress: string | null }> | RemoteChannelRefusal;
/** autobyteus-587: what the peer holds of each file (by SHA-256), and the largest file it accepts. */
export type ReceivedFilesStatusReceipt = Readonly<{
  accepted: true; maxFileBytes: number; files: readonly Readonly<{ sha256: string; receivedBytes: number; complete: boolean }>[];
  /** autobyteus-834: for each shared file asked about, whether that node can use it where it is. */
  sharedFiles: readonly boolean[];
}> | RemoteChannelRefusal;
/** autobyteus-587: the bytes the peer holds of the file after a piece, and whether it is complete (checked) there. */
export type ReceivedFilePieceReceipt = Readonly<{ accepted: true; receivedBytes: number; complete: boolean }> | RemoteChannelRefusal;

export type RemoteMessageTransmission = Readonly<{
  nodeId: string;
  kind: "work_packet" | "message";
  messageId?: string;
  senderAgentRunId: string;
  /** The sending agent's address in its own run (autobyteus-565), so the receiving node records and shows who sent it. */
  senderAddress: string | null;
  /** The root that receives it on that node (autobyteus-247 G-2): the remote run's, or the coordinating run. */
  targetRoot: RemoteTargetRoot;
  targetAgentRunId: string;
  content: string;
  messageType: string;
  createdAt: string;
  /** autobyteus-587: the reference files, each already complete on that node, or in a shared folder it can use. */
  files: readonly SentFile[];
}> | Readonly<{
  nodeId: string;
  /**
   * autobyteus-492: a message to a running agent of that node by its run ID only, with no link (`unlinked_run`); it
   * names no root: that node finds the agent's live root itself and never wakes it.
   */
  kind: "run_message";
  messageId: string;
  senderAgentRunId: string;
  senderAddress: string | null;
  targetAgentRunId: string;
  content: string;
  messageType: string;
  createdAt: string;
  files: readonly SentFile[];
}>;

/** A run this node's delegation started on a peer (autobyteus-278): an Agent run, or a Team run. */
export type RemoteStartedRunRef = Readonly<{ kind: "agent" | "agent_team"; runId: string }>;

/**
 * A Team run's current membership on its node (org-teams-follow-definition FU-003, DS-007): its coordinator's address and
 * every member (address and run ID, as the Team tree has them now). Its node sends it after a committed change.
 */
export type RemoteRunMembers = Readonly<{ coordinatorAddress: string; members: readonly Readonly<{ address: string; agentRunId: string }>[] }>;

/** What the peer answered about one such run: its stored title and the live statuses of its own agents. */
export type RemoteRunSummary = RemoteStartedRunRef & Readonly<{
  /** A Team run's current members (FU-003: the delegating node reconciles its record on this contact); absent for an Agent run, or from an older peer. */
  team?: RemoteRunMembers;
  title: string | null;
  /** Only the run's live agents (an Agent run's own agent, a Team's members); an agent without one is offline. */
  statuses: readonly RunAgentStatusEntry[];
  /** Each agent's launch, from the run's own file on its node (SR-038). */
  launches: readonly RemoteAgentLaunch[];
}>;
export type RemoteRunSummaries = Readonly<{ accepted: true; runs: readonly RemoteRunSummary[] }> | RemoteChannelRefusal;


/** A command from this node's owner for an agent of a run its delegation started (DEC-803, DEC-804). */
export type RemoteOwnerCommand =
  | Readonly<{ kind: "post_message"; content: string; messageId: string; dedupeKey: string }>
  | Readonly<{ kind: "interrupt" }>
  /** Ends the whole remote run (the Agent run, or the Team run), keeping its history. */
  | Readonly<{ kind: "terminate" }>;

/** Receives an observed run's live output: one presentation message of one of its own agents at a time. */
export type RemoteRunObserver = Readonly<{
  onFrame(agentRunId: string, message: AgentPresentationMessage): void;
  /** The stream ended without `close()` (the peer closed it, the connection failed, or it was refused). Called once. */
  onEnd(): void;
}>;
export type RemoteRunObservationStream = Readonly<{ close(): void }>;

/**
 * One agent's own stream snapshot on its node (autobyteus-461 SR-088): its stored part, its unconfirmed turns' frames,
 * its base and sequence (null: a stopped agent), in the `/ws/agent` shape, with the agent's current status message.
 */
export type RemoteAgentStreamSnapshotAnswer =
  | Readonly<{ accepted: true; snapshot: Readonly<Record<string, unknown>>; status: Readonly<Record<string, unknown>> }>
  | RemoteChannelRefusal;
/** Receives one agent's own numbered frames, each with the sequence it is numbered in (a new one after a restore). */
export type RemoteAgentStreamObserver = Readonly<{
  onFrame(liveSequenceId: string, frame: Readonly<Record<string, unknown>>): void;
  /** The stream ended without `close()`. Called once. */
  onEnd(): void;
}>;

/**
 * The outbound channel to peer nodes, as collaboration roots use it (owned here, implemented by
 * `remote-collaboration`'s `PeerClient`). Roots reach it only through `RemoteRunLinks` and `RemoteDelegation`; it never
 * exposes HTTP.
 * Every call applies this node's switch and peer registration and returns a refusal instead of throwing.
 */
export interface RemoteRunChannel {
  /** The registered peer with this name (DEC-111: the `node` of `delegate_task`), or a refusal. */
  findPeer(name: string): Promise<PeerNodeRef | RemoteChannelRefusal>;
  /** This owner's label for a peer, for headers and texts; the node ID itself when it is no longer registered. */
  peerName(nodeId: string): Promise<string>;
  /** autobyteus-587 CR-587-03: this owner's label for a peer that is still registered; null when it is no longer one. */
  registeredPeerName(nodeId: string): Promise<string | null>;
  startDelegatedRun(input: Readonly<{
    callBoundMs: number;
    nodeId: string;
    /** The target's catalog address on that node. */
    address: string;
    delegatorAgentRunId: string;
    delegatingRun: DelegatingRunRef;
    /** The work and its Task: the peer's Model Router is told it (DS-002). */
    work: DelegationWork;
    /** autobyteus-771: explicit launches, layer 1 on the peer: the delegator's `runtime_model`, or the person's card. */
    launches?: RuntimeChoice | null;
  }>): Promise<RemoteStartedRun>;
  /**
   * autobyteus-771 DEC-017: what that node can run now (its own `list_available_agent_runtimes` answer), with one
   * runtime's models and settings when named; a refusal says why it could not be read.
   */
  availableAgentRuntimes(nodeId: string, runtime?: string): Promise<Readonly<{ accepted: true; report: AvailableAgentRuntimesReport }> | RemoteChannelRefusal>;
  deliverMessage(input: RemoteMessageTransmission): Promise<RemoteMessageReceipt>;
  /** autobyteus-834: one of this owner's own computers: only to such a node is a shared file named, or asked about. */
  isOwnUserNode(nodeId: string): Promise<boolean>;
  /** autobyteus-587 (RF-11): what that node holds of these files, and its per-file limit (RF-4); 834: and of these shared ones. */
  receivedFilesStatus(nodeId: string, files: readonly Readonly<{ sha256: string; size: number }>[],
    sharedFiles: readonly SharedFileQuestion[]): Promise<ReceivedFilesStatusReceipt>;
  /** autobyteus-587: one piece (at most 8 MiB) of a file, at `offset` of its `size` bytes. */
  putReceivedFilePiece(input: Readonly<{ nodeId: string; sha256: string; offset: number; size: number; bytes: Buffer }>): Promise<ReceivedFilePieceReceipt>;
  /** autobyteus-278: the titles and statuses of these runs on that node (one request per node). */
  runSummaries(nodeId: string, runs: readonly RemoteStartedRunRef[]): Promise<RemoteRunSummaries>;
  /**
   * autobyteus-591 DN-2: tells the run's node its Task state on this node (closed: every Task entry naming it closed;
   * open: one opened again). Accepted once applied there: a closed run is stopped before the answer.
   */
  deliveredRunState(nodeId: string, run: RemoteStartedRunRef, open: boolean): Promise<RemoteDeliveryReceipt>;
  /**
   * FU-003 (DS-007): tells the delegating node a Team run its delegation started here changed its members (a committed
   * change of the Team following its definition). An older node refuses the request (DESIGN.md rule 9); its record is
   * reconciled at the next contact with this node then.
   */
  deliveredRunMembers(nodeId: string, run: RemoteStartedRunRef, team: RemoteRunMembers): Promise<RemoteDeliveryReceipt>;
  /** autobyteus-278: a command of this node's owner for one agent of such a run. */
  ownerCommand(nodeId: string, targetRoot: RemoteTargetRoot, agentRunId: string, command: RemoteOwnerCommand): Promise<RemoteDeliveryReceipt>;
  /** autobyteus-278: the run's live output while the stream is open; it never reconnects (DEC-807). */
  observeRun(nodeId: string, targetRoot: RemoteTargetRoot, observer: RemoteRunObserver): RemoteRunObservationStream;
  /** autobyteus-461 SR-088: one agent's own stream snapshot, by its node's rule (3b). */
  agentStreamSnapshot(nodeId: string, targetRoot: RemoteTargetRoot, agentRunId: string): Promise<RemoteAgentStreamSnapshotAnswer>;
  /** autobyteus-461 SR-088: one agent's own numbered frames, following it across restores, while the stream is open. */
  observeAgentStream(nodeId: string, targetRoot: RemoteTargetRoot, agentRunId: string, observer: RemoteAgentStreamObserver): RemoteRunObservationStream;
}

/**
 * A host's channel to its peer nodes, as its composition passes it (autobyteus-500 FU-011): the studio's peer client
 * once remote collaboration is composed; `null` in a host that composes none (nothing is ever sent then).
 */
export type RemoteRunChannelAccess = () => RemoteRunChannel | null;
