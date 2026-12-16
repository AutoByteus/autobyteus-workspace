// autobyteus-314 data-contract prototype, SR-008 (DESIGN.md rule 13). Synthetic data only, in a temporary folder.
// Runs the real SealedJsonlLog of the merged base (the file is identical on `personal`). SR-008: one record, no joins,
// no task kind, no run or turn ID in the usage-limit subject.
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
const SRC = "/Users/normy/autobyteus_org/autobyteus-workspace-superrepo/autobyteus-server-ts/src";
const { SealedJsonlLog } = await import(`${SRC}/utils/sealed-jsonl-log.ts`);

type Launch = { runtimeKind: string; llmModelIdentifier: string };
type RouterRequestRecord = {
  requestId: string; openedAt: string; endedAt: string; kind: "start" | "usage_limit"; routerRunId: string | null; routerLaunch: Launch;
  agents: { agent: string; agentDefinitionId: string }[];
  subject: { kind: "usage_limit"; from: Launch } | { kind: "start"; taskKey: string | null; taskTitle: string; target: string };
  outcome: "answered" | "failed" | "cancelled";
  outcomeReason: { code: string; detail: string | null } | null;
  choices: { agent: string; runtimeKind: string; llmModelIdentifier: string; llmConfig: Record<string, unknown>; reason: string }[];
};
const KEYS = ["requestId", "openedAt", "endedAt", "kind", "routerRunId", "routerLaunch", "agents", "subject", "outcome", "outcomeReason", "choices"];
const FAILED = ["NOT_ACTIVE", "START_FAILED", "BUSY", "TIME_LIMIT", "NO_ANSWER", "TURN_FAILED", "NOT_TAKEN", "STOPPED", "REQUEST_ERROR"];
const CANCELLED = ["TURNED_OFF", "ROUTER_CHANGED", "NO_LONGER_NEEDED"];
// Draft tolerant reader: the fields it uses, typed; unknown fields dropped (guideline § 3).
const parse = (value: any): RouterRequestRecord | string => {
  if (!value || typeof value !== "object") return "not an object";
  if (typeof value.requestId !== "string" || !Number.isFinite(Date.parse(value.openedAt)) || !Number.isFinite(Date.parse(value.endedAt))) return "identity or times";
  if (value.kind !== "start" && value.kind !== "usage_limit") return "kind";
  if (value.subject?.kind !== value.kind) return "subject does not fit the kind";
  if (!["answered", "failed", "cancelled"].includes(value.outcome)) return "outcome";
  const reason = value.outcomeReason;
  if (value.outcome === "answered" ? reason !== null : !(reason && (value.outcome === "failed" ? FAILED : CANCELLED).includes(reason.code))) return "outcomeReason does not fit the outcome";
  if ((value.outcome === "answered") !== (Array.isArray(value.choices) && value.choices.length > 0)) return "choices do not fit the outcome";
  const subject = value.subject.kind === "usage_limit" ? { kind: "usage_limit" as const, from: value.subject.from }
    : { kind: "start" as const, taskKey: value.subject.taskKey ?? null, taskTitle: value.subject.taskTitle, target: value.subject.target };
  return { requestId: value.requestId, openedAt: value.openedAt, endedAt: value.endedAt, kind: value.kind, routerRunId: value.routerRunId ?? null,
    routerLaunch: value.routerLaunch, agents: value.agents, subject, outcome: value.outcome, outcomeReason: reason,
    choices: value.choices.map((c: any) => ({ agent: c.agent, runtimeKind: c.runtimeKind, llmModelIdentifier: c.llmModelIdentifier, llmConfig: c.llmConfig, reason: c.reason })) };
};
const sonnet = { runtimeKind: "claude_agent_sdk", llmModelIdentifier: "claude-sonnet-5-5" };
const fable = { runtimeKind: "claude_agent_sdk", llmModelIdentifier: "claude-fable-5-2" };
const opus = { runtimeKind: "claude_agent_sdk", llmModelIdentifier: "claude-opus-5-5" };
const at = (minute: number, second = 0) => new Date(Date.UTC(2026, 11, 16, 10, minute, second)).toISOString();
const records: RouterRequestRecord[] = [
  { requestId: "rq_00000001", openedAt: at(0), endedAt: at(0, 1), kind: "start", routerRunId: null, routerLaunch: fable, agents: [{ agent: "reviewer", agentDefinitionId: "reviewer" }],
    subject: { kind: "start", taskKey: "autobyteus-9", taskTitle: "Review the parser", target: "review_team" }, outcome: "failed",
    outcomeReason: { code: "NOT_ACTIVE", detail: "claude-fable-5-2 is blocked until 2026-12-18 00:00 UTC (weekly)" }, choices: [] },
  { requestId: "rq_00000002", openedAt: at(1), endedAt: at(1, 30), kind: "usage_limit", routerRunId: "run_router", routerLaunch: fable, agents: [{ agent: "writer", agentDefinitionId: "writer" }],
    subject: { kind: "usage_limit", from: opus }, outcome: "cancelled", outcomeReason: { code: "ROUTER_CHANGED", detail: null }, choices: [] },
  { requestId: "rq_00000003", openedAt: at(2), endedAt: at(3, 12), kind: "usage_limit", routerRunId: "run_router", routerLaunch: sonnet, agents: [{ agent: "writer", agentDefinitionId: "writer" }],
    subject: { kind: "usage_limit", from: opus }, outcome: "answered", outcomeReason: null,
    choices: [{ agent: "writer", runtimeKind: "grok_build", llmModelIdentifier: "grok-5", llmConfig: {}, reason: "Grok is usable and reports no limit." }] },
  { requestId: "rq_00000004", openedAt: at(4), endedAt: at(4, 20), kind: "start", routerRunId: "run_router", routerLaunch: sonnet,
    agents: [{ agent: "a", agentDefinitionId: "a" }, { agent: "b", agentDefinitionId: "b" }],
    subject: { kind: "start", taskKey: null, taskTitle: "Fix the importer", target: "pair" }, outcome: "failed",
    outcomeReason: { code: "TURN_FAILED", detail: "429 Too Many Requests" }, choices: [] },
];

describe("autobyteus-314 router request contract (SR-008)", () => {
  let dir: string;
  beforeAll(async () => { dir = await fs.mkdtemp(path.join(os.tmpdir(), "rq-")); });
  afterAll(async () => { await fs.rm(dir, { recursive: true, force: true }); });

  it("writes the exact key set and reads the records back; old and bad lines are handled", async () => {
    const log = new SealedJsonlLog({ dir, baseName: "router-requests" });
    for (const record of records) await log.append([record]);
    const active = path.join(dir, "router-requests_active.jsonl");
    // A line written by an older draft (task kind, run and turn IDs): read, the extra keys dropped. A broken line: skipped.
    await fs.appendFile(active, JSON.stringify({ ...records[2], requestId: "rq_00000005", openedAt: at(5), endedAt: at(5, 9),
      subject: { kind: "usage_limit", agentRunId: "run_a", turnId: "turn_8", from: opus },
      choices: [{ ...records[2]!.choices[0], taskKind: "writing" }] }) + "\n");
    await fs.appendFile(active, `{"requestId":"rq_bad","openedAt":"${at(6)}","endedAt":"${at(6)}","kind":"start","subject":{"kind":"start"},"outcome":"answered","outcomeReason":{"code":"BUSY"},"choices":[]}\n`);
    const lines = (await Promise.all((await log.fileNames()).map((name: string) => log.completeLines(name)))).flat();
    for (const line of lines.slice(0, records.length)) expect(Object.keys(JSON.parse(line))).toEqual(KEYS);
    const parsed = lines.map((line: string) => parse(JSON.parse(line)));
    expect(parsed.filter((item: unknown) => typeof item === "string")).toEqual(["outcomeReason does not fit the outcome"]);
    const read = parsed.filter((item: unknown): item is RouterRequestRecord => typeof item !== "string");
    expect(read.slice(0, records.length)).toEqual(records);
    expect(read[4]).toEqual({ ...records[2], requestId: "rq_00000005", openedAt: at(5), endedAt: at(5, 9) });

    // Decisions page: newest first by endedAt, filters, `before` paging. Every row's text comes from the record alone.
    const page = (input: { before?: string; limit: number; kind?: string; outcome?: string }) => [...read]
      .sort((x, y) => y.endedAt.localeCompare(x.endedAt))
      .filter((r) => (!input.before || r.endedAt < input.before) && (!input.kind || r.kind === input.kind) && (!input.outcome || r.outcome === input.outcome))
      .slice(0, input.limit);
    expect(page({ limit: 2 }).map((r) => r.requestId)).toEqual(["rq_00000005", "rq_00000004"]);
    expect(page({ limit: 2, before: at(4, 20) }).map((r) => r.requestId)).toEqual(["rq_00000003", "rq_00000002"]);
    expect(page({ limit: 10, outcome: "failed" }).map((r) => r.requestId)).toEqual(["rq_00000004", "rq_00000001"]);
    expect(page({ limit: 10, kind: "start" }).map((r) => r.requestId)).toEqual(["rq_00000004", "rq_00000001"]);
    const row = (r: RouterRequestRecord) => {
      const who = r.agents.length > 1 && r.subject.kind === "start" ? `${r.subject.target} (${r.agents.length})` : r.agents[0]!.agent;
      const why = r.subject.kind === "usage_limit" ? `${r.subject.from.llmModelIdentifier} limit` : r.subject.taskTitle;
      const end = r.outcome === "answered" ? `→ ${r.choices.map((c) => c.llmModelIdentifier).join(", ")}` : `${r.outcome}: ${r.outcomeReason!.code}`;
      return `${who} · ${why} ${end}`;
    };
    expect(read.map(row)).toEqual([
      "reviewer · Review the parser failed: NOT_ACTIVE",
      "writer · claude-opus-5-5 limit cancelled: ROUTER_CHANGED",
      "writer · claude-opus-5-5 limit → grok-5",
      "pair (2) · Fix the importer failed: TURN_FAILED",
      "writer · claude-opus-5-5 limit → grok-5",
    ]);

    // Status rule: the newest record of any launch, ignoring cancelled and NOT_ACTIVE; shown only when failed and on the current launch.
    const lastFailed = (rows: RouterRequestRecord[], current: Launch) => {
      const newest = [...rows].sort((x, y) => y.endedAt.localeCompare(x.endedAt))
        .find((r) => r.outcome !== "cancelled" && r.outcomeReason?.code !== "NOT_ACTIVE");
      return newest && newest.outcome === "failed" && newest.routerLaunch.llmModelIdentifier === current.llmModelIdentifier ? newest : null;
    };
    expect(lastFailed(read, sonnet)).toBeNull(); // rq_00000005 (answered) is the newest
    const withoutNewest = read.filter((r) => r.requestId !== "rq_00000005");
    expect(lastFailed(withoutNewest, sonnet)?.outcomeReason).toEqual({ code: "TURN_FAILED", detail: "429 Too Many Requests" });
    expect(lastFailed(withoutNewest, fable)).toBeNull(); // after a router change the old router's failure is not shown
  });
});
