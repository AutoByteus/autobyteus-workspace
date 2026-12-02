<template>
  <!-- extensions-ui-516 (DEC-015 item 7), autobyteus-661 REQ-022: the AutoByteus apps that control this node, with Revoke on
       every other one. This AutoByteus gives up control with Remove in its own list, not here. -->
  <div class="border-t border-slate-100 px-5 py-4" data-testid="this-node-controllers">
    <h4 class="text-xs font-semibold uppercase tracking-wide text-slate-500">{{ t('nodes.controlledBy.title') }}</h4>
    <ul class="mt-2 divide-y divide-slate-100 rounded-lg border border-slate-200">
      <li v-for="item in access.controllers" :key="item.credentialId" class="px-3 py-2.5" :data-testid="`this-node-controller-${item.credentialId}`">
        <div class="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span class="text-sm font-medium text-slate-900">{{ item.desktopName }}</span>
          <span v-if="item.current" class="inline-flex items-center rounded-md bg-blue-50 px-1.5 py-0.5 text-xs font-medium text-blue-700">{{ t('nodes.controlledBy.thisApp') }}</span>
          <span class="text-xs text-slate-500">{{ t('nodes.controlledBy.since', { date: dateOf(item.createdAt) }) }} · {{ item.lastSeenAt ? t('nodes.controlledBy.lastUsed', { date: dateOf(item.lastSeenAt) }) : t('nodes.controlledBy.neverUsed') }}</span>
          <span class="flex-1" />
          <span v-if="revoking === item.credentialId" class="inline-flex items-center gap-1.5 text-xs text-slate-600" role="status"><span class="h-3 w-3 animate-spin rounded-full border-2 border-slate-200 border-t-slate-500 motion-reduce:animate-none" aria-hidden="true" />{{ t('nodes.controlledBy.revoking') }}</span>
          <button
            v-else-if="!item.current && asking !== item.credentialId"
            type="button"
            class="rounded px-1 text-xs font-medium text-slate-600 hover:text-red-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
            :data-testid="`this-node-revoke-${item.credentialId}`"
            @click="asking = item.credentialId"
          >{{ t('nodes.controlledBy.revoke') }}</button>
        </div>
        <div v-if="asking === item.credentialId" class="mt-2 flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs leading-5 text-slate-700" role="alertdialog" :aria-label="t('nodes.controlledBy.revoke')" :data-testid="`this-node-revoke-confirm-${item.credentialId}`">
          <span class="min-w-0 flex-1 basis-56">{{ t('nodes.controlledBy.confirm', { name: item.desktopName }) }}</span>
          <button type="button" class="h-7 rounded-md bg-red-600 px-2.5 font-medium text-white hover:bg-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500" :data-testid="`this-node-revoke-yes-${item.credentialId}`" @click="revoke(item.credentialId)">{{ t('nodes.controlledBy.revoke') }}</button>
          <button type="button" class="h-7 rounded-md border border-slate-300 bg-white px-2.5 font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500" @click="asking = null">{{ t('nodes.privateNetwork.cancel') }}</button>
        </div>
        <p v-if="failed === item.credentialId" class="mt-1.5 text-xs text-red-700" role="alert">{{ failure }}</p>
      </li>
    </ul>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useLocalization } from '~/composables/useLocalization'
import { useThisNodeAccessStore } from '~/stores/thisNodeAccessStore'

/**
 * Who controls this node (REQ-022; NA-11 `GET /rest/node-access/owner-credentials`): the name is `desktopName`, "since"
 * `createdAt`, "last used" `lastSeenAt` (or never used). "This AutoByteus" is the entry the node marks `current`: the
 * credential this window's app holds (on the desktop's own node, the launch credential, listed first). Revoke deletes
 * another entry (`DELETE …/owner-credentials/:id`): that app loses control and needs a new access code.
 */
const { t, resolvedLocale } = useLocalization()
const access = useThisNodeAccessStore()
const asking = ref<string | null>(null)
const revoking = ref<string | null>(null)
const failed = ref<string | null>(null)
const failure = ref('')

const dateOf = (iso: string): string => {
  const date = new Date(iso)
  return Number.isNaN(date.getTime()) ? iso
    : date.toLocaleDateString(resolvedLocale.value || undefined, { day: 'numeric', month: 'short', year: 'numeric' })
}

const revoke = async (credentialId: string): Promise<void> => {
  asking.value = null
  failed.value = null
  revoking.value = credentialId
  const result = await access.revoke(credentialId)
  revoking.value = null
  if (!result.ok) {
    failed.value = credentialId
    failure.value = result.message
  }
}

onMounted(() => { void access.refreshControllers() })
</script>
