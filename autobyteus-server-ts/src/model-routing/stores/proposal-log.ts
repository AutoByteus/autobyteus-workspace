import { SealedJsonlLog } from "../../utils/sealed-jsonl-log.js";
import { isProposedBy, type ProposedBy, type ProposedLaunch, type SwitchLaunch } from "../domain/runtime-switch-types.js";

/**
 * One switch proposal (contract § 7; autobyteus-771 data contract): what a strategy proposed for one failed turn's card.
 * Its key is `agentRunId` + `turnId`; the latest line wins. `need` says why a launch is needed (the reset time stays with
 * the turn failure, the card's one source of it). A result omits `proposal` after restart (pick at read time);
 * explicit null means nothing is usable.
 */
export type SwitchProposalRecord = Readonly<{
  /** Pre-window records without a status are settled proposals. */
  status?: "asking" | "ready";
  askUntil?: number;
  at: string;
  agentRunId: string;
  turnId: string;
  agentDefinitionId: string;
  from: SwitchLaunch;
  need: Readonly<{ kind: "usage_limit" }>;
  proposal?: ProposedLaunch | null;
  proposedBy: ProposedBy | null;
  reason: string | null;
  routerFailure: string | null;
}>;

const isText = (value: unknown): value is string => typeof value === "string" && value.trim().length > 0;
const nullableText = (value: unknown): value is string | null => value === null || typeof value === "string";
const isPlainObject = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
const isLaunch = (value: unknown): value is SwitchLaunch =>
  isPlainObject(value) && isText(value.runtimeKind) && isText(value.llmModelIdentifier);

/** One line as a record, or the reason it is not one. */
const parseRecord = (value: unknown): SwitchProposalRecord | string => {
  if (!isPlainObject(value)) return "not an object";
  if (!isText(value.at) || !Number.isFinite(Date.parse(value.at))) return "at is not a time";
  if (!isText(value.agentRunId) || !isText(value.turnId) || !isText(value.agentDefinitionId)) return "agentRunId, turnId and agentDefinitionId must be text";
  if (!isLaunch(value.from)) return "from is not a launch";
  if (!isPlainObject(value.need) || value.need.kind !== "usage_limit") return "need is unknown";
  const window = value.status === "asking";
  if (value.status !== undefined && !window && value.status !== "ready") return "status is unknown";
  if (window && (!Number.isFinite(value.askUntil) || value.proposal !== null || value.proposedBy !== null)) return "invalid asking window";
  const proposal = value.proposal;
  const pickAtRead = proposal === undefined && value.status === "ready" && isText(value.routerFailure)
    && value.proposedBy === null && value.reason === null;
  if (!pickAtRead && proposal !== null && !(isLaunch(proposal) && isPlainObject((proposal as Record<string, unknown>).llmConfig))) {
    return "proposal is not a launch with settings or null";
  }
  if (value.proposedBy !== null && !isProposedBy(value.proposedBy)) return "proposedBy is unknown";
  if (!nullableText(value.reason) || !nullableText(value.routerFailure)) return "reason and routerFailure must be text or null";
  const launch = proposal as ProposedLaunch | null | undefined;
  const pick = launch ? Object.freeze({ runtimeKind: launch.runtimeKind, llmModelIdentifier: launch.llmModelIdentifier,
    llmConfig: Object.freeze({ ...launch.llmConfig }) }) : null;
  return Object.freeze({
    ...(window ? { status: "asking" as const, askUntil: value.askUntil as number }
      : value.status === "ready" ? { status: "ready" as const } : {}),
    at: value.at, agentRunId: value.agentRunId, turnId: value.turnId, agentDefinitionId: value.agentDefinitionId,
    from: Object.freeze({ runtimeKind: value.from.runtimeKind, llmModelIdentifier: value.from.llmModelIdentifier }),
    need: Object.freeze({ kind: "usage_limit" as const }),
    ...(pickAtRead ? {} : { proposal: pick }),
    proposedBy: value.proposedBy, reason: value.reason as string | null, routerFailure: value.routerFailure as string | null,
  });
};

const parseLine = (line: string, name: string, index: number): SwitchProposalRecord | null => {
  let parsed: SwitchProposalRecord | string;
  try { parsed = parseRecord(JSON.parse(line)); } catch { parsed = "not valid JSON"; }
  if (typeof parsed !== "string") return parsed;
  console.warn(`Model Routing: proposal log ${name} line ${index + 1} is skipped (${parsed}).`);
  return null;
};

const atOf = (value: unknown): number | null => {
  const at = Date.parse(String((value as { at?: unknown } | null)?.at ?? ""));
  return Number.isFinite(at) ? at : null;
};

/** How long switch proposals are kept: as long as the switch records they explain (90 days). */
export const SWITCH_PROPOSAL_RETENTION_DAYS = 90;

/**
 * The switch proposals (autobyteus-771), beside the switch records in `<appData>/model-routing/` (`proposals_active.jsonl`,
 * sealed at 4 MB, sealed files past 90 days removed). Append-only; the latest line per failed turn wins. An unreadable line
 * is skipped with a warning (DESIGN rule 7).
 */
export class ProposalLog {
  private readonly log: SealedJsonlLog;

  constructor(options: Readonly<{ dir: string; rotationLimitBytes?: number; now?: () => Date }>) {
    this.log = new SealedJsonlLog({ dir: options.dir, baseName: "proposals", retention: { days: SWITCH_PROPOSAL_RETENTION_DAYS, timeOf: atOf },
      ...(options.now ? { now: options.now } : {}), ...(options.rotationLimitBytes ? { rotationLimitBytes: options.rotationLimitBytes } : {}) });
  }

  /** Deletes the sealed files past the retention; run once at startup. */
  removeExpired(now?: Date): Promise<readonly string[]> {
    return this.log.removeSealedOlderThan(undefined, now);
  }

  append(record: SwitchProposalRecord): Promise<void> {
    return this.log.append([record]);
  }

  /** Startup only: retain just the turns whose last complete record is still asking, across rotations. */
  async unanswered(): Promise<readonly SwitchProposalRecord[]> {
    const open = new Map<string, SwitchProposalRecord>();
    for (const name of await this.log.fileNames()) {
      (await this.log.completeLines(name)).forEach((line, index) => {
        const record = parseLine(line, name, index);
        if (!record) return;
        const key = JSON.stringify([record.agentRunId, record.turnId]);
        if (record.status === "asking") open.set(key, record);
        else open.delete(key);
      });
    }
    return [...open.values()];
  }

  /** The latest proposal for one failed turn; null when none was stored. Newest files first, so a recent turn reads little. */
  async latestFor(agentRunId: string, turnId: string): Promise<SwitchProposalRecord | null> {
    for (const name of [...await this.log.fileNames()].reverse()) {
      let latest: SwitchProposalRecord | null = null;
      (await this.log.completeLines(name)).forEach((line, index) => {
        if (!line.includes(agentRunId)) return;
        const parsed = parseLine(line, name, index);
        if (parsed?.agentRunId === agentRunId && parsed.turnId === turnId) latest = parsed;
      });
      if (latest) return latest;
    }
    return null;
  }
}
