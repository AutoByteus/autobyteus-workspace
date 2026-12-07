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
        <li v-for="fix in notice.fixes" :key="fixKey(fix)" :data-fix="fix.kind">
          <template v-if="fix.kind === 'CHOOSE' || fix.kind === 'SAVED'">{{ fix.text }}</template>
          <ApplicationRuntimeSignInFix
            v-else-if="fix.kind === 'SIGN_IN'"
            :runtime-kind="fix.runtimeKind"
            :runtime-name="fix.runtimeName"
            :command="fix.command"
            @signed-in="emit('check-again')"
          />
          <template v-else>
            {{ fix.before }}<NuxtLink :to="fix.to" class="font-medium underline">{{ fix.link }}</NuxtLink>{{ fix.after }}
          </template>
        </li>
      </ul>
    </template>

    <div class="mt-4 flex flex-wrap items-center gap-3">
      <button
        type="button"
        data-testid="application-launch-readiness-check-again"
        class="inline-flex items-center rounded-md border border-amber-300 bg-white px-3 py-1.5 text-sm font-medium text-amber-900 transition-colors hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-60"
        :disabled="checking"
        @click="emit('check-again')"
      >
        {{ checking ? $t(`${KEY}.checking`) : $t(`${KEY}.checkAgain`) }}
      </button>
      <p v-if="checkFailed" role="status" data-testid="application-launch-readiness-check-failed" class="text-sm text-red-700">
        {{ $t(`${KEY}.checkFailed`) }}
      </p>
    </div>
  </section>
</template>

<script setup lang="ts">
import ApplicationRuntimeSignInFix from '~/components/applications/setup/ApplicationRuntimeSignInFix.vue'
import { useLocalization } from '~/composables/useLocalization'
import type {
  ApplicationLaunchReadinessNoticeModel,
  ApplicationNoticeFix,
} from '~/utils/application/applicationLaunchReadinessNotice'

const KEY = 'applications.components.applications.ApplicationSetup'

/**
 * The plain account of why the application cannot run yet (autobyteus-55 REQ-004..REQ-006): the grouped problems, what
 * they affect, the fixes in order, and "Check again". It carries no internal identifier and no server sentence. The page
 * owns the request: this view only asks (`check-again`), also when a sign-in started here finishes.
 */
defineProps<{
  notice: ApplicationLaunchReadinessNoticeModel
  checking: boolean
  checkFailed: boolean
}>()
const emit = defineEmits<{ (e: 'check-again'): void }>()

const { t: $t } = useLocalization()

const fixKey = (fix: ApplicationNoticeFix): string => (fix.kind === 'SIGN_IN' ? `SIGN_IN:${fix.runtimeKind}` : `${fix.kind}:${'text' in fix ? fix.text : fix.link}`)
</script>
