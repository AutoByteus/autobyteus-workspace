<template>
  <component :is="node ? 'div' : 'a'" :href="node ? undefined : address" :title="address"
    :aria-label="node ? undefined : t('userRequest.openLink', { address })"
    :class="row ? ['group flex w-full items-center gap-2.5 px-4 text-left text-sm text-gray-900', phone ? 'py-3' : 'py-2.5',
      !node && 'hover:bg-gray-25 hover:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500']
      : !node && 'text-blue-600 hover:underline'"
    @click.prevent="!node && openExternalLink(address)">
    <Icon v-if="row" icon="heroicons:globe-alt" class="h-5 w-5 shrink-0" :class="node ? 'text-gray-400' : 'text-blue-600'" aria-hidden="true" />
    <span class="min-w-0 flex-1">
      <span class="break-words" :class="{ 'line-clamp-2': row }"><template v-for="(chunk, i) in chunks" :key="i">{{ chunk }}<wbr /></template></span>
      <span v-if="node" class="mt-0.5 block text-sm text-gray-600">{{ t('userRequest.localAddress', { node }) }}</span>
    </span>
    <Icon v-if="row && !node" icon="heroicons:arrow-top-right-on-square" class="h-4 w-4 shrink-0 text-gray-400" aria-hidden="true" />
  </component>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { Icon } from '@iconify/vue'
import { useAddressReach } from '~/composables/userActionRequests/useAddressReach'
import { useLocalization } from '~/composables/useLocalization'
import { openExternalLink } from '~/utils/externalLink'
import { isMobileRemoteAccessRuntime } from '~/utils/remoteAccess/mobileRuntime'

const props = defineProps<{ address: string; row?: boolean }>()
const { t } = useLocalization()
const phone = isMobileRemoteAccessRuntime()
const onlyOn = useAddressReach()
const node = computed(() => onlyOn(props.address))
const chunks = computed(() => props.address.split(/(?<=[/?&])/))
</script>
