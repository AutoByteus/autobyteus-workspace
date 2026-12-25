<template>
  <NodeCodeForm
    v-if="entryId && state === 'needs_connecting'"
    v-model="code"
    :name="row.name"
    :lead="t(k('access.needsConnecting'))"
    :submit-label="busy ? t(k('access.connecting')) : t(k('access.connect'))"
    :busy="busy"
    :blocked="needsJoin"
    :error="error"
    :field-test-id="`node-access-code-${row.key}`"
    :submit-test-id="`node-access-connect-${row.key}`"
    :help-test-id="`node-access-help-${row.key}`"
    :error-test-id="`node-access-error-${row.key}`"
    :data-testid="`node-access-${row.key}`"
    @submit="connect"
  >
    <NodeJoinFirstNotice v-if="needsJoin" inline class="mt-1.5" :address="rowAddress" />
  </NodeCodeForm>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import NodeCodeForm from '~/components/settings/nodes/NodeCodeForm.vue'
import NodeJoinFirstNotice from '~/components/settings/nodes/NodeJoinFirstNotice.vue'
import { useLocalization } from '~/composables/useLocalization'
import { useNodeAccessStore } from '~/stores/nodeAccessStore'
import { useNodeListStore } from '~/stores/nodeListStore'
import type { NodeRow } from '~/stores/nodeRowStatus'
import { usePrivateNetworkNodesStore } from '~/stores/privateNetworkNodesStore'
import { checkAccessCode, looksLikeAccessCode, readAccessCode, type AccessCodeRefusal } from '~/utils/accessCode'
import { connectRefusalText, NODES_PAGE_KEY } from '~/utils/nodeConnectionErrorText'

/**
 * A remote or Docker node this desktop holds no credential for (autobyteus-437 NAS-02, NAS-30): "Needs connecting",
 * the field to paste an access code, and how to get one when asked for. Connected, the row is asked again.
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
