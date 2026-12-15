import { SealedJsonlLog } from "../../../utils/sealed-jsonl-log.js";
import type { CollaborationMemberExecutionIdentity, RootExecutionIdentity } from "../domain/root-execution-identity.js";
import type { DelegatedRun, SpawnTaskInput } from "../task/task-delegation-command.js";
import type { RuntimeChoice } from "../../runtime-choice/runtime-choice.js";
import type { NeedsLaunchEntry, PeerNodeRef, RemoteStartedTeamMember } from "./remote-run-channel.js";

export type PendingRemoteStartStatus = "waiting" | "starting" | "started" | "cancelled";

/**
 * One delegation held at the delegation card (autobyteus-771 UC-007; contract § 7 "Pending remote start"): who delegated
 * (the sender and its root, as `toPeerRun` needs them), the peer and address, the delegation's input, the agents that need
 * a launch with the peer's proposals, and where it stands. Latest line per `id` wins.
 */
export type PendingRemoteStartRecord = Readonly<{
  id: string;
  at: string;
  sender: CollaborationMemberExecutionIdentity;
  senderRun: RootExecutionIdentity;
  peer: PeerNodeRef;
  address: string;
  /** The delegation's input without `node` (the Task or the description, reference files). */
  spawn: SpawnTaskInput;
  needsLaunch: readonly NeedsLaunchEntry[];
  status: PendingRemoteStartStatus;
  /** Latest attempted choice; a refusal keeps it with the reason. */
  choice: RuntimeChoice | null;
  members?: readonly RemoteStartedTeamMember[];
  /** The run the start made (`started`). */
  result: DelegatedRun | null;
  /** Why the last Start did not start it, shown on the card; null when there is nothing to say. */
  lastError: string | null;
  /** Why the delegating agent could not be told what became of it (shown on the card); null when told or not yet. */
  noticeUndelivered: string | null;
}>;

const isObject = (value: unknown): value is Record<string, unknown> => !!value && typeof value === "object" && !Array.isArray(value);
const STATUSES: readonly string[] = ["waiting", "starting", "started", "cancelled"];

/** A line as a record, or null when it is not one (it is then skipped with a warning). */
const parse = (value: unknown): PendingRemoteStartRecord | null => {
  if (!isObject(value) || typeof value.id !== "string" || typeof value.at !== "string" || typeof value.address !== "string") return null;
  if (!isObject(value.sender) || !isObject(value.senderRun) || !isObject(value.peer) || !isObject(value.spawn)) return null;
  if (!Array.isArray(value.needsLaunch) || !STATUSES.includes(value.status as string)) return null;
  return value as unknown as PendingRemoteStartRecord;
};

/** `<appData>/agent-collaboration/pending-remote-starts_*.jsonl`: append-only, the latest line per start wins. */
export class PendingRemoteStartLog {
  private readonly log: SealedJsonlLog;

  constructor(options: Readonly<{ dir: string }>) {
    this.log = new SealedJsonlLog({ dir: options.dir, baseName: "pending-remote-starts" });
  }

  append(record: PendingRemoteStartRecord): Promise<void> {
    return this.log.append([record]);
  }

  /** Every start's latest record. */
  async readAll(): Promise<ReadonlyMap<string, PendingRemoteStartRecord>> {
    const latest = new Map<string, PendingRemoteStartRecord>();
    for (const name of await this.log.fileNames()) {
      (await this.log.completeLines(name)).forEach((line, index) => {
        let record: PendingRemoteStartRecord | null = null;
        try { record = parse(JSON.parse(line)); } catch { record = null; }
        if (!record) { console.warn(`Delegation card: ${name} line ${index + 1} is skipped (not a pending start).`); return; }
        latest.set(record.id, record);
      });
    }
    return latest;
  }
}
