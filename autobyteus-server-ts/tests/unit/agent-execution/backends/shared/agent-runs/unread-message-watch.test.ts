import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { UnreadMessageWatch } from "../../../../../../src/agent-execution/backends/shared/unread-message-watch.js";

const pass = (ms: number) => vi.advanceTimersByTimeAsync(ms);

/** A watch whose tries are recorded as milliseconds since the test began. */
const createWatch = (move: () => Promise<void> = async () => {}) => {
  const began = Date.now();
  const triedAt: number[] = [];
  const watch = new UnreadMessageWatch(async () => {
    triedAt.push(Date.now() - began);
    await move();
  });
  return { watch, triedAt };
};

describe("UnreadMessageWatch: when the running commands are moved for an unread message", () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });

  it("moves after three seconds, then every second until the message is read", async () => {
    const { watch, triedAt } = createWatch();
    watch.messageWaiting("m1");

    await pass(2_999);
    expect(triedAt).toEqual([]);
    await pass(2_001);
    expect(triedAt).toEqual([3_000, 4_000, 5_000]);

    watch.messageRead("m1");
    await pass(10_000);
    expect(triedAt).toHaveLength(3);
    expect(watch.hasUnread).toBe(false);
  });

  it("moves nothing for a message read within three seconds", async () => {
    const { watch, triedAt } = createWatch();
    watch.messageWaiting("m1");
    await pass(2_000);

    watch.messageRead("m1");
    await pass(10_000);

    expect(triedAt).toEqual([]);
  });

  it("never overlaps tries: the next one is counted from the end of the last", async () => {
    let finish = () => {};
    const { watch, triedAt } = createWatch(() => new Promise<void>((resolve) => { finish = resolve; }));
    watch.messageWaiting("m1");
    await pass(13_000);
    expect(triedAt).toEqual([3_000]);

    finish();
    await pass(999);
    expect(triedAt).toEqual([3_000]);
    await pass(1);
    expect(triedAt).toEqual([3_000, 14_000]);
  });

  it("gives a second message its own three seconds once the first is read", async () => {
    const { watch, triedAt } = createWatch();
    watch.messageWaiting("m1");
    await pass(2_000);
    watch.messageWaiting("m2");
    await pass(1_000);

    watch.messageRead("m1");
    await pass(2_000);

    expect(triedAt).toEqual([3_000, 5_000]);
  });

  it("waits at least one second after the last try for a second message", async () => {
    const { watch, triedAt } = createWatch();
    watch.messageWaiting("m1");
    await pass(500);
    watch.messageWaiting("m2");
    await pass(2_500);

    watch.messageRead("m1");
    await pass(1_000);

    expect(triedAt).toEqual([3_000, 4_000]);
  });

  it("goes on after a try that failed", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { watch, triedAt } = createWatch(async () => { throw new Error("no answer"); });
    watch.messageWaiting("m1");

    await pass(4_000);

    expect(triedAt).toEqual([3_000, 4_000]);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("no answer"));
  });

  it("moves nothing after clear, and watches a later message again", async () => {
    const { watch, triedAt } = createWatch();
    watch.messageWaiting("m1");
    watch.clear();
    await pass(10_000);
    expect(triedAt).toEqual([]);

    watch.messageWaiting("m2");
    await pass(3_000);

    expect(triedAt).toEqual([13_000]);
  });

  it("keeps a message's first arrival and ignores ids it does not know", async () => {
    const { watch, triedAt } = createWatch();
    watch.messageWaiting("m1");
    await pass(2_000);

    watch.messageWaiting("m1");
    watch.messageRead("unknown");
    await pass(1_000);

    expect(triedAt).toEqual([3_000]);
  });
});
