import { describe, expect, it } from "vitest";
import type { ApplicationAgentBindingRecord } from "../../../src/application-orchestration/domain/models.js";
import { ApplicationAgentActivityService } from "../../../src/application-orchestration/services/application-agent-activity-service.js";

const APP = "local-package::activity";

const agentBinding = (
  bindingId: string,
  status: ApplicationAgentBindingRecord["status"],
  updatedAt: string,
): ApplicationAgentBindingRecord => ({
  bindingId,
  applicationId: APP,
  launchRequestId: `launch-${bindingId}`,
  status,
  executionResourceRef: { source: "bundle", kind: "AGENT", localId: `agent-of-${bindingId}` },
  runtime: { subject: "AGENT_RUN", agentRunId: `run-${bindingId}`, definitionId: "definition", members: [] },
  createdAt: updatedAt,
  updatedAt,
  terminatedAt: null,
  lastErrorMessage: null,
});

describe("ApplicationAgentActivityService (record E, autobyteus-732)", () => {
  it("gives each binding one status by the rule, newest first, and names a run without history by its resource", async () => {
    const records = [
      { binding: agentBinding("failed", "FAILED", "2026-12-05T09:01:00.000Z"), endedAs: "DONE" as const },
      { binding: agentBinding("stopped", "TERMINATED", "2026-12-05T09:02:00.000Z"), endedAs: "STOPPED" as const },
      { binding: agentBinding("done", "TERMINATED", "2026-12-05T09:03:00.000Z"), endedAs: "DONE" as const },
      { binding: agentBinding("orphaned", "ORPHANED", "2026-12-05T09:04:00.000Z"), endedAs: "STOPPED" as const },
      { binding: agentBinding("working", "ATTACHED", "2026-12-05T09:05:00.000Z"), endedAs: "DONE" as const },
      { binding: agentBinding("waiting", "ATTACHED", "2026-12-05T09:06:00.000Z"), endedAs: "DONE" as const },
      { binding: agentBinding("ending", "TERMINATING", "2026-12-05T09:07:00.000Z"), endedAs: "DONE" as const },
    ];
    const service = new ApplicationAgentActivityService({
      bindingStore: { listBindingActivity: async () => records },
      observer: { isWorking: (bindingId) => bindingId === "working" || bindingId === "ending" },
      runRows: {
        agentRun: async (runId) => runId === "run-waiting"
          ? { name: "Researcher", request: "Find leads", lastActivityAt: "2026-12-05T10:00:00.000Z" }
          : null,
        teamRun: async () => null,
      },
    });

    const rows = await service.listActivity(APP);

    expect(rows.map((row) => [row.runId, row.status])).toEqual([
      ["run-waiting", "DONE"],
      ["run-ending", "WORKING"],
      ["run-working", "WORKING"],
      ["run-orphaned", "STOPPED"],
      ["run-done", "DONE"],
      ["run-stopped", "STOPPED"],
      ["run-failed", "FAILED"],
    ]);
    expect(rows[0]).toEqual({
      runId: "run-waiting", runKind: "AGENT", name: "Researcher", request: "Find leads", status: "DONE",
      lastActivityAt: "2026-12-05T10:00:00.000Z",
    });
    expect(rows[1]).toEqual({
      runId: "run-ending", runKind: "AGENT", name: "agent-of-ending", request: "", status: "WORKING",
      lastActivityAt: "2026-12-05T09:07:00.000Z",
    });
  });

  it("shows an ended binding as it ended (record D): FAILED, STOPPED or DONE, whatever its run says now", async () => {
    const records = [
      { binding: agentBinding("stopped-after-failing", "TERMINATED", "2026-12-05T09:01:00.000Z"), endedAs: "FAILED" as const },
      { binding: agentBinding("failed-ended-itself", "TERMINATED", "2026-12-05T09:02:00.000Z"), endedAs: "FAILED" as const },
      { binding: agentBinding("failed-lost", "ORPHANED", "2026-12-05T09:03:00.000Z"), endedAs: "FAILED" as const },
      { binding: agentBinding("stopped-working", "TERMINATED", "2026-12-05T09:04:00.000Z"), endedAs: "STOPPED" as const },
      { binding: agentBinding("finished", "TERMINATED", "2026-12-05T09:05:00.000Z"), endedAs: "DONE" as const },
      // An open binding follows the open rule; its column default is never read.
      { binding: agentBinding("open-failed", "FAILED", "2026-12-05T09:06:00.000Z"), endedAs: "DONE" as const },
      { binding: agentBinding("open-idle", "ATTACHED", "2026-12-05T09:07:00.000Z"), endedAs: "DONE" as const },
    ];
    const service = new ApplicationAgentActivityService({
      bindingStore: { listBindingActivity: async () => records },
      observer: { isWorking: () => true },
      runRows: { agentRun: async () => null, teamRun: async () => null },
    });

    const statuses = Object.fromEntries((await service.listActivity(APP)).map((row) => [row.runId, row.status]));

    expect(statuses).toEqual({
      "run-stopped-after-failing": "FAILED",
      "run-failed-ended-itself": "FAILED",
      "run-failed-lost": "FAILED",
      "run-stopped-working": "STOPPED",
      "run-finished": "DONE",
      "run-open-failed": "FAILED",
      "run-open-idle": "WORKING",
    });
  });

  it("lists nothing for an app with no bindings", async () => {
    const service = new ApplicationAgentActivityService({
      bindingStore: { listBindingActivity: async () => [] },
      observer: { isWorking: () => false },
      runRows: { agentRun: async () => null, teamRun: async () => null },
    });

    await expect(service.listActivity(APP)).resolves.toEqual([]);
  });
});
