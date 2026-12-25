<template>
  <NodeCodeForm
    ref="form"
    v-model="code"
    :name="row.name"
    :submit-label="t('nodes.sections.control')"
    :cancel-label="t('nodes.privateNetwork.cancel')"
    :busy="busy"
    :blocked="needsJoin"
    :step="step"
    :error="error"
    :field-test-id="`node-take-control-code-${row.key}`"
    :submit-test-id="`node-take-control-submit-${row.key}`"
    :help-test-id="`node-take-control-help-${row.key}`"
    :error-test-id="`node-take-control-error-${row.key}`"
    :data-testid="`node-take-control-${row.key}`"
    @submit="submit"
    @cancel="close"
  >
    <NodeJoinFirstNotice v-if="needsJoin && usedAddress" inline class="mt-1.5" :address="usedAddress" />
  </NodeCodeForm>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import NodeCodeForm from '~/components/settings/nodes/NodeCodeForm.vue'
import NodeJoinFirstNotice from '~/components/settings/nodes/NodeJoinFirstNotice.vue'
import { useAddWithAccessCode } from '~/composables/useAddWithAccessCode'
import { useLocalization } from '~/composables/useLocalization'
import { useNodeListStore } from '~/stores/nodeListStore'
import type { NodeRow } from '~/stores/nodeRowStatus'
import { usePrivateNetworkNodesStore } from '~/stores/privateNetworkNodesStore'
import { accessCodeAddressFor, readAccessCode } from '~/utils/accessCode'

/**
 * autobyteus-950 (REQ-008, B-1): Control on a paired node this app does not control: its access code, under its row.
 * Accepted, the row moves to Controlled nodes and stays paired.
 */
const props = defineProps<{ row: NodeRow }>()
const emit = defineEmits<{ close: [] }>()
const { t } = useLocalization()
const adder = useAddWithAccessCode()
const list = useNodeListStore()
const network = usePrivateNetworkNodesStore()
const form = ref<InstanceType<typeof NodeCodeForm> | null>(null)
const code = ref('')
const error = ref('')
const step = ref('')
const busy = ref(false)

/** Where the code is used (REQ-008): at the row's address when the code names it, else at the code's default one. */
const usedAddress = computed(() => {
  const reading = code.value.trim() ? readAccessCode(code.value) : null
  return reading?.ok ? accessCodeAddressFor(reading.fields, props.row.peer?.address) ?? reading.fields.address : null
})
/** A private-network address needs this computer's node on the private network first (autobyteus-661 REQ-010). */
const needsJoin = computed(() => network.needsJoinFor(usedAddress.value))

onMounted(() => form.value?.focus())
const close = (): void => { if (!busy.value) emit('close') }

/** On success the row leaves Paired nodes, and this form goes with it. */
const submit = async (): Promise<void> => {
  if (busy.value || needsJoin.value || !code.value.trim()) return
  busy.value = true
  error.value = ''
  try {
    const result = await adder.add(code.value, {
      expectNodeId: props.row.nodeId ?? undefined, expectName: props.row.name, address: usedAddress.value ?? undefined,
      onStep: (text) => { step.value = text },
    })
    if (!result.ok) {
      error.value = result.field === 'duplicate' ? t('settings.components.settings.NodesPage.add.duplicate', { name: result.existing }) : result.message
    } else if (result.cameFromPaired) {
      list.showMoved(result.nodeId)
    }
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : String(cause)
  } finally {
    step.value = ''
    busy.value = false
  }
}
</script>
