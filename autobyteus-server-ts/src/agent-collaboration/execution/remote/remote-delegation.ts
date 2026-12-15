import type { RuntimeChoice } from "../../runtime-choice/runtime-choice.js";
import type { PendingRemoteStarts } from "./pending-remote-starts.js";
import type { DelegationIndex } from "../../delegation/delegation-index.js";
import type { DelegationSource } from "../task/member-task-capability.js";
import type { TaskDelegation } from "../task/task-delegation.js";
import { assertAgentTeamAddress } from "../../domain/agent-team-address.js";
import type { RemoteAgentPlacement } from "../../collaborators/catalog-delegation.js";
import type { SpawnTaskInput, TaskDelegationOutcome } from "../task/task-delegation-command.js";
import { REMOTE_ROOT_REFUSAL_TEXT } from "./remote-refusal-codes.js";
import type { RemoteAgentLaunch, RemoteRunChannel, RemoteRunChannelAccess } from "./remote-run-channel.js";
import { launchNotesOf } from "../../collaborators/launch-configuration-notes.js";
import { getAgentTeamAddressBasename } from "../../domain/agent-team-address.js";
import { peerRunIdOf, peerRunLinksOf, type PeerRunLink } from "./peer-run-link.js";

/** Notes for a peer's launches: one line per agent the peer's Model Router chose for, one per skipped layer. */
const remoteLaunchNotes = (launches: readonly RemoteAgentLaunch[]): string[] => launchNotesOf(launches.map((launch) => ({
  name: getAgentTeamAddressBasename(launch.address) ?? launch.address,
  subject: "agent" as const,
  launch: { runtimeKind: launch.runtimeKind, llmModelIdentifier: launch.llmModelIdentifier },
  source: launch.source,
})));

/** A remote placement before its work is prepared: the peer and the address there. */
export type RemotePlacementTarget = Omit<RemoteAgentPlacement, "work">;


/**
 * Delegations to a peer node (DS-001, CM-10), on the tool path (autobyteus-461 SR-049): the peer and address
 * (`delegationPlacement`), then `TaskDelegation.toPeerRun`, which records the peer's run in its Task entry; the sender's
 * root is told of the new peer run. Created by the composition root (SR-047 step 8).
 */
export class RemoteDelegation {

  constructor(private readonly options: Readonly<{
    delegation: Pick<TaskDelegation, "toPeerRun">;
    tree: Pick<DelegationIndex, "peerChildrenOf">;
    channel: RemoteRunChannelAccess;
    /** autobyteus-771 UC-007: a start the peer refused for want of a launch waits at the delegating node's card. */
    pendingStarts: Pick<PendingRemoteStarts, "create">;
  }>) {}

  /**
   * `delegate_task` with `node` (DEC-111): resolves the peer by this owner's label and returns the remote placement for the
   * root's lifecycle. A saved Task (`task_id`) goes too, with its context files (autobyteus-587 DEC-009: `toPeerRun`).
   */
  async delegationPlacement(input: SpawnTaskInput & Readonly<{ node: string }>): Promise<RemotePlacementTarget | TaskDelegationOutcome> {
    const channel = this.channel();
    if (!channel) return { delegated: false, message: REMOTE_ROOT_REFUSAL_TEXT.off };
    const peer = await channel.findPeer(input.node);
    if ("accepted" in peer) return { delegated: false, message: peer.message };
    let address;
    try { address = assertAgentTeamAddress(input.recipient_address.trim()); }
    catch { return { delegated: false, message: `"${input.recipient_address}" is not an address: an Agent's address begins with '/'.` }; }
    return Object.freeze({ kind: "remote_agent", address, peer });
  }

  /**
   * `delegate_task` with `node`: the peer and address, then `TaskDelegation.toPeerRun` with the input without `node`
   * (autobyteus-461: the run's relationship is its Task entry, not a link in this run). A delegated result names the
   * peer (CM-11) and carries the peer's launch notes (REQ-009), as for a run on this node.
   */
  async delegate(input: SpawnTaskInput & Readonly<{ node: string }>, source: DelegationSource,
    runtimeChoice: Omit<RuntimeChoice, "chooser"> | null = null): Promise<TaskDelegationOutcome> {
    const placement = await this.delegationPlacement(input);
    if (!("kind" in placement)) return placement;
    const { node: _node, ...local } = input;
    // autobyteus-771 DEC-017: the delegator's explicit `runtime_model` goes to the peer as layer 1 there.
    const launches = runtimeChoice ? { ...runtimeChoice, chooser: getAgentTeamAddressBasename(source.sender.memberAddress) ?? source.sender.memberAddress } : null;
    const started = await this.options.delegation.toPeerRun({ sender: source.sender, senderRun: source.senderRun, spawn: local as SpawnTaskInput, placement, launches });
    const { outcome } = started;
    if (!outcome.delegated && "launchNeeded" in outcome && outcome.launchNeeded) {
      const { node, needsLaunch } = outcome.launchNeeded;
      // DEC-021: an explicit choice bypasses routing for this delegation, not for the node.
      if (launches) {
        const missing = needsLaunch.map(({ name, address }) => `${name} (${address})`).join(", ");
        const peer = JSON.stringify(node);
        return { delegated: false,
          message: `Not started on node ${peer}. Your explicit runtime_model bypasses Model Routing for this delegation. `
            + `These agents have no usable default: ${missing}. `
            + `Check list_available_agent_runtimes({node: ${peer}}), complete runtime_model.members for these agents and delegate again.` };
      }
      // UC-007: only a delegation without an explicit choice waits for the person.
      const pending = await this.options.pendingStarts.create({ sender: source.sender, senderRun: source.senderRun, peer: placement.peer,
        address: placement.address, spawn: local as SpawnTaskInput, needsLaunch });
      const target = getAgentTeamAddressBasename(placement.address) ?? placement.address;
      const count = pending.needsLaunch.length;
      return { delegated: false, pending: { pendingStartId: pending.id, node: placement.peer.name, target },
        message: `Waiting for the person to choose a runtime for ${target} on node "${placement.peer.name}" (${count} agent${count === 1 ? "" : "s"}). You will be told when it starts or is cancelled; do not delegate it again.` };
    }
    if (!outcome.delegated) return outcome;
    const notes = remoteLaunchNotes(started.launches);
    return { ...outcome, ...(notes.length ? { launchNotes: notes } : {}) };
  }

  private channel(): RemoteRunChannel | null {
    return this.options.channel();
  }
}
