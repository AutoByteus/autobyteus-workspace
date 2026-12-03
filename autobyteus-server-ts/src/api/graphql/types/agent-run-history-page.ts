import { GraphQLJSON } from "graphql-scalars";
import { Arg, Field, InputType, ObjectType, Query, Resolver } from "type-graphql";
import { historyFrames } from "../../../services/agent-streaming/history-frames.js";
import { getAgentRunViewProjectionService } from "../../../run-history/services/agent-run-view-projection-service.js";
import { getTeamMemberRunViewProjectionService } from "../../../run-history/services/team-member-run-view-projection-service.js";
import { getAgentOrgMemberRunViewProjectionService } from "../../../run-history/services/agent-org-member-run-view-projection-service.js";
import type { HistoryPageAt, HistoryRead } from "../../../run-history/projection/history-window.js";

/** The run's Team or Org, when the run is one of its members (autobyteus-688 C-4, C-6). */
@InputType("AgentRunHistoryRoot")
class AgentRunHistoryRootInput {
  @Field(() => String) kind!: "agent_team" | "agent_org";
  @Field(() => String) runId!: string;
}

/** Whole turns of a run's stored history before a cursor: their frames in order, and the cursor before them. */
@ObjectType("AgentRunHistoryPage")
class AgentRunHistoryPageObject {
  @Field(() => [GraphQLJSON]) frames!: Record<string, unknown>[];
  @Field(() => String, { nullable: true }) earlier!: string | null;
}

/**
 * autobyteus-688 C-4 (DEC-014): the one read of a run's stored history. Without `before`: its window (C-5), the same
 * whole turns its agent stream snapshot shows. With `before`, the cursor a snapshot or a page gave (`earlier`): the whole
 * turns before `beforeTurnId`, the view's first shown turn (DEC-015). Each answer is history frames in order and the
 * cursor of what lies before them (`null`: the run's beginning). A cursor expires when the run's stored history was rewritten or compacted since (`HISTORY_PAGE_EXPIRED`):
 * the view takes a new snapshot.
 */
@Resolver()
export class AgentRunHistoryPageResolver {
  @Query(() => AgentRunHistoryPageObject)
  async agentRunHistoryPage(
    @Arg("agentRunId", () => String) agentRunId: string,
    @Arg("root", () => AgentRunHistoryRootInput, { nullable: true }) root?: AgentRunHistoryRootInput | null,
    @Arg("before", () => String, { nullable: true }) before?: string | null,
    @Arg("beforeTurnId", () => String, { nullable: true }) beforeTurnId?: string | null,
  ): Promise<AgentRunHistoryPageObject> {
    const runId = agentRunId.trim();
    if (Boolean(before) !== Boolean(beforeTurnId)) throw new Error("A history page names its cursor and the view's first shown turn together.");
    const page: HistoryPageAt | null = before && beforeTurnId ? { before, beforeTurnId } : null;
    let read: HistoryRead;
    if (!root) read = await getAgentRunViewProjectionService().getHistory(runId, page);
    else if (root.kind === "agent_team") read = await getTeamMemberRunViewProjectionService().getHistory(root.runId, runId, page);
    else if (root.kind === "agent_org") read = await getAgentOrgMemberRunViewProjectionService().getHistory(root.runId, runId, page);
    else throw new Error(`Unknown run root kind '${String((root as { kind: unknown }).kind)}'.`);
    return { frames: historyFrames(runId, read.replay).map((frame) => frame.toJSON()), earlier: read.earlier };
  }
}
