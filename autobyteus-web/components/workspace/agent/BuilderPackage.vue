<template>
  <!-- No agent or team here can do the work: this stands where he would write. The page installs nothing (autobyteus-927); he sees what the
       package is, and imports it himself in Settings. -->
  <AutobyteusPackageLine
    class="max-w-xl px-4 py-3 text-center text-[0.9375rem] leading-7 text-gray-700"
    :before="t('agentBuilder.package.needs.before')"
    :link="t('agentBuilder.package.needs.link')"
    :after="t('agentBuilder.package.needs.after') + ' '"
    :action="t('agentBuilder.package.add')"
    :end="t('agentBuilder.package.end')"
    data-test="builder-package"
  />
</template>

<script setup lang="ts">
import AutobyteusPackageLine from '~/components/agentPackages/AutobyteusPackageLine.vue'
import { useLocalization } from '~/composables/useLocalization'

const { t } = useLocalization()
</script>
