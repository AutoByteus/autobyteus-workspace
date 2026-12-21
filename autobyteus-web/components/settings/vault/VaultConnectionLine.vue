<template>
  <!-- The node this one is connected to, and how that is: above the keys, and on the Sharing tab. -->
  <div class="flex flex-wrap items-start justify-between gap-x-4 gap-y-2" :class="problem ? 'rounded-lg border border-amber-200 bg-amber-50 px-4 py-3' : ''" role="status" data-testid="vault-connection" :data-problem="problem ?? 'connected'">
    <div class="min-w-0 flex-1 basis-64">
      <p class="flex items-start gap-2 text-sm font-medium" :class="problem ? 'text-amber-900' : 'text-gray-900'">
        <span class="mt-1.5 h-2 w-2 flex-shrink-0 rounded-full" :class="problem ? 'bg-amber-500' : 'bg-green-500'" aria-hidden="true"></span><span class="min-w-0 break-words">{{ t(`settings.vault.state.${problem ?? 'CONNECTED'}`, { node: vaultName }) }}</span>
      </p>
      <p class="ml-4 mt-0.5 break-all text-xs" :class="problem ? 'text-amber-800' : 'text-gray-500'" data-testid="vault-connection-address">{{ connection!.address }}</p>
      <p v-if="!problem && !$slots.default" class="ml-4 mt-1.5 text-sm text-gray-700" data-testid="vault-changed-there">{{ t('settings.vault.changedThere', { node: vaultName }) }}</p>
      <p v-if="help" class="ml-4 mt-1.5 text-sm text-amber-900" data-testid="vault-connection-help">{{ help }}</p>
    </div>
    <div class="ml-4 flex flex-wrap items-center gap-2 sm:ml-0">
      <button v-if="problem" type="button" :class="secondaryButton" :disabled="checking" data-testid="vault-check-again" @click="checkAgain">{{ checking ? t('settings.vault.checking') : t('settings.vault.checkAgain') }}</button>
      <slot><button type="button" :class="secondaryButton" data-testid="vault-open-sharing" @click="emit('open-sharing')">{{ t('settings.vault.openSharing') }}</button></slot>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, useSlots } from 'vue'
import { useVault } from '~/stores/keyVaultStore'
import { secondaryButton } from './vaultStyles'

const emit = defineEmits<{ (event: 'open-sharing'): void }>()
const slots = useSlots()
const { t, connection, problem, vaultName, checking, checkAgain, timeText } = useVault()
const help = computed(() => {
  if (!problem.value) return ''
  if (problem.value !== 'UNREACHABLE') return t(`settings.vault.help.${problem.value}`, { node: vaultName.value })
  const last = connection.value!.lastReachedAt
  const kind = last && Date.parse(last) + 24 * 3600_000 > Date.now() ? 'UNREACHABLE' : 'UNREACHABLE_AFTER_RESTART'
  /** On the tab Sharing, Change is right beside this text. */
  return t(`settings.vault.help.${kind}${slots.default ? '.here' : ''}`, { until: last ? timeText(Date.parse(last) + 24 * 3600_000) : '' })
})
</script>
