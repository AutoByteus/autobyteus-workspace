/**
 * The notice that continues a run after the account of its runtime changed (autobyteus-959 REQ-002, QR-002, REQ-005):
 * its text in each case, the input it is posted as, and that a usage-limit failure is continued once, by whoever claims
 * it first.
 */
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { SenderType } from "autobyteus-ts/agent/sender-type.js";
import { AccountChangeNotices, buildAccountChangeNotice, type AccountChangeTarget } from "../../../src/restart-resume/account-change-notice.js";
import { inputRowEvents } from "../../../src/agent-execution/input/agent-run-input-rows.js";
import { AgentRunEventType } from "../../../src/agent-execution/domain/agent-run-event.js";
import { TurnFailureClaims } from "../../../src/agent-execution/turn-failures/turn-failure-claims.js";
import { turnFailureStateOf } from "../../../src/agent-execution/turn-failures/turn-failure-records.js";
import { RunTraceFixture } from "../../helpers/turn-failure-fakes.js";

const CHANGED_AT = "2026-12-26T09:30:00.000Z";
const HEADER = "[Platform notice — account change]";
const CAUSE = "The account this agent runs on was switched or signed in again. You were stopped for it and now continue.";
const INTERRUPTED = "Your previous turn did not finish; check the results of any tool calls that were running before you repeat them.";
const BACKGROUND = "If you started any background tasks, they were stopped. Check what you still need: restart it, or continue your work.";

const textOf = (interruptedTurn: boolean, continuedDelegated: readonly string[] = []) =>
  buildAccountChangeNotice({ agentRunId: "run-1", changedAt: CHANGED_AT, interruptedTurn, continuedDelegated }).content;

describe("the account change notice", () => {
  it("says the account changed, that the turn did not finish, what of the background tasks, and which delegated runs continue", () => {
    expect(textOf(true, ["api_engineer (api_engineer_12ab)", "tester (tester_34cd)"])).toBe([HEADER, "", CAUSE, INTERRUPTED, BACKGROUND,
      "These runs you delegated continue too and are working: api_engineer (api_engineer_12ab), tester (tester_34cd)."].join("\n"));
  });

  it("leaves out the unfinished turn for a run that only waited for a background task, and the delegated runs when none continues", () => {
    expect(textOf(false)).toBe([HEADER, "", CAUSE, BACKGROUND].join("\n"));
  });

  it("is a SYSTEM input shown as one notice with one id per run and change, and keeps a hand-over read in front of it", () => {
    const message = buildAccountChangeNotice({ agentRunId: "run-1", changedAt: CHANGED_AT, interruptedTurn: true, continuedDelegated: [] });
    const messageId = `account-change:${CHANGED_AT}:run-1`;
    expect(message.senderType).toBe(SenderType.SYSTEM);
    expect(message.metadata).toMatchObject({ sender_id: "system.account_change", message_id: messageId });
    const row = (preface: string | null) => inputRowEvents("run-1", { message, turnId: "turn-1",
      prefaces: preface === null ? [] : [{ id: "p", text: preface, presentation: { senderId: "system.runtime_handover", content: "changed" }, recordAsNotice: false }] });
    expect(row(null)).toEqual([{ eventType: AgentRunEventType.SYSTEM_TASK_NOTIFICATION, runId: "run-1", statusHint: null,
      payload: expect.objectContaining({ sender_id: "system.account_change", content: message.content, message_id: messageId, turn_id: "turn-1" }) }]);
    // The hand-over's own short line is published beside it; the notice's row keeps the text the model read.
    expect(row("[System: runtime hand-over]").map((event) => [event.payload.sender_id, event.payload.preface])).toEqual([
      ["system.account_change", "[System: runtime hand-over]"], ["system.runtime_handover", undefined]]);
  });
});

describe("AccountChangeNotices: claiming", () => {
  let run: RunTraceFixture;
  let claims: TurnFailureClaims;
  let notices: AccountChangeNotices;
  const target = (failure: boolean): AccountChangeTarget => ({
    root: { rootSubjectKind: "agent", rootRunId: "run-1" }, agentRunId: "run-1", place: "host",
    interruptedTurn: true, failure: failure ? { turnId: "turn-1", memoryDir: run.dir } : null,
  });

  beforeEach(() => {
    run = new RunTraceFixture();
    run.user("turn-1").failure("turn-1");
    claims = new TurnFailureClaims({ whenPersisted: async () => undefined, memoryDirOf: () => run.dir });
    notices = new AccountChangeNotices({ claims, changedAt: CHANGED_AT });
  });
  afterEach(() => run.cleanup());

  it("a run that was working claims nothing: its notice is always to be told", async () => {
    const claim = (await notices.claim(target(false)))!;
    expect(claim.message([]).content).toContain(INTERRUPTED);
    claim.settle(true);
    expect((await claims.claim("run-1", "turn-1", run.dir)).kind).toBe("claimed");
  });

  it("a usage-limit failure is claimed: a second continue, the user's included, finds it taken", async () => {
    const claim = (await notices.claim(target(true)))!;
    expect((await claims.claim("run-1", "turn-1", run.dir)).kind).toBe("already_continued");
    expect(await notices.claim(target(true))).toBeNull();
    claim.settle(true);
    expect((await claims.claim("run-1", "turn-1", run.dir)).kind).toBe("already_continued");
  });

  it("a notice that was not accepted gives the failure back, so it can still be continued", async () => {
    (await notices.claim(target(true)))!.settle(false);
    expect((await claims.claim("run-1", "turn-1", run.dir)).kind).toBe("claimed");
  });

  it("a failure somebody already continued, or one a newer turn closed, is not to be told", async () => {
    expect((await claims.claim("run-1", "turn-1", run.dir)).kind).toBe("claimed");
    expect(await notices.claim(target(true))).toBeNull();
    claims.release("run-1", "turn-1");
    run.user("turn-2").assistant("turn-2");
    expect(turnFailureStateOf(run.dir, "turn-1")).toEqual({ kind: "closed" });
    expect(await notices.claim(target(true))).toBeNull();
  });
});
