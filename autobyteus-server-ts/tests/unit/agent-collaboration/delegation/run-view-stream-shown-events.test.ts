import { describe, expect, it } from "vitest";
import { RunViewStream } from "../../../../src/agent-collaboration/delegation/run-view-stream.js";
import { isTeamRunMessageEvent, isTeamRunViewEvent, TeamRunEventSourceType, type TeamRunEvent } from "../../../../src/agent-team-execution/domain/team-run-event.js";
import { isAgentOrgMessageEvent, isAgentOrgViewEvent, type AgentOrgRunEvent } from "../../../../src/agent-org-execution/domain/agent-org-run-event.js";

/**
 * autobyteus-688 C-6: a Team's or an Org's view stream leaves out its agents' conversations (each is its own stream's).
 * It numbers only the events its view sends a frame for, so the view's sequence has no gap (F-API-10: not a membership
 * change, an Org's lifecycle or a composition change, which have none); the node's own readers of the run (its
 * lifecycle, idle shutdown, statuses, an application's stream, the view sessions) observe every event, shown or not.
 */

const member = (eventType: string): TeamRunEvent => ({ eventSourceType: TeamRunEventSourceType.AGENT,
  execution: { agentRunId: "writer-run", memberAddress: "/writer" }, payload: { eventType, details: {}, statusHint: null, occurredAt: 1 } } as never);
const presentation = (type: string): AgentOrgRunEvent => ({ kind: "agent_presentation",
  execution: { agentRunId: "writer-run", memberAddress: "/writer" }, message: { type, payload: {} } } as never);

describe("a root's view stream numbers only what its view shows (autobyteus-688 C-6)", () => {
  it("a Team: a member's status and token usage, and the Team's own events; a member's conversation and a membership change are observed only", () => {
    const stream = new RunViewStream<TeamRunEvent>({ isMessageEvent: isTeamRunMessageEvent, isViewEvent: isTeamRunViewEvent });
    const numbered: string[] = [];
    const observed: string[] = [];
    stream.subscribe(({ changeSequence, event }) => numbered.push(`${changeSequence}:${event.eventSourceType === TeamRunEventSourceType.AGENT ? event.payload.eventType : event.eventSourceType}`));
    stream.observe((event) => observed.push(event.eventSourceType === TeamRunEventSourceType.AGENT ? event.payload.eventType : event.eventSourceType));
    for (const event of [member("AGENT_STATUS"), member("TURN_STARTED"), member("SEGMENT_CONTENT"), member("TOOL_EXECUTION_STARTED"),
      member("BACKGROUND_TASK_UPDATED"), member("ERROR"), member("TOKEN_USAGE_UPDATED"),
      { eventSourceType: TeamRunEventSourceType.MEMBERSHIP } as TeamRunEvent]) stream.publish(event);
    expect(numbered).toEqual(["1:AGENT_STATUS", "2:TOKEN_USAGE_UPDATED"]);
    expect(observed).toEqual(["AGENT_STATUS", "TURN_STARTED", "SEGMENT_CONTENT", "TOOL_EXECUTION_STARTED", "BACKGROUND_TASK_UPDATED", "ERROR",
      "TOKEN_USAGE_UPDATED", "MEMBERSHIP"]);
    expect(stream.getLivePosition()).toMatchObject({ changeSequence: 2 });
  });

  it("an Org: an agent's status and token usage, and the Org's own messages; its lifecycle and a composition change are observed only", () => {
    const stream = new RunViewStream<AgentOrgRunEvent>({ isMessageEvent: isAgentOrgMessageEvent, isViewEvent: isAgentOrgViewEvent });
    const numbered: string[] = [];
    const observed: string[] = [];
    stream.subscribe(({ event }) => numbered.push(event.kind === "agent_presentation" ? event.message.type : event.kind));
    stream.observe((event) => observed.push(event.kind === "agent_presentation" ? event.message.type : event.kind));
    for (const event of [presentation("SEGMENT_CONTENT"), presentation("AGENT_STATUS"), presentation("FILE_CHANGE"),
      presentation("TOKEN_USAGE_UPDATED"), { kind: "composition_changed" } as AgentOrgRunEvent, { kind: "lifecycle", isActive: true } as AgentOrgRunEvent,
      { kind: "communication", message: { messageId: "m-1" } } as never]) stream.publish(event);
    expect(numbered).toEqual(["AGENT_STATUS", "TOKEN_USAGE_UPDATED", "communication"]);
    expect(observed).toEqual(["SEGMENT_CONTENT", "AGENT_STATUS", "FILE_CHANGE", "TOKEN_USAGE_UPDATED", "composition_changed", "lifecycle", "communication"]);
  });

  it("a reader that fails is its own: the view and the other readers still get the event", () => {
    const stream = new RunViewStream<TeamRunEvent>({ isMessageEvent: isTeamRunMessageEvent, isViewEvent: isTeamRunViewEvent });
    const observed: TeamRunEvent[] = [];
    stream.observe(() => { throw new Error("reader failed"); });
    stream.observe((event) => observed.push(event));
    stream.publish(member("AGENT_STATUS"));
    expect(observed).toHaveLength(1);
    expect(stream.getCurrentChangeSequence()).toBe(1);
  });
});
