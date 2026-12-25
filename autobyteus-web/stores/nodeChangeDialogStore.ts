import { defineStore } from 'pinia'
import { ref } from 'vue'
import { useNodeListStore } from '~/stores/nodeListStore'
import { useNodeCollaborationConnector } from '~/services/nodeCollaboration/windowNodeCollaborationConnector'
import type { NodeChangePlan, NodeChangePlanKind } from '~/services/nodeCollaboration/nodeChangePlan'

/** After a run that did everything, the dialog stays this long so the last step shows done (UI/UX spec TR-705). */
export const DIALOG_CLOSE_DELAY_MS = 700

type DialogKind = Extract<NodeChangePlanKind, 'connect' | 'finish' | 'disconnect' | 'remove'>

/**
 * The one confirmation for every change on both nodes (one-nodes-tab DS-003, UIS-004): it holds the plan the
 * connector made, shows it, runs it on confirm, and keeps a partial result with Try again. After a run it tells the
 * list (`nodeListStore`, which keeps each row's unfinished step) and asks the row again. It depends on the list; the
 * list does not depend on it.
 */
export const useNodeChangeDialogStore = defineStore('nodeChangeDialog', () => {
  const plan = ref<NodeChangePlan | null>(null)
  /** Loading the facts for a dialog; the row whose button asked. */
  const preparing = ref<string | null>(null)
  const connector = useNodeCollaborationConnector()
  /**
   * autobyteus-944: the row control whose pair goes over this node's local network while this node refuses connections
   * from it. Its row asks to allow that network; `allowed` then repeats the control with a new plan.
   */
  const allowFirst = ref<{ key: string; then: 'pair' | 'finish' } | null>(null)
  const cancelAllow = (): void => { allowFirst.value = null }

  /** Opens the confirmation for a row: the switch, Turn on, a fixing button, the trash icon, the add form. */
  const request = async (kind: DialogKind, key: string): Promise<void> => {
    const list = useNodeListStore()
    const subject = list.changeSubjectOf(key)
    if (!subject || preparing.value) return
    preparing.value = key
    if (allowFirst.value?.key === key) cancelAllow()
    try {
      const next = await connector.plan(kind, subject.target, subject.here)
      if (!next.steps.length) { list.askAgain(key); return }
      if (next.allowLocalNetworkFirst) { allowFirst.value = { key, then: 'finish' }; return }
      plan.value = next
    } catch {
      // The node could not be read now: its row says why, with Check again.
      list.askAgain(key)
    } finally {
      preparing.value = null
    }
  }

  const finishRun = (current: NodeChangePlan): void => {
    const list = useNodeListStore()
    const key = current.target.rowKey
    const failed = current.steps.find((entry) => entry.status === 'failed')
    list.setUnfinishedStep(key, (current.kind === 'connect' || current.kind === 'finish') && failed ? { ...failed } : null)
    // The row is asked again.
    if (current.kind !== 'remove' || failed) list.askAgain(key)
  }

  /** Turn on / Make these changes / Turn off / Remove, and Try again: runs what is not done yet. */
  const confirm = async (): Promise<void> => {
    const current = plan.value
    if (!current || current.phase === 'running') return
    await connector.run(current)
    finishRun(current)
    if (current.phase === 'done') {
      await new Promise((resolve) => setTimeout(resolve, DIALOG_CLOSE_DELAY_MS))
      if (plan.value === current) plan.value = null
    }
  }

  /**
   * extensions-ui-516 (Solution Designer 2026-11-25; pairing-contract §3 case 1): Pair on a Controlled nodes row is the
   * decision for both sides of a node this AutoByteus controls: no confirmation; the row shows "Pairing…", then Paired,
   * or the unfinished step with Try again.
   */
  const pairing = ref<string[]>([])
  const pairDirect = async (key: string): Promise<void> => {
    const list = useNodeListStore()
    const subject = list.changeSubjectOf(key)
    if (!subject || pairing.value.includes(key)) return
    pairing.value = [...pairing.value, key]
    if (allowFirst.value?.key === key) cancelAllow()
    try {
      const next = await connector.plan('connect', subject.target, subject.here)
      if (next.allowLocalNetworkFirst) allowFirst.value = { key, then: 'pair' }
      else if (next.steps.length) { await connector.run(next); finishRun(next) } else list.askAgain(key)
    } catch {
      list.askAgain(key)
    } finally {
      pairing.value = pairing.value.filter((entry) => entry !== key)
    }
  }

  /** The owner allowed this node's local network: the control that waited for it runs. */
  const allowed = async (): Promise<void> => {
    const held = allowFirst.value
    cancelAllow()
    if (held?.then === 'pair') await pairDirect(held.key)
    else if (held) await request('finish', held.key)
  }

  /** Unpair, confirmed below its row (like every Unpair): the app removes the pairing on both sides without showing the steps. */
  const unpairDirect = async (key: string): Promise<void> => {
    const list = useNodeListStore()
    const subject = list.changeSubjectOf(key)
    if (!subject) return
    try {
      const next = await connector.plan('disconnect', subject.target, subject.here)
      if (next.steps.length) { await connector.run(next); finishRun(next) } else list.askAgain(key)
    } catch {
      list.askAgain(key)
    }
  }

  /** Cancel, Close, Esc, or the tab left: a plan that is running is never dropped. */
  const cancel = (): void => {
    if (plan.value?.phase !== 'running') plan.value = null
  }

  return { plan, preparing, request, confirm, cancel, pairDirect, unpairDirect, pairing, allowFirst, allowed, cancelAllow }
})
