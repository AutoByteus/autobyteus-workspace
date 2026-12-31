import { useRouter } from 'vue-router'
import { useAgentOrgLaunchDraftStore } from '~/stores/agentOrgLaunchDraftStore'
import { useChatDraftStore } from '~/stores/chatDraftStore'
import type { ChatTarget } from '~/types/chat/RunDraft'
import { chatStartSettingsOf, projectFolderOf, startDraftUnderProject } from '~/stores/chatDraftProjectChoice'
import type { AgentRunConfig } from '~/types/agent/AgentRunConfig'
import { useProjectStore } from '~/stores/projectStore'
import type { RunStartSettings } from '~/types/runSettings/RunSettings'
import type { WorkspaceMetadata } from '~/types/workspace/WorkspaceMetadata'
import { loadTeamRunLaunchSeed } from '~/services/runConfigEditing/teamRunLaunchSeed'
import {
  runWorkspaceChoiceFromRootPath,
  runWorkspaceChoiceFromTeamWorkspace,
} from '~/services/workspace/runWorkspaceChoice'
import { buildAgentOrgLaunchRoute } from '~/services/workspace/workspaceNavigationService'

/** A heading-switcher choice: what to run next. */
export type RunStartTarget = Readonly<{ kind: 'agent' | 'team' | 'org'; definitionId: string }>

/**
 * The single start intent for every Run, "+" and heading switch (design DS-001/002/003/005):
 * which draft owner starts, with which settings, and which route opens. Agents and Agent Teams
 * start in New chat (`chatDraftStore`); Agent Orgs on the Org launch page
 * (`agentOrgLaunchDraftStore`). It owns no draft state and launches nothing.
 */
export function useRunStart() {
  const router = useRouter()
  const chatDraftStore = useChatDraftStore()
  const orgLaunchDraftStore = useAgentOrgLaunchDraftStore()

  const openChat = async (target: ChatTarget, options: { carried?: RunStartSettings | null; copied?: RunStartSettings | null } = {}) => {
    chatDraftStore.startForDefinition(target, options)
    await router.push('/chat')
  }
  const openOrg = async (orgDefinitionId: string, options: { sourceOrgRunId?: string | null; carried?: RunStartSettings | null } = {}) => {
    orgLaunchDraftStore.start({ orgDefinitionId, sourceOrgRunId: options.sourceOrgRunId ?? null, carried: options.carried ?? null })
    await router.push(buildAgentOrgLaunchRoute(orgDefinitionId, options.sourceOrgRunId ?? null))
  }

  /** Run on an Agent (list/detail): New chat with the definition's launch defaults. */
  const runAgent = (agentDefinitionId: string) => openChat({ kind: 'agent', agentDefinitionId })

  /** Run on an Agent Team (list/detail): New chat for the team. */
  const runTeam = (teamDefinitionId: string) => openChat({ kind: 'team', teamDefinitionId })

  /** Run on an Agent Org: the Org launch page with the Org's launch defaults. */
  const runOrg = (orgDefinitionId: string) => openOrg(orgDefinitionId)

  /**
   * "+" on an Agent run view (CR-001): New chat for the agent on screen, prefilled with its
   * workspace (temp when it has none), runtime, model, model config (thinking and other settings)
   * and tool approval. The view passes the displayed config, so the run's own agent and an `@`
   * delegated copy (a task child or a task team's member, whose contexts live in the run's
   * collaboration package) copy alike. No lookup by run id.
   */
  const copyAgentFromConfig = (config: AgentRunConfig): Promise<void> => {
    const copied: RunStartSettings = {
      workspace: runWorkspaceChoiceFromRootPath(config.workspaceMetadata?.workspaceRootPath),
      runtimeKind: config.runtimeKind,
      llmModelIdentifier: config.llmModelIdentifier,
      llmConfig: config.llmConfig ?? null,
      autoExecuteTools: config.autoExecuteTools,
    }
    return openChat({ kind: 'agent', agentDefinitionId: config.agentDefinitionId }, { copied })
  }

  /**
   * "+" on a Team run: New chat for its team with the run's saved settings and member overrides.
   * If the run's settings cannot be read, the team's defaults are used.
   */
  const copyTeamRun = async (input: Readonly<{
    teamRunId: string
    teamDefinitionId: string
    workspaceMetadata?: readonly WorkspaceMetadata[]
    /** False once the user has moved on while the run was read: a late copy then opens nothing. */
    isCurrent?: () => boolean
  }>) => {
    let copied: RunStartSettings | null = null
    try {
      const seed = await loadTeamRunLaunchSeed({
        teamRunId: input.teamRunId,
        expectedDefinitionId: input.teamDefinitionId,
        workspaceMetadata: input.workspaceMetadata,
      })
      copied = {
        workspace: runWorkspaceChoiceFromTeamWorkspace(seed.rootConfig.workspace),
        runtimeKind: seed.rootConfig.runtimeKind,
        llmModelIdentifier: seed.rootConfig.llmModelIdentifier,
        llmConfig: seed.rootConfig.llmConfig,
        autoExecuteTools: seed.rootConfig.autoExecuteTools,
        teamAgentOverrides: seed.agentOverrides,
      }
    } catch (error) {
      console.warn('Could not copy the Team run settings; the team defaults are used.', error)
    }
    if (input.isCurrent && !input.isCurrent()) return
    await openChat({ kind: 'team', teamDefinitionId: input.teamDefinitionId }, { copied })
  }

  /** "+" on an Org run: the Org launch page prefilled from the run (the draft owner reads it). */
  const copyOrgRun = (orgRunId: string, orgDefinitionId: string) => openOrg(orgDefinitionId, { sourceOrgRunId: orgRunId })

  /**
   * The heading switcher (REQ-019). Workspace, approval and model config carry across; member
   * overrides reset. Between an Agent and a Team in New chat the typed text stays (DEC-006).
   */
  const switchTarget = async (choice: RunStartTarget, from: 'chat' | 'org') => {
    const carried = from === 'chat'
      ? (chatDraftStore.draft ? chatStartSettingsOf(chatDraftStore.draft) : null)
      : orgLaunchDraftStore.startSettings
    if (choice.kind === 'org') {
      await openOrg(choice.definitionId, { carried })
      return
    }
    const target: ChatTarget = choice.kind === 'team'
      ? { kind: 'team', teamDefinitionId: choice.definitionId }
      : { kind: 'agent', agentDefinitionId: choice.definitionId }
    if (from === 'chat' && chatDraftStore.draft) {
      chatDraftStore.retarget(target)
      return
    }
    await openChat(target, { carried })
  }

  /**
   * The Chat nav and its "new chat" pencil: a fresh plain New chat (the Chat-nav settings rule).
   * Like every start, it keeps earlier drafts with typed text as Draft rows (REQ-004).
   */
  const newChat = async () => {
    chatDraftStore.startNewChat()
    await router.push('/chat')
  }

  /** A Draft row: New chat with that kept draft, as it was left (REQ-003). */
  const openChatDraft = async (draftId: string) => {
    chatDraftStore.openDraft(draftId)
    await router.push('/chat')
  }

  /** The workspace tree "+": New chat for that agent in that workspace (today's New chat settings rule). */
  const newChatInWorkspace = async (input: Readonly<{ agentDefinitionId: string; workspaceRootPath: string }>) => {
    chatDraftStore.startNewChat(input)
    await router.push('/chat')
  }

  /**
   * projects-left-navigation (REQ-004): "+" on a Project (no target) or on one of its agent or team groups: New chat
   * under that Project, in its first linked folder (else the temp workspace); the Project stays changeable until sent.
   */
  const newChatInProject = async (input: Readonly<{ projectId: string; target: Readonly<{ kind: 'agent' | 'team'; definitionId: string }> | null }>) => {
    const target: ChatTarget | null = !input.target ? null : input.target.kind === 'team'
      ? { kind: 'team', teamDefinitionId: input.target.definitionId }
      : { kind: 'agent', agentDefinitionId: input.target.definitionId }
    startDraftUnderProject(chatDraftStore, {
      projectId: input.projectId,
      folderRootPath: projectFolderOf(useProjectStore().getProjectById(input.projectId)),
      target,
    })
    await router.push('/chat')
  }

  return { runAgent, runTeam, runOrg, copyAgentFromConfig, copyTeamRun, copyOrgRun, switchTarget, newChat, newChatInWorkspace, newChatInProject, openChatDraft }
}
