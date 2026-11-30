import { afterEach, describe, expect, it, vi } from "vitest";
import { AgentInputUserMessage } from "autobyteus-ts/agent/message/agent-input-user-message.js";
import { readPresentAsNotice } from "autobyteus-ts/agent/message/present-as-notice-metadata.js";
import { SYSTEM_TASK_NOTIFICATION_SUPPRESSION_METADATA_KEY } from "autobyteus-ts/agent/message/system-task-notification-metadata.js";
import { SenderType } from "autobyteus-ts/agent/sender-type.js";
import { buildTaskAssigneeWorkPacket, buildTaskWorkText } from "../../../../src/agent-collaboration/execution/task/task-execution-input.js";
import { remoteOwnerUserMessage } from "../../../../src/agent-collaboration/execution/remote/run-agent-access.js";
import { CollaborationAgentPresentationEventAdapter } from "../../../../src/agent-collaboration/execution/events/collaboration-agent-presentation-event-adapter.js";
import {
  createCollaborationMemberExecutionIdentity,
  createTeamRootExecutionIdentity,
} from "../../../../src/agent-collaboration/execution/domain/root-execution-identity.js";
import { AgentRunEventType } from "../../../../src/agent-execution/domain/agent-run-event.js";
import { TASK_DELEGATION_NOTICE_SENDER_ID } from "../../../../src/agent-execution/domain/system-task-notification-senders.js";
import { postAsNotice, presentAsNoticePostOptions } from "../../../../src/agent-execution/input/post-as-notice.js";
import { AgentRunInputAdmissionState } from "../../../../src/agent-execution/input/agent-run-input-admission-state.js";
import { AgentRunManager } from "../../../../src/agent-execution/services/agent-run-manager.js";
import { publishRunNotice, runNoticePublisher } from "../../../../src/agent-execution/services/run-notice-publication.js";
import { buildTeamMemberInputEventPayload } from "../../../../src/agent-team-execution/services/team-member-input-event-builder.js";

/**
 * autobyteus-677 (S-1, S-2, S-4, S-5, S-7): who wrote a message, marked where the input is made. A delegation's work
 * packet is the delegated run's input, presented as a "New task" notice (published once forwarded); a peer node's owner's
 * message carries that node, on its member-input frames and its pending entry.
 */
const PACKET_INPUT = { delegator: { agentRunId: "lead_run_1" }, delegatorAddress: "/lead", description: "Draft the plan.", referenceFiles: [] };
const FORWARDED = { kind: "forwarded", dispatchKind: "start_turn", turnId: "turn-7", acceptedAt: "2026-11-30T08:00:00.000Z" } as const;
const identity = createCollaborationMemberExecutionIdentity({ root: createTeamRootExecutionIdentity("team-1"), memberAddress: "/writer" as never, agentRunId: "writer-run" });
const owner = { nodeId: "node-studio", nodeName: "studio" } as never;

afterEach(() => vi.restoreAllMocks());

describe("S-1: a delegation's work packet is presented as a notice", () => {
  it("keeps the text the agent reads, and is tagged present-as-notice from system.task_delegation with its own id and the suppression key", () => {
    const first = buildTaskAssigneeWorkPacket(PACKET_INPUT);
    const second = buildTaskAssigneeWorkPacket(PACKET_INPUT);
    expect(first.content).toBe(buildTaskWorkText(PACKET_INPUT));
    expect(first.senderType).toBe(SenderType.SYSTEM);
    expect(readPresentAsNotice(first.metadata)).toEqual({ senderId: TASK_DELEGATION_NOTICE_SENDER_ID });
    expect(TASK_DELEGATION_NOTICE_SENDER_ID).toBe("system.task_delegation");
    expect(first.metadata[SYSTEM_TASK_NOTIFICATION_SUPPRESSION_METADATA_KEY]).toBe(true);
    expect(first.metadata.message_id).toEqual(expect.any(String));
    expect(first.metadata.message_id).not.toBe(second.metadata.message_id);
    // The removed delegation-only key is gone (one mechanism, DEC-001).
    expect(Object.keys(first.metadata).sort()).toEqual(["message_id", "present_as_notice", SYSTEM_TASK_NOTIFICATION_SUPPRESSION_METADATA_KEY].sort());
  });
});

describe("S-2: postAsNotice posts through the run's own input path and shows the notice once forwarded", () => {
  it("passes the options to the post function; only `forwarded` publishes, with the message's id, text and turn", async () => {
    const packet = buildTaskAssigneeWorkPacket(PACKET_INPUT);
    const publish = vi.fn(async () => undefined);
    const post = vi.fn(async (_message: AgentInputUserMessage, _options: unknown) => ({ accepted: true }));
    await expect(postAsNotice(post, packet, publish)).resolves.toEqual({ accepted: true });
    expect(post).toHaveBeenCalledOnce();
    const [posted, options] = post.mock.calls[0]! as [AgentInputUserMessage, { lifecycleObserver: (fact: unknown) => void }];
    expect(posted).toBe(packet);
    options.lifecycleObserver({ kind: "admitted" });
    options.lifecycleObserver({ kind: "completed", turnId: "turn-7" });
    expect(publish).not.toHaveBeenCalled();
    options.lifecycleObserver(FORWARDED);
    expect(publish).toHaveBeenCalledWith({ senderId: TASK_DELEGATION_NOTICE_SENDER_ID, content: packet.content,
      messageId: packet.metadata.message_id, turnId: "turn-7" });
  });

  it("refuses an input without its tag or its id (a notice needs both: its sender and its one id)", () => {
    const untagged = new AgentInputUserMessage("x", SenderType.SYSTEM, null, { message_id: "m-1" });
    const unidentified = new AgentInputUserMessage("x", SenderType.SYSTEM, null, { present_as_notice: { sender_id: "system.task_delegation" } });
    expect(() => presentAsNoticePostOptions(untagged, async () => undefined)).toThrow("present_as_notice tag and a message_id");
    expect(() => presentAsNoticePostOptions(unidentified, async () => undefined)).toThrow("present_as_notice tag and a message_id");
  });

  it("publishes as the live run's SYSTEM_TASK_NOTIFICATION (the path every notice takes); a run no longer live shows nothing", async () => {
    const publishEvent = vi.fn(async () => undefined);
    const getActiveRun = vi.fn((id: string) => (id === "run-1" ? { publishEvent } : null));
    vi.spyOn(AgentRunManager, "getInstance").mockReturnValue({ getActiveRun } as never);
    await runNoticePublisher("run-1")({ senderId: TASK_DELEGATION_NOTICE_SENDER_ID, content: "the packet", messageId: "m-1", turnId: "turn-7" });
    expect(publishEvent).toHaveBeenCalledWith({ eventType: AgentRunEventType.SYSTEM_TASK_NOTIFICATION, runId: "run-1", statusHint: null,
      payload: { sender_id: TASK_DELEGATION_NOTICE_SENDER_ID, content: "the packet", message_id: "m-1", turn_id: "turn-7" } });
    await publishRunNotice("gone", { senderId: "s", content: "c", messageId: "m", turnId: null });
    expect(getActiveRun).toHaveBeenCalledWith("gone");
    expect(publishEvent).toHaveBeenCalledOnce();
  });
});

describe("S-4: Team and Org member frames", () => {
  const adapter = new CollaborationAgentPresentationEventAdapter((id) => (id === identity.agentRunId ? identity : null));

  it("a work packet is not a member input row (its notice shows instead); the notice frame carries its sender id", () => {
    expect(adapter.adapt(identity, { kind: "member_input", message: buildTaskAssigneeWorkPacket(PACKET_INPUT) } as never)).toEqual({ kind: "not_presented" });
    const notice = adapter.adapt(identity, { kind: "agent_run", event: { eventType: AgentRunEventType.SYSTEM_TASK_NOTIFICATION, runId: "writer-run",
      statusHint: null, occurredAt: Date.parse("2026-11-30T08:00:01.000Z"), payload: { sender_id: TASK_DELEGATION_NOTICE_SENDER_ID, content: "the packet", message_id: "m-1", turn_id: "turn-7" } } } as never);
    expect(notice).toMatchObject({ kind: "publish", message: { type: "SYSTEM_TASK_NOTIFICATION",
      payload: { sender: { kind: "system", sender_id: TASK_DELEGATION_NOTICE_SENDER_ID }, content: "the packet", message_id: "m-1" } } });
  });

  it("a peer owner's message is a member input from that node; the person's own and an agent's carry none", () => {
    const fromPeer = adapter.adapt(identity, { kind: "member_input", message: remoteOwnerUserMessage({ kind: "post_message", content: "status?", messageId: "m-9", dedupeKey: "d-9" } as never, owner) } as never);
    expect(fromPeer).toMatchObject({ kind: "publish", message: { type: "MEMBER_INPUT_MESSAGE",
      payload: { content: 'From the owner of node "studio":\n\nstatus?', input_origin: "user_message", sender_peer_node: "studio" } } });
    const own = adapter.adapt(identity, { kind: "member_input", message: new AgentInputUserMessage("hello", SenderType.USER, null, {}) } as never);
    expect(own).toMatchObject({ message: { payload: { sender_peer_node: null } } });
    // The Team communication port's own member-input builder (an agent's message) says the same.
    expect(buildTeamMemberInputEventPayload({ rootTeamRunId: "team-1", recipientAgentRunId: "writer-run",
      message: new AgentInputUserMessage("hi", SenderType.AGENT, null, { input_origin: "inter_agent_delivery", sender_agent_id: "lead-run" }) }).senderPeerNode).toBeNull();
    expect(buildTeamMemberInputEventPayload({ rootTeamRunId: "team-1", recipientAgentRunId: "writer-run",
      message: remoteOwnerUserMessage({ kind: "post_message", content: "status?", messageId: "m-9", dedupeKey: "d-9" } as never, owner) }).senderPeerNode).toBe("studio");
  });
});

describe("S-7: a pending input names its peer owner", () => {
  it("a peer owner's queued message has sender_peer_node; the person's own has null", () => {
    const state = new AgentRunInputAdmissionState();
    const admit = (message: AgentInputUserMessage) => {
      const admission = state.admit(message, () => undefined, true);
      if (!admission.accepted) throw new Error(admission.code);
    };
    admit(remoteOwnerUserMessage({ kind: "post_message", content: "status?", messageId: "m-peer", dedupeKey: "d-peer" } as never, owner));
    admit(new AgentInputUserMessage("mine", SenderType.USER, null, { message_id: "m-own", dedupe_key: "d-own" }));
    expect(state.pendingSnapshot().map((entry) => [entry.message_id, entry.sender_type, entry.sender_peer_node]))
      .toEqual([["m-peer", "user", "studio"], ["m-own", "user", null]]);
  });
});
