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
      // Named from the event's own member address (autobyteus-87).
      producer: { agentRunId: "task-run-1", displayName: "task-worker" },
      event: { type: "TURN_STARTED" },
      turnId: "turn-1",
    });
  });

  it("hears a member the team gained after a whole-team connection, under that member's name (autobyteus-87)", () => {
    let listener!: (event: any) => void;
    const runtimeSource = new ApplicationAgentStreamRuntimeSource({
      agentRunManager: { followRun: vi.fn() },
      agentRuns: { whenSettled: vi.fn(async () => undefined) },
      teamRunManager: {
        getActiveTeamRun: () => ({ subscribeToEvents: (next: typeof listener) => { listener = next; return () => undefined; } }) as never,
      },
    });
    const captured: any[] = [];
    runtimeSource.attach({
      subject: "TEAM_RUN" as const, teamRunId: "team-run-1", targetAgentRunId: null,
      producers: [{ agentRunId: "writer-run", displayName: "writer" }],
    }, (event) => captured.push(event));

    listener({
      eventSourceType: TeamRunEventSourceType.AGENT,
      execution: { rootTeamRunId: "team-run-1", memberAddress: "/editor", agentRunId: "editor-run" },
      payload: { eventType: AgentRunEventType.TURN_STARTED, statusHint: null, details: { turnId: "turn-1" } },
    });

    expect(captured.map((event) => event.producer)).toEqual([{ agentRunId: "editor-run", displayName: "editor" }]);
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
