<template>
  <!-- autobyteus-950: the version; a second line only for an update, its progress, or a node newer than this app -->
  <div v-if="part === 'cell' && entry && entry.connection !== 'unknown'" class="min-w-0" aria-live="polite" :data-testid="`node-server-${row.key}`">
    <span v-if="entry.connection === 'restarting'" class="nr-line gap-2 text-slate-600" :data-testid="`node-server-progress-${row.key}`">
      <span class="inline-block h-3 w-3 flex-shrink-0 animate-spin rounded-full border-2 border-slate-200 border-t-slate-500 motion-reduce:animate-none" aria-hidden="true" />
      {{ t(k('update.restarting')) }}
    </span>
    <!-- "Not reachable" is the note's (or the dot's) to say; the cell says only what it was doing -->
    <span v-else-if="entry.connection === 'unreachable'" class="nr-line text-slate-500" :data-testid="`node-server-unreachable-${row.key}`">
      <template v-if="lastStep">{{ t(k('update.notReachableLast'), { version: lastStep }) }}</template>
      <template v-else><span aria-hidden="true">–</span><span class="sr-only">{{ t(k('update.notReachable')) }}</span></template>
    </span>
    <template v-else>
      <p class="nr-line text-slate-900" :title="versionTitle" :data-testid="`node-server-version-${row.key}`"><span class="truncate">{{ versionText }}</span></p>
      <p v-if="progressText" class="nr-line nr-line--second gap-2 text-slate-600" :data-testid="`node-server-progress-${row.key}`">
        <span class="inline-block h-3 w-3 flex-shrink-0 animate-spin rounded-full border-2 border-slate-200 border-t-slate-500 motion-reduce:animate-none" aria-hidden="true" />
        {{ progressText }}
      </p>
      <p v-else-if="offer" class="nr-line nr-line--second">
        <button
          type="button"
          class="nr-link text-left"
          :title="t(k('update.sameAsApp'))"
          :aria-label="`${t(k('update.button'), { version: offer })}: ${row.name}`"
          :disabled="entry.requesting"
          :data-testid="`node-server-update-${row.key}`"
          @click="updates.requestUpdate(row.key)"
        >{{ entry.requesting ? t(k('update.starting')) : t(k('update.button'), { version: offer }) }}</button>
      </p>
      <p v-else-if="status?.target?.relation === 'older' && status.inPlaceUpdate === 'available'" class="nr-line nr-line--second text-slate-500" :data-testid="`node-server-newer-${row.key}`">
        {{ t(k('update.newerThanApp')) }}
      </p>
    </template>
  </div>

  <span v-else-if="part === 'cell' && !list.views[row.key]?.checking" class="nr-line text-slate-400"><span aria-hidden="true">–</span><span class="sr-only">{{ t('nodes.row.versionUnknown') }}</span></span>

  <NodeRowNote
    v-else-if="part === 'notice' && notice && entry && entry.connection === 'ok'"
    :tone="notice.tone"
    :data-testid="`node-server-notice-${row.key}`"
  >{{ notice.text }}<template v-if="notice.command" #action>&ensp;<button
      type="button"
      class="nr-link"
      :title="notice.command"
      :data-testid="`node-server-copy-${row.key}`"
      @click="copy(notice.command)"
    >{{ copied ? t(k('update.copied')) : t(k('update.copyCommand')) }}</button></template></NodeRowNote>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import NodeRowNote from '~/components/settings/nodes/NodeRowNote.vue'
import { useLocalization } from '~/composables/useLocalization'
import { useNodeListStore } from '~/stores/nodeListStore'
import type { NodeRow } from '~/stores/nodeRowStatus'
import { useNodeServerUpdateStore } from '~/stores/nodeServerUpdateStore'
import { NODES_PAGE_KEY } from '~/utils/nodeConnectionErrorText'
import { useNodeAutoUpdateStore } from '~/stores/nodeAutoUpdateStore'

/**
 * A remote node's server version and in-place update (305), in two parts of its row (363; autobyteus-950): the cell in the
 * version column (version, progress, "Update to …"; a live region, so progress is announced) and the notice under the row
 * (a result or blocker, inside the row's notice live region). Only the cell asks the node, so it is asked once per row.
 * The automatic update (356) is `NodeAutoUpdate`, which the row places beside this.
 */
const props = defineProps<{ row: NodeRow; part: 'cell' | 'notice' }>()
const { t } = useLocalization()
const k = (key: string): string => `${NODES_PAGE_KEY}${key}`
const list = useNodeListStore()
const updates = useNodeServerUpdateStore()

// Asked while this window reaches the node; again when this app's version (the target) becomes known.
const address = computed(() => list.reachedAddressOf(props.row))
// Only the cell asks; the notice reads the same entry.
watch(address, (reached) => { if (props.part !== 'cell') return; if (reached) updates.watch(props.row.key, reached); else updates.unwatch(props.row.key) }, { immediate: true })
watch(() => updates.target, () => { if (props.part === 'cell' && address.value) void updates.refresh(props.row.key) })
onBeforeUnmount(() => { if (props.part === 'cell') updates.unwatch(props.row.key) })

const entry = computed(() => updates.entries[props.row.key])
/** The desktop entry automatic updates go through: the one this desktop opens the node by (none for a peer-only row). */
const autoUpdateEntryId = computed(() => props.row.entryIds[0] ?? null)

// The desktop's automatic update of this node (autobyteus-356) runs in the main process, not in this window: when its
// entry changes (requested, then ended), the cell asks the node again, so it follows the update and shows the version.
const autoUpdates = useNodeAutoUpdateStore()
const autoEntry = computed(() => autoUpdateEntryId.value ? autoUpdates.outcomeOf(autoUpdateEntryId.value) : null)
watch(() => autoEntry.value ? `${autoEntry.value.requestedAt}|${autoEntry.value.outcome}` : null, (now, before) => {
  // A known entry that changed, or a new request; not an ended outcome first read when the page opens.
  if (props.part === 'cell' && now && address.value && (before !== null || now.endsWith('|PENDING'))) void updates.refresh(props.row.key)
})
/** The automatic line already reports the end of an automatic update; the notice does not repeat it. */
const autoReported = (targetVersion: string | null): boolean =>
  !!autoEntry.value && autoEntry.value.outcome !== 'PENDING' && autoEntry.value.version === targetVersion
const status = computed(() => entry.value?.status ?? null)
// autobyteus-412: an automatic failure for a version the node has since reached is stale. Whenever the cell has an answer
// from the node and the entry is a failure, the main process reads the node about that version and drops the failure;
// this window decides nothing. Either side may change first (the entries load after the first answer), so both are watched.
watch(() => `${status.value?.version}|${status.value?.update?.state}|${autoEntry.value?.version}|${autoEntry.value?.outcome}`, () => {
  const entryId = autoUpdateEntryId.value
  if (props.part !== 'cell' || !status.value || !entryId || autoEntry.value?.outcome !== 'AUTO_FAILED') return
  autoUpdates.recheck(entryId).catch((cause) => console.warn('Failed to ask the desktop to check the node again:', cause))
}, { immediate: true })
/** The column's heading says that it is the server's version; the tooltip says it in full. */
const versionTitle = computed(() => status.value?.version ? t(k('update.version'), { version: status.value.version }) : t(k('update.versionUnknown')))
const versionText = computed(() => status.value?.version ?? t('nodes.row.versionUnknown'))

const STEP_KEYS: Record<string, string> = {
  checking: 'update.step.checking', downloading: 'update.step.downloading', preparing: 'update.step.preparing',
  restarting: 'update.step.restarting', confirming: 'update.step.restarting', rollingBack: 'update.step.restarting',
}
const progressText = computed(() => {
  const update = status.value?.update
  if (entry.value?.requesting) return t(k('update.starting'))
  if (update?.state !== 'running') return ''
  return t(k(STEP_KEYS[update.step ?? ''] ?? 'update.step.other'), { version: update.targetVersion ?? '' })
})
/** The last step this window saw, shown while the node does not answer. */
const lastStep = computed(() => status.value?.update?.state === 'running' ? status.value.update.targetVersion : null)

/** "Update to <version>": the node is older than this app, can update in place, and nothing blocks it (DEC-018). */
const offer = computed(() => {
  const current = status.value
  if (!current || current.inPlaceUpdate !== 'available' || current.updateBlocker || current.target?.relation !== 'newer') return null
  return updates.target
})

const NEW_IMAGE = 'NEEDS_NEW_IMAGE'
const commandFor = (code: string | null, version: string | null): string | undefined =>
  code === NEW_IMAGE && version ? `autobyteus-docker upgrade --all --tag ${version}` : undefined

/** One line under the version: a refusal of this window's request, a result, a blocker or the starter's message. */
const notice = computed<{ text: string; tone: 'ok' | 'warn'; command?: string } | null>(() => {
  const current = entry.value
  const answer = status.value
  if (!current || !answer || progressText.value) return null
  if (current.refusal) {
    return { text: `${t(k('update.notDone'), { version: updates.target ?? '' })} ${current.refusal.message}`, tone: 'warn',
      command: commandFor(current.refusal.code, updates.target) }
  }
  if (answer.inPlaceUpdate === 'error') return answer.message ? { text: answer.message, tone: 'warn' } : null
  if (answer.updateBlocker) return { text: answer.updateBlocker.message, tone: 'warn' }
  const update = answer.update
  const relevant = update && (current.followed || (update.targetVersion !== null && update.targetVersion === updates.target))
  if (!relevant || autoReported(update.targetVersion)) return null
  if (update.state === 'succeeded' && current.followed) return { text: t(k('update.succeeded'), { version: update.targetVersion ?? '' }), tone: 'ok' }
  if (update.state === 'failed' || update.state === 'refused') {
    return { text: `${t(k('update.notDone'), { version: update.targetVersion ?? '' })} ${update.message ?? ''}`.trim(), tone: 'warn',
      command: commandFor(update.code, update.targetVersion) }
  }
  return null
})

const copied = ref(false)
const copy = async (command: string): Promise<void> => {
  await navigator.clipboard?.writeText(command)
  copied.value = true
  setTimeout(() => { copied.value = false }, 2_000)
}
</script>
