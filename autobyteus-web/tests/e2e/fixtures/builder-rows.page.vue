<template>
  <main class="w-80 px-2">
    <h2>Agent Builder</h2>
    <BuilderWorkRows page="agentBuilder" @run-selected="chosen" />
    <h2>App Builder</h2>
    <BuilderWorkRows page="appBuilder" @run-selected="chosen" />
  </main>
</template>

<script setup lang="ts">
import { shallowReactive } from 'vue'
import BuilderWorkRows from '~/components/builder/BuilderWorkRows.vue'
import { useRunHistoryStore } from '~/stores/runHistoryStore'
import { useBuilderRunsStore } from '~/stores/builderRunsStore'
import { useAgentRunCollaborationStore } from '~/stores/agentRunCollaborationStore'
import { useRunTreeStore } from '~/stores/runTreeStore'
import { historyAgentRun, historyGroup, historyTeamRun } from '~/test-support/agentBuilderHistoryFixtures'
import { buildMultiTeamContext, multiTeamView } from '~/services/agentCollaboration/__tests__/agentRootMultiTeamFixture'
import { agentRow, teamRows } from '~/test-support/runTreeFixtures'

definePageMeta({ layout: false })
const history = useRunHistoryStore()
const collaboration = useAgentRunCollaborationStore()
const trees = useRunTreeStore()
const recent = new Date().toISOString()
const earlier = new Date(Date.now() - 60000).toISOString()
const runs = [
  historyAgentRun('writer', { builderPage: 'AGENT_BUILDER', lastActivityAt: recent, hasCollaboration: true }),
  historyAgentRun('reading', { builderPage: 'APP_BUILDER', lastActivityAt: recent, hasCollaboration: true }),
]
const groups = [historyGroup(
  [...runs, historyAgentRun('garden', { builderPage: 'APP_BUILDER', lastActivityAt: earlier })],
  [historyTeamRun('design', { builderPage: 'AGENT_BUILDER', lastActivityAt: earlier })],
)]
history.workspaceGroups = groups
useBuilderRunsStore().noteListed(groups)
// Stop at navigation: the list must emit exactly one selection on a row click and none on disclosure.
history.selectTreeRun = async () => ({ disposition: 'committed' })
const selected: string[] = []
const chosen = (row: { runId: string }) => selected.push(row.runId)
const refFor = (runId: string) => ({ kind: 'agent' as const, runId })

for (const { runId: id } of runs) {
  collaboration.contexts[id] = shallowReactive(buildMultiTeamContext(multiTeamView(2, id)))
  trees.streamSnapshot(refFor(id), [
    agentRow(id, null, 0),
    ...teamRows(id + '-team', 'agent:' + id, 1, [id + '-lead', id + '-reviewer']),
    agentRow(id + '-helper', 'team_member:' + id + '-team:' + id + '-lead', 3, 'designer'),
    ...teamRows(id + '-next', 'agent:' + id, 1, [id + '-peer']),
  ])
}
trees.streamSnapshot({ kind: 'agent_team', runId: 'design' },
  teamRows('design', '', 0, ['design-lead']).map(row => row.kind === 'team' ? { ...row, parentKey: null } : row))

// The first team finishes beside a folded second team. The lead has also delegated a part.
function finish(id: string, part: 'helper' | 'team') {
  const ref = refFor(id)
  const removed = part === 'helper' ? ['agent:' + id + '-helper']
    : trees.rowsOf(ref).slice(1).filter(row => !row.key.includes('-next')).map(row => row.key)
  trees.streamChange(ref, { added: [], updated: [], removed })
}
Object.assign(window, { builderProbe: { selected, finish } })
</script>
