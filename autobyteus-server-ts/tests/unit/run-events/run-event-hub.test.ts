import { afterEach, describe, expect, it, vi } from "vitest";
import { RunEventHub } from "../../../src/run-events/run-event-hub.js";
import type { RunEvent } from "../../../src/run-events/run-event-types.js";

const event = (at: string, agentRunId = "run-1", model = "gpt-6.1-terra"): RunEvent<"usage_limit_reached"> => ({
  at, kind: "usage_limit_reached", agentRunId,
  data: { runtimeKind: "codex_app_server", llmModelIdentifier: model, blockedModels: [model], resetAt: "2026-11-27T09:00:00.000Z" },
});

afterEach(() => { vi.restoreAllMocks(); });

describe("RunEventHub", () => {
  it("tells the kind's listeners one after another; a failing listener stops nothing", async () => {
    const order: string[] = [];
    const hub = new RunEventHub();
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    hub.subscribe("usage_limit_reached", async () => { order.push("first"); throw new Error("boom"); });
    hub.subscribe("usage_limit_reached", async () => { order.push("second"); });
    await expect(hub.publish(event("2026-11-25T00:00:00.000Z"))).resolves.toBeUndefined();
    expect(order).toEqual(["first", "second"]);
  });

  it("an unsubscribed listener hears nothing", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const hub = new RunEventHub();
    const heard = vi.fn(async () => undefined);
    const gone = vi.fn(async () => undefined);
    hub.subscribe("usage_limit_reached", heard);
    hub.subscribe("usage_limit_reached", gone)();
    await hub.publish(event("2026-11-25T00:00:00.000Z"));
    expect(heard).toHaveBeenCalledOnce();
    expect(gone).not.toHaveBeenCalled();
  });
});
