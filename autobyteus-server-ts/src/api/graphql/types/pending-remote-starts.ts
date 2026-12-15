import { GraphQLError } from "graphql";
import { GraphQLJSON } from "graphql-scalars";
import { Arg, Field, InputType, Mutation, ObjectType, Query, Resolver, registerEnumType } from "type-graphql";
import { getAgentTeamAddressBasename } from "../../../agent-collaboration/domain/agent-team-address.js";
import { requirePendingRemoteStarts } from "../../../agent-collaboration/execution/remote/pending-remote-starts-binding.js";
import type { PendingStartAction } from "../../../agent-collaboration/execution/remote/pending-remote-starts.js";
import type { PendingRemoteStartRecord } from "../../../agent-collaboration/execution/remote/pending-remote-start-log.js";
import type { NeedsLaunchEntry } from "../../../agent-collaboration/execution/remote/remote-run-channel.js";

export enum PendingRemoteStartStatus { WAITING = "WAITING", STARTING = "STARTING", STARTED = "STARTED", CANCELLED = "CANCELLED" }
registerEnumType(PendingRemoteStartStatus, { name: "PendingRemoteStartStatus" });

/** The other node's proposal for one agent: its router's (auto-approve off there) or its history pick. */
@ObjectType()
export class RemoteLaunchSuggestion {
  @Field(() => String) runtimeKind!: string;
  @Field(() => String) llmModelIdentifier!: string;
  @Field(() => GraphQLJSON, { nullable: true }) llmConfig!: Record<string, unknown> | null;
  /** `model_router`, `agent_history` or `node_fallback`. */
  @Field(() => String) proposedBy!: string;
  @Field(() => String, { nullable: true }) reason!: string | null;
}

/** One agent the other node needs a launch for, with why (`no_usable_default`, `router_failed`, `auto_approve_off`). */
@ObjectType()
export class RemoteLaunchNeed {
  @Field(() => String) address!: string;
  @Field(() => String) name!: string;
  @Field(() => String) why!: string;
  @Field(() => String) detail!: string;
  @Field(() => RemoteLaunchSuggestion, { nullable: true }) suggestion!: RemoteLaunchSuggestion | null;
}

/** A delegation held at the delegation card (autobyteus-771 UC-007), as the delegating agent's conversation shows it. */
@ObjectType()
export class PendingRemoteStart {
  /** The `pending_start_id` the delegate_task result gave; the card sits under that call. */
  @Field(() => String) id!: string;
  @Field(() => String) at!: string;
  @Field(() => String) node!: string;
  @Field(() => String) address!: string;
  @Field(() => String) target!: string;
  @Field(() => PendingRemoteStartStatus) status!: PendingRemoteStartStatus;
  @Field(() => [RemoteLaunchNeed]) needsLaunch!: RemoteLaunchNeed[];
  /** The run the Start made: the task agent's run ID, or the team run's. */
  @Field(() => String, { nullable: true }) startedRunId!: string | null;
  @Field(() => String, { nullable: true }) lastError!: string | null;
  @Field(() => String, { nullable: true }) noticeUndelivered!: string | null;
}

/** The other node's runtimes now (its `list_available_agent_runtimes` report), or why they could not be read. */
@ObjectType()
export class RemoteLaunchOptions {
  @Field(() => GraphQLJSON, { nullable: true }) report!: unknown;
  @Field(() => String, { nullable: true }) error!: string | null;
}

/** One launch the person chose for an agent that needs one. */
@InputType()
export class RemoteLaunchInput {
  @Field(() => String) address!: string;
  @Field(() => String) runtimeKind!: string;
  @Field(() => String) llmModelIdentifier!: string;
  @Field(() => GraphQLJSON, { nullable: true }) llmConfig?: Record<string, unknown> | null;
}

/** What Start or Cancel did: the card as it stands now, or why nothing changed. */
@ObjectType()
export class PendingRemoteStartActionResult {
  @Field(() => PendingRemoteStart, { nullable: true }) pendingStart!: PendingRemoteStart | null;
  @Field(() => String, { nullable: true }) refusal!: string | null;
}

const suggestionOf = (entry: NeedsLaunchEntry): RemoteLaunchSuggestion | null => entry.suggestion
  ? { runtimeKind: entry.suggestion.runtimeKind, llmModelIdentifier: entry.suggestion.llmModelIdentifier,
    llmConfig: entry.suggestion.llmConfig ? { ...entry.suggestion.llmConfig } : null, proposedBy: entry.suggestion.proposedBy,
    reason: entry.suggestion.reason }
  : null;

const toGraphql = (record: PendingRemoteStartRecord): PendingRemoteStart => ({
  id: record.id, at: record.at, node: record.peer.name, address: record.address,
  target: getAgentTeamAddressBasename(record.address) ?? record.address,
  status: record.status.toUpperCase() as PendingRemoteStartStatus,
  needsLaunch: record.needsLaunch.map((entry) => ({ address: entry.address, name: entry.name, why: entry.why, detail: entry.detail,
    suggestion: suggestionOf(entry) })),
  startedRunId: !record.result ? null : record.result.kind === "agent" ? record.result.agentRunId : record.result.teamRunId,
  lastError: record.lastError, noticeUndelivered: record.noticeUndelivered,
});

const toActionResult = (action: PendingStartAction): PendingRemoteStartActionResult =>
  action.kind === "refused" ? { pendingStart: null, refusal: action.reason } : { pendingStart: toGraphql(action.record), refusal: null };

const required = (value: string, name: string): string => {
  const trimmed = value.trim();
  if (!trimmed) throw new GraphQLError(`${name} is required.`, { extensions: { code: "BAD_USER_INPUT" } });
  return trimmed;
};

/** The delegation card (autobyteus-771 UC-007): its held delegations, the other node's options, Start and Cancel. */
@Resolver()
export class PendingRemoteStartsResolver {
  @Query(() => [PendingRemoteStart])
  pendingRemoteStarts(@Arg("agentRunId", () => String) agentRunId: string): PendingRemoteStart[] {
    return requirePendingRemoteStarts().forDelegatingAgent(required(agentRunId, "agentRunId")).map(toGraphql);
  }

  @Query(() => RemoteLaunchOptions)
  async remoteLaunchOptions(
    @Arg("pendingId", () => String) pendingId: string,
    @Arg("runtime", () => String, { nullable: true }) runtime?: string | null,
  ): Promise<RemoteLaunchOptions> {
    const options = await requirePendingRemoteStarts().options(required(pendingId, "pendingId"), runtime?.trim() || undefined);
    return "error" in options ? { report: null, error: options.error } : { report: options.report, error: null };
  }

  @Mutation(() => PendingRemoteStartActionResult)
  async startPendingRemoteStart(
    @Arg("pendingId", () => String) pendingId: string,
    @Arg("launches", () => [RemoteLaunchInput]) launches: RemoteLaunchInput[],
  ): Promise<PendingRemoteStartActionResult> {
    return toActionResult(await requirePendingRemoteStarts().start(required(pendingId, "pendingId"), launches.map((launch) => ({
      address: required(launch.address, "address"), runtimeKind: required(launch.runtimeKind, "runtimeKind"),
      llmModelIdentifier: required(launch.llmModelIdentifier, "llmModelIdentifier"), llmConfig: launch.llmConfig ?? null,
    }))));
  }

  @Mutation(() => PendingRemoteStartActionResult)
  async cancelPendingRemoteStart(@Arg("pendingId", () => String) pendingId: string): Promise<PendingRemoteStartActionResult> {
    return toActionResult(await requirePendingRemoteStarts().cancel(required(pendingId, "pendingId")));
  }
}
