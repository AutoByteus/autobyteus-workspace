// autobyteus-314 data-contract prototype (DESIGN.md rule 13). Synthetic data only, in a temporary folder.
// Runs the real SealedJsonlLog and the real proposal / switch / decision readers of the merged base (identical files).
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
// The decision log's only config use is its default folder; the prototype always passes a folder.
vi.mock("/Users/normy/autobyteus_org/autobyteus-workspace-superrepo/autobyteus-server-ts/src/config/app-config-provider.ts",
  () => ({ appConfigProvider: { config: { getAppDataDir: () => os.tmpdir() } } }));
const SRC = "/Users/normy/autobyteus_org/autobyteus-workspace-superrepo/autobyteus-server-ts/src";
const { SealedJsonlLog } = await import(`${SRC}/utils/sealed-jsonl-log.ts`);
const { ProposalLog } = await import(`${SRC}/model-routing/stores/proposal-log.ts`);
const { SwitchRecordLog } = await import(`${SRC}/model-routing/stores/switch-record-log.ts`);
const { RoutingDecisionLog } = await import(`${SRC}/model-routing/stores/routing-decision-log.ts`);

type Launch = { runtimeKind: string; llmModelIdentifier: string };
type RouterRequestRecord = {
  requestId: string; openedAt: string; endedAt: string; kind: "start" | "usage_limit"; routerLaunch: Launch;
  agents: { agent: string; agentDefinitionId: string }[];
  subject: { agentRunId: string; turnId: string | null } | { taskId: string | null; copyAddress: string };
  outcome: "answered" | "failed" | "cancelled";
  choices: { agent: string; runtimeKind: string; llmModelIdentifier: string; llmConfig: Record<string, unknown>; taskKind: string; reason: string }[];
  outcomeReason: { code: string; message: string } | null; refusedAnswers: number;
};
const FAILED = ["NOT_ACTIVE", "START_FAILED", "BUSY", "TIME_LIMIT", "NO_ANSWER", "TURN_FAILED", "NOT_TAKEN", "STOPPED", "REQUEST_ERROR"];
const CANCELLED = ["TURNED_OFF", "ROUTER_CHANGED", "NO_LONGER_NEEDED"];
// Draft tolerant reader: the fields it uses, typed; unknown fields dropped (guideline § 3).
const parse = (value: any): RouterRequestRecord | string => {
  if (!value || typeof value !== "object") return "not an object";
  if (typeof value.requestId !== "string" || !Number.isFinite(Date.parse(value.openedAt)) || !Number.isFinite(Date.parse(value.endedAt))) return "identity or times";
  if (value.kind !== "start" && value.kind !== "usage_limit") return "kind";
  if (!["answered", "failed", "cancelled"].includes(value.outcome)) return "outcome";
  const reason = value.outcomeReason;
  if (value.outcome === "answered" ? reason !== null : !(reason && (value.outcome === "failed" ? FAILED : CANCELLED).includes(reason.code))) return "outcomeReason does not fit the outcome";
  if (value.outcome !== "answered" && value.choices.length) return "choices without an answer";
  return { requestId: value.requestId, openedAt: value.openedAt, endedAt: value.endedAt, kind: value.kind, routerLaunch: value.routerLaunch,
    agents: value.agents, subject: value.subject, outcome: value.outcome, choices: value.choices, outcomeReason: reason, refusedAnswers: value.refusedAnswers };
};
const sonnet = { runtimeKind: "claude_agent_sdk", llmModelIdentifier: "claude-sonnet-5-5" };
const fable = { runtimeKind: "claude_agent_sdk", llmModelIdentifier: "claude-fable-5-2" };
const at = (minute: number, second = 0) => new Date(Date.UTC(2026, 11, 16, 10, minute, second)).toISOString();
const records: RouterRequestRecord[] = [
  { requestId: "rq_00000001", openedAt: at(0), endedAt: at(0, 1), kind: "start", routerLaunch: fable, agents: [{ agent: "reviewer", agentDefinitionId: "reviewer" }],
    subject: { taskId: "task_9", copyAddress: "/review_team" }, outcome: "failed", choices: [], outcomeReason: { code: "NOT_ACTIVE", message: "MODEL_BLOCKED: claude-fable-5-2 is blocked until 2026-12-18 00:00 UTC (weekly)" }, refusedAnswers: 0 },
  { requestId: "rq_00000002", openedAt: at(1), endedAt: at(1, 30), kind: "usage_limit", routerLaunch: fable, agents: [{ agent: "writer", agentDefinitionId: "writer" }],
    subject: { agentRunId: "run_a", turnId: "turn_7" }, outcome: "cancelled", choices: [], outcomeReason: { code: "ROUTER_CHANGED", message: "the Model Router was replaced" }, refusedAnswers: 0 },
  { requestId: "rq_00000003", openedAt: at(2), endedAt: at(3, 12), kind: "usage_limit", routerLaunch: sonnet, agents: [{ agent: "writer", agentDefinitionId: "writer" }],
    subject: { agentRunId: "run_a", turnId: "turn_8" }, outcome: "answered",
    choices: [{ agent: "writer", runtimeKind: "grok_build", llmModelIdentifier: "grok-5", llmConfig: {}, taskKind: "writing", reason: "Grok is usable and reports no limit." }],
    outcomeReason: null, refusedAnswers: 1 },
  { requestId: "rq_00000004", openedAt: at(4), endedAt: at(4, 20), kind: "start", routerLaunch: sonnet, agents: [{ agent: "a", agentDefinitionId: "a" }, { agent: "b", agentDefinitionId: "b" }],
    subject: { taskId: "task_10", copyAddress: "/pair" }, outcome: "failed", choices: [], outcomeReason: { code: "TURN_FAILED", message: "the Model Router's turn failed (429 Too Many Requests)" }, refusedAnswers: 0 },
];

describe("autobyteus-314 router request contract", () => {
  let dir: string;
  beforeAll(async () => { dir = await fs.mkdtemp(path.join(os.tmpdir(), "rq-")); });
  afterAll(async () => { await fs.rm(dir, { recursive: true, force: true }); });

  it("writes and reads the records exactly; a bad line is skipped", async () => {
    const log = new SealedJsonlLog({ dir, baseName: "router-requests" });
    for (const record of records) await log.append([record]);
    await fs.appendFile(path.join(dir, "router-requests_active.jsonl"), `{"requestId":"rq_bad","outcome":"answered"}\n`);
    const lines = (await Promise.all((await log.fileNames()).map((name: string) => log.completeLines(name)))).flat();
    const parsed = lines.map((line: string) => parse(JSON.parse(line)));
    expect(parsed.filter((item: unknown) => typeof item === "string")).toHaveLength(1);
    const read = parsed.filter((item: unknown): item is RouterRequestRecord => typeof item !== "string");
    expect(read).toEqual(records);
    // Status rule: the newest record of the current router launch, ignoring cancelled and NOT_ACTIVE.
    const latest = (launch: Launch) => [...read].reverse().find((r) => r.routerLaunch.runtimeKind === launch.runtimeKind
      && r.routerLaunch.llmModelIdentifier === launch.llmModelIdentifier && r.outcome !== "cancelled" && r.outcomeReason?.code !== "NOT_ACTIVE");
    expect(latest(sonnet)?.outcomeReason?.code).toBe("TURN_FAILED");
    expect(latest(fable)).toBeUndefined();
    // Overview: counts by outcome and code, median duration, per router model.
    const byOutcome = Object.fromEntries(["answered", "failed", "cancelled"].map((o) => [o, read.filter((r) => r.outcome === o).length]));
    expect(byOutcome).toEqual({ answered: 1, failed: 2, cancelled: 1 });
    const durations = read.map((r) => Date.parse(r.endedAt) - Date.parse(r.openedAt)).sort((a, b) => a - b);
    expect((durations[1]! + durations[2]!) / 2).toBe(25_000);
    expect(read.filter((r) => r.routerLaunch.llmModelIdentifier === "claude-sonnet-5-5")).toHaveLength(2);
  });

  it("the existing readers accept an added requestId and older lines without it", async () => {
    const proposals = new ProposalLog({ dir });
    const proposal = { status: "ready", at: at(3, 12), agentRunId: "run_a", turnId: "turn_8", agentDefinitionId: "writer", from: sonnet, need: { kind: "usage_limit" },
      proposal: { runtimeKind: "grok_build", llmModelIdentifier: "grok-5", llmConfig: {} }, proposedBy: "model_router", reason: "Grok is usable.", routerFailure: null };
    await proposals.append({ ...proposal, requestId: "rq_00000003" } as never);
    await proposals.append({ ...proposal, turnId: "turn_old" } as never);
    expect((await proposals.latestFor("run_a", "turn_8"))?.proposedBy).toBe("model_router");
    expect((await proposals.latestFor("run_a", "turn_old"))?.proposedBy).toBe("model_router");
    const switches = new SwitchRecordLog({ dir });
    const record = { at: at(3, 20), agentRunId: "run_a", agentDefinitionId: "writer", from: sonnet, to: { runtimeKind: "grok_build", llmModelIdentifier: "grok-5", llmConfig: {} },
      chosenBy: "person", reason: "Grok is usable.", routerFailure: null, outcome: "switched", proposedBy: "model_router", accepted: true };
    await switches.record({ ...record, requestId: "rq_00000003" } as never);
    await switches.record(record as never);
    expect(await switches.recentOf("writer", new Date(at(0)))).toHaveLength(2);
    const decisions = new RoutingDecisionLog({ dir });
    const decision = { recordedAt: at(4, 21), taskId: "task_10", taskKey: null, projectId: null, taskTitle: "t", delegatingRunId: "run_d", delegatingAgentName: "lead",
      fromNode: null, copyAddress: "/pair", copyKind: "agent_team", agentAddress: "/pair/a", runtimeKind: "codex_app_server", llmModelIdentifier: "gpt-6", source: "inherited",
      taskKind: null, choiceReason: null, routerFailure: "the Model Router's turn failed (429 Too Many Requests)", skipped: [] };
    await decisions.record([{ ...decision, requestId: "rq_00000004" } as never, decision as never]);
    expect(await decisions.readAll()).toHaveLength(2);
  });
});
