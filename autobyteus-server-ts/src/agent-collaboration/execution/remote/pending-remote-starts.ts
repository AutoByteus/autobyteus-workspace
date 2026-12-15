import { randomBytes } from "node:crypto";
import type { AvailableAgentRuntimesReport } from "../../../available-agent-runtimes/available-agent-runtimes-report.js";
import { getAgentTeamAddressBasename } from "../../domain/agent-team-address.js";
import type { RuntimeChoice } from "../../runtime-choice/runtime-choice.js";
import type { CollaborationMemberExecutionIdentity, RootExecutionIdentity } from "../domain/root-execution-identity.js";
import type { SpawnTaskInput } from "../task/task-delegation-command.js";
import type { TaskDelegation } from "../task/task-delegation.js";
import type { DelegationNotices } from "./delegation-notices.js";
import type { PendingRemoteStartLog, PendingRemoteStartRecord } from "./pending-remote-start-log.js";
import type { NeedsLaunchEntry, PeerNodeRef, RemoteRunChannelAccess } from "./remote-run-channel.js";

/** One launch the person chose on the card for an agent that needs one. */
export type ChosenRemoteLaunch = Readonly<{ address: string; runtimeKind: string; llmModelIdentifier: string; llmConfig: Readonly<Record<string, unknown>> | null }>;

/** What a Start or Cancel did; `refused` names why nothing changed. */
export type PendingStartAction =
  | Readonly<{ kind: "started"; record: PendingRemoteStartRecord }>
  | Readonly<{ kind: "cancelled"; record: PendingRemoteStartRecord }>
  | Readonly<{ kind: "waiting"; record: PendingRemoteStartRecord }>
  | Readonly<{ kind: "refused"; reason: string }>;

/** The note a start left `starting` at a restart gets (W7: the peer start is not idempotent; this is said, not hidden). */
const MAY_HAVE_STARTED = (node: string): string =>
  `The last Start may have started the run on node "${node}"; check its runs before starting again.`;

/** The person's launches as the start request's explicit launches: the target itself, or a Team's members by name. */
const asRuntimeChoice = (record: PendingRemoteStartRecord, launches: readonly ChosenRemoteLaunch[]): RuntimeChoice => {
  const request = (launch: ChosenRemoteLaunch) => ({ runtime: launch.runtimeKind, model: launch.llmModelIdentifier,
    ...(launch.llmConfig && Object.keys(launch.llmConfig).length ? { settings: launch.llmConfig } : {}) });
  const whole = launches.find((launch) => launch.address === record.address);
  return {
    chooser: "the person",
    whole: whole ? request(whole) : null,
    members: launches.filter((launch) => launch.address !== record.address)
      .map((launch) => ({ name: getAgentTeamAddressBasename(launch.address) ?? launch.address, request: request(launch) })),
  };
};

const targetName = (record: PendingRemoteStartRecord): string => getAgentTeamAddressBasename(record.address) ?? record.address;

/**
 * The delegations held at the delegation card (autobyteus-771 UC-007, contract § 5): created when a peer refused a start
 * for want of a launch, read by the card, and ended by the person's Start (the peer starts with the chosen launches as
 * layer 1) or Cancel. The first action wins: an in-process claim per start is taken before its `starting` line is written
 * (W4), and the line survives a restart, after which a start left `starting` waits again with the "may have started"
 * note (W7). No timeout. The delegating agent is told what became of it (`DelegationNotices`); when the delegating run
 * was deleted, Start and Cancel close it as `cancelled` without a notice.
 */
export class PendingRemoteStarts {
  private readonly records = new Map<string, PendingRemoteStartRecord>();
  private readonly claims = new Set<string>();
  private readonly newId: () => string;
  private readonly now: () => Date;

  constructor(private readonly dependencies: Readonly<{
    log: Pick<PendingRemoteStartLog, "append" | "readAll">;
    delegation: Pick<TaskDelegation, "toPeerRun">;
    channel: RemoteRunChannelAccess;
    notices: Pick<DelegationNotices, "tell">;
    /** Whether the delegating run still exists (its run folder), read without restoring it. */
    delegatingRunExists(run: RootExecutionIdentity): Promise<boolean>;
    newId?: () => string;
    now?: () => Date;
  }>) {
    this.newId = dependencies.newId ?? (() => `ps_${randomBytes(5).toString("hex")}`);
    this.now = dependencies.now ?? (() => new Date());
  }

  /** Reads the held starts at start-up; a start left `starting` waits again, with the "may have started" note (W7). */
  async load(): Promise<void> {
    for (const record of (await this.dependencies.log.readAll()).values()) {
      this.records.set(record.id, record);
      if (record.status === "starting") await this.write({ ...record, status: "waiting", lastError: MAY_HAVE_STARTED(record.peer.name) });
    }
  }

  /** Holds a refused start (W1): the delegation waits at its card. */
  async create(input: Readonly<{
    sender: CollaborationMemberExecutionIdentity; senderRun: RootExecutionIdentity; peer: PeerNodeRef; address: string;
    spawn: SpawnTaskInput; needsLaunch: readonly NeedsLaunchEntry[];
  }>): Promise<PendingRemoteStartRecord> {
    return this.write({ id: this.newId(), at: "", ...input, status: "waiting", choice: null, result: null, lastError: null, noticeUndelivered: null });
  }

  /** The held starts of one delegating agent's run, newest first (every status: the card shows how each ended). */
  forDelegatingAgent(agentRunId: string): readonly PendingRemoteStartRecord[] {
    return [...this.records.values()].filter((record) => record.sender.agentRunId === agentRunId)
      .sort((left, right) => right.at.localeCompare(left.at));
  }

  get(id: string): PendingRemoteStartRecord | null {
    return this.records.get(id) ?? null;
  }

  /**
   * What the peer can run now (read live, not stored: its runtimes change), for the card's selectors; with `runtime`,
   * that runtime's models with their settings.
   */
  async options(id: string, runtime?: string): Promise<Readonly<{ report: AvailableAgentRuntimesReport }> | Readonly<{ error: string }>> {
    const record = this.records.get(id);
    if (!record) return { error: "This delegation is no longer waiting." };
    const channel = this.dependencies.channel();
    if (!channel) return { error: "Remote collaboration is not available on this node." };
    const answer = await channel.availableAgentRuntimes(record.peer.nodeId, runtime);
    return answer.accepted ? { report: answer.report } : { error: answer.message };
  }

  /** The person's Start (W1, W3, W4): the peer starts with the chosen launches; a refusal keeps it waiting with why. */
  async start(id: string, launches: readonly ChosenRemoteLaunch[]): Promise<PendingStartAction> {
    const claimed = this.claim(id);
    if ("reason" in claimed) return { kind: "refused", reason: claimed.reason };
    try {
      const gone = await this.closeIfGone(claimed.record);
      if (gone) return gone;
      const needed = new Set(claimed.record.needsLaunch.map(need => need.address));
      if (!needed.size || launches.length !== needed.size || !launches.every(launch => needed.delete(launch.address))) {
        return { kind: "refused", reason: "Choose one launch for each listed agent." };
      }
      const choice = asRuntimeChoice(claimed.record, launches);
      const starting = await this.write({ ...claimed.record, status: "starting", choice, lastError: null });
      const { outcome, members } = await this.dependencies.delegation.toPeerRun({ sender: starting.sender, senderRun: starting.senderRun, spawn: starting.spawn,
        placement: { kind: "remote_agent", address: starting.address as never, peer: starting.peer }, launches: choice });
      if (!outcome.delegated) {
        const needsLaunch = "launchNeeded" in outcome && outcome.launchNeeded ? outcome.launchNeeded.needsLaunch : starting.needsLaunch;
        return { kind: "waiting", record: await this.write({ ...starting, status: "waiting", needsLaunch, lastError: outcome.message }) };
      }
      const started = await this.write({ ...starting, status: "started", result: outcome.delegatedRun, ...(members ? { members } : {}) });
      const roster = members?.map(member => `${member.address}: ${member.agentRunId}`).join(", ");
      const run = outcome.delegatedRun.kind === "agent" ? `run ${outcome.delegatedRun.agentRunId}`
        : `team run ${outcome.delegatedRun.teamRunId} (coordinator run ${outcome.delegatedRun.teamCoordinatorAgentRunId}${roster ? "; members " + roster : ""})`;
      const task = "task_id" in started.spawn && started.spawn.task_id ? ` for Task ${started.spawn.task_id}` : outcome.taskId ? ` for Task ${outcome.taskId}` : "";
      return { kind: "started", record: await this.tellAndKeep(started, `${targetName(started)} started on node "${started.peer.name}"${task}: ${run}.`) };
    } finally {
      this.claims.delete(id);
    }
  }

  /** The person's Cancel (W5): nothing starts; the delegating agent is told. */
  async cancel(id: string): Promise<PendingStartAction> {
    const claimed = this.claim(id);
    if ("reason" in claimed) return { kind: "refused", reason: claimed.reason };
    try {
      const gone = await this.closeIfGone(claimed.record);
      if (gone) return gone;
      const cancelled = await this.write({ ...claimed.record, status: "cancelled" });
      return { kind: "cancelled", record: await this.tellAndKeep(cancelled,
        `The person cancelled the delegation of ${targetName(cancelled)} to node "${cancelled.peer.name}". Nothing was started.`) };
    } finally {
      this.claims.delete(id);
    }
  }

  /** The first action wins: taken before the `starting` or `cancelled` line is written (W4). */
  private claim(id: string): Readonly<{ record: PendingRemoteStartRecord }> | Readonly<{ reason: string }> {
    const record = this.records.get(id);
    if (!record) return { reason: "This delegation is no longer waiting." };
    if (this.claims.has(id) || record.status === "starting") return { reason: "It is already starting." };
    if (record.status !== "waiting") return { reason: record.status === "started" ? "It was already started." : "It was already cancelled." };
    this.claims.add(id);
    return { record };
  }

  /** A start whose delegating run was deleted: closed as `cancelled`, nobody to tell (contract § 5). */
  private async closeIfGone(record: PendingRemoteStartRecord): Promise<PendingStartAction | null> {
    if (await this.dependencies.delegatingRunExists(record.senderRun)) return null;
    return { kind: "cancelled", record: await this.write({ ...record, status: "cancelled", lastError: "The delegating run no longer exists." }) };
  }

  /** Tells the delegating agent; a notice that could not be delivered is kept with why (the card shows it; no retry). */
  private async tellAndKeep(record: PendingRemoteStartRecord, text: string): Promise<PendingRemoteStartRecord> {
    const told = await this.dependencies.notices.tell(record.senderRun, record.sender.agentRunId, text);
    return told.delivered ? record : this.write({ ...record, noticeUndelivered: told.reason });
  }

  private async write(record: PendingRemoteStartRecord): Promise<PendingRemoteStartRecord> {
    const stamped = Object.freeze({ ...record, at: this.now().toISOString() });
    await this.dependencies.log.append(stamped);
    this.records.set(stamped.id, stamped);
    return stamped;
  }
}
