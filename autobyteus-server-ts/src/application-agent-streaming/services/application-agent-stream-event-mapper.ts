import type {
  ApplicationAgentStreamEvent,
  ApplicationExecutionProducer,
} from "@autobyteus/application-sdk-contracts";
import { getAgentTeamAddressBasename } from "../../agent-collaboration/domain/agent-team-address.js";
import { ApplicationExecutionProducerProjector } from "../../agent-execution/domain/application-execution-context.js";
import { TeamRunEventSourceType } from "../../agent-team-execution/domain/team-run-event.js";
import type { ApplicationAgentStreamSourceEvent } from "../domain/application-agent-streaming-models.js";
import { ApplicationAgentStreamEventProjector } from "./application-agent-stream-event-projector.js";

export type MappedApplicationAgentStreamSourceEvent = {
  event: ApplicationAgentStreamEvent;
  producer: ApplicationExecutionProducer;
  /** The source event's turn, for the subscription's one-end-per-turn rule only; not sent to the app. */
  turnId: string | null;
};

/** Who a Team member's events are from, by its run and its address. */
export const teamMemberProducer = (agentRunId: string, memberAddress: string): ApplicationExecutionProducer =>
  ApplicationExecutionProducerProjector.project({ agentRunId, displayName: getAgentTeamAddressBasename(memberAddress) });

const textOf = (value: unknown): string | null => (typeof value === "string" && value.length > 0 ? value : null);

export class ApplicationAgentEventMapper {
  constructor(
    private readonly projector = new ApplicationAgentStreamEventProjector(),
  ) {}

  map(source: ApplicationAgentStreamSourceEvent): MappedApplicationAgentStreamSourceEvent | null {
    if (source.source === "AGENT") {
      const event = this.projector.project(source.event);
      const { payload } = source.event;
      return event ? { event, producer: source.producer, turnId: textOf(payload.turn_id) ?? textOf(payload.turnId) } : null;
    }
    if (source.event.eventSourceType !== TeamRunEventSourceType.AGENT || !source.producer) return null;
    const event = this.projector.projectTeam(source.event.payload);
    const details = source.event.payload.details as { turnId?: unknown };
    return event ? { event, producer: source.producer, turnId: textOf(details.turnId) } : null;
  }
}
