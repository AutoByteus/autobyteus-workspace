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
      { binding: agentBinding("failed", "FAILED", "2026-12-05T09:01:00.000Z"), endedWhileWorking: true },
      { binding: agentBinding("stopped", "TERMINATED", "2026-12-05T09:02:00.000Z"), endedWhileWorking: true },
      { binding: agentBinding("done", "TERMINATED", "2026-12-05T09:03:00.000Z"), endedWhileWorking: false },
      { binding: agentBinding("orphaned", "ORPHANED", "2026-12-05T09:04:00.000Z"), endedWhileWorking: true },
      { binding: agentBinding("working", "ATTACHED", "2026-12-05T09:05:00.000Z"), endedWhileWorking: false },
      { binding: agentBinding("waiting", "ATTACHED", "2026-12-05T09:06:00.000Z"), endedWhileWorking: false },
      { binding: agentBinding("ending", "TERMINATING", "2026-12-05T09:07:00.000Z"), endedWhileWorking: false },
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

  it("lists nothing for an app with no bindings", async () => {
    const service = new ApplicationAgentActivityService({
      bindingStore: { listBindingActivity: async () => [] },
      observer: { isWorking: () => false },
      runRows: { agentRun: async () => null, teamRun: async () => null },
    });

    await expect(service.listActivity(APP)).resolves.toEqual([]);
  });
});
