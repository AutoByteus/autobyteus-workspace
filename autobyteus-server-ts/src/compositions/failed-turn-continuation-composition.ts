import { FailedTurnContinuation, type AgentInputTarget, type PersonSwitchRecording } from "../agent-collaboration/execution/services/failed-turn-continuation.js";
import type { TurnFailureClaims } from "../agent-execution/turn-failures/turn-failure-claims.js";
import type { StandaloneRunCommandPort } from "../agent-execution/services/standalone-run-ports.js";
import { AgentMemoryLocationService } from "../agent-memory/services/agent-memory-location-service.js";
import type { OrgUnitRoot } from "../agent-org-execution/container/live-agent-org-container.js";
import type { RootTeamRun } from "../agent-team-execution/domain/root-team-run.js";
import { AgentRunMetadataStore } from "../run-history/store/agent-run-metadata-store.js";
import type { StandaloneAgentRunRoot } from "../standalone-agent-run-root/domain/standalone-agent-run-root.js";
import { ContinueTurnCommand } from "../services/agent-streaming/continue-turn-command.js";
import { agentInputTargetOf, type LaunchChanged } from "./live-agent-root-of.js";

/**
 * The user's Continue on a failed turn (autobyteus-83 DS-007, SR-014), composed once for the three view streams: the
 * continuation over the claims' one claim per failure, and, per stream, the binder from the root its handler restored
 * (as for a message) to the agent the continuation acts on. All three call the one per-kind translation
 * (`agentInputTargetOf`), which shares its post and switch with Model Routing's `liveAgentRootOf`; the handlers receive the
 * binders here and import nothing from `compositions`. A standalone run's and an Org agent unit's folder is the run's
 * stored one (`AgentMemoryLocationService.getStandaloneLocation`), which holds before its agent is ready.
 */
export const composeFailedTurnContinuation = (input: Readonly<{
  memoryDir: string;
  claims: TurnFailureClaims;
  /** The person's switch records (autobyteus-771 AR-009), composed with the usage-limit switching (H-05). */
  personSwitches: PersonSwitchRecording;
  launchChanged: LaunchChanged;
  standaloneRuns: Pick<StandaloneRunCommandPort, "inputRefusal"> & Readonly<{ resolveRoot(agentRunId: string): Promise<StandaloneAgentRunRoot | null> }>;
}>) => {
  const continuation = new FailedTurnContinuation({ claims: input.claims, personSwitches: input.personSwitches });
  const metadata = new AgentRunMetadataStore(input.memoryDir);
  const locations = new AgentMemoryLocationService({ memoryDir: input.memoryDir });
  const standaloneMemoryDir = async (agentRunId: string): Promise<string | null> => {
    const stored = await metadata.readMetadata(agentRunId);
    return stored ? locations.getStandaloneLocation({ agentRunId, storedMemoryDir: stored.memoryDir }).memoryDir : null;
  };
  const standaloneInputTarget = async (agentRunId: string): Promise<AgentInputTarget | null> => {
    const root = await input.standaloneRuns.resolveRoot(agentRunId);
    return root ? agentInputTargetOf({ kind: "agent", root }, agentRunId, standaloneMemoryDir, input.launchChanged) : null;
  };
  return Object.freeze({
    continuation,
    agentStreamCommand: new ContinueTurnCommand({ standaloneRuns: input.standaloneRuns, standaloneInputTarget, continuation }),
    teamInputTarget: (root: RootTeamRun, agentRunId: string): Promise<AgentInputTarget | null> =>
      agentInputTargetOf({ kind: "agent_team", root }, agentRunId, standaloneMemoryDir, input.launchChanged),
    unitInputTarget: (unit: OrgUnitRoot, agentRunId: string): Promise<AgentInputTarget | null> =>
      agentInputTargetOf(unit, agentRunId, standaloneMemoryDir, input.launchChanged),
  });
};
