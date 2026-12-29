<template>
  <section
    data-testid="application-launch-readiness-notice"
    class="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900"
  >
    <h3 data-testid="application-launch-readiness-title" class="text-base font-semibold">{{ notice.title }}</h3>
    <ul class="mt-2 list-disc space-y-1 pl-5">
      <li v-for="problem in notice.problems" :key="problem.text" data-testid="application-launch-readiness-problem">{{ problem.text }}</li>
    </ul>
    <p class="mt-2" data-testid="application-launch-readiness-effect">{{ notice.effect }}</p>

    <template v-if="notice.fixes.length">
      <p class="mt-3 font-medium">{{ $t(`${KEY}.fixIntro`) }}</p>
      <ul class="mt-1 list-disc space-y-2 pl-5" data-testid="application-launch-readiness-fixes">
        <li v-for="fix in notice.fixes" :key="fix.kind" :data-fix="fix.kind">{{ fix.text }}</li>
      </ul>
    </template>
  </section>
</template>

<script setup lang="ts">
import { useLocalization } from '~/composables/useLocalization'
import type { ApplicationLaunchReadinessNoticeModel } from '~/utils/application/applicationLaunchReadinessNotice'

const KEY = 'applications.components.applications.ApplicationSetup'

/**
 * The plain account of why the application cannot run yet (autobyteus-55 REQ-004): the problems, what they affect and the
 * fix. It carries no internal identifier and no server sentence.
 */
defineProps<{ notice: ApplicationLaunchReadinessNoticeModel }>()

const { t: $t } = useLocalization()
</script>
