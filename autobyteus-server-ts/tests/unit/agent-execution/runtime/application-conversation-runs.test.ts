import { describe, expect, it, vi } from "vitest";
import { createApplicationConversationRuns } from "../../../../src/agent-execution/runtime/application-conversation-runs.js";

/** Whether a conversation's agent still runs a command in the background, as its live run's view says (autobyteus-98). */
const backgroundWorkOf = async (view: unknown, run: Parameters<ReturnType<typeof createApplicationConversationRuns>["backgroundWorkOf"]>[0]
  = { agentRunId: "run-1" }) => {
  const getActiveRun = vi.fn((_runId: string) => (view ? { inspectBackgroundTasks: async () => view } : null));
  const runs = createApplicationConversationRuns({ claims: {} as never, agentRuns: {} as never, teamRuns: {} as never,
    metadata: {} as never, memoryLocations: {} as never, agentRunManager: { getActiveRun } as never });
  return { answer: await runs.backgroundWorkOf(run), asked: getActiveRun.mock.calls.map(([runId]) => runId) };
};

const row = (status: string) => ({ taskId: status, status });

describe("application conversation runs: a conversation's background work", () => {
  it.each([
    ["a command runs", { kind: "snapshot", tasks: [row("completed"), row("running")] }, "running"],
    ["every command has ended", { kind: "snapshot", tasks: [row("completed"), row("failed")] }, "none"],
    ["no command", { kind: "snapshot", tasks: [] }, "none"],
    ["the runtime could not be asked", { kind: "unavailable", reason: "inspection_failed" }, "unknown"],
    ["the runtime's answer was not complete", { kind: "unavailable", reason: "incomplete" }, "unknown"],
    ["the run is no longer active", { kind: "unavailable", reason: "inactive" }, "none"],
    ["a runtime that reports its tasks itself", { kind: "event-stream", tasks: [row("running")] }, "none"],
    ["a runtime that can't be asked", { kind: "unsupported" }, "none"],
  ])("%s", async (_name, view, answer) => {
    await expect(backgroundWorkOf(view)).resolves.toMatchObject({ answer });
  });

  it("answers none for a run that is not live, and asks a Team member by its own run", async () => {
    await expect(backgroundWorkOf(null)).resolves.toEqual({ answer: "none", asked: ["run-1"] });
    await expect(backgroundWorkOf(null, { teamRunId: "team-1", memberRunId: "member-1" }))
      .resolves.toEqual({ answer: "none", asked: ["member-1"] });
  });
});
