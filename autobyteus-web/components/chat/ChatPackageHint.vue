<template>
  <div class="w-full px-4 sm:px-6" :class="$style.place" data-test="chat-package-hint">
    <div class="text-center text-gray-700" :class="$style.words">
      <p>
        {{ $t('chat.package.missing.before') }}<a
          :href="AUTOBYTEUS_AGENT_PACKAGE_URL"
          target="_blank"
          rel="noopener noreferrer"
          :title="AUTOBYTEUS_AGENT_PACKAGE_URL"
          class="rounded font-medium text-blue-600 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          data-test="chat-package-github"
        >{{ $t('chat.package.missing.link') }}<Icon icon="heroicons:arrow-top-right-on-square" class="ml-1 inline h-4 w-4 align-[-0.125em]" aria-hidden="true" /></a>{{ $t('chat.package.missing.after') }}
      </p>
      <p>
        <NuxtLink
          :to="AUTOBYTEUS_AGENT_PACKAGE_IMPORT_ROUTE"
          class="whitespace-nowrap rounded font-medium text-blue-600 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          data-test="chat-package-import"
        >{{ $t('chat.package.import.link') }}</NuxtLink>{{ $t('chat.package.import.after') }}
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { Icon } from '@iconify/vue'
import { AUTOBYTEUS_AGENT_PACKAGE_IMPORT_ROUTE, AUTOBYTEUS_AGENT_PACKAGE_URL } from '~/utils/agentPackages/autobyteusAgentPackage'
</script>

<style module>
/* The page's own width decides, not the window's: the tools and the member settings take from it. */
.place { container-type: inline-size; }
.words { padding-top: 4rem; font-size: 1.25rem; line-height: 2.0625rem; text-wrap: balance; word-break: keep-all; overflow-wrap: break-word; }
@media (max-height: 719px) {
  .words { padding-top: 1.75rem; font-size: 1.125rem; line-height: 1.875rem; }
}
/* Here it takes up to four lines, and the button for the tools is above it. */
@container (max-width: 40rem) {
  .words { padding-top: 3rem; font-size: 1.125rem; line-height: 1.75rem; }
}
</style>
