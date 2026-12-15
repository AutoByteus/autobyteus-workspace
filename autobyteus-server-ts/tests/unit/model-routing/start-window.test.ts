import { describe, expect, it } from "vitest";
import { callBoundOf } from "../../../src/agent-execution/backends/agent-tools-call-bound.js";
import { peerStartWindow, startRoutingMs } from "../../../src/model-routing/domain/start-window.js";

describe("start windows (SR-028)", () => {
  it.each(["codex_app_server", "claude_agent_sdk", "autobyteus"])("%s leaves room for the full configured time", runtime => {
    const bound = callBoundOf(runtime);
    expect(bound).toBe(3_600_000);
    expect(startRoutingMs(1_800_000, bound)).toBe(1_800_000);
    const peer = peerStartWindow(bound);
    expect(peer).toEqual({ httpTimeoutMs: 3_590_000, answerWithinMs: 3_580_000 });
    expect(startRoutingMs(600_000, peer.answerWithinMs)).toBe(600_000);
  });

  it.each(["antigravity_cli", "deepseek_harness", "grok_build", "future", undefined])("%s keeps each margin once", runtime => {
    const bound = callBoundOf(runtime);
    expect(startRoutingMs(600_000, bound)).toBe(50_000);
    const peer = peerStartWindow(bound);
    expect(peer).toEqual({ httpTimeoutMs: 50_000, answerWithinMs: 40_000 });
    expect(startRoutingMs(600_000, peer.answerWithinMs)).toBe(30_000);
  });

  it("supports older peers and skips routing below the floor", () => {
    expect(startRoutingMs(600_000)).toBe(40_000);
    expect(startRoutingMs(600_000, 20_000)).toBe(10_000);
    expect(startRoutingMs(600_000, 19_999)).toBe(0);
  });
});
