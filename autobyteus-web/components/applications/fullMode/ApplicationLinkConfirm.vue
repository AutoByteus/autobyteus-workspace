<template>
  <!-- autobyteus-749 (REQ-006, VIS-022…024, VIS-028, VIS-029): AutoByteus's own box before an application's link opens
       in the user's browser. AutoByteus draws it outside the application's page, so the page can neither draw nor press
       it: its Open is the user's proof. The style is the product's confirmation dialog (ConfirmationModal). -->
  <Teleport to="body">
    <Transition name="application-link-fade">
      <div
        v-if="link"
        class="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4"
        data-testid="application-link-confirm"
      >
        <div
          ref="box"
          class="relative w-full max-w-md rounded-lg bg-white p-6 shadow-xl"
          role="dialog"
          aria-modal="true"
          aria-labelledby="application-link-title"
          aria-describedby="application-link-body application-link-address"
          @keydown="onKeydown"
          @keyup="onKeyup"
        >
          <h3 id="application-link-title" class="text-lg font-semibold text-gray-900">{{ t('applications.links.title') }}</h3>
          <p id="application-link-body" class="mt-2 text-sm text-gray-600">{{ t('applications.links.body', { name }) }}</p>

          <!-- The full address; the site (host) stands out, so a misleading link text can't hide where it goes. -->
          <p
            id="application-link-address"
            data-testid="application-link-address"
            class="mt-3 max-h-[7.75rem] overflow-y-auto break-all rounded-md border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm leading-5 text-gray-500"
          ><span>{{ parts.before }}</span><span class="font-semibold text-gray-900" data-testid="application-link-host">{{ parts.host }}</span><span>{{ parts.after }}</span></p>

          <label class="mt-4 flex cursor-pointer items-start gap-2.5 text-sm text-gray-700">
            <input
              v-model="dontAskAgain"
              type="checkbox"
              data-testid="application-link-dont-ask"
              class="mt-0.5 h-4 w-4 flex-shrink-0 cursor-pointer rounded border-gray-300 text-indigo-600 focus:ring-2 focus:ring-indigo-500 focus:ring-offset-0"
            >
            <span>{{ t('applications.links.dontAskAgain', { name }) }}</span>
          </label>

          <div class="mt-6 flex justify-end gap-3">
            <button
              ref="cancelButton"
              type="button"
              data-testid="application-link-cancel"
              class="rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
              @click="cancel"
            >
              {{ t('applications.links.cancel') }}
            </button>
            <button
              ref="openButton"
              type="button"
              data-testid="application-link-open"
              class="inline-flex justify-center rounded-md border border-transparent bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
              @click="open"
            >
              {{ t('applications.links.open') }}
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { useLocalization } from '~/composables/useLocalization'
import { useApplicationLinksStore } from '~/stores/applicationLinksStore'
import { useApplicationStore } from '~/stores/applicationStore'

const { t } = useLocalization()
const links = useApplicationLinksStore()
const applicationStore = useApplicationStore()

const box = ref<HTMLElement | null>(null)
const openButton = ref<HTMLButtonElement | null>(null)
const cancelButton = ref<HTMLButtonElement | null>(null)
const dontAskAgain = ref(false)

const link = computed(() => links.pending)
const name = computed(() => (link.value ? applicationStore.getCatalogEntryById(link.value.applicationId)?.name ?? '' : ''))

/** "https://" · host · the rest (path, query, fragment), the address as given after URL normalization. */
const parts = computed(() => {
  if (!link.value) return { before: '', host: '', after: '' }
  const url = new URL(link.value.url)
  const before = `${url.protocol}//`
  const host = url.host
  return { before, host, after: link.value.url.slice(before.length + host.length) }
})

const focusApplicationPage = (applicationId: string): void => {
  document.querySelector<HTMLIFrameElement>(`[data-testid="application-kept-page-${applicationId}"] iframe`)?.focus()
}

/** Open: nothing happens in the box's first 500 ms (the opener's guard), so the page can't time the user's input. */
const open = (): void => {
  const applicationId = link.value?.applicationId
  if (!applicationId || !links.confirm(dontAskAgain.value)) return
  void nextTick(() => focusApplicationPage(applicationId))
}
const cancel = (): void => {
  const applicationId = link.value?.applicationId
  if (!applicationId) return
  links.cancel()
  void nextTick(() => focusApplicationPage(applicationId))
}

/**
 * Keys pressed while the box is shown (their first keydown came here). A key held from before the box reaches it only as
 * repeat keydowns and a keyup: those do nothing, and their default is prevented, so a held Space never makes the focused
 * button active and its keyup never clicks it (SR-008).
 */
const keysPressedHere = new Set<string>()
const keyOf = (event: KeyboardEvent): string => event.code || event.key

/** Enter opens (except on Cancel, which Enter presses); a held key (its keydown began before the box) is ignored. */
const onKeydown = (event: KeyboardEvent): void => {
  if (!event.repeat) keysPressedHere.add(keyOf(event))
  else if (!keysPressedHere.has(keyOf(event))) {
    event.preventDefault()
    return
  }
  if (event.key === 'Escape') {
    event.preventDefault()
    cancel()
  } else if (event.key === 'Enter') {
    if (event.target === cancelButton.value) return
    event.preventDefault()
    if (!event.repeat) open()
  } else if (event.key === 'Tab' && box.value) {
    const focusable = Array.from(box.value.querySelectorAll<HTMLElement>('input, button'))
    const first = focusable[0]
    const last = focusable[focusable.length - 1]
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus() }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus() }
  }
}

const onKeyup = (event: KeyboardEvent): void => {
  if (!keysPressedHere.delete(keyOf(event))) event.preventDefault()
}

watch(link, (value, previous) => {
  if (value && value !== previous) {
    keysPressedHere.clear()
    dontAskAgain.value = false
    void nextTick(() => openButton.value?.focus())
  }
})

</script>

<style scoped>
.application-link-fade-enter-active,
.application-link-fade-leave-active {
  transition: opacity 0.15s ease;
}
.application-link-fade-enter-from,
.application-link-fade-leave-to {
  opacity: 0;
}
@media (prefers-reduced-motion: reduce) {
  .application-link-fade-enter-active,
  .application-link-fade-leave-active {
    transition: none;
  }
}
</style>
