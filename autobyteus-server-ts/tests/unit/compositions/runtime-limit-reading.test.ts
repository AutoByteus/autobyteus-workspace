import { expect, it } from "vitest";
import { composeRunEvents } from "../../../src/compositions/run-events-composition.js";
import { PROCESS_MODEL_BLOCKED_READING } from "../../../src/agent-execution/backends/shared/late-usage-limit-classification.js";
import { configureAvailableAgentRuntimesService, type AvailableAgentRuntimesService } from "../../../src/available-agent-runtimes/available-agent-runtimes-service.js";

it("R-16 classifies only the models blocked by the live runtime reader", async () => {
  const service = configureAvailableAgentRuntimesService({
    readRuntime: async (_kind: string, options?: { accountId: string; identityId: string | null }) => options?.identityId === "different" ? null : ({
      runtime: "antigravity_cli", name: "Antigravity", limits: "not reported", models: [
      { id: "available", name: "Available" },
      { id: "limited", name: "Limited", blocked: { by: "weekly", until: null } },
    ] }),
  } as unknown as AvailableAgentRuntimesService);
  try {
    const events = await composeRunEvents();
    try {
      await expect(PROCESS_MODEL_BLOCKED_READING.isModelBlocked("antigravity_cli", "available", null)).resolves.toBe(false);
      await expect(PROCESS_MODEL_BLOCKED_READING.isModelBlocked("antigravity_cli", "limited", null)).resolves.toBe(true);
      await expect(PROCESS_MODEL_BLOCKED_READING.isModelBlocked("antigravity_cli", "limited", { accountId: "default", identityId: "different" })).resolves.toBe(false);
      await expect(PROCESS_MODEL_BLOCKED_READING.isModelBlocked("antigravity_cli", "limited", { accountId: "work", identityId: "same" })).resolves.toBe(true);
    } finally { events.close(); }
  } finally {
    service.close();
  }
});
