import type { AgentContext } from '~/types/agent/AgentContext'
import type { AgentTeamAddress } from '~/types/agent/AgentTeamAddress'
import type { AgentConfigOverride } from '~/types/agent/TeamRunConfig'
import type { RunWorkspaceChoice } from '~/types/runSettings/RunWorkspaceChoice'
import type { RunMemberSettingChange, RunMemberSettingReset } from '~/types/runSettings/RunSettings'
import type { MemberLaunchNote } from '~/utils/runSettings/memberLaunchDefaults'

/** Who a draft is addressed to. Agent Orgs are never chat targets (they start on the Org launch page). */
export type ChatTarget =
  | Readonly<{ kind: 'agent'; agentDefinitionId: string }>
  | Readonly<{ kind: 'team'; teamDefinitionId: string }>

/**
 * projects-left-navigation (REQ-004, REQ-005, DEC-014): a draft's Project choice. `projectId` is the Project the run
 * will be started under (null: a plain start); `folderPicked` records that the user picked the folder on this start, so
 * choosing a Project later keeps it. Fixed once the run exists (the draft is gone then).
 */
export type ChatDraftProjectChoice = { projectId: string | null; folderPicked: boolean }

export interface ChatModelSelection {
  runtimeKind: string
  llmModelIdentifier: string
}

/**
 * A run not started yet: what a composer edits and its first send starts. `runDraftEditing.ts` holds the rules that
 * change it, `chatLaunchService` starts it, and whoever made it holds it.
 */
export interface RunDraft {
  /** Stable identity of the draft; never the context's run id, which changes on send. */
  id: string
  /** The unregistered `temp-*` context: text, tags, mentions, attachments, runtime, model and model config. */
  context: AgentContext
  target: ChatTarget
  workspace: RunWorkspaceChoice
  /** The Project the run is started under and the folder rule's state (`chatDraftProjectChoice.ts`). */
  projectChoice: ChatDraftProjectChoice
  autoExecuteTools: boolean
  /** Team target only: each customized member's own settings, by member address (REQ-009). */
  teamAgentOverrides: Record<AgentTeamAddress, AgentConfigOverride>
  /** Members seeded from their own default on a fresh start: they keep their model until reset (DS-006). */
  pinnedMemberAddresses: AgentTeamAddress[]
  /** Members whose own default could not be used on a fresh start; they follow the composer. */
  memberLaunchNotes: Record<AgentTeamAddress, MemberLaunchNote>
  /** Set while the first send is in flight; the composer renders the starting state from it. */
  starting: boolean
  /** While starting only: the text being sent, which the send clears from the composer (REQ-006). */
  sentText: string | null
}

/** What a draft's composer changes on it. A holder of drafts offers these for the draft it shows. */
export interface RunDraftActions {
  setWorkspace(workspace: RunWorkspaceChoice): void
  setProject(projectId: string | null, folderRootPath: string | null): void
  setAutoExecuteTools(autoExecuteTools: boolean): void
  setModel(selection: ChatModelSelection): void
  setModelConfig(llmConfig: Record<string, unknown> | null): void
  changeTeamMember(address: AgentTeamAddress, change: Exclude<RunMemberSettingChange, { field: 'workspace' }>): void
  resetTeamMember(address: AgentTeamAddress, reset: RunMemberSettingReset): void
  resetTeamMembers(): void
}
