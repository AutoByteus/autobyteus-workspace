import { defineStore } from 'pinia'
import { computed, watch } from 'vue'
import { useApplicationStore } from './applicationStore'
import { useProjectStore } from './projectStore'
import { useProjectTaskStore } from './projectTaskStore'
import { useRunHistoryStore } from './runHistoryStore'
import { useRunStatusStore } from './runStatusStore'
import { useAgentDefinitionStore } from './agentDefinitionStore'
import { useAgentTeamDefinitionStore } from './agentTeamDefinitionStore'
import { watchHeldRuns } from '~/services/runStatus/heldRuns'
import { getProjectChangeFeed } from '~/services/projects/projectChangeFeed'
import { localizationRuntime } from '~/localization/runtime/localizationRuntime'
import { builtAppState } from '~/utils/appBuilder/builtAppState'
import { builderDefinitions, buildersOf } from '~/utils/builder/buildersOf'

export type BuiltApp = ReturnType<typeof builtAppState> & {
  kind: 'app'
  id: string
  name: string
  iconAssetPath?: string | null
  folder: string
  projectId: string
  refused: boolean
}

export const useBuiltAppsStore = defineStore('builtApps', () => {
  const catalog = useApplicationStore()
  const projects = useProjectStore()
  const tasks = useProjectTaskStore()
  const history = useRunHistoryStore()
  const status = useRunStatusStore()
  const agents = useAgentDefinitionStore()
  const teams = useAgentTeamDefinitionStore()

  const matches = computed(() => {
    const folders = new Map(projects.projects.flatMap(project =>
      project.workspaces.map(space => [space.workspaceRootPath, project.projectId] as const)))
    const locale = String(localizationRuntime.resolvedLocale.value)
    return [...catalog.applications, ...catalog.unavailableApplications].flatMap(app => {
      const folder = app.projectFolder
      const projectId = folder && folders.get(folder)
      if (!folder || !projectId) return []
      return [{ kind: 'app' as const, id: app.id, name: app.name, folder, projectId,
        iconAssetPath: 'iconAssetPath' in app ? app.iconAssetPath : null, refused: 'refusal' in app }]
    }).sort((a, b) => a.name.localeCompare(b.name, locale) || a.id.localeCompare(b.id))
  })

  // Includes a chat with that builder started outside this page.
  const conversations = computed(() => {
    const definitions = builderDefinitions(agents.sharedAgentDefinitions, teams.sharedAgentTeamDefinitions)
    const ids = new Set(buildersOf('appBuilder', definitions).filter(b => b.kind === 'agent').map(b => b.id))
    return new Set(history.workspaceGroups.flatMap(group => group.agentDefinitions.flatMap(agent =>
      ids.has(agent.agentDefinitionId) ? agent.runs.map(run => run.runId) : [])))
  })
  const apps = computed<BuiltApp[]>(() => matches.value.map(app => {
    const list = tasks.getList(app.projectId)
    const parts = list?.status === 'ready' ? list.tasks : null
    return { ...app, ...builtAppState(parts, app.refused, conversations.value, runId =>
      ['initializing', 'running'].includes(status.statusOf(runId) ?? '') || status.backgroundTasksOf(runId) > 0) }
  }))

  const readOpenConversation = async (id: string) => {
    const projectId = matches.value.find(app => app.id === id)?.projectId
    const unread = () => new Error(localizationRuntime.translate('appBuilder.unread'))
    if (!projectId) throw unread()
    await tasks.refreshTasks(projectId)
    // An overtaken read returns [] even after a write of an open part. Only the current list decides.
    const list = tasks.getList(projectId)
    if (list?.status !== 'ready' || list.initialPending || list.refreshPending) throw list?.error ?? unread()
    if (history.historyFamilyErrors.workspace) throw new Error(history.historyFamilyErrors.workspace)
    if (!history.workspaceRequestGeneration || history.workspaceReadPending || history.loading) throw unread()
    const app = apps.value.find(entry => entry.id === id && entry.projectId === projectId)
    if (!app) throw unread()
    return app.runId
  }

  let count = 0
  let release: () => void
  function retain() {
    if (++count === 1) {
      const releaseFeed = getProjectChangeFeed().retain()
      void catalog.fetchApplications().catch(() => undefined)
      void projects.fetchProjects().catch(() => undefined)
      if (!history.workspaceRequestGeneration || history.historyFamilyErrors.workspace) void history.fetchTree()
      const stopLists = watch(() => new Set(matches.value.map(app => app.projectId)), (ids, previous) => {
        for (const id of ids) if (!previous?.has(id)) void tasks.fetchTasks(id).catch(() => undefined)
      }, { immediate: true })
      const stopRuns = watchHeldRuns(() => apps.value.flatMap(app => app.runId
        ? [{ kind: 'agent' as const, runId: app.runId }] : []), refs => status.hold(refs))
      release = () => { stopLists(); stopRuns(); releaseFeed() }
    }
    let held = true
    return () => {
      if (held && --count === 0) release()
      held = false
    }
  }
  return { apps, retain, readOpenConversation }
})
