<template>
  <!-- No agent or team here can do the work: this stands where he would write. The page installs nothing (autobyteus-927); he sees what the
       package is, and imports it himself in Settings. -->
  <p class="max-w-xl px-4 py-3 text-center text-[0.9375rem] leading-7 text-gray-700" data-test="builder-package">
    {{ t(prefix + '.before') }}<a :href="AUTOBYTEUS_AGENT_PACKAGE_URL" target="_blank" rel="noopener noreferrer" :title="AUTOBYTEUS_AGENT_PACKAGE_URL" class="rounded font-medium text-blue-600 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500" data-test="builder-package-github">{{ t('agentBuilder.package.needs.link') }}<Icon icon="heroicons:arrow-top-right-on-square" class="ml-1 inline h-3.5 w-3.5 align-[-0.125rem]" aria-hidden="true" /></a>{{ t(prefix + '.after') }}
    <NuxtLink :to="older ? { path: '/settings', query: { section: 'agent-packages' } } : AUTOBYTEUS_AGENT_PACKAGE_IMPORT_ROUTE" class="whitespace-nowrap rounded font-medium text-blue-600 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500" data-test="builder-package-settings">{{ t(older ? 'appBuilder.package.update' : 'agentBuilder.package.add') }}</NuxtLink>{{ t('agentBuilder.package.end') }}
  </p>
</template>

<script setup lang="ts">
import { Icon } from '@iconify/vue'
import { useLocalization } from '~/composables/useLocalization'
import { AUTOBYTEUS_AGENT_PACKAGE_IMPORT_ROUTE, AUTOBYTEUS_AGENT_PACKAGE_URL } from '~/utils/agentPackages/autobyteusAgentPackage'

import { computed } from 'vue'
import type { BuilderPageId } from '~/utils/builder/builderPages'

const props = defineProps<{ page?: BuilderPageId; older?: boolean }>()
const prefix = computed(() => (props.page ?? 'agentBuilder') + (props.older ? '.package.older' : '.package.needs'))
const { t } = useLocalization()
</script>
