// How long building the history rows takes with 1233 runs, at the branch and at the commit it started from: copy into
// `autobyteus-web/stores/__tests__/` of a separate checkout of each and run it there with vitest. It builds what a
// history read builds (`refreshRunNavigationTopologyForStore`); at the branch every 41st run is the Agent Builder's.
import { createPinia, setActivePinia } from 'pinia'
import { it } from 'vitest'
import { refreshRunNavigationTopologyForStore } from '~/stores/runHistoryNavigationStoreActions'

const RUNS = 1233
const WORKSPACES = 12
const DEFINITIONS = 6

const groups = () => Array.from({ length: WORKSPACES }, (_, w) => ({
  workspaceRootPath: `/work/${w}`,
  workspaceName: `work-${w}`,
  teamDefinitions: [],
  agentDefinitions: Array.from({ length: DEFINITIONS }, (_, a) => ({
    agentDefinitionId: `agent-${a}`,
    agentName: `Agent ${a}`,
    agentAvatarUrl: null,
    runs: Array.from({ length: Math.ceil(RUNS / (WORKSPACES * DEFINITIONS)) }, (_, r) => w * DEFINITIONS * 100 + a * 100 + r)
      .map((n) => ({
        runId: `run-${n}`, summary: `Run ${n}`, lastActivityAt: new Date(1_780_000_000_000 + n * 1000).toISOString(),
        isActive: false, currentStatus: 'offline', lastTurnFailed: false, lastKnownStatus: 'IDLE',
      })),
  })),
}))

it('times the rows of 1233 runs', async () => {
  setActivePinia(createPinia())
  // Only a workspace the app knows is listed.
  const { useWorkspaceStore } = await import('~/stores/workspace')
  useWorkspaceStore().workspaces = Object.fromEntries(Array.from({ length: WORKSPACES }, (_, w) => [`ws-${w}`, {
    workspaceId: `ws-${w}`, name: `work-${w}`, absolutePath: `/work/${w}`, workspaceRootPath: `/work/${w}`, kind: 'filesystem',
  }])) as any
  // The path is built at run time: the base has no such store, and a fixed path fails there before the test starts.
  const storeName = ['agentBuilder', 'Runs', 'Store'].join('')
  const builderRuns = await import(/* @vite-ignore */ `../${storeName}`).catch(() => null)
  const workspaceGroups = groups()
  let left = workspaceGroups.flatMap((g) => g.agentDefinitions.flatMap((d) => d.runs)).length - RUNS
  for (const group of workspaceGroups) {
    for (const definition of group.agentDefinitions) if (left > 0) { definition.runs.pop(); left -= 1 }
  }
  const all = workspaceGroups.flatMap((g) => g.agentDefinitions.flatMap((d) => d.runs))
  if (builderRuns) for (const run of all.filter((_, i) => i % 41 === 0)) builderRuns.useAgentBuilderRunsStore().noteStarted(run.runId)
  const store: any = {
    workspaceGroups, agentAvatarByDefinitionId: {}, navigationProjection: null, agentBuilderNavigationProjection: null,
    navigationTopologyRevision: 0, navigationPatchRevision: 0, agentOrgHistory: [],
  }
  const times: number[] = []
  for (let i = 0; i < 45; i += 1) {
    const before = performance.now()
    refreshRunNavigationTopologyForStore(store, 'timing')
    if (i >= 5) times.push(performance.now() - before)
  }
  times.sort((a, b) => a - b)
  const builder = builderRuns ? Object.keys(builderRuns.useAgentBuilderRunsStore().runIds).length : 0
  // The rows that came out: without them the time would be of a call that built nothing.
  const listed = (projection: any) => Object.keys(projection?.runIndexById ?? {}).length
  process.stdout.write(`runs ${all.length}, of the Agent Builder ${builder}; rows built: ordinary ${listed(store.navigationProjection)}, `
    + `Agent Builder ${listed(store.agentBuilderNavigationProjection)}; median ${times[20]!.toFixed(1)} ms, `
    + `fastest ${times[0]!.toFixed(1)} ms, slowest ${times[39]!.toFixed(1)} ms\n`)
})
