import { AgentTeamRunManager } from "../../agent-team-execution/services/agent-team-run-manager.js";
import type { AgentApiStatus } from "../../agent-execution/domain/agent-status-payload.js";

export interface TeamRunListLiveProjection {
  isActive: boolean;
  memberStatusSnapshots: TeamRunMemberStatusProjection[];
}

export type TeamRunMemberStatusProjection = Readonly<{
  agentRunId: string;
  memberAddress: string;
  status: AgentApiStatus;
  /** The member's latest turn failed and the failure is open (read only while `status` is `offline`, autobyteus-83). */
  lastTurnFailed: boolean;
}>;

export class TeamRunLiveProjectionService {
  constructor(
    private readonly manager: Pick<AgentTeamRunManager, "getManagedTeamRun" | "getLifecycleSnapshot"> = AgentTeamRunManager.getInstance(),
  ) {}

  getCatalogListLiveProjection(teamRunId: string): TeamRunListLiveProjection {
    const lifecycle = this.manager.getLifecycleSnapshot(teamRunId);
    const root = lifecycle.isActive ? this.manager.getManagedTeamRun(teamRunId) : null;
    return root ? {
      isActive: true,
      memberStatusSnapshots: root.getLeafAgentStatusSnapshots().map((snapshot) => ({
        status: snapshot.details.status,
        lastTurnFailed: snapshot.details.lastTurnFailed,
        agentRunId: snapshot.execution.agentRunId,
        memberAddress: snapshot.execution.memberAddress,
      })),
    } : { isActive: false, memberStatusSnapshots: [] };
  }
}
