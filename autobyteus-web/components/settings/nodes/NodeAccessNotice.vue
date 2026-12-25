<template>
  <div
    v-if="entryId && state === 'needs_connecting'"
    class="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900"
    :data-testid="`node-access-${row.key}`"
  >
    <div class="flex items-start gap-2.5">
      <NodeNoticeIcon class="mt-0.5" tone="warn" />
      <p class="min-w-0 flex-1 leading-5">
        <span class="font-medium">{{ t(k('access.needsConnecting')) }}</span>
        {{ ' ' }}{{ t('nodes.nodeCode.needsText', { name: row.name, port }) }}
      </p>
    </div>
    <form class="mt-2 flex flex-wrap items-center gap-2 pl-6" @submit.prevent="connect">
      <label class="sr-only" :for="`access-code-${row.key}`">{{ t('nodes.nodeCode.codeLabel', { name: row.name }) }}</label>
      <input
        :id="`access-code-${row.key}`"
        v-model="code"
        type="text"
        autocomplete="off"
        spellcheck="false"
        class="h-8 w-72 max-w-full rounded-md border border-amber-300 bg-white px-2 font-mono text-sm text-slate-900 focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-100"
        :placeholder="t('nodes.nodeCode.pastePlaceholder')"
        :data-testid="`node-access-code-${row.key}`"
      >
      <button
        type="submit"
        class="h-8 rounded-md border border-amber-300 bg-white px-3 text-xs font-medium text-amber-900 hover:bg-amber-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:opacity-60"
        :disabled="busy || !code.trim() || needsJoin"
        :data-testid="`node-access-connect-${row.key}`"
      >{{ busy ? t(k('access.connecting')) : t(k('access.connect')) }}</button>
    </form>
    <NodeJoinFirstNotice v-if="needsJoin && !error" inline class="mt-1.5 pl-6" :address="rowAddress" />
    <p v-if="error" class="mt-1.5 pl-6 text-sm text-red-700" role="alert" :data-testid="`node-access-error-${row.key}`">{{ error }}</p>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import NodeJoinFirstNotice from '~/components/settings/nodes/NodeJoinFirstNotice.vue'
import NodeNoticeIcon from '~/components/settings/nodes/NodeNoticeIcon.vue'
import { useLocalization } from '~/composables/useLocalization'
import { useNodeAccessStore } from '~/stores/nodeAccessStore'
import { useNodeListStore } from '~/stores/nodeListStore'
import type { NodeRow } from '~/stores/nodeRowStatus'
import { usePrivateNetworkNodesStore } from '~/stores/privateNetworkNodesStore'
import { checkAccessCode, looksLikeAccessCode, readAccessCode, type AccessCodeRefusal } from '~/utils/accessCode'
import { connectRefusalText, NODES_PAGE_KEY } from '~/utils/nodeConnectionErrorText'
import { portOfBaseUrl } from '~/utils/phoneAccess/phoneConnectionWays'

/**
 * A remote or Docker node this desktop holds no credential for (autobyteus-437 NAS-02, NAS-30): "Needs connecting",
 * where to get an access code (the node's access-code command, or This node → Create access code in an AutoByteus that
 * controls it), and the field to paste it. Connected, the row is asked again.
 *
 * autobyteus-661 (REQ-021): an access code (`abps_…`) is read and checked here first: malformed, expired, or for
 * another node than this row's is refused before connecting; the setup code inside is exchanged, and a used one is
 * refused by the node. A bare setup code, as a node older than access codes prints, is exchanged as it is.
 */
const props = defineProps<{ row: NodeRow }>()
const { t } = useLocalization()
const k = (key: string): string => `${NODES_PAGE_KEY}${key}`
const access = useNodeAccessStore()
const list = useNodeListStore()

const entryId = computed(() => (props.row.isEmbedded ? null : props.row.entryIds[0] ?? null))
const state = computed(() => (entryId.value ? access.stateOf(entryId.value) : null))
/** autobyteus-22 D.1: the port of the node's address, by which `autobyteus-docker status` tells its node name. */
const port = computed(() => (props.row.windowAddress ? portOfBaseUrl(props.row.windowAddress) : ''))
const code = ref('')
const busy = ref(false)
const error = ref('')

const network = usePrivateNetworkNodesStore()
const read = computed(() => {
  const reading = looksLikeAccessCode(code.value) ? readAccessCode(code.value) : null
  return reading?.ok ? reading.fields : null
})
/**
 * This row sends the setup code to its own address, not to one the code names: the owner put that address into his list
 * himself, while a found node's address is announced by anyone (autobyteus-944 DEC-007).
 */
const rowAddress = computed(() => (props.row.windowAddress ?? '').replace(/^https?:\/\//i, '').replace(/\/+$/, ''))
/** private-network-661 (REQ-010): a private-network address needs this computer's node on the private network first. */
const needsJoin = computed(() => network.needsJoinFor(read.value ? rowAddress.value : null))

const refusalText = (reason: AccessCodeRefusal): string =>
  reason === 'expired' ? t('nodes.nodeCode.errorExpired')
    : reason === 'anotherNode' ? t('nodes.nodeCode.errorOtherNode', { name: props.row.name })
      : t('nodes.nodeCode.errorNotCode')

const connect = async (): Promise<void> => {
  if (!entryId.value || busy.value) return
  busy.value = true
  error.value = ''
  try {
    let setupCode = code.value.trim()
    if (needsJoin.value) return
    if (looksLikeAccessCode(setupCode)) {
      const reading = checkAccessCode(setupCode, { forNodeId: props.row.nodeId })
      if (!reading.ok) {
        error.value = refusalText(reading.reason)
        return
      }
      setupCode = reading.fields.setupCode
    }
    const result = await access.connect(entryId.value, setupCode)
    if (result.ok) {
      code.value = ''
      list.askAgain(props.row.key)
      return
    }
    error.value = result.code === 'NODE_SETUP_CODE_INVALID' ? t(k('access.errorCode'))
      : t(k('access.errorOther'), { name: props.row.name, message: connectRefusalText(t, result, props.row.windowAddress ?? '') })
  } finally {
    busy.value = false
  }
}
</script>
