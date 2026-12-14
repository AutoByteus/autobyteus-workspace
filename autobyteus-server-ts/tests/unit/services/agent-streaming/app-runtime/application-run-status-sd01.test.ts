import { afterEach, describe, expect, it, vi } from "vitest";
import { AgentRunEventType } from "../../../../../src/agent-execution/domain/agent-run-event.js";
import { ApplicationRunVisibility } from "../../../../../src/run-history/services/application-run-visibility.js";
import { AgentSessionManager } from "../../../../../src/services/agent-streaming/agent-session-manager.js";
import { AgentStreamHandler } from "../../../../../src/services/agent-streaming/agent-stream-handler.js";
import { NO_CONTINUE_TURN } from "../../../../helpers/run-routing-fakes.js";
import { ServerMessageType } from "../../../../../src/services/agent-streaming/models.js";
import {
  LEAD_RADAR,
  runEvent,
  runMachinery,
  startLeadRadarRun,
} from "../../../../fixtures/application-agent-run-fixtures.js";

/**
 * SD-01 (autobyteus-80), the Solution Designer's probe as a server test: Lead Radar's run is working, and the user opens
 * it in the studio. Real run manager (General profile, Application profile attached), real run resources and stream
 * sequences, real stream handler; only the backend is scripted (its model holds its reply: phase "running").
 * Before: the app's run lived in the platform's own run manager, so the studio's run view read its stored "offline"
 * and got no frames. After: one run manager; the view gets the run's real status and its frames, read-only.
 */
const RUN = "run-lead-radar";
const event = (eventType: AgentRunEventType, payload: Record<string, unknown>) => runEvent(RUN, eventType, payload);

/** The studio's run view over the given run manager and sequences; the stored record says "offline". */
const studioRunView = (studio: ReturnType<typeof runMachinery>) => {
  const owners = new ApplicationRunVisibility({ owners: {
    ownersOfRuns: async (ids) => new Map(ids.filter((id) => id === RUN).map((id) => [id, LEAD_RADAR])),
    folderOwner: async () => null } });
  const stored = { status: "offline", isActive: false, shouldConnectStream: false, lastKnownStatus: "IDLE",
    statusSource: "HISTORICAL_METADATA", statusPayload: { status: "offline", agent_id: RUN } };
  const coordinator = { dispatchUserMessage: vi.fn(), interrupt: vi.fn() };
  const handler = new AgentStreamHandler(new AgentSessionManager(),
    { getAgentRun: (id: string) => studio.manager.getActiveRun(id), recordRunActivity: async () => undefined } as never,
    undefined, coordinator as never, { getRunStatusProjection: async () => stored } as never, null,
    studio.sequences, async () => ({ replay: [], earlier: null }), undefined, owners, NO_CONTINUE_TURN);
  const connection = { send: vi.fn(), close: vi.fn() };
  const wire = () => connection.send.mock.calls.map(([raw]) => JSON.parse(raw as string));
  return { handler, connection, wire, coordinator };
};

const settle = async () => { for (let i = 0; i < 10; i += 1) await Promise.resolve(); vi.advanceTimersByTime(500); await Promise.resolve(); };

describe("SD-01 (autobyteus-80): an application's working run, as the studio's run view sees it", () => {
  afterEach(() => vi.useRealTimers());

  it("after: one run manager; the view gets the run's real status and its frames, read-only, and offline once it stops", async () => {
    vi.useFakeTimers();
    const studio = runMachinery();
    const { run, backend } = await startLeadRadarRun(studio, RUN);
    const view = studioRunView(studio);

    const sessionId = (await view.handler.connect(view.connection, RUN))!;
    await settle();
    expect(run.executionProfileKind).toBe("application");
    expect(view.wire().find((message) => message.type === ServerMessageType.AGENT_STATUS)?.payload.status).toBe("running");
    const snapshot = view.wire().find((message) => message.type === ServerMessageType.AGENT_STREAM_SNAPSHOT);
    expect(snapshot?.payload.input_state).toBeNull();

    await backend.emit([event(AgentRunEventType.TURN_STARTED, { turn_id: "turn-1", origin: "input" }),
      event(AgentRunEventType.SEGMENT_START, { id: "segment-1", turn_id: "turn-1", segment_type: "text" }),
      event(AgentRunEventType.SEGMENT_CONTENT, { id: "segment-1", turn_id: "turn-1", delta: "Researching cal.com" })]);
    await settle();
    expect(view.wire().filter((message) => message.type === ServerMessageType.SEGMENT_CONTENT_BATCH)
      .flatMap((message) => message.payload.items.map((item: { delta: string }) => item.delta))).toEqual(["Researching cal.com"]);

    await view.handler.handleMessage(sessionId, JSON.stringify({ type: "SEND_MESSAGE", payload: { content: "stop that" } }));
    expect(view.wire().at(-1)).toMatchObject({ type: ServerMessageType.ERROR, payload: { code: "RUN_OWNED_BY_APPLICATION" } });
    expect(view.coordinator.dispatchUserMessage).not.toHaveBeenCalled();

    // Lead Radar's search ends: the turn completes, then the app stops its run.
    await backend.completeTurn();
    vi.useRealTimers();
    await studio.manager.terminateAgentRun(RUN);
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(view.wire().filter((message) => message.type === ServerMessageType.AGENT_STATUS).at(-1)?.payload.status).toBe("offline");
  });

  it("before: the app's run in the platform's own run manager; the studio's view reads its stored offline and no frames", async () => {
    vi.useFakeTimers();
    const platform = runMachinery();
    const { backend } = await startLeadRadarRun(platform, RUN);
    const view = studioRunView(runMachinery());

    await view.handler.connect(view.connection, RUN);
    await backend.emit([event(AgentRunEventType.SEGMENT_CONTENT, { id: "segment-1", turn_id: "turn-1", delta: "Researching cal.com" })]);
    await settle();

    expect(view.wire().find((message) => message.type === ServerMessageType.AGENT_STATUS)?.payload.status).toBe("offline");
    expect(view.wire().some((message) => message.type === ServerMessageType.SEGMENT_CONTENT_BATCH)).toBe(false);
  });
});
