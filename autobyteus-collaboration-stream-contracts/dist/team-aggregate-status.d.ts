/** The status words of one agent execution, shared by the server and the web. */
export type AgentExecutionStatus = "offline" | "idle" | "error" | "initializing" | "running";
/** `live`: statuses from a live stream; `historical`: stored statuses, where running work cannot be current. */
export type TeamStatusAuthority = "live" | "historical";
/**
 * The one team status rule: the highest-ranked member status
 * (offline < idle < error < initializing < running). Unknown values count as offline.
 */
export declare const foldTeamAggregateStatus: (statuses: readonly (string | null | undefined)[], authority: TeamStatusAuthority) => AgentExecutionStatus;
/**
 * The status of a Team or Org run that is live (autobyteus-729 DEC-004): the team status rule over its live statuses,
 * but never offline, which means stopped. With no agent working, starting or in error it is idle.
 */
export declare const foldLiveTeamStatus: (statuses: readonly (string | null | undefined)[]) => AgentExecutionStatus;
//# sourceMappingURL=team-aggregate-status.d.ts.map