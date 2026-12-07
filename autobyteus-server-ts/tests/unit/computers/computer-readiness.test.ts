/**
 * autobyteus-739 REQ-004: a computer is ready when Chromium's debugging port answers inside it. The check asks again
 * after a pause until the deadline, then refuses COMPUTER_START_FAILED.
 */
import { describe, expect, it, vi } from "vitest";
import { ComputerReadiness } from "../../../src/computers/computer-readiness.js";
import { ComputerRefusal } from "../../../src/computers/computer-refusal.js";

const answer = (exitCode: number, stdout: string) => ({ exitCode, stdout, stderr: "", truncated: false, timedOut: false });
const VERSION = '{"Browser":"Chrome/156","webSocketDebuggerUrl":"ws://127.0.0.1:9222/devtools/browser/x"}';

describe("ComputerReadiness.waitForBrowser", () => {
  it("asks Chromium's version endpoint inside the computer until it names its debugger URL", async () => {
    let now = 0;
    const exec = vi.fn()
      .mockResolvedValueOnce(answer(7, ""))
      .mockResolvedValueOnce(answer(0, "{}"))
      .mockResolvedValueOnce(answer(0, VERSION));
    const sleep = vi.fn(async (ms: number) => { now += ms; });
    await new ComputerReadiness({ docker: { exec }, now: () => now, sleep }).waitForBrowser("cmp_0a1b2c3d4e");
    expect(exec).toHaveBeenCalledTimes(3);
    expect(exec).toHaveBeenCalledWith("cmp_0a1b2c3d4e", ["curl", "-s", "-m", "2", "http://127.0.0.1:9222/json/version"], { timeoutMs: 10_000 });
    expect(sleep).toHaveBeenCalledWith(500);
  });

  it("refuses COMPUTER_START_FAILED when Chromium never answers by the deadline", async () => {
    let now = 0;
    const exec = vi.fn(async () => answer(7, ""));
    const refusal = await new ComputerReadiness({ docker: { exec }, now: () => now, sleep: async (ms) => { now += ms; } })
      .waitForBrowser("cmp_0a1b2c3d4e", 60_000).catch((error: unknown) => error);
    expect(refusal).toBeInstanceOf(ComputerRefusal);
    expect(refusal).toMatchObject({ code: "COMPUTER_START_FAILED", message: expect.stringContaining("60 seconds") });
    expect(exec.mock.calls.length).toBeGreaterThan(100);
  });
});
