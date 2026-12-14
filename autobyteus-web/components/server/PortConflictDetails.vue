<template>
  <ul v-if="conflict.owners.length" class="list-disc pl-5">
    <li v-for="owner in conflict.owners" :key="owner.pid" class="break-all">
      {{ t('server.conflict.owner', { pid: owner.pid, executable: owner.executable || t('server.conflict.unknownName') }) }}
    </li>
  </ul>
  <p v-else>{{ t('server.conflict.unavailable') }}</p>
  <p class="mt-3">{{ t('server.conflict.guidance') }}</p>
</template>

<script setup lang="ts">
import { useLocalization } from '~/composables/useLocalization'
import type { PortConflictDiagnostic } from '~/types/serverStatus'

/** Who holds the node's port and what to do about it, on every screen that refuses a start for it. */
defineProps<{ conflict: PortConflictDiagnostic }>()
const { t } = useLocalization()
</script>
