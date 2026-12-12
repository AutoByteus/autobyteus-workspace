import { choiceTargetOfSnapshot } from "../../agent-collaboration/runtime-choice/runtime-choice-matching.js";
import type { RuntimeChoice } from "../../agent-collaboration/runtime-choice/runtime-choice.js";
import { CollaborationContractError } from "../../agent-collaboration/domain/collaboration-contract-error.js";
import { NOT_AN_AGENT_OF_THIS_RUN, type CrossRunAcceptInput } from "../../agent-collaboration/communication/cross-run-accept-input.js";
import type { WorkPacket } from "../../agent-collaboration/execution/task/task-delegation.js";
import { reachingAddressOf } from "../../agent-collaboration/collaborators/message-recipient-resolution.js";
import {
  delegationTargetUnavailableMessage,
  formerMemberRefusalMessage,
  messageTargetNotFoundMessage,
  ownTeamDelegationRefusedMessage,
  selfDelegationRefusedMessage,
} from "../../agent-collaboration/collaborators/collaborator-errors.js";
import type { AgentTeamAddress } from "../../agent-collaboration/domain/agent-team-address.js";
import { ContainedTeamAddressSpace } from "../container/contained-team-address-space.js";
import type { DelegationWork } from "../../model-routing/domain/model-routing-types.js";
import type { AgentOperationResult } from "../../agent-execution/domain/agent-operation-result.js";
import { getAgentTeamAddressBasename } from "../../agent-collaboration/domain/agent-team-address.js";
import {
  createCollaborationMemberExecutionIdentity,
  createTeamRootExecutionIdentity,
  type CollaborationMemberExecutionIdentity,
} from "../../agent-collaboration/execution/domain/root-execution-identity.js";
import { resolveMessageRecipient } from "../../agent-collaboration/collaborators/message-recipient-resolution.js";
import { resolveDelegationPlacement } from "../../agent-collaboration/collaborators/catalog-delegation.js";
import type { AvailableCollaborator } from "../../agent-collaboration/collaborators/collaborator-candidate-policy.js";
import type { RootCommunicationEngine } from "../../agent-collaboration/execution/communication/root-communication-engine.js";
import {
  buildDeliveryEndpointForParticipant,
  type InterAgentMessageDeliveryIntent,
  type InterAgentMessageParticipant,
} from "../domain/inter-agent-message-delivery.js";
import type { TeamExecutionIndex } from "./team-execution-index.js";
import { TeamRecipientResolver } from "./team-recipient-resolver.js";
import type { TeamDelegationPlacement } from "./resolved-team-recipient.js";
import type { TeamRunCollaborators } from "./team-run-collaborators.js";
import { REFERENCE_FILE_REFUSAL_TEXT, REMOTE_REFUSAL, remoteTargetNotRunning } from "../../agent-collaboration/execution/remote/remote-refusal-codes.js";
import type { ReceivedFilesPlacement } from "../../agent-collaboration/execution/remote/transferred-files.js";
import { unlinkedRunEndpoint } from "../../agent-collaboration/execution/remote/remote-endpoint.js";
import type { PeerRunMessageInput } from "../../agent-collaboration/execution/services/active-collaboration-root-directory.js";
import type { RemoteInboundMessage, RemoteInboundWorkPacket, RemoteRunLinks } from "../../agent-collaboration/execution/remote/remote-run-links.js";
import { buildTaskAssigneeWorkPacket } from "../../agent-collaboration/execution/task/task-execution-input.js";
import type { AgentInputUserMessage } from "autobyteus-ts/agent/message/agent-input-user-message.js";
import type { RemoteMessageSend } from "../../agent-collaboration/execution/remote/remote-message-send.js";
import type { AgentRunInputOptions } from "../../agent-execution/input/agent-run-input-contract.js";
import { postAsNotice } from "../../agent-execution/input/post-as-notice.js";

/** A member's input path, the root's `post_message` command with its post options (autobyteus-677 S-2). */
export type TeamMemberPost = (message: AgentInputUserMessage, agentRunId: string, postOptions: AgentRunInputOptions) => Promise<AgentOperationResult>;

/** A work packet is the member's input, shown as its "New task" notice once forwarded (autobyteus-677 S-2). */
const postWorkPacket = (post: TeamMemberPost, agentRunId: string, packet: AgentInputUserMessage): Promise<AgentOperationResult> =>
  postAsNotice((message, postOptions) => post(message, agentRunId, postOptions), packet);

const notLinked: AgentOperationResult = Object.freeze({ accepted: false, code: REMOTE_REFUSAL.TARGET_NOT_PERMITTED, message: "That run is not linked with the sender." });

export type ExactTeamAgentMessageInput = Readonly<{
  sender: InterAgentMessageParticipant;
  targetAgentRunId: string;
  content: string;
  messageType?: string | null;
  referenceFiles?: readonly string[] | null;
}>;

/**
 * The Team root's message and delegation addressing (DS-001, DS-002). Every method runs
 * inside the root's materialization gate, held by the caller. Messaging only resolves; it never
 * creates a run.
 */
export class TeamRunMessageDelivery {
  private readonly recipients = new TeamRecipientResolver();

  constructor(private readonly options: Readonly<{
    rootTeamRunId: string;
    getIndex(): TeamExecutionIndex;
    collaborators: TeamRunCollaborators;
    communication: RootCommunicationEngine;
    authorizeIdentity(identity: CollaborationMemberExecutionIdentity): void;
    isLiveAgent(agentRunId: string): boolean;
    remoteLinks: RemoteRunLinks;
    remoteSend: RemoteMessageSend;
    /** autobyteus-587: where files from another node land, in a member's own folder. */
    receivedFiles: ReceivedFilesPlacement;
    memberFolderOf(agentRunId: string): Promise<string>;
  }>) {}

  /** A Team unit's one tool-facing address boundary (design R-1'', R-1'''), from its tree; `null` outside any Org. */
  private addressSpace(): ContainedTeamAddressSpace | null {
    return ContainedTeamAddressSpace.of(this.options.getIndex().tree.containedIn);
  }

  /** DS-2: a message from another run of this node, for a member of this team run; the member is woken or restored first. */
  acceptFromRun(input: CrossRunAcceptInput): Promise<AgentOperationResult> {
    const receiver = this.options.getIndex().getAgent(input.message.receiverAgentRunId);
    if (!receiver) return Promise.resolve(NOT_AN_AGENT_OF_THIS_RUN(input.message.receiverAgentRunId));
    return this.options.communication.acceptFromRun({ ...input,
      receiverIdentity: this.identityFor(receiver.address, receiver.agentRunId),
      receiverDisplayName: getAgentTeamAddressBasename(receiver.address) ?? receiver.agentRunId });
  }

  /** DS-004: `send_message_to(node, run ID)` from a member to an agent of a peer node (`RemoteMessageSend` chooses the endpoint). */
  deliverToPeerRun(input: PeerRunMessageInput): Promise<AgentOperationResult> {
    const sender = input.sender.identity;
    this.options.authorizeIdentity(sender);
    return this.options.remoteSend.sendToPeerRun({ sender, nodeId: input.nodeId, targetAgentRunId: input.targetAgentRunId,
      content: input.content, messageType: input.messageType, referenceFiles: input.referenceFiles, files: input.files });
  }

  /** DS-004 on the receiving node: a peer agent's message by run ID only, for a member while it runs (never woken, DEC-003). */
  acceptPeerRunMessage(input: RemoteInboundMessage): Promise<AgentOperationResult> {
    const receiver = this.options.getIndex().getAgent(input.message.receiverAgentRunId);
    if (!receiver || !this.options.isLiveAgent(receiver.agentRunId)) return Promise.resolve(remoteTargetNotRunning(input.message.receiverAgentRunId));
    return this.options.communication.acceptFromRemote({
      message: input.message,
      endpoint: unlinkedRunEndpoint({ nodeId: input.fromNodeId, agentRunId: input.message.senderAgentRunId, pairedAgentRunId: receiver.agentRunId }),
      receiverIdentity: this.identityFor(receiver.address, receiver.agentRunId),
      receiverDisplayName: getAgentTeamAddressBasename(receiver.address) ?? receiver.agentRunId,
      senderNodeName: input.fromNodeName, senderAddress: input.senderAddress, files: input.files,
    });
  }

  /** The inbound order: the link check, then the paired agent is woken or restored (N-8), then the engine admits it. */
  acceptRemoteMessage(input: RemoteInboundMessage): Promise<AgentOperationResult> {
    const endpoint = this.options.remoteLinks.inboundEndpoint(input.fromNodeId, input.message.senderAgentRunId, input.message.receiverAgentRunId);
    // The endpoint admitted the message's target as one of its paired agents (N-301): it is the receiver.
    const receiver = endpoint ? this.options.getIndex().getAgent(input.message.receiverAgentRunId) : null;
    if (!endpoint || !receiver) return Promise.resolve(notLinked);
    return this.options.communication.acceptFromRemote({
      message: input.message,
      endpoint,
      receiverIdentity: this.identityFor(receiver.address, receiver.agentRunId),
      receiverDisplayName: getAgentTeamAddressBasename(receiver.address) ?? receiver.agentRunId,
      senderNodeName: input.fromNodeName, senderAddress: input.senderAddress, files: input.files,
    });
  }

  /**
   * N-6 for a Team run a peer started (autobyteus-247 G-8): the link check (from the delegator on its node, for the
   * coordinator), its files placed in the coordinator's own folder (autobyteus-587), then the task notification naming
   * the node and the files' received paths, posted as the coordinator's input (it starts the coordinator). Called outside
   * the gate: `post` is the root's own input path, which takes it.
   */
  async acceptRemoteWorkPacket(input: RemoteInboundWorkPacket, coordinatorAgentRunId: string,
    post: TeamMemberPost): Promise<AgentOperationResult> {
    if (input.targetAgentRunId !== coordinatorAgentRunId
      || !this.options.remoteLinks.admitsWorkPacket(input.fromNodeId, input.senderAgentRunId, input.targetAgentRunId)) return notLinked;
    const files = this.options.receivedFiles.planFor({ agentFolder: await this.options.memberFolderOf(coordinatorAgentRunId),
      senderAgentRunId: input.senderAgentRunId, files: input.files });
    const placed = await files.place();
    if (!placed.ok) return { accepted: false, code: REMOTE_REFUSAL.REFERENCE_FILE_CHECK_FAILED, message: REFERENCE_FILE_REFUSAL_TEXT.notReceived(placed.name) };
    return postWorkPacket(post, coordinatorAgentRunId, buildTaskAssigneeWorkPacket({ delegator: { agentRunId: input.senderAgentRunId }, delegatorAddress: null,
      delegatorNode: input.fromNodeName, description: input.description, referenceFiles: files.paths }));
  }

  /** DS-1: the work packet of a local delegation that created this team run: the coordinator's first input. */
  acceptWorkPacket(packet: WorkPacket, coordinatorAgentRunId: string,
    post: TeamMemberPost): Promise<AgentOperationResult> {
    return postWorkPacket(post, coordinatorAgentRunId, buildTaskAssigneeWorkPacket({ delegator: packet.delegator, delegatorAddress: packet.delegatorAddress, description: packet.description,
      comments: packet.comments, ...(packet.task ? { task: packet.task } : {}), referenceFiles: packet.referenceFiles }));
  }

  /** `send_message_to(address)`: the sender's own instance, then run-wide standing instances; else not found. */
  async deliverToAddress(intent: InterAgentMessageDeliveryIntent): Promise<AgentOperationResult> {
    if (intent.rootTeamRunId !== this.options.rootTeamRunId) {
      return { accepted: false, code: "COLLABORATION_ROOT_MISMATCH", message: "Message root does not match the selected RootTeamRun." };
    }
    const sender = intent.sender.participant.identity;
    this.options.authorizeIdentity(sender);
    const given = this.recipients.requireNonRootAddress(intent.recipientAddress);
    const space = this.addressSpace();
    const target = resolveMessageRecipient({
      port: () => this.options.getIndex(),
      senderAgentRunId: sender.agentRunId,
      address: space ? this.teamSpaceRecipient(space, given) : given,
    }).receiver;
    const result = await this.deliverIntent({
      intent,
      receiverIdentity: this.identityFor(target.address, target.agentRunId),
      receiverDisplayName: getAgentTeamAddressBasename(target.address) ?? target.agentRunId,
      senderAddress: this.shown(reachingAddressOf(this.options.getIndex(), target.agentRunId, sender)),
    });
    // Out (R-1''): a Team unit's member is shown the address it used (`P` for its coordinator, as in the Org before).
    return space && result.accepted ? { ...result, agentAddress: given } : result;
  }

  /**
   * In (R-1'', R-1'''): a Team unit's member's `send_message_to` address in team space: `P/x` → its teammate `/x`; `P` →
   * its coordinator (as in the Org before). Any other address is Org space: not this run's (the container answers it,
   * step 2). A teammate that left, or none, is refused naming the address the agent gave.
   */
  private teamSpaceRecipient(space: ContainedTeamAddressSpace, given: AgentTeamAddress): AgentTeamAddress {
    const read = space.input(given);
    const index = this.options.getIndex();
    if (read.kind === "own_team") return index.tree.rootTeam.coordinatorAddress;
    if (read.kind === "member" && index.getMessagePlacement(read.teamAddress)) return read.teamAddress;
    if (read.kind === "member" && index.formerMemberAt(read.teamAddress)) {
      throw new CollaborationContractError("COLLABORATION_TARGET_NOT_FOUND", formerMemberRefusalMessage(given));
    }
    throw new CollaborationContractError("COLLABORATION_TARGET_NOT_FOUND", messageTargetNotFoundMessage(given));
  }

  /** Out (R-1''): a team-space address as a Team unit's agents are shown it; unchanged outside any Org. */
  private shown<T extends string | null>(address: T): T {
    const space = this.addressSpace();
    return (space && address !== null ? space.toOrg(address) : address) as T;
  }

  /** `send_message_to(run ID)`: existing executions only; never brings anything in. */
  async deliverToRunId(input: ExactTeamAgentMessageInput): Promise<AgentOperationResult> {
    this.options.authorizeIdentity(input.sender.identity);
    const execution = this.options.getIndex().getAgent(input.targetAgentRunId.trim());
    const former = execution ? null : this.options.getIndex().formerMemberByRunId(input.targetAgentRunId.trim());
    // REQ-009: a member that left the team is not reached by its run ID either.
    if (former) return { accepted: false, code: "COLLABORATION_TARGET_NOT_FOUND", message: formerMemberRefusalMessage(this.shown(former.address)) };
    if (!execution) {
      return { accepted: false, code: "TARGET_AGENT_RUN_NOT_FOUND", message: `Exact AgentRun target '${input.targetAgentRunId}' is not in root '${this.options.rootTeamRunId}'.` };
    }
    const receiver = this.identityFor(execution.address, execution.agentRunId);
    const result = await this.deliverIntent({
      intent: {
        rootTeamRunId: this.options.rootTeamRunId,
        sender: buildDeliveryEndpointForParticipant(input.sender),
        recipientAddress: execution.address,
        content: input.content,
        messageType: input.messageType,
        referenceFiles: input.referenceFiles ? [...input.referenceFiles] : null,
      },
      receiverIdentity: receiver,
      receiverDisplayName: getAgentTeamAddressBasename(receiver.memberAddress) ?? receiver.agentRunId,
      senderAddress: this.shown(reachingAddressOf(this.options.getIndex(), receiver.agentRunId, input.sender.identity)),
    });
    return result.accepted && result.agentAddress ? { ...result, agentAddress: this.shown(result.agentAddress) } : result;
  }

  /** `delegate_task(address)`: refuses the sender's own Team (CM-1), then a configured Agent (the team's, else one step 2 reaches), then the catalog. */
  resolveDelegationPlacement(sender: CollaborationMemberExecutionIdentity, recipientAddress: string, work: DelegationWork, newDelegatedRunFolder: string | null, choice: RuntimeChoice | null): Promise<TeamDelegationPlacement> {
    const address = this.recipients.requireNonRootAddress(recipientAddress);
    const space = this.addressSpace();
    return resolveDelegationPlacement({
      port: space ? { agentAddressOf: () => null, isOwnTeamAddress: () => false } : this.options.getIndex(),
      senderAgentRunId: sender.agentRunId,
      address,
      newDelegatedRunFolder,
      resolveInRun: () => this.inRunPlacementAt(sender, address, space),
      choice,
      chooseOnSnapshot: input => this.options.collaborators.chooseOnSnapshot(input),
      catalogSource: (workspaceRootPath, choice) => this.options.collaborators.catalogTaskSource({ address, senderRunId: sender.agentRunId, work, workspaceRootPath, choice }),
    });
  }

  async describeTeam(sender: CollaborationMemberExecutionIdentity, address: string) {
    const team = (await this.listAvailableAgents(sender)).find(item => item.address === address && item.kind === "agent_team");
    return team ? this.delegationTargetAt(sender, team.address) : null;
  }

  private async delegationTargetAt(sender: CollaborationMemberExecutionIdentity, address: AgentTeamAddress) {
    try {
      const placement = await this.inRunPlacementAt(sender, address);
      return placement.kind === "agent_team" ? choiceTargetOfSnapshot(address, placement.source) : null;
    } catch (error) {
      if (!(error instanceof CollaborationContractError) || error.code !== "COLLABORATION_TARGET_NOT_FOUND") throw error;
      return this.options.collaborators.catalogChoiceTarget(address);
    }
  }

  private async inRunPlacementAt(sender: CollaborationMemberExecutionIdentity, address: AgentTeamAddress,
    space = this.addressSpace()): Promise<TeamDelegationPlacement> {
    if (space) {
      // A contained team uses Org addresses. P and P/x are its own team; P/self is the sender.
      const read = space.input(address);
      if (read.kind === "member" && read.teamAddress === this.options.getIndex().agentAddressOf(sender.agentRunId)) {
        throw new CollaborationContractError("COLLABORATION_SELF_TARGET_REJECTED", selfDelegationRefusedMessage(address));
      }
      if (read.kind !== "org") throw new CollaborationContractError("COLLABORATION_SELF_TARGET_REJECTED", ownTeamDelegationRefusedMessage(address));
      const reached = await this.options.collaborators.reachedPlacementAt(address);
      if (reached) return reached;
      throw new CollaborationContractError("COLLABORATION_TARGET_NOT_FOUND", delegationTargetUnavailableMessage(address));
    }
    try {
      return this.recipients.resolveInRunDelegationPlacement(this.options.getIndex(), address);
    } catch (error) {
      if (!(error instanceof CollaborationContractError) || error.code !== "COLLABORATION_TARGET_NOT_FOUND") throw error;
      const reached = await this.options.collaborators.reachedPlacementAt(address);
      if (reached) return reached;
      throw error;
    }
  }

  /** `list_available_agents` (DS-001): read-only. */
  listAvailableAgents(sender: CollaborationMemberExecutionIdentity): Promise<readonly AvailableCollaborator[]> {
    this.options.authorizeIdentity(sender);
    return this.options.collaborators.listAvailable();
  }

  /** One Team delivery intent, as the engine's same-root `deliver` takes it. */
  private deliverIntent(input: Readonly<{
    intent: InterAgentMessageDeliveryIntent;
    receiverIdentity: CollaborationMemberExecutionIdentity;
    receiverDisplayName: string;
    /** The sender's address as the receiver can use it (design T-5); null otherwise. */
    senderAddress: string | null;
  }>): Promise<AgentOperationResult> {
    return this.options.communication.deliver({
      senderIdentity: input.intent.sender.participant.identity,
      senderDisplayName: input.intent.sender.participant.displayName,
      senderAddress: input.senderAddress,
      receiverIdentity: input.receiverIdentity,
      receiverDisplayName: input.receiverDisplayName,
      content: input.intent.content,
      messageType: input.intent.messageType,
      referenceFiles: input.intent.referenceFiles,
    });
  }

  private identityFor(memberAddress: CollaborationMemberExecutionIdentity["memberAddress"], agentRunId: string) {
    return createCollaborationMemberExecutionIdentity({
      root: createTeamRootExecutionIdentity(this.options.rootTeamRunId), memberAddress, agentRunId,
    });
  }
}
