import type { RunProjectRoot } from "../../agent-execution/domain/run-project-context.js";
import type { CollaborationAgentPlatformBindingChange } from "../../agent-collaboration/execution/domain/collaboration-agent-platform-binding.js";
import { CollaborationAgentActivationError } from "../../agent-collaboration/execution/domain/configured-agent-execution.js";
import type { FlatTeamExecutionCallbacks } from "../local/flat-team-execution-callbacks.js";
import type { InterAgentMessageDeliveryHandler } from "../domain/inter-agent-message-delivery.js";
import { TeamAgentPlatformBindingError } from "../domain/team-agent-platform-binding.js";
import { TeamRunEventSourceType, type TeamRunEvent } from "../domain/team-run-event.js";
import type { TeamRunContext } from "../domain/team-run-context.js";
import { toTeamAgentEvent } from "./team-agent-event-adapter.js";
import { CollaborationAgentPresentationEventAdapter } from "../../agent-collaboration/execution/events/collaboration-agent-presentation-event-adapter.js";
import { MemberExecutionContextBuilder } from "./member-team-context-builder.js";
import type { MemberTaskCapability } from "../../agent-collaboration/execution/task/member-task-capability.js";

type MemberExecutionContextBuildInput = Parameters<MemberExecutionContextBuilder["build"]>[0];

/** Standalone-Team subject adapter for root-neutral local Agent callbacks. */
export const createTeamFlatExecutionCallbacks = (input: {
  teamContext: TeamRunContext<unknown>;
  assertExecutionInputAllowed: FlatTeamExecutionCallbacks["assertExecutionInputAllowed"];
  memberExecutionContextBuilder: MemberExecutionContextBuilder;
  taskCapability: MemberTaskCapability;
  publish(event: TeamRunEvent): void;
  deliverInterAgentMessage: InterAgentMessageDeliveryHandler;
  /** The root's `list_available_agents`; absent in application-owned runs. */
  describeTeam?: MemberExecutionContextBuildInput["describeTeam"];
  listAvailableAgents?: MemberExecutionContextBuildInput["listAvailableAgents"];
  commitPlatformBindingChange(change: CollaborationAgentPlatformBindingChange): Promise<void>;
  /** The root Team run: its members are told the Project it was started under, if any. */
  projectRunRoot?: RunProjectRoot | null;
}): FlatTeamExecutionCallbacks => Object.freeze({
  projectRunRoot: () => input.projectRunRoot ?? null,
  assertExecutionInputAllowed: input.assertExecutionInputAllowed,
  buildMemberExecutionContext: ({ identity, sourceNode, hostTeam }) => input.memberExecutionContextBuilder.build({
    teamContext: input.teamContext,
    agentNode: sourceNode,
    deliverInterAgentMessage: input.deliverInterAgentMessage,
    describeTeam: input.describeTeam ?? null,
    listAvailableAgents: input.listAvailableAgents ?? null,
    taskCapability: input.taskCapability,
    hostTeam,
  }).then((context) => {
    if (context.identity.agentRunId !== identity.agentRunId || context.identity.memberAddress !== identity.memberAddress) {
      throw new Error("Team member context identity does not match the local execution.");
    }
    return context;
  }),
  publishAgentEvent: (identity, event) => {
    const adapted = new CollaborationAgentPresentationEventAdapter(
      (agentRunId) => agentRunId === identity.agentRunId ? identity : null,
    ).adapt(identity, event);
    if (adapted.kind === "filtered_collaboration_duplicate" || adapted.kind === "not_presented") return;
    if (adapted.kind === "publish" && adapted.event.eventType === "MEMBER_INPUT_MESSAGE") {
      input.publish({
        eventSourceType: TeamRunEventSourceType.MEMBER_INPUT,
        agentRunId: identity.agentRunId,
        payload: Object.freeze({
          recipientAgentRunId: identity.agentRunId,
          ...adapted.event.details,
        }),
      });
      return;
    }
    const eventPayload = adapted.kind === "publish"
      ? toTeamAgentEvent(adapted.event, identity)
      : {
          eventType: "ERROR" as const,
          details: Object.freeze({
            code: adapted.code,
            message: adapted.message,
            errorScope: "runtime" as const,
            errorEffect: "terminal" as const,
            turnId: null,
          }),
          statusHint: "ERROR" as const,
          // A refusal the Team builds itself, at its own time (autobyteus-628 D-3).
          occurredAt: Date.now(),
        };
    input.publish({
      eventSourceType: TeamRunEventSourceType.AGENT,
      execution: identity,
      payload: eventPayload,
    });
  },
  commitPlatformBindingChange: async (change) => {
    try { await input.commitPlatformBindingChange(change); }
    catch (error) {
      if (error instanceof TeamAgentPlatformBindingError && error.indeterminate) {
        throw new CollaborationAgentActivationError(error.code, error.message, { cause: error, indeterminate: true });
      }
      throw error;
    }
  },
  applicationExecutionContext: (identity) => input.teamContext.applicationBinding
    ? Object.freeze({
        applicationId: input.teamContext.applicationBinding.applicationId,
        bindingId: input.teamContext.applicationBinding.bindingId,
        producer: Object.freeze({
          agentRunId: identity.agentRunId,
          displayName: identity.memberAddress.split("/").at(-1) ?? identity.agentRunId,
        }),
      })
    : null,
});
