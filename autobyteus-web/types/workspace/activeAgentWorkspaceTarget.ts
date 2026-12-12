import type { AgentContext } from '~/types/agent/AgentContext'
import type { AgentTeamAddress } from '~/types/agent/AgentTeamAddress'
import type { ContextFilePath } from '~/types/conversation'
import type { ToolApprovalTarget } from '~/types/segments'
import type { AgentRunReadSubject } from '~/types/agent/agentRunReadSubject'
import type { CollaborationMessagesContextView } from './collaborationMessagesContextView'
import type { InterruptOutcome } from '~/services/agentStreaming/protocol/agentCommandTypes'
import type { ContinueTurnSwitchTo } from '~/services/runContinuation/continueTurnTypes'

export interface AgentInteractionPort {
  send(content: string, contextPaths: readonly ContextFilePath[]): Promise<void>
  /** Sends one Stop for this target's run; resolves with its outcome. */
  interrupt(): Promise<InterruptOutcome>
  decideTool(
    invocationId: string,
    approved: boolean,
    reason: string | null,
    target?: ToolApprovalTarget | null,
  ): Promise<void>
  /**
   * The user's Continue on this run's failed turn, with the model to switch to first when one was picked (autobyteus-83).
   * Resolves once the command is sent (its answer is a frame the card takes) and rejects when it cannot be sent.
   */
  continueTurn(turnId: string, switchTo: ContinueTurnSwitchTo | null): Promise<void>
}

export interface TeamWorkspaceContextView {
  readonly rootKind: 'agent_team' | 'agent_org'
  readonly rootRunId: string
  readonly teamRunId: string
  readonly teamAddress: AgentTeamAddress
  readonly teamDefinitionName: string
  readonly coordinatorAddress: AgentTeamAddress
  readonly focusedMemberAddress: AgentTeamAddress
  readonly focusedAgentRunId: string
  readonly focusedAgentContext: AgentContext
  listMembers(): readonly Readonly<{
    address: AgentTeamAddress
    agentRunId: string
    context: AgentContext
    coordinator: boolean
  }>[]
}

export type WorkspaceAccess = Readonly<{ access: 'live'; interaction: AgentInteractionPort }>
  | Readonly<{ access: 'continuable'; continuation: Pick<AgentInteractionPort, 'send' | 'continueTurn'> }>
  | Readonly<{ access: 'read_only' }>

type WorkspaceTargetCore = WorkspaceAccess & Readonly<{
  context: AgentContext
  workspaceRootPath: string | null
  browse: AgentRunReadSubject
}>

export type ActiveAgentWorkspaceTarget =
  | (WorkspaceTargetCore & Readonly<{ kind: 'standalone_agent' }>)
  /** A standalone run with task children: its Team tab lists messages with them. */
  | (WorkspaceTargetCore & Readonly<{
      kind: 'standalone_agent'
      collaborationMessages: CollaborationMessagesContextView
    }>)
  | (WorkspaceTargetCore & Readonly<{
      kind: 'standalone_team_member'
      team: TeamWorkspaceContextView
      collaborationMessages: CollaborationMessagesContextView
    }>)
  | (WorkspaceTargetCore & Readonly<{
      kind: 'agent_org_direct_agent'
      root: Readonly<{ orgRunId: string }>
      address: AgentTeamAddress
      collaborationMessages: CollaborationMessagesContextView
    }>)
  | (WorkspaceTargetCore & Readonly<{
      kind: 'agent_org_team_member'
      root: Readonly<{ orgRunId: string }>
      team: TeamWorkspaceContextView
      address: AgentTeamAddress
      collaborationMessages: CollaborationMessagesContextView
    }>)

  | (WorkspaceTargetCore & Readonly<{
      kind: 'agent_org_task_agent'
      root: Readonly<{ orgRunId: string }>
      address: AgentTeamAddress
      collaborationMessages: CollaborationMessagesContextView
    }>)
  | (WorkspaceTargetCore & Readonly<{
      kind: 'agent_org_task_team_member'
      root: Readonly<{ orgRunId: string }>
      team: TeamWorkspaceContextView
      address: AgentTeamAddress
      collaborationMessages: CollaborationMessagesContextView
    }>)
  /** A task Agent brought into a standalone run (directly under the run). */
  | (WorkspaceTargetCore & Readonly<{
      kind: 'agent_run_task_agent'
      viewRun: Readonly<{ runId: string }>
      address: AgentTeamAddress
      agentRunId: string
      collaborationMessages: CollaborationMessagesContextView
    }>)
  /** A member of a task Team brought into a standalone run. */
  | (WorkspaceTargetCore & Readonly<{
      kind: 'agent_run_task_team_member'
      viewRun: Readonly<{ runId: string }>
      address: AgentTeamAddress
      agentRunId: string
      collaborationMessages: CollaborationMessagesContextView
    }>)
