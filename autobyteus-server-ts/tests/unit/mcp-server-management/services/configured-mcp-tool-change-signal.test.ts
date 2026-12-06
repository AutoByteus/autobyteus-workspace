import { afterEach, describe, expect, it, vi } from "vitest";
import {
  ConfiguredMcpToolChangeSignal,
  NO_CONFIGURED_MCP_TOOL_CHANGES,
} from "../../../../src/mcp-server-management/services/configured-mcp-tool-change-signal.js";

// autobyteus-741 (DS-004): whether configured MCP tools are settled, and a signal after each change of them.

const deferred = () => {
  let resolve!: () => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<void>((res, rej) => { resolve = res; reject = rej; });
  return { promise, resolve, reject };
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe("ConfiguredMcpToolChangeSignal", () => {
  it("is settled when created; a declared startup load is not settled until a replacement that completes it ends", async () => {
    const signal = new ConfiguredMcpToolChangeSignal();
    const told: boolean[] = [];
    signal.subscribe(() => { told.push(signal.isSettled()); });
    expect(signal.isSettled()).toBe(true);

    signal.declareStartupLoad();
    expect(signal.isSettled()).toBe(false);
    expect(told).toEqual([]);

    // A replacement that does not complete the startup load leaves it pending.
    await signal.runReplacement(async () => undefined);
    expect(signal.isSettled()).toBe(false);
    expect(told).toEqual([false]);

    await signal.runReplacement(async () => undefined, { completesStartupLoad: true });
    expect(signal.isSettled()).toBe(true);
    expect(told).toEqual([false, true]);
  });

  it("is not settled while a replacement runs, returns its result and rethrows its error, telling the listeners either way", async () => {
    const signal = new ConfiguredMcpToolChangeSignal();
    const told: boolean[] = [];
    signal.subscribe(() => { told.push(signal.isSettled()); });

    const first = deferred();
    const second = deferred();
    const one = signal.runReplacement(async () => { await first.promise; return "one"; });
    const two = signal.runReplacement(async () => { await second.promise; });
    expect(signal.isSettled()).toBe(false);
    first.resolve();
    expect(await one).toBe("one");
    // The other replacement still runs.
    expect(signal.isSettled()).toBe(false);
    expect(told).toEqual([false]);
    second.reject(new Error("connect ECONNREFUSED"));
    await expect(two).rejects.toThrow("ECONNREFUSED");
    expect(signal.isSettled()).toBe(true);
    expect(told).toEqual([false, true]);
  });

  it("tells the listeners in order, keeps going past one that throws, and stops telling one that unsubscribed", () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const signal = new ConfiguredMcpToolChangeSignal();
    const calls: string[] = [];
    signal.subscribe(() => { calls.push("first"); throw new Error("listener down"); });
    const unsubscribe = signal.subscribe(() => { calls.push("second"); });
    signal.subscribe(() => { calls.push("third"); });

    signal.notifyChanged();
    expect(calls).toEqual(["first", "second", "third"]);
    expect(console.warn).toHaveBeenCalledWith("CONFIGURED_MCP_TOOL_CHANGE_LISTENER_FAILED", expect.any(Error));

    unsubscribe();
    signal.notifyChanged();
    expect(calls).toEqual(["first", "second", "third", "first", "third"]);
  });

  it("NO_CONFIGURED_MCP_TOOL_CHANGES is always settled and never calls a listener", () => {
    const listener = vi.fn();
    const unsubscribe = NO_CONFIGURED_MCP_TOOL_CHANGES.subscribe(listener);
    expect(NO_CONFIGURED_MCP_TOOL_CHANGES.isSettled()).toBe(true);
    unsubscribe();
    expect(listener).not.toHaveBeenCalled();
  });
});
