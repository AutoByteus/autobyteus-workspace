import type { AvailableAgentRuntimesReport } from "../../available-agent-runtimes/available-agent-runtimes-report.js";
import { NodeIdentityNotMigratedError } from "../../remote-access/services/node-identity-service.js";
import type { ClientIdentity } from "../../node-access/domain/client-identity.js";
import type { PeerNode } from "../domain/peer-node.js";
import { REMOTE_REFUSAL } from "../domain/remote-refusals.js";
import type {
  AgentProjectionRequest,
  AvailabilityAnswer,
  AvailableAgentRuntimesAnswer,
  AvailableAgentRuntimesRequest,
  NeedsLaunchEntry,
  AvailableAgentsAnswer,
  DeliverRemoteMessageAnswer,
  DeliverRemoteMessageRequest,
  DeliverRunMessageRequest,
  DelegatedRunStateAnswer,
  DelegatedRunStateRequest,
  OwnerCommandAnswer,
  OwnerCommandRequest,
  PeerRunMembersAnswer,
  PeerRunMembersRequest,
  ReceivedFilePieceAnswer,
  ReceivedFilesStatusAnswer,
  RemoteEnvelope,
  RemoteModelRoutingState,
  RemoteRefusalTarget,
  RunObservationOpening,
  RunningAgentsAnswer,
  RunSummariesAnswer,
  RunSummariesRequest,
  StartDelegatedRunAnswer,
  StartDelegatedRunRequest,
} from "../domain/remote-requests.js";
import type { AvailableCollaboratorEntry } from "../../agent-collaboration/collaborators/available-collaborator-entry.js";
import type { RunningAgentEntry } from "../../agent-collaboration/running/running-agent-entry.js";
import type { RemoteAgentLaunch, RemoteRunSummary } from "../../agent-collaboration/execution/remote/remote-run-channel.js";
import type { RunAgentObservation } from "../../agent-collaboration/execution/remote/run-agent-access.js";
import type { RunObservationSink } from "../inbound/remote-run-view-provider.js";
import type { ReceivedFiles } from "../inbound/received-files.js";
import {
  MalformedRequestError,
  parseEnvelopeRequest,
  parseReceivedFilesStatusRequest,
  parseReceivedFilePieceRequest,
  parseStartRequest,
  parseAvailableAgentRuntimesRequest,
  parseMessageRequest,
  parseRunMessageRequest,
  parseRunSummariesRequest,
  parseAgentProjectionRequest,
  parseOwnerCommandRequest,
  parsePeerRunMembersRequest,
  parseDelegatedRunStateRequest,
  parseObservationOpening,
} from "./peer-request-parsers.js";

/** The answer of one inbound request: HTTP 200 with an accepted or refused answer, or 400 for a malformed body. */
export type PeerGatewayResponse<TAnswer> =
  | Readonly<{ status: 200; answer: TAnswer }>
  | Readonly<{ status: 400; answer: Readonly<{ accepted: false; nodeId: string; code: string; message: string }> }>
  /** autobyteus-290: this node's identity is held back (`node_identity`), so it cannot name itself yet. */
  | Readonly<{ status: 503; answer: Readonly<{ accepted: false; code: string; message: string }> }>;

/** What a delegation handler started (the gateway adds this node's ID): an Agent run, or a Team run with its members. */
export type StartedRunAnswer =
  | Readonly<{ accepted: true; kind: "agent"; agentRunId: string; launches: readonly RemoteAgentLaunch[] }>
  | Readonly<{
      accepted: true; kind: "agent_team"; teamRunId: string; coordinatorAddress: string;
      members: readonly Readonly<{ address: string; agentRunId: string }>[]; launches: readonly RemoteAgentLaunch[];
    }>;

/**
 * A refusal as a handler returns it (with its target when it has one, and for a target no layer covers this node's
 * Model Routing state or the agent its router failed for); the gateway adds this node's ID.
 */
export type PeerHandlerRefusal = Readonly<{
  accepted: false; code: string; message: string; target?: RemoteRefusalTarget;
  modelRouting?: RemoteModelRoutingState; agentName?: string;
  /** autobyteus-771: a start refused for want of a launch names every agent without one (`RemoteRefusalAnswer.needsLaunch`). */
  needsLaunch?: readonly NeedsLaunchEntry[];
}>;

export type DelegatedRunHandler = Readonly<{
  start(request: StartDelegatedRunRequest, from: PeerNode): Promise<StartedRunAnswer | PeerHandlerRefusal>;
}>;
export type RemoteMessageHandler = Readonly<{
  accept(request: DeliverRemoteMessageRequest, from: PeerNode): Promise<Readonly<{ accepted: true; receiverAddress: string | null }> | PeerHandlerRefusal>;
  /** autobyteus-492: a message by run ID only, for a running agent of this node. */
  acceptRunMessage(request: DeliverRunMessageRequest, from: PeerNode): Promise<Readonly<{ accepted: true; receiverAddress: string | null }> | PeerHandlerRefusal>;
}>;
/** autobyteus-261: what this node offers a peer for delegation. */
export type AvailableAgentsHandler = Readonly<{
  list(): Promise<Readonly<{ accepted: true; agents: readonly AvailableCollaboratorEntry[] }> | PeerHandlerRefusal>;
}>;
/** autobyteus-771 DEC-017: what this node can run now, for a peer. */
export type AvailableAgentRuntimesHandler = Readonly<{
  list(request: AvailableAgentRuntimesRequest): Promise<Readonly<{ accepted: true; report: AvailableAgentRuntimesReport }> | PeerHandlerRefusal>;
}>;
/** autobyteus-492: this node's running runs a person started, for a peer (`RunningAgentsListing` with no caller). */
export type RunningAgentsHandler = Readonly<{
  list(): Promise<Readonly<{ accepted: true; agents: readonly RunningAgentEntry[] }> | PeerHandlerRefusal>;
}>;

/** autobyteus-587: the node's received files, as a peer uploads into them (DS-003). */
export type ReceivedFilesHandler = Pick<ReceivedFiles, "status" | "appendPiece">;

/**
 * autobyteus-278: what a peer's owner reads and drives on this node, for runs that peer's delegation started (one
 * owner, `RemoteRunViewProvider`).
 */
export type RemoteRunViewHandler = Readonly<{
  summaries(request: RunSummariesRequest, from: PeerNode): Promise<Readonly<{ accepted: true; runs: readonly RemoteRunSummary[] }> | PeerHandlerRefusal>;
  command(request: OwnerCommandRequest, from: PeerNode): Promise<Readonly<{ accepted: true }> | PeerHandlerRefusal>;
  observe(opening: RunObservationOpening, from: PeerNode, sink: RunObservationSink): Promise<Readonly<{ accepted: true; observation: RunAgentObservation }> | PeerHandlerRefusal>;
  /** autobyteus-461 SR-088: one agent's own stream snapshot, and its numbered frames. */
  agentStreamSnapshot(request: AgentProjectionRequest, from: PeerNode): Promise<Readonly<{ accepted: true; snapshot: unknown; status: unknown }> | PeerHandlerRefusal>;
  observeAgentStream(opening: RunObservationOpening & Readonly<{ agentRunId: string }>, from: PeerNode, sink: RunObservationSink): Promise<Readonly<{ accepted: true; observation: RunAgentObservation }> | PeerHandlerRefusal>;
}>;

/** FU-003: a Team run the caller started for this node's delegation changed its members (`PeerRunMembersReceiver`). */
export type PeerRunMembersHandler = Readonly<{
  apply(request: PeerRunMembersRequest, from: PeerNode): Promise<Readonly<{ accepted: true }> | PeerHandlerRefusal>;
}>;

/**
 * autobyteus-591 DN-2: the delegating node's Task state of a run its delegation started here (one owner,
 * `DelegatedRunStateHandler`): closed is recorded and the run stopped before the answer; open clears the record.
 */
export type DelegatedRunStatesHandler = Readonly<{
  apply(request: DelegatedRunStateRequest, from: PeerNode): Promise<Readonly<{ accepted: true; open: boolean }> | PeerHandlerRefusal>;
}>;

/**
 * The single entry point of every inbound request kind from peer nodes (REQ-114). Before any dispatch, in this order:
 * 1. the node access gate already authenticated the caller as a paired peer by its request signature, and checked
 *    the body against the signed hash (node access model NA-9); `caller` is that identity;
 * 2. `toNodeId` must be this node → `PEER_IDENTITY_MISMATCH`;
 * 3. `fromNodeId` must be the authenticated peer → `PEER_IDENTITY_MISMATCH`;
 * 4. `fromNodeId` must be a peer → `PEER_NOT_REGISTERED` (a node collaborates exactly with its peers, autobyteus-661 D-4);
 * 5. dispatch to the one handler of the request kind.
 * Every answer names this node (`nodeId`), except the 503 refusal while this node's identity is held back.
 */
export class PeerGateway {
  constructor(private readonly dependencies: Readonly<{
    ownNodeId(): Promise<string>;
    peers: Readonly<{ findByNodeId(nodeId: string): Promise<PeerNode | null> }>;
    delegatedRuns: DelegatedRunHandler;
    messages: RemoteMessageHandler;
    availableAgents: AvailableAgentsHandler;
    availableAgentRuntimes: AvailableAgentRuntimesHandler;
    runningAgents: RunningAgentsHandler;
    runViews: RemoteRunViewHandler;
    receivedFiles: ReceivedFilesHandler;
    delegatedRunStates: DelegatedRunStatesHandler;
    peerRunMembers: PeerRunMembersHandler;
  }>) {}

  /**
   * autobyteus-261: a peer asks whether this node takes its requests now. The admission is the whole answer: it is
   * accepted exactly when a delegation from that peer would be admitted. No handler, nothing changes.
   */
  checkAvailability(body: unknown, caller: ClientIdentity | null): Promise<PeerGatewayResponse<AvailabilityAnswer>> {
    return this.admit(body, caller, parseEnvelopeRequest, async () => Object.freeze({ accepted: true as const }));
  }

  /** autobyteus-261: a peer asks what this node offers for delegation (read-only; nothing is created or written). */
  listAvailableAgents(body: unknown, caller: ClientIdentity | null): Promise<PeerGatewayResponse<AvailableAgentsAnswer>> {
    return this.admit(body, caller, parseEnvelopeRequest, () => this.dependencies.availableAgents.list());
  }

  /** autobyteus-771 DEC-017: a peer asks what this node can run now (read-only), with one runtime's settings when named. */
  listAvailableAgentRuntimes(body: unknown, caller: ClientIdentity | null): Promise<PeerGatewayResponse<AvailableAgentRuntimesAnswer>> {
    return this.admit(body, caller, parseAvailableAgentRuntimesRequest, (request) => this.dependencies.availableAgentRuntimes.list(request));
  }

  startDelegatedRun(body: unknown, caller: ClientIdentity | null): Promise<PeerGatewayResponse<StartDelegatedRunAnswer>> {
    return this.admit(body, caller, parseStartRequest, (request, peer) => this.dependencies.delegatedRuns.start(request, peer));
  }

  deliverMessage(body: unknown, caller: ClientIdentity | null): Promise<PeerGatewayResponse<DeliverRemoteMessageAnswer>> {
    return this.admit(body, caller, parseMessageRequest, (request, peer) => this.dependencies.messages.accept(request, peer));
  }

  /** autobyteus-492: a message to a running agent of this node by its run ID only (`/rest/remote/run-messages`). */
  deliverRunMessage(body: unknown, caller: ClientIdentity | null): Promise<PeerGatewayResponse<DeliverRemoteMessageAnswer>> {
    return this.admit(body, caller, parseRunMessageRequest, (request, peer) => this.dependencies.messages.acceptRunMessage(request, peer));
  }

  /**
   * autobyteus-587: what this node holds of a peer's files, and its per-file limit (DS-003, RF-11); autobyteus-834: and
   * whether it can use the shared ones where they are (one of this owner's own nodes may ask).
   */
  receivedFilesStatus(body: unknown, caller: ClientIdentity | null): Promise<PeerGatewayResponse<ReceivedFilesStatusAnswer>> {
    return this.admit(body, caller, parseReceivedFilesStatusRequest, async (request, peer) => {
      const status = await this.dependencies.receivedFiles.status(request.files, request.sharedFiles, peer);
      return "code" in status ? status : { accepted: true as const, ...status };
    });
  }

  /** autobyteus-587: one piece of a peer's file, into this node's received files only (RF-12). */
  receivedFilePiece(piece: unknown, caller: ClientIdentity | null): Promise<PeerGatewayResponse<ReceivedFilePieceAnswer>> {
    return this.admit(piece, caller, parseReceivedFilePieceRequest, async (request) => {
      const received = await this.dependencies.receivedFiles.appendPiece(request);
      return "accepted" in received ? received : { accepted: true as const, ...received };
    });
  }

  /** autobyteus-492: this node's running runs a person started (read-only; nothing is started or written). */
  listRunningAgents(body: unknown, caller: ClientIdentity | null): Promise<PeerGatewayResponse<RunningAgentsAnswer>> {
    return this.admit(body, caller, parseEnvelopeRequest, () => this.dependencies.runningAgents.list());
  }

  /** autobyteus-278: the titles and statuses of runs the caller's delegation started (read-only). */
  runSummaries(body: unknown, caller: ClientIdentity | null): Promise<PeerGatewayResponse<RunSummariesAnswer>> {
    return this.admit(body, caller, parseRunSummariesRequest, (request, peer) => this.dependencies.runViews.summaries(request, peer));
  }

  /** autobyteus-278: a command of the caller's owner for one agent of such a run. */
  ownerCommand(body: unknown, caller: ClientIdentity | null): Promise<PeerGatewayResponse<OwnerCommandAnswer>> {
    return this.admit(body, caller, parseOwnerCommandRequest, (request, peer) => this.dependencies.runViews.command(request, peer));
  }

  /** autobyteus-591 DN-2: the delegating node's Task state of a run its delegation started; answered once applied. */
  deliveredRunState(body: unknown, caller: ClientIdentity | null): Promise<PeerGatewayResponse<DelegatedRunStateAnswer>> {
    return this.admit(body, caller, parseDelegatedRunStateRequest, (request, peer) => this.dependencies.delegatedRunStates.apply(request, peer));
  }

  /** FU-003 (DS-007): a Team run the caller started for this node's delegation changed its members there. */
  peerRunMembers(body: unknown, caller: ClientIdentity | null): Promise<PeerGatewayResponse<PeerRunMembersAnswer>> {
    return this.admit(body, caller, parsePeerRunMembersRequest, (request, peer) => this.dependencies.peerRunMembers.apply(request, peer));
  }

  /**
   * autobyteus-278: the first frame of an observation stream. Accepted, the answer carries the observation, which the
   * socket closes when it closes; the frames go to `sink`.
   */
  openRunObservation(body: unknown, caller: ClientIdentity | null, sink: RunObservationSink) {
    return this.admit(body, caller, parseObservationOpening, (request, peer) => request.agentRunId === undefined
      ? this.dependencies.runViews.observe(request, peer, sink)
      : this.dependencies.runViews.observeAgentStream({ ...request, agentRunId: request.agentRunId }, peer, sink));
  }

  /** autobyteus-461 SR-088: one agent's own stream snapshot, in a run the caller's delegation started (read-only). */
  agentStreamSnapshot(body: unknown, caller: ClientIdentity | null) {
    return this.admit(body, caller, parseAgentProjectionRequest, (request, peer) => this.dependencies.runViews.agentStreamSnapshot(request, peer));
  }

  /** The admission of one request, then its handler; the extension channel's receiver uses it too (autobyteus-834). */
  async admit<TRequest extends RemoteEnvelope, TAccepted extends object>(
    body: unknown,
    caller: ClientIdentity | null,
    parse: (value: unknown) => TRequest,
    handle: (request: TRequest, peer: PeerNode) => Promise<TAccepted | PeerHandlerRefusal>,
  ): Promise<PeerGatewayResponse<(TAccepted & { nodeId: string }) | (PeerHandlerRefusal & { nodeId: string })>> {
    let nodeId: string;
    try {
      nodeId = await this.dependencies.ownNodeId();
    } catch (error) {
      if (!(error instanceof NodeIdentityNotMigratedError)) throw error;
      return { status: 503, answer: { accepted: false, code: REMOTE_REFUSAL.NODE_IDENTITY_NOT_MIGRATED, message: error.message } };
    }
    let request: TRequest;
    try { request = parse(body); }
    catch (error) {
      if (!(error instanceof MalformedRequestError)) throw error;
      return { status: 400, answer: { accepted: false, nodeId, code: REMOTE_REFUSAL.BAD_REQUEST, message: error.message } };
    }
    const refuse = (code: string, message: string) => ({ status: 200 as const, answer: { accepted: false as const, nodeId, code, message } });
    if (request.toNodeId !== nodeId) return refuse(REMOTE_REFUSAL.PEER_IDENTITY_MISMATCH, "This request was meant for another node.");
    if (caller?.kind !== "peer" || caller.nodeId !== request.fromNodeId) {
      return refuse(REMOTE_REFUSAL.PEER_IDENTITY_MISMATCH, "This request does not come from the node it names.");
    }
    const peer = await this.dependencies.peers.findByNodeId(request.fromNodeId);
    if (!peer) return refuse(REMOTE_REFUSAL.PEER_NOT_REGISTERED, "The calling node is not a registered peer of this node.");
    const result = await handle(request, peer);
    return { status: 200, answer: { ...result, nodeId } };
  }
}
