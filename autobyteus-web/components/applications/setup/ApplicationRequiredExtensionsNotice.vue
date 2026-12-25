<template>
  <section
    v-if="notice"
    data-testid="application-required-extensions-notice"
    class="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900"
  >
    <h3 data-testid="application-required-extensions-title" class="text-base font-semibold">{{ notice.title }}</h3>
    <p v-for="line in notice.lines" :key="line.id" class="mt-2" data-testid="application-required-extensions-line" :data-extension="line.id">
      {{ line.sentence }}<template v-if="line.link">{{ line.gap }}<NuxtLink :to="line.link.to" class="font-medium underline">{{ line.link.text }}</NuxtLink></template><template v-else-if="line.advice">{{ line.gap }}{{ line.advice }}</template>
    </p>
    <p class="mt-2" data-testid="application-required-extensions-effect">{{ notice.effect }}</p>

    <div v-if="notice.canCheckAgain" class="mt-4 flex flex-wrap items-center gap-3">
      <button
        type="button"
        data-testid="application-required-extensions-check-again"
        class="inline-flex items-center rounded-md border border-amber-300 bg-white px-3 py-1.5 text-sm font-medium text-amber-900 transition-colors hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-60 [@media(pointer:coarse)]:h-11"
        :disabled="required.checking"
        @click="checkAgain"
      >
        {{ required.checking ? $t(`${KEY}.checking`) : $t(`${KEY}.checkAgain`) }}
      </button>
      <p v-if="required.checkFailed" role="status" data-testid="application-required-extensions-check-failed" class="text-sm text-red-700">
        {{ $t(`${KEY}.checkFailed`) }}
      </p>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, nextTick, toRef } from 'vue'
import { useApplicationRequiredExtensions } from '~/composables/useApplicationRequiredExtensions'
import { useLocalization } from '~/composables/useLocalization'
import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore'
import { buildRequiredExtensionsNotice } from '~/utils/application/applicationRequiredExtensionsNotice'

/** The words of "Check again", as the readiness notice says them. */
const KEY = 'applications.components.applications.ApplicationSetup'

/**
 * "This application needs an extension" (autobyteus-72): each required extension that is not ready, why, and where to
 * fix it. Nothing when none is missing or the status cannot be read. It blocks nothing and touches no unsaved change.
 */
const props = defineProps<{
  applicationId: string
  appName: string
  /** The node's name when the screen shows another computer's node; `null`: this computer. */
  nodeName: string | null
  linksToSettings: boolean
}>()

const { t: $t, resolvedLocale } = useLocalization()
const windowNode = useWindowNodeContextStore()
const required = useApplicationRequiredExtensions(toRef(props, 'applicationId'))
const notice = computed(() => buildRequiredExtensionsNotice({
  extensions: required.extensions,
  appName: props.appName,
  nodeName: props.nodeName,
  linksToSettings: props.linksToSettings,
  isEmbeddedWindow: windowNode.isEmbeddedWindow,
  locale: String(resolvedLocale.value ?? 'en'),
  t: $t,
}))

/**
 * "Check again" is disabled while it reads and can remove the whole notice; either way the browser drops the focus. It
 * is put back, so a keyboard user stays where they were and Esc still closes the panel around the notice.
 */
const checkAgain = async (event: Event): Promise<void> => {
  const button = event.currentTarget as HTMLButtonElement
  const panel = button.closest<HTMLElement>('[role="dialog"]')
  await required.checkAgain()
  await nextTick()
  if (document.activeElement && document.activeElement !== document.body) return
  if (button.isConnected) button.focus()
  else panel?.focus()
}
</script>
