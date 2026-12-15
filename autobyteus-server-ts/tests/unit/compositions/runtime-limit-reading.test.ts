import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { expect, it } from "vitest";
import { composeRunEvents } from "../../../src/compositions/run-events-composition.js";
import { PROCESS_MODEL_BLOCKED_READING } from "../../../src/agent-execution/backends/shared/late-usage-limit-classification.js";
import { configureAvailableAgentRuntimesService, type AvailableAgentRuntimesService } from "../../../src/available-agent-runtimes/available-agent-runtimes-service.js";

it("V54: R-16 classifies only from a runtime reader, never from failed-turn memory", async () => {
  const appDataDir = await fs.mkdtemp(path.join(os.tmpdir(), "limit-reading-"));
  const exhausted = { until: "2026-12-15T18:00:00Z" };
  const service = configureAvailableAgentRuntimesService({
    readRuntime: async () => ({ runtime: "antigravity_cli", name: "Antigravity", limits: "not reported", models: [
      { id: "memory", name: "Memory", exhausted },
      { id: "both", name: "Both", exhausted, blocked: { by: "weekly", until: null } },
    ] }),
  } as unknown as AvailableAgentRuntimesService);
  try {
    const events = await composeRunEvents({ appDataDir });
    try {
      await expect(PROCESS_MODEL_BLOCKED_READING.isModelBlocked("antigravity_cli", "memory")).resolves.toBe(false);
      await expect(PROCESS_MODEL_BLOCKED_READING.isModelBlocked("antigravity_cli", "both")).resolves.toBe(true);
    } finally { events.close(); }
  } finally {
    service.close();
    await fs.rm(appDataDir, { recursive: true, force: true });
  }
});
