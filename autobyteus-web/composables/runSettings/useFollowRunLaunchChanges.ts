import { computed, watch } from 'vue'
import { watchHeldRuns } from '~/services/runStatus/heldRuns'
import { useExistingRunConfigStore } from '~/stores/existingRunConfigStore'
import { useRunStatusStore } from '~/stores/runStatusStore'
import type { RunTreeRef } from '~/stores/runTreeStore'

/** One subscription while this Settings view is open. Delegated rows follow their own tree read. */
export const useFollowRunLaunchChanges = () => {
  const store = useExistingRunConfigStore()
  const status = useRunStatusStore()
  const run = computed<RunTreeRef | null>(() => {
    const target = store.loadTarget
    if (!target) return null
    if (target.kind === 'team') return { kind: 'agent_team', runId: target.teamRunId }
    if (target.kind === 'agent_org') return { kind: 'agent_org', runId: target.orgRunId }
    return target
  })
  watchHeldRuns(() => run.value ? [run.value] : [], refs => status.hold(refs))
  watch(run, (ref, _, cleanup) => {
    if (!ref) return
    // Do not lose a switch during the initial read or join an older in-flight Apollo query.
    let pending = false
    let reading = false
    const follow = async () => {
      if (!pending || reading || store.loadingCanonical) return
      pending = false
      reading = true
      try { await store.followRunChange() } finally { reading = false }
      if (pending) void follow()
    }
    const stop = watch([() => status.treeRevisionOf(ref), () => store.loadingCanonical], ([revision], [previous]) => {
      if (revision !== previous) pending = true
      void follow()
    })
    cleanup(() => { pending = false; stop() })
  }, { immediate: true })
}
