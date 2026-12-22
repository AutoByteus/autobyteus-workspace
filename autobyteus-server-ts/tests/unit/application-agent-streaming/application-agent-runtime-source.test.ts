import { describe, expect, it, vi } from "vitest";
import { AgentRunEventType } from "../../../src/agent-execution/domain/agent-run-event.js";
import { TeamRunEventSourceType } from "../../../src/agent-team-execution/domain/team-run-event.js";
import { ApplicationAgentStreamRuntimeSource } from "../../../src/application-agent-streaming/services/application-agent-stream-runtime-source.js";
import { ApplicationAgentEventMapper } from "../../../src/application-agent-streaming/services/application-agent-stream-event-mapper.js";

describe("ApplicationAgentStreamRuntimeSource team attribution", () => {
  it("attributes nested current team-agent events through the closed producer envelope and filters selected members", async () => {
    // A Team run's observer receives each event itself (autobyteus-688 809acffadb: `RootTeamRun.subscribeToEvents` observes
    // every event, no `{ changeSequence, event }` envelope; 725 D6).
    let listener!: (event: any) => void;
    const whenSettled = vi.fn(async () => undefined);
    const followRun = vi.fn();
    const runtimeSource = new ApplicationAgentStreamRuntimeSource({
      agentRunManager: { followRun },
      agentRuns: { whenSettled },
      teamRunManager: {
        getActiveTeamRun: () => ({ subscribeToEvents: (next: typeof listener) => { listener = next; return () => undefined; } }),
      },
    });
    const captured: any[] = [];
    const target = {
      subject: "TEAM_RUN" as const,
      teamRunId: "team-run-1",
      targetAgentRunId: "task-run-1",
      producers: [{ agentRunId: "task-run-1", displayName: "Researcher" }],
    };
    await runtimeSource.whenSettled(target);
    runtimeSource.attach(target, (event) => captured.push(event));
    expect(whenSettled).not.toHaveBeenCalled();
    expect(followRun).not.toHaveBeenCalled();

    listener({
      eventSourceType: TeamRunEventSourceType.AGENT,
      execution: {
        rootTeamRunId: "team-run-1",
        memberAddress: "/researcher/task-worker",
        agentRunId: "task-run-1",
      },
      payload: {
        eventType: AgentRunEventType.TURN_STARTED,
        statusHint: null,
        details: { turnId: "turn-1", providerThreadId: "secret" },
      },
    });
    listener({
      eventSourceType: TeamRunEventSourceType.AGENT,
      execution: {
        rootTeamRunId: "team-run-1",
        memberAddress: "/writer",
        agentRunId: "writer-run",
      },
      payload: {
        eventType: AgentRunEventType.TURN_STARTED,
        statusHint: null,
        details: { turnId: "drop" },
      },
    });

    expect(captured).toHaveLength(1);
    const mapped = new ApplicationAgentEventMapper().map(captured[0]);
    expect(mapped).toEqual({
      producer: { agentRunId: "task-run-1", displayName: "Researcher" },
      event: { type: "TURN_STARTED" },
      turnId: "turn-1",
    });
  });

  it("drops every non-agent team source before public projection", () => {
    const mapper = new ApplicationAgentEventMapper();
    for (const eventSourceType of Object.values(TeamRunEventSourceType)) {
      if (eventSourceType === TeamRunEventSourceType.AGENT) continue;
      expect(mapper.map({
        source: "AGENT_TEAM",
        producer: null,
        event: {
          eventSourceType,
          payload: { providerSecret: "must-not-cross" },
        } as never,
      })).toBeNull();
    }
  });
});
