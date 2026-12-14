import { describe, expect, it, vi } from "vitest";
import { AgentRunConfig } from "../../../../src/agent-execution/domain/agent-run-config.js";
import { AgentRunContext } from "../../../../src/agent-execution/domain/agent-run-context.js";
import { AgentRun } from "../../../../src/agent-execution/domain/agent-run.js";
import { AgentRunEventType, type AgentRunEvent } from "../../../../src/agent-execution/domain/agent-run-event.js";
import type { AgentRunBackendInputDispatch } from "../../../../src/agent-execution/input/agent-run-input-contract.js";
import { RootCommunicationEngine } from "../../../../src/agent-collaboration/execution/communication/root-communication-engine.js";
import type { MessagePublication } from "../../../../src/agent-collaboration/execution/communication/message-publication.js";
import type { CollaborationMemberExecutionIdentity } from "../../../../src/agent-collaboration/execution/domain/root-execution-identity.js";
import type { TeamRun } from "../../../../src/agent-team-execution/domain/team-run.js";
import { TeamRunEventSourceType, type TeamRunEvent } from "../../../../src/agent-team-execution/domain/team-run-event.js";
import { createTeamCommunicationPort } from "../../../../src/services/team-communication/team-communication-port.js";
import { createStandaloneRootCommunicationPort } from "../../../../src/standalone-agent-run-root/services/standalone-root-communication-port.js";
import { OWN_RUN_LOG } from "../../../../src/run-history/store/message-log-owners.js";
import { runAppendDurably } from "../../agent-collaboration/helpers/communication-port-double.js";
import { assertAgentTeamAddress } from "../../../../src/agent-collaboration/domain/agent-team-address.js";
import { RuntimeKind } from "../../../../src/runtime-management/runtime-kind-enum.js";

/**
 * autobyteus-688 Part B, Step 1 order gate, collaboration case (design-spec.md C-3 Gate; ARCH-REV-003 N-2; DEC-012): an
 * agent's message delivered by a root's communication engine (a Team, and an Agent root as a standalone run or an Org's
 * agent unit) reaches the message lists once, at its commit, through the node's message feed; the receiving run
 * publishes exactly one row for it, in its turn, right after the turn's start. No delivery run event exists.
 */

const TEXT = "Please review the report.";
const RECEIVER = "receiver-run";

/** A real AgentRun over a runtime whose turn starts during the dispatch. */
const receivingRun = () => {
  const context = new AgentRunContext({ runId: RECEIVER, runtimeContext: null, config: new AgentRunConfig({ runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK,
    agentDefinitionId: "agent-def", llmModelIdentifier: "m", autoExecuteTools: false, workspaceId: null, llmConfig: null }) });
  let listener: ((events: readonly AgentRunEvent[]) => void | Promise<void>) | null = null;
  const event = (eventType: AgentRunEventType, payload: Record<string, unknown>): AgentRunEvent => ({ eventType, runId: RECEIVER, payload, statusHint: null });
  const backend = {
    runId: RECEIVER, runtimeKind: context.config.runtimeKind,
    compactionRecovery: { kind: "unsupported" } as const, backgroundTaskInspection: { kind: "unsupported" } as const,
    inputCapabilities: { activeTurnAppend: "unsupported" }, getContext: () => context, getPlatformAgentRunId: () => "platform-run",
    isActive: () => true, getLifecycleSnapshot: () => ({ availability: "active", phase: "idle", currentTurn: { kind: "NONE" } }),
    subscribeToSourceEventBatches: (next: typeof listener) => { listener = next; return () => { listener = null; }; },
    dispatchUserInput: vi.fn(async () => {
      await listener?.([event(AgentRunEventType.TURN_STARTED, { turnId: "turn-1", turn_id: "turn-1", origin: "input" })]);
      return { forwarded: true, turnId: null };
    }),
    approveToolInvocation: vi.fn(async () => ({ accepted: true })), interrupt: vi.fn(async () => ({ accepted: true })),
    terminate: vi.fn(async () => ({ accepted: true })),
  };
  const run = new AgentRun({ executionProfileKind: "general", providerInputNormalizer: { normalizeForProvider: (dispatch: AgentRunBackendInputDispatch) => dispatch },
    context, backend: backend as never });
  const published: AgentRunEvent[] = [];
  run.subscribeToEvents((value) => { published.push(value); });
  const answer = async () => {
    await listener?.([
      event(AgentRunEventType.SEGMENT_START, { id: "s-1", turn_id: "turn-1", segment_type: "text" }),
      event(AgentRunEventType.SEGMENT_CONTENT, { id: "s-1", turn_id: "turn-1", delta: "Reviewed." }),
      event(AgentRunEventType.SEGMENT_END, { id: "s-1", turn_id: "turn-1" }),
      event(AgentRunEventType.TURN_COMPLETED, { turnId: "turn-1", turn_id: "turn-1" }),
    ]);
  };
  return { run, published, dispatched: backend.dispatchUserInput, answer };
};

const expectOneRowInItsTurn = async (receiver: ReturnType<typeof receivingRun>) => {
  await vi.waitFor(() => expect(receiver.dispatched).toHaveBeenCalledOnce());
  await receiver.answer();
  await vi.waitFor(() => expect(receiver.published.some((value) => value.eventType === AgentRunEventType.TURN_COMPLETED)).toBe(true));
  const turn = receiver.published.filter((value) => value.eventType !== AgentRunEventType.AGENT_STATUS
    && value.eventType !== AgentRunEventType.AGENT_INPUT_STATE);
  expect(turn.map((value) => value.eventType)).toEqual([AgentRunEventType.TURN_STARTED, AgentRunEventType.INTER_AGENT_MESSAGE,
    AgentRunEventType.SEGMENT_START, AgentRunEventType.SEGMENT_CONTENT, AgentRunEventType.SEGMENT_END, AgentRunEventType.TURN_COMPLETED]);
  expect(turn[1]!.payload).toMatchObject({ turn_id: "turn-1", content: TEXT, sender_agent_id: "sender-run" });
};

describe("Step 1 order gate, collaboration: the lists get the message once at its commit; the run shows one row in its turn", () => {
  it("a Team (its root's engine and port): one feed publication at commit, one row in the receiver's turn", async () => {
    const root = Object.freeze({ rootSubjectKind: "agent_team" as const, rootRunId: "team-root" });
    const identity = (memberAddress: string, agentRunId: string): CollaborationMemberExecutionIdentity =>
      Object.freeze({ root, memberAddress: assertAgentTeamAddress(memberAddress), agentRunId });
    const receiver = receivingRun();
    const feed: MessagePublication[] = [];
    const teamEvents: TeamRunEvent[] = [];
    const engine = new RootCommunicationEngine(createTeamCommunicationPort({
      rootTeamRunId: "team-root", initial: Object.freeze({ schemaVersion: 1 as const, rootTeamRunId: "team-root", messages: Object.freeze([]) }),
      receivedFilesFor: vi.fn(async () => { throw new Error("No files in this test."); }),
      assertDeliveryAllowed: () => undefined, isCurrentAgent: () => true, maySend: () => true, messageLogOwnerOf: () => OWN_RUN_LOG,
      requireContainingTeamRun: async () => ({ reserveDirectAgentInput: (_runId: string, message: never, options: never) =>
        receiver.run.reserveUserMessage(message, options) }) as unknown as TeamRun,
      commitMessageAppend: runAppendDurably, publish: (event) => { teamEvents.push(event); },
      messageFeed: { publish: (publication) => { feed.push(publication); } },
    }));
    const result = await engine.deliver({ senderIdentity: identity("/sender", "sender-run"), senderDisplayName: "Sender", senderAddress: "/sender",
      receiverIdentity: identity("/squad/receiver", RECEIVER), receiverDisplayName: "Receiver", content: TEXT, messageType: "handoff", referenceFiles: [] });
    expect(result).toMatchObject({ accepted: true, agentRunId: RECEIVER });
    expect(feed.map((publication) => publication.message.content)).toEqual([TEXT]);
    await expectOneRowInItsTurn(receiver);
    expect(feed).toHaveLength(1);
    // The Team's own message event comes only through the feed above (here, the feed's record); the root publishes its
    // member row (its member event, until step 3) and nothing else.
    expect(teamEvents.map((event) => event.eventSourceType)).toEqual([TeamRunEventSourceType.MEMBER_INPUT]);
  });

  it("an Agent root (a standalone run, or an Org's agent unit): one feed publication at commit, one row in the receiver's turn", async () => {
    const root = Object.freeze({ rootSubjectKind: "agent" as const, rootRunId: "agent-root" });
    const identity = (memberAddress: string, agentRunId: string): CollaborationMemberExecutionIdentity =>
      Object.freeze({ root, memberAddress: assertAgentTeamAddress(memberAddress), agentRunId });
    const receiver = receivingRun();
    const feed: MessagePublication[] = [];
    const engine = new RootCommunicationEngine(createStandaloneRootCommunicationPort({
      root, initial: Object.freeze({ schemaVersion: 1 as const, subjectKind: "agent" as const, agentRunId: "agent-root", messages: Object.freeze([]) }),
      persistence: { commitMessageAppend: runAppendDurably } as never, isOpen: () => true, isCurrentAgent: () => true,
      messageLogOwnerOf: () => OWN_RUN_LOG, assertDeliveryAllowed: () => undefined,
      reserveRecipientInput: (_runId, message) => receiver.run.reserveUserMessage(message),
      receivedFilesFor: vi.fn(async () => { throw new Error("No files in this test."); }),
      messageFeed: { publish: (publication) => { feed.push(publication); } },
    }));
    const result = await engine.deliver({ senderIdentity: identity("/Writer", "sender-run"), senderDisplayName: "Writer", senderAddress: "/Writer",
      receiverIdentity: identity("/Editor", RECEIVER), receiverDisplayName: "Editor", content: TEXT, messageType: "agent_message", referenceFiles: [] });
    expect(result).toMatchObject({ accepted: true, agentRunId: RECEIVER });
    expect(feed.map((publication) => publication.message.content)).toEqual([TEXT]);
    await expectOneRowInItsTurn(receiver);
    expect(feed).toHaveLength(1);
  });
});
