import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readPresentAsNotice } from "autobyteus-ts/agent/message/present-as-notice-metadata.js";
import { SenderType } from "autobyteus-ts/agent/sender-type.js";
import { CONTINUE_TEXT } from "../../../../src/agent-execution/domain/continue-notice-text.js";
import { FAILED_TURN_CONTINUE_SENDER_ID } from "../../../../src/agent-execution/domain/system-task-notification-senders.js";
import { buildContinueNotice } from "../../../../src/agent-execution/turn-failures/continue-notice.js";
import { FailedTurnContinuation } from "../../../../src/agent-execution/turn-failures/failed-turn-continuation.js";
import { readTurnFailures } from "../../../../src/agent-execution/turn-failures/turn-failure-records.js";
import { TurnFailureStore } from "../../../../src/agent-execution/turn-failures/turn-failure-store.js";

// autobyteus-83 DS-007: the user's Continue: claim, notice, switch-and-post or post, one continue per failure.

describe("the continue notice", () => {
  it("is one SYSTEM input of the one sentence, shown as a notice from its own sender, with a new id each time", () => {
    const first = buildContinueNotice();
    const second = buildContinueNotice();
    expect(CONTINUE_TEXT).toBe("Continue the task where it was left off.");
    expect(first.notice.content).toBe(CONTINUE_TEXT);
    expect(first.notice.senderType).toBe(SenderType.SYSTEM);
    expect(first.notice.metadata).toMatchObject({ sender_id: FAILED_TURN_CONTINUE_SENDER_ID, message_id: expect.any(String) });
    expect(readPresentAsNotice(first.notice.metadata)).toEqual({ senderId: FAILED_TURN_CONTINUE_SENDER_ID });
    expect(first.notice.metadata.message_id).not.toBe(second.notice.metadata.message_id);
    // The post adds nothing: the run shows the notice in the turn it enters.
    expect(first.postOptions).toEqual({});
  });
});

describe("FailedTurnContinuation", () => {
  let dir = "";
  let store: TurnFailureStore;
  const failure = (turnId: string) => ({ turn_id: turnId, code: "RUNTIME_ERROR", message: "limit", error_kind: "usage_limit" as const,
    runtime_kind: "codex_app_server", llm_model_identifier: "gpt-5.5" });
  const rootsOf = (input: { post?: { accepted: boolean }; switched?: unknown } = {}) => ({
    postNotice: vi.fn(async () => input.post ?? { accepted: true as const, reason: "" }),
    switchAgentRuntime: vi.fn(async () => (input.switched ?? { kind: "switched" }) as never),
  });
  const continuationOf = (roots: ReturnType<typeof rootsOf>) => new FailedTurnContinuation({ store, roots: roots as never });
  const click = (continuation: FailedTurnContinuation, extra: Record<string, unknown> = {}) =>
    continuation.continueTurn({ agentRunId: "run-1", memoryDir: dir, turnId: "turn-1", switchTo: null, ...extra } as never);

  beforeEach(async () => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), "failed-turn-continuation-"));
    store = new TurnFailureStore();
    store.bind("run-1", dir);
    await store.appendFailure("run-1", failure("turn-1"), Date.now());
  });
  afterEach(() => fs.rmSync(dir, { recursive: true, force: true }));

  it("Continue posts the notice, and an accepted post marks the failure continued", async () => {
    const roots = rootsOf();
    expect(await click(continuationOf(roots))).toEqual({ outcome: "accepted" });
    expect(roots.postNotice).toHaveBeenCalledExactlyOnceWith("run-1", expect.objectContaining({ content: CONTINUE_TEXT }));
    expect(roots.switchAgentRuntime).not.toHaveBeenCalled();
    expect(readTurnFailures(dir)[0]).toMatchObject({ continued: true });
  });

  it("a second click answers already_continued and posts nothing more", async () => {
    const roots = rootsOf();
    const continuation = continuationOf(roots);
    await click(continuation);
    expect(await click(continuation)).toEqual({ outcome: "already_continued" });
    expect(roots.postNotice).toHaveBeenCalledOnce();
  });

  it("two clicks at once, from two clients, post one notice (the claim is taken before anything is posted)", async () => {
    let release: (value: { accepted: true }) => void = () => undefined;
    const roots = { ...rootsOf(), postNotice: vi.fn(() => new Promise<{ accepted: true }>((resolve) => { release = resolve; })) };
    const continuation = new FailedTurnContinuation({ store, roots: roots as never });
    const first = click(continuation);
    const second = click(continuation);
    await new Promise((resolve) => setTimeout(resolve, 10));
    release({ accepted: true });
    expect((await Promise.all([first, second])).map((result) => result.outcome).sort()).toEqual(["accepted", "already_continued"]);
    expect(roots.postNotice).toHaveBeenCalledOnce();
  });

  it("a notice the agent did not take gives the claim back: nothing changed, and Continue works again", async () => {
    const roots = rootsOf({ post: { accepted: false } });
    expect(await click(continuationOf(roots))).toEqual({ outcome: "not_accepted" });
    expect(readTurnFailures(dir)[0]).toMatchObject({ continued: false });
    const again = rootsOf();
    expect(await click(continuationOf(again))).toEqual({ outcome: "accepted" });
  });

  it("a post that throws gives the claim back and lets the error through", async () => {
    const roots = { ...rootsOf(), postNotice: vi.fn(async () => { throw new Error("root gone"); }) };
    await expect(click(new FailedTurnContinuation({ store, roots: roots as never }))).rejects.toThrow("root gone");
    expect((await store.claim("run-1", "turn-1")).kind).toBe("claimed");
  });

  it("a turn with no failure, or one a newer turn closed, is not continuable and posts nothing", async () => {
    const roots = rootsOf();
    expect(await click(continuationOf(roots), { turnId: "turn-9" })).toEqual({ outcome: "not_continuable" });
    await store.appendClosed("run-1", "turn-1");
    expect(await click(continuationOf(roots))).toEqual({ outcome: "not_continuable" });
    expect(roots.postNotice).not.toHaveBeenCalled();
  });

  describe("Switch and continue", () => {
    const switchTo = { runtimeKind: "claude_agent_sdk", llmModelIdentifier: "sonnet-5" };

    it("switches in place with the failure's launch as `from`, a person's switch (no cause) and the notice; accepted continues the failure", async () => {
      const roots = rootsOf();
      expect(await click(continuationOf(roots), { switchTo })).toEqual({ outcome: "accepted" });
      expect(roots.switchAgentRuntime).toHaveBeenCalledExactlyOnceWith("run-1", expect.objectContaining({
        from: { runtimeKind: "codex_app_server", llmModelIdentifier: "gpt-5.5" },
        launch: { runtimeKind: "claude_agent_sdk", llmModelIdentifier: "sonnet-5", llmConfig: null },
        cause: null,
        notice: expect.objectContaining({ content: CONTINUE_TEXT }),
        postOptions: {},
      }));
      expect(roots.postNotice).not.toHaveBeenCalled();
      expect(readTurnFailures(dir)[0]).toMatchObject({ continued: true });
    });

    it.each([
      [{ kind: "already_switched" }, { outcome: "already_switched" }],
      [{ kind: "not_quiet" }, { outcome: "not_accepted" }],
      [{ kind: "failed", reason: "gpt-x can't run now: its runtime does not offer it" }, { outcome: "switch_refused", reason: "gpt-x can't run now: its runtime does not offer it" }],
      [{ kind: "switched_not_posted", reason: "the continue message was not taken (busy)" }, { outcome: "switched_not_continued" }],
    ])("the root's %j ends as %j, gives the claim back, and does not mark the failure continued", async (switched, expected) => {
      expect(await click(continuationOf(rootsOf({ switched })), { switchTo })).toEqual(expected);
      expect(readTurnFailures(dir)[0]).toMatchObject({ continued: false });
      expect((await store.claim("run-1", "turn-1")).kind).toBe("claimed");
    });
  });
});
