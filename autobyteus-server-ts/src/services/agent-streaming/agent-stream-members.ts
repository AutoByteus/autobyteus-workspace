import { buildAgentStatusPayload } from "../../agent-execution/domain/agent-status-payload.js";
import { getAgentOrgMemberRunViewProjectionService } from "../../run-history/services/agent-org-member-run-view-projection-service.js";
import { getTeamMemberRunViewProjectionService } from "../../run-history/services/team-member-run-view-projection-service.js";
import type { ReadHistoryWindow } from "./agent-stream-snapshot.js";
import { appConfigProvider } from "../../config/app-config-provider.js";
import { AgentMemoryLocationService } from "../../agent-memory/services/agent-memory-location-service.js";
import { turnFailedOf } from "../../agent-execution/turn-failures/turn-failure-records.js";

/** A member's root, as its own stream names it (`?root_kind=…&root_run_id=…`, autobyteus-688 C-6). */
export type AgentStreamMemberRoot = Readonly<{ kind: "agent_team" | "agent_org"; runId: string }>;

/** Where a member's run lives, so its stream follows it (F-API-3): a Team's root, or an agent run of its own. */
export type AgentStreamMemberHost = Readonly<{ kind: "team"; teamRunId: string } | { kind: "agent" }>;

/** A member found in its root: its stored window's read at its location, its status while its run is not live, its host. */
export type AgentStreamMember = Readonly<{ readWindow: ReadHistoryWindow; offlineStatus: Record<string, unknown>; host: AgentStreamMemberHost }>;

/** The node's members, found through their roots (never by a scan): `null` when the root does not hold the run here. */
export type AgentStreamMembers = Readonly<{
  locate(root: AgentStreamMemberRoot, agentRunId: string): Promise<AgentStreamMember | null>;
}>;

/**
 * The member identity of an agent stream request: none (a standalone or delegated run), a member's root, or `invalid`
 * (a root named partly or with an unknown kind, which is refused as not found).
 */
export const memberRootOf = (query: Readonly<Record<string, unknown>> | null | undefined): AgentStreamMemberRoot | null | "invalid" => {
  const kind = query?.root_kind, runId = query?.root_run_id;
  if (kind === undefined && runId === undefined) return null;
  if ((kind !== "agent_team" && kind !== "agent_org") || typeof runId !== "string" || !runId.trim()) return "invalid";
  return Object.freeze({ kind, runId: runId.trim() });
};

/** The member's memory directory, from its location in its root; null when the root does not locate it. */
const memberMemoryDir = (root: AgentStreamMemberRoot, agentRunId: string): Promise<string | null> =>
  new AgentMemoryLocationService({ memoryDir: appConfigProvider.config.getMemoryDir() }).resolveRootAgentMemoryDir(root, agentRunId);

/** The members of this node's Teams and Orgs, read at their locations as the member projection services read them. */
export const nodeAgentStreamMembers = (): AgentStreamMembers => Object.freeze({
  async locate(root: AgentStreamMemberRoot, agentRunId: string): Promise<AgentStreamMember | null> {
    const found = root.kind === "agent_team"
      ? await getTeamMemberRunViewProjectionService().hasMember(root.runId, agentRunId)
      : await getAgentOrgMemberRunViewProjectionService().hasMember(root.runId, agentRunId);
    if (!found) return null;
    return Object.freeze({
      readWindow: () => root.kind === "agent_team"
        ? getTeamMemberRunViewProjectionService().getHistory(root.runId, agentRunId)
        : getAgentOrgMemberRunViewProjectionService().getHistory(root.runId, agentRunId),
      // A member that is not live has no background tasks running (as a stopped run's stored status); its latest failure
      // may still be open in its file (autobyteus-83).
      offlineStatus: buildAgentStatusPayload({ status: "offline", backgroundTasksRunning: 0, agentId: agentRunId,
        lastTurnFailed: turnFailedOf("offline", await memberMemoryDir(root, agentRunId)) }) as unknown as Record<string, unknown>,
      host: root.kind === "agent_team" ? { kind: "team", teamRunId: root.runId }
        : await getAgentOrgMemberRunViewProjectionService().memberHost(root.runId, agentRunId),
    });
  },
});
