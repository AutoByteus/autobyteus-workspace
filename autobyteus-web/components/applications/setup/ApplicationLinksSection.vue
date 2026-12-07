<template>
  <!-- autobyteus-749 (REQ-007, VIS-025…027, VIS-030): taking back "Don't ask again". Shown for every application (a
       package does not say whether its app opens links; for an app built with an older SDK the switch does nothing). On
       by default; "Don't ask again" in the link box turns it off. It applies at once and is kept on the node. -->
  <article data-testid="application-links-section" :class="articleClasses">
    <h2 class="text-base font-semibold text-slate-900">{{ t('applications.links.heading') }}</h2>
    <div class="mt-4 flex items-center justify-between gap-4">
      <span class="text-sm font-medium text-slate-700">{{ t('applications.links.askBeforeOpeningShort') }}</span>
      <button
        type="button"
        role="switch"
        data-testid="application-links-ask-switch"
        class="relative inline-flex h-6 w-11 flex-shrink-0 items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1 aria-disabled:cursor-wait"
        :class="asks ? 'bg-blue-600' : 'bg-slate-300'"
        :aria-checked="asks ? 'true' : 'false'"
        :aria-label="t('applications.links.askBeforeOpening')"
        :aria-disabled="saving ? 'true' : undefined"
        @click="toggle"
      >
        <span
          aria-hidden="true"
          class="inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform motion-reduce:transition-none"
          :class="asks ? 'translate-x-[1.375rem]' : 'translate-x-0.5'"
        ></span>
      </button>
    </div>
  </article>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useLocalization } from '~/composables/useLocalization'
import { useApplicationLinksStore } from '~/stores/applicationLinksStore'

const props = withDefaults(defineProps<{
  applicationId: string
  presentation?: 'page' | 'panel'
}>(), {
  presentation: 'page',
})

const { t } = useLocalization()
const links = useApplicationLinksStore()
const saving = ref(false)
/** Until the node answers, the default ("ask") shows. */
const asks = computed(() => links.askBeforeOpening[props.applicationId] ?? true)
const articleClasses = computed(() => props.presentation === 'panel'
  ? 'border-t border-slate-200 pt-6'
  : 'rounded-xl border border-slate-200 bg-white p-6 shadow-sm')

watch(() => props.applicationId, (id) => { void links.loadLinkSettings(id).catch(() => undefined) }, { immediate: true })

/**
 * While a save is under way the switch ignores presses but stays focusable (`aria-disabled`, not `disabled`): a disabled
 * focused control loses focus to the page body, and then Esc no longer reaches the Configure panel (CR-003).
 */
const toggle = async (): Promise<void> => {
  if (saving.value) return
  saving.value = true
  try {
    await links.setAskBeforeOpening(props.applicationId, !asks.value)
  } catch {
    // The switch stays where the node last said; nothing else to tell (no message after the switch, spec).
  } finally {
    saving.value = false
  }
}
</script>
