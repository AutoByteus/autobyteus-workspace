import type {
  TeamStreamServerMessage,
} from '@autobyteus/team-stream-contracts';
import type { CollaborationParticipantMessageDto, RunTreeChangeDto } from '@autobyteus/collaboration-stream-contracts';
import type { RootContextRebuild } from '~/services/collaborationMessages/collaborationParticipantMessages';
import type { AgentContext } from '~/types/agent/AgentContext';
import type { AgentStatus } from '~/types/agent/AgentStatus';
import type { AgentTeamAddress } from '~/types/agent/AgentTeamAddress';
import type { TeamTokenUsageDetails } from '~/types/tokenUsageMeter';

/** A Team view's own rows: the Team and its members (the runs it delegated are its tree's rows, SR-084). */
export type TeamExecutionRowKind = 'configured_team' | 'configured_agent';

export interface TeamExecutionNavigationRow {
  readonly key: string;
  readonly kind: TeamExecutionRowKind;
  readonly address: AgentTeamAddress;
  readonly displayName: string;
  readonly accessibleName: string;
  readonly depth: number;
  readonly parentKey: string | null;
  readonly agentRunId: string | null;
  readonly teamRunId: string | null;
  readonly currentStatus: AgentStatus | null;
  /** The member's running background tasks, from its status (autobyteus-448); 0 for a team row. */
  readonly backgroundTasksRunning: number;
  readonly focusable: boolean;
  readonly expandable: boolean;
  readonly coordinator: boolean;
}

export interface TeamAgentContextEntry {
  readonly agentRunId: string;
  readonly memberAddress: AgentTeamAddress;
  readonly agentContext: AgentContext;
}

export interface TeamAgentExecutionLocation {
  readonly agentRunId: string;
  readonly memberAddress: AgentTeamAddress;
  readonly containingTeamRunId: string;
}

/**
 * A frame the Team's view folds into a member's context (autobyteus-688 C-6): its status, or an error the Team's stream
 * answered for it. Its conversation is its own stream's.
 */
export type TeamAgentStreamMessage = Extract<TeamStreamServerMessage, { type: 'AGENT_STATUS' | 'ERROR' | 'CONTINUE_TURN_RESULT' }>;

export type TeamExecutionEffect =
  | Readonly<{ kind: 'dispatch_agent'; agentRunId: string; message: TeamAgentStreamMessage }>
  | Readonly<{ kind: 'record_team_token_usage'; agentRunId: string; details: TeamTokenUsageDetails }>
  | Readonly<{ kind: 'reconcile_team_navigation' }>
  /** A rebuilt view: its focused member is shown again, from its own stream on the rebuilt context (C-6). */
  | Readonly<{ kind: 'show_focused_team_member' }>
  | Readonly<{ kind: 'team_stream_recovery_required' }>
  /** A live message for the Team tab's lists (autobyteus-358). */
  | Readonly<{ kind: 'append_collaboration_message'; message: CollaborationParticipantMessageDto }>
  /** The view was rebuilt from a snapshot: the Team tab's lists load again when a message could have been missed. */
  | Readonly<{ kind: 'reload_collaboration_messages'; rebuild: RootContextRebuild }>
  /** A snapshot of the view the lists were loaded with: they hold, and follow its live sequence from its base. */
  | Readonly<{ kind: 'adopt_collaboration_messages'; rebuild: RootContextRebuild }>
  /** The Team's tree changed (autobyteus-461 SR-084), numbered in the view's sequence. */
  | Readonly<{ kind: 'apply_run_tree_change'; change: RunTreeChangeDto }>;

export type TeamExecutionApplyResult =
  | Readonly<{ disposition: 'applied' | 'unchanged'; effects: readonly TeamExecutionEffect[] }>
  | Readonly<{ disposition: 'rejected'; code: string; message: string; effects: readonly TeamExecutionEffect[] }>;

