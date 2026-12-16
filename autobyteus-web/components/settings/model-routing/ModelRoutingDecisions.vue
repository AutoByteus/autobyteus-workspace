<template>
  <section data-testid="model-routing-decisions" :aria-busy="loading">
    <p v-if="loadError" role="alert" class="text-sm text-red-600">{{ loadError }}</p>
    <template v-if="rows.length">
      <p v-if="status && !status.enabled" class="mb-3 text-sm text-gray-500">{{ t('settings.modelRouting.decisions.offNote') }}</p>
      <ul class="divide-y divide-slate-100 text-sm">
        <ModelRoutingRequestRow v-for="row in rows" :key="row.requestId" :row="row"
          :focused="focus?.id === row.requestId" :expanded="opened.has(row.requestId)"
          @toggle="toggle(row.requestId)" />
      </ul>
      <button v-if="nextBefore" type="button" class="mt-4 rounded-md border border-gray-300 px-3 py-1.5 text-sm font-medium disabled:opacity-50"
        :disabled="loading" data-testid="model-routing-decisions-more" @click="load(false)">{{ t('settings.modelRouting.decisions.showMore') }}</button>
    </template>
    <div v-else-if="!loading && !loadError && status" class="my-12 text-center text-sm text-gray-500">
      <template v-if="kind || outcome">
        <p>{{ t('settings.modelRouting.decisions.noMatch') }}</p>
        <button class="mt-2 font-medium text-blue-700" type="button" @click="emit('clear')">{{ t('settings.modelRouting.decisions.clearFilters') }}</button>
      </template>
      <template v-else>
        <p class="font-medium text-gray-900">{{ t(status.enabled ? 'settings.modelRouting.decisions.emptyOn' : 'settings.modelRouting.decisions.emptyOff') }}</p>
        <p>{{ t(status.enabled ? 'settings.modelRouting.decisions.emptyOnHint' : 'settings.modelRouting.decisions.emptyOffHint') }}</p>
        <button v-if="!status.enabled" class="mt-2 font-medium text-blue-700" type="button" @click="emit('show-setup')">{{ t('settings.modelRouting.status.goToSetup') }}</button>
      </template>
    </div>
  </section>
</template>

<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref, shallowRef, watch } from 'vue'
import { getApolloClient } from '~/utils/apolloClient'
import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore'
import { ModelRoutingRequestsQuery } from '~/graphql/queries/modelRoutingQueries'
import type { ModelRoutingStatus, RouterRequest, RouterRequestPage } from '~/types/modelRouting'
import ModelRoutingRequestRow from './ModelRoutingRequestRow.vue'

const props = defineProps<{
  status: ModelRoutingStatus | null; kind: string; outcome: string; focus: { id: string } | null
}>()
const emit = defineEmits<{ clear: []; loaded: [hasRows: boolean]; 'show-setup': [] }>()
const { t } = useLocalization()
const node = useWindowNodeContextStore()
const rows = shallowRef<RouterRequest[]>([])
const nextBefore = ref<string | null>(null)
const loading = ref(false)
const loadError = ref('')
const opened = ref(new Set<string>())
const toggle = (id: string) => {
  if (opened.value.has(id)) opened.value.delete(id)
  else opened.value.add(id)
}

// A filter, node change or new "See" supersedes every outstanding page.
let generation = 0
const load = async (reset: boolean) => {
  const token = ++generation
  if (reset) {
    rows.value = []
    nextBefore.value = null
  }
  loading.value = true
  loadError.value = ''
  const target = reset && !props.kind && !props.outcome ? props.focus?.id : null
  try {
    if (!await node.waitForBoundBackendReady() || generation !== token) return
    do {
      const before = nextBefore.value
      const { data } = await getApolloClient().query({
        query: ModelRoutingRequestsQuery, fetchPolicy: 'network-only', context: { queryDeduplication: false },
        variables: { limit: 12, before, kind: props.kind || null, outcome: props.outcome || null },
      })
      if (generation !== token) return
      const page = data.modelRoutingRequests as RouterRequestPage
      rows.value = [...rows.value, ...page.requests]
      nextBefore.value = page.nextBefore
      emit('loaded', Boolean(rows.value.length || props.kind || props.outcome))
      if (target && page.requests.some(row => row.requestId === target)) {
        opened.value.add(target)
        await nextTick()
        if (generation !== token) return
        const button = document.getElementById('routing-request-' + target)
        button?.scrollIntoView?.({ block: 'center' })
        button?.focus()
        break
      }
      if (!page.requests.length || before === nextBefore.value) break
    } while (target && nextBefore.value)
  } catch (error) {
    if (generation === token) loadError.value = error instanceof Error ? error.message : String(error)
  } finally {
    if (generation === token) loading.value = false
  }
}
watch([() => props.kind, () => props.outcome, () => props.focus, () => node.bindingRevision, () => props.status?.enabled],
  () => { if (props.status) void load(true) }, { immediate: true })
onBeforeUnmount(() => { generation++ })
</script>
