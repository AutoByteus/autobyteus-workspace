<template>
  <!-- The run list's menu, three lines because it holds places to go; the ⋮ of a chat is about that chat. First the
       paired node's places, Applications and Accounts (autobyteus-902), each a row with its icon and its name; more can
       join them. Then this phone's own Text size (autobyteus-525), a group with its own header; a later Language group
       joins below it (autobyteus-509). A text size applies at once to every phone screen and the menu stays open so the
       change can be seen. The buttons keep 44 px tap targets at every step. -->
  <div class="relative flex-shrink-0">
    <button
      ref="buttonRef"
      type="button"
      class="flex h-12 min-h-[44px] w-12 min-w-[44px] items-center justify-center rounded-full text-slate-600 active:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
      :aria-label="t('mobile.menu.title')"
      aria-haspopup="menu"
      :aria-expanded="open"
      data-testid="mobile-menu-button"
      @click="open = !open"
    >
      <Icon icon="heroicons:bars-3" class="h-6 w-6" aria-hidden="true" />
    </button>
    <template v-if="open">
      <button type="button" class="fixed inset-0 z-20 cursor-default" tabindex="-1" :aria-label="t('mobile.menu.close')" @click="open = false" />
      <div
        ref="menuRef"
        class="absolute right-0 top-12 z-30 max-h-[calc(100dvh-4rem)] w-72 max-w-[calc(100vw-1rem)] overflow-y-auto overscroll-contain rounded-xl border border-slate-200 bg-white py-1 shadow-lg"
        role="menu"
        :aria-label="t('mobile.menu.title')"
        data-testid="mobile-menu"
        @keydown.esc="close"
      >
        <template v-if="places">
          <button
            v-for="place in PLACES"
            :key="place.name"
            type="button"
            role="menuitem"
            class="flex min-h-[3rem] w-full items-center gap-3 px-4 py-2 text-left text-[0.9375rem] focus:outline-none"
            :class="openPlace === place.name ? 'bg-blue-50 font-medium text-blue-700 focus-visible:bg-blue-100' : 'text-slate-800 active:bg-slate-100 focus-visible:bg-slate-100'"
            :aria-current="openPlace === place.name ? 'page' : undefined"
            :data-testid="`mobile-menu-${place.name}`"
            @click="choose(place.name)"
          >
            <!-- One slot for all icons, so they stand on one axis and the words start at the same place. -->
            <span class="flex h-6 w-6 flex-shrink-0 items-center justify-center" :class="openPlace === place.name ? 'text-blue-600' : 'text-slate-500'" aria-hidden="true"><Icon :icon="place.icon" :class="place.size" /></span>
            {{ t(place.label) }}
          </button>
          <div class="my-1 border-t border-slate-200" role="separator" />
        </template>
        <div class="px-4 pb-3 pt-3" role="group" :aria-label="t('mobile.menu.textSize')" data-testid="mobile-text-size">
          <p class="mb-2 text-sm font-semibold text-slate-900" data-testid="mobile-text-size-header">{{ t('mobile.menu.textSize') }}</p>
          <div class="grid grid-cols-3 gap-1.5">
            <!-- Each "A" stands for its step, in fixed px (autobyteus-525 REQ-006 exception), far enough apart to be told
                 at a glance (autobyteus-902). -->
            <button
              v-for="(entry, index) in PHONE_TEXT_SIZE_STEPS"
              :key="entry.step"
              type="button"
              class="flex h-11 min-h-[44px] items-center justify-center rounded-lg border font-medium leading-none focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              :class="current === entry.step ? 'border-blue-600 bg-blue-50 text-blue-700' : 'border-slate-200 bg-white text-slate-700 active:bg-slate-100'"
              :style="{ fontSize: `${STEP_LETTERS[index]}px` }"
              :aria-label="t(`mobile.menu.textSize.${entry.step}`)"
              :aria-pressed="current === entry.step"
              :data-testid="`mobile-text-size-${entry.step}`"
              @click="appFontSize.setPhoneTextSize(entry.step)"
            >A</button>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

<script lang="ts">
/** The paired node's places in the menu. */
export type MobileMenuPlace = 'applications' | 'accounts';
</script>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue';
import { Icon } from '@iconify/vue';
import { useLocalization } from '~/composables/useLocalization';
import { PHONE_TEXT_SIZE_STEPS } from '~/display/fontSize/phoneTextSizeSteps';
import { useAppFontSizeStore } from '~/stores/appFontSizeStore';

/** `places`: the node's screens are offered (not in the demo). `openPlace`: the one open beside the list (two panes). */
defineProps<{ places?: boolean; openPlace?: MobileMenuPlace | null }>();
const emit = defineEmits<{ (event: 'open-applications'): void; (event: 'open-accounts'): void }>();

/** `size`: a circle fills less of its square than the four tiles, so it is larger to look the same size. */
const PLACES = [
  { name: 'applications', label: 'shell.navigation.applications', icon: 'heroicons:squares-2x2-20-solid', size: 'h-5 w-5' },
  { name: 'accounts', label: 'mobile.accounts.title', icon: 'heroicons:user-circle-20-solid', size: 'h-6 w-6' },
] as const;
const STEP_LETTERS = [14, 20, 28];

const { t } = useLocalization();
const appFontSize = useAppFontSizeStore();
const current = computed(() => appFontSize.phoneTextSizeStep);
const open = ref(false);
const buttonRef = ref<HTMLButtonElement | null>(null);
const menuRef = ref<HTMLElement | null>(null);
// Opened: the focus goes to the first place; without places, to the chosen step.
watch(open, (value) => {
  if (value) void nextTick(() => menuRef.value?.querySelector<HTMLElement>(':is([role="menuitem"], [aria-pressed="true"])')?.focus());
});
const choose = (place: MobileMenuPlace): void => {
  open.value = false;
  if (place === 'applications') emit('open-applications');
  else emit('open-accounts');
};
const close = (): void => { open.value = false; buttonRef.value?.focus(); };
</script>
