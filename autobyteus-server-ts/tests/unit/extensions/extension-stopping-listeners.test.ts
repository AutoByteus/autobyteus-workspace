/**
 * autobyteus-770 DS-004 step 1 (SR-008): the listeners told before a server part stops. Each is awaited in turn and
 * bounded; one that fails or runs over is logged and the next one, then the stop, goes on.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { ExtensionStoppingListeners, STOPPING_LISTENER_TIMEOUT_MS } from "../../../src/extensions/services/extension-stopping-listeners.js";

const ENGINE = Object.freeze({ id: "computer-engine", provides: "computer-engine" as const });

afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });

describe("ExtensionStoppingListeners", () => {
  it("awaits each listener in turn with what is stopping; a removed one is not told", async () => {
    const listeners = new ExtensionStoppingListeners();
    const order: string[] = [];
    listeners.add(async (stopping) => { await new Promise((resolve) => setTimeout(resolve, 20)); order.push(`first ${stopping.id} ${stopping.provides}`); });
    listeners.add(() => { order.push("second"); });
    const removed = listeners.add(() => { order.push("removed"); });
    removed();
    await listeners.tell(ENGINE);
    expect(order).toEqual(["first computer-engine computer-engine", "second"]);
  });

  it("each listener is bounded at 5 s: one that runs over or fails is logged and the next one goes on", async () => {
    vi.useFakeTimers();
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const listeners = new ExtensionStoppingListeners();
    const told: string[] = [];
    listeners.add(() => new Promise<void>(() => undefined));
    listeners.add(async () => { throw new Error("no records"); });
    listeners.add(() => { told.push("last"); });
    let done = false;
    const telling = listeners.tell(ENGINE).then(() => { done = true; });
    await vi.advanceTimersByTimeAsync(STOPPING_LISTENER_TIMEOUT_MS - 1);
    expect(done).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    await telling;
    expect(STOPPING_LISTENER_TIMEOUT_MS).toBe(5_000);
    expect(told).toEqual(["last"]);
    expect(warn.mock.calls.map(([line]) => line)).toEqual([
      "EXTENSION_STOPPING_LISTENER_OVERRUN: computer-engine: not done after 5000 ms; the stop goes on",
      "EXTENSION_STOPPING_LISTENER_FAILED: computer-engine: no records",
    ]);
  });
});
