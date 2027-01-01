<template>
  <!-- Both pages explain the package, but only Settings lets the user import it.
       Keep the spaces with the translated words: Chinese needs none between sentences. -->
  <p>
    {{ before }}<a
      :href="AUTOBYTEUS_AGENT_PACKAGE_URL"
      :title="AUTOBYTEUS_AGENT_PACKAGE_URL"
      target="_blank"
      rel="noopener noreferrer"
      class="rounded font-medium text-blue-600 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
      data-test="autobyteus-package-github"
    >{{ link }}<Icon icon="heroicons:arrow-top-right-on-square" class="ml-1 inline h-3.5 w-3.5 align-[-0.125rem]" aria-hidden="true" /></a>{{ after }}<NuxtLink
      :to="{ path: '/settings', query: { section: 'agent-packages', source: AUTOBYTEUS_AGENT_PACKAGE_URL } }"
      class="whitespace-nowrap rounded font-medium text-blue-600 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
      data-test="autobyteus-package-settings"
    >{{ action }}</NuxtLink>{{ end }}
  </p>
</template>

<script setup lang="ts">
import { Icon } from '@iconify/vue'
import { AUTOBYTEUS_AGENT_PACKAGE_URL } from '~/utils/agentPackages/autobyteusAgentPackage'

defineProps<{ before: string; link: string; after: string; action: string; end: string }>()
</script>
