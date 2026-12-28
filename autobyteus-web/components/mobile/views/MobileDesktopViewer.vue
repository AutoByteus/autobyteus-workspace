<template>
  <!-- The phone's Computers view (autobyteus-407, titled so by autobyteus-739): the paired node's node desktop, View only and fitted by default;
       zoom, pan and Fit ↔ Fill in View only; Control by a deliberate switch, with a keyboard bridge; full screen
       (in the Android app also landscape without Android's bars, in a browser its own full screen; autobyteus-432). -->
  <section
    class="fixed inset-0 z-20 flex h-[100dvh] flex-col bg-white text-slate-900"
    data-testid="mobile-desktop-viewer"
    :data-mode="mode"
    :data-full-screen="fullScreen ? 'true' : 'false'"
  >
    <template v-if="!fullScreen">
      <MobileScreenBar :title="t('mobile.desktopViewer.title')" @back="$emit('back')">
        <template #actions>
          <button
            v-if="mode === 'view' && scale > 1"
            type="button"
            :class="barButtonClass"
            data-testid="mobile-desktop-viewer-fit"
            @click="resetZoom"
          >
            {{ t('mobile.desktopViewer.fit') }}
          </button>
          <button
            type="button"
            :class="[barButtonClass, mode === 'control' ? 'bg-amber-100 text-amber-900' : 'bg-emerald-50 text-emerald-800']"
            :aria-pressed="mode === 'control'"
            :disabled="!isConnected"
            data-testid="mobile-desktop-viewer-mode"
            @click="toggleMode"
          >
            {{ mode === 'control' ? t('mobile.desktopViewer.control') : t('mobile.desktopViewer.view_only') }}
          </button>
          <button
            type="button"
            class="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full text-slate-600 active:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            :aria-label="t('mobile.desktopViewer.full_screen')"
            data-testid="mobile-desktop-viewer-full-screen"
            @click="navigation.openDesktopFullScreen()"
          >
            <Icon icon="heroicons:arrows-pointing-out-20-solid" class="h-5 w-5" aria-hidden="true" />
          </button>
        </template>
      </MobileScreenBar>
      <div class="flex min-h-[2.5rem] flex-shrink-0 items-center gap-2 border-b border-slate-200 px-4 py-1" data-testid="mobile-desktop-viewer-status-bar">
        <span class="h-2.5 w-2.5 flex-shrink-0 rounded-full" :class="statusDotClass" aria-hidden="true" />
        <span class="min-w-0 flex-1 truncate text-sm text-slate-600" role="status" data-testid="mobile-desktop-viewer-status">{{ statusText }}</span>
        <!-- Control, connected: Keyboard and Clipboard sit here, at the row's end, at every Text size; the bar above keeps
             back, the title, the mode switch and full screen (autobyteus-525 DEC-008: all four did not fit a 360 px
             phone at Large and Largest). The status text gives way with an ellipsis. -->
        <button
          v-if="mode === 'control' && isConnected"
          type="button"
          :class="barButtonClass"
          data-testid="mobile-desktop-viewer-keyboard"
          @click="openKeyboard"
        >
          {{ t('mobile.desktopViewer.keyboard') }}
        </button>
        <button
          v-if="mode === 'control' && isConnected"
          type="button"
          :class="barButtonClass"
          data-testid="mobile-desktop-viewer-clipboard-open"
          @click="clipboardOpen = true"
        >
          {{ t('mobile.desktopViewer.clipboard') }}
        </button>
        <button
          v-if="offer"
          type="button"
          class="h-9 flex-shrink-0 rounded-lg bg-blue-600 px-3 text-sm font-medium text-white active:bg-blue-700"
          data-testid="mobile-desktop-viewer-connect"
          @click="openViewOnly"
        >
          {{ t(`workspace.components.workspace.tools.DesktopTile.${offer}`) }}
        </button>
      </div>
    </template>

    <div class="relative min-h-0 flex-1 overflow-hidden bg-[#1e1e1e]" data-testid="mobile-desktop-viewer-stage">
      <div class="absolute inset-0 origin-top-left" :style="{ transform: mode === 'view' ? transform : 'none' }" data-testid="mobile-desktop-viewer-picture">
        <div ref="screen" class="desktop-viewer-display absolute inset-0" />
      </div>
      <!-- View only: gestures transform the picture and never reach the desktop. -->
      <div
        v-if="mode === 'view'"
        ref="gestureLayer"
        class="absolute inset-0 touch-none select-none"
        data-testid="mobile-desktop-viewer-gestures"
      />
      <!-- Full screen: a small strip outside noVNC's canvas (in Control a tap on the desktop is a click). Show controls
           brings the bars back in both modes (in View only a tap also works); in Control, Keyboard and Clipboard
           work here too, so typing and pasting do not leave full screen (autobyteus-432 AC-005). -->
      <div
        v-if="fullScreen"
        class="absolute left-1/2 top-0 z-10 flex -translate-x-1/2 divide-x divide-white/20 overflow-hidden rounded-b-lg bg-slate-900/70 text-xs font-medium text-white"
        data-testid="mobile-desktop-viewer-full-screen-strip"
      >
        <template v-if="mode === 'control' && isConnected">
          <button type="button" class="h-7 px-3 active:bg-slate-900" data-testid="mobile-desktop-viewer-strip-keyboard" @click="openKeyboard">
            {{ t('mobile.desktopViewer.keyboard') }}
          </button>
          <button type="button" class="h-7 px-3 active:bg-slate-900" data-testid="mobile-desktop-viewer-strip-clipboard" @click="clipboardOpen = true">
            {{ t('mobile.desktopViewer.clipboard') }}
          </button>
        </template>
        <button type="button" class="h-7 px-4 active:bg-slate-900" data-testid="mobile-desktop-viewer-handle" @click="leaveFullScreen">
          {{ t('mobile.desktopViewer.show_controls') }}
        </button>
      </div>
      <p
        v-if="fullScreen && !isConnected"
        class="absolute inset-x-0 top-1/2 -translate-y-1/2 px-6 text-center text-sm text-slate-200"
        role="status"
        data-testid="mobile-desktop-viewer-full-screen-status"
      >
        {{ statusText }}
      </p>
    </div>

    <!-- The keyboard bridge (Control): soft keyboards report keys as `Unidentified`, so typing is read from this
         textarea's value. It is reset to a sentinel, not to empty, so a Backspace always deletes something. -->
    <textarea
      v-if="mode === 'control'"
      ref="keyboardInput"
      class="pointer-events-none absolute bottom-0 left-0 h-px w-px opacity-0"
      autocomplete="off"
      autocorrect="off"
      autocapitalize="off"
      spellcheck="false"
      inputmode="text"
      :aria-label="t('mobile.desktopViewer.keyboard_input')"
      data-testid="mobile-desktop-viewer-keyboard-input"
      @input="onKeyboardInput"
      @compositionstart="composing = true"
      @compositionend="onCompositionEnd"
    />
    <MobileDesktopViewerClipboard
      v-if="clipboardOpen && mode === 'control' && isConnected"
      :remote-text="remoteClipboardText"
      @send="sendToDesktopClipboard"
      @close="clipboardOpen = false"
    />
  </section>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { Icon } from '@iconify/vue';
import MobileScreenBar from '~/components/mobile/common/MobileScreenBar.vue';
import MobileDesktopViewerClipboard from '~/components/mobile/views/MobileDesktopViewerClipboard.vue';
import { useDesktopFullScreenDisplay } from '~/composables/mobile/useDesktopFullScreenDisplay';
import { usePictureZoom } from '~/composables/usePictureZoom';
import { useMobileNavigation } from '~/composables/mobile/useMobileNavigation';
import { useLocalization } from '~/composables/useLocalization';
import { useDesktopConnection } from '~/composables/useDesktopConnection';
import { useVncSession } from '~/composables/useVncSession';
import { NODE_DESKTOP_TARGET } from '~/utils/desktopStreamClient';

defineEmits<{ (event: 'back'): void }>();

const { t } = useLocalization();
const navigation = useMobileNavigation();
const session = useVncSession(NODE_DESKTOP_TARGET);
const { isConnected, isConnecting, mode, streamEnd, typeText, pressKey, remoteClipboardText } = session;

const screen = ref<HTMLElement | null>(null);
const gestureLayer = ref<HTMLElement | null>(null);
const keyboardInput = ref<HTMLTextAreaElement | null>(null);
const { offer, openViewOnly, switchMode } = useDesktopConnection(session, screen);

const fullScreen = computed(() => navigation.desktopFullScreen.value);
const leaveFullScreen = () => { void navigation.back(); };
const { scale, transform, reset: resetZoom } = usePictureZoom(gestureLayer, {
  // View only, full screen: one tap anywhere shows the controls again.
  onSingleTap: () => { if (fullScreen.value) leaveFullScreen(); },
  picture: () => screen.value?.querySelector('canvas') ?? null,
});

// The route's full screen decides; the display follows it, also when a page reopens with `full=1`.
const display = useDesktopFullScreenDisplay({ onBrowserExit: () => { if (fullScreen.value) leaveFullScreen(); } });
watch(fullScreen, (on) => display.apply(on), { immediate: true });
onBeforeUnmount(() => display.apply(false));

const barButtonClass = 'h-9 flex-shrink-0 rounded-lg px-3 text-sm font-medium text-slate-700 active:bg-slate-100 disabled:opacity-40';

const statusText = computed(() => {
  if (isConnected.value) {
    return mode.value === 'view'
      ? t('workspace.components.workspace.tools.DesktopTile.connected_view_only')
      : t('workspace.components.workspace.tools.DesktopTile.connected_control');
  }
  if (isConnecting.value) return t('workspace.components.workspace.tools.DesktopTile.connecting');
  if (streamEnd.value) return t(streamEnd.value.messageKey);
  return t('workspace.components.workspace.tools.DesktopTile.disconnected');
});
const statusDotClass = computed(() => (isConnected.value ? 'bg-emerald-500' : isConnecting.value ? 'bg-amber-400' : 'bg-red-500'));

// The clipboard sheet (Control only); after a send the user pastes on the desktop, so the sheet closes.
const clipboardOpen = ref(false);
const sendToDesktopClipboard = (text: string) => {
  if (session.sendClipboardText(text)) clipboardOpen.value = false;
};

const toggleMode = () => {
  resetZoom();
  switchMode(mode.value === 'view' ? 'control' : 'view');
};

// The keyboard bridge (AR-S3-002, AR-S3-009).
const SENTINEL = '_'.repeat(32);
const composing = ref(false);
let lastValue = SENTINEL;

const resetKeyboardInput = () => {
  const input = keyboardInput.value;
  if (!input) return;
  input.value = SENTINEL;
  input.setSelectionRange(SENTINEL.length, SENTINEL.length);
  lastValue = SENTINEL;
};

/** Must run inside the tap: Android opens the soft keyboard only from a user gesture. */
const openKeyboard = () => {
  resetKeyboardInput();
  keyboardInput.value?.focus();
};

/**
 * Sends what changed since the last value: deletions as Backspace, the rest as text (`\n` Enter, `\t` Tab).
 * The node's caret is where the local caret is: text after the local caret that the last value also ended
 * with was not edited. (Gboard puts the caret back inside the sentinel after a Backspace and our reset, so
 * the next letter is inserted before the sentinel's last character.)
 */
const onKeyboardInput = () => {
  const input = keyboardInput.value;
  if (!input) return;
  const value = input.value;
  const caret = input.selectionEnd ?? value.length;
  const untouched = lastValue.endsWith(value.slice(caret)) ? value.length - caret : 0;
  const before = lastValue.slice(0, lastValue.length - untouched);
  const now = value.slice(0, value.length - untouched);
  let common = 0;
  while (common < before.length && common < now.length && before[common] === now[common]) common += 1;
  for (let removed = before.length - common; removed > 0; removed -= 1) pressKey('Backspace');
  const added = now.slice(common);
  if (added) typeText(added);
  lastValue = value;
  if (!composing.value) resetKeyboardInput();
};

const onCompositionEnd = () => {
  composing.value = false;
  onKeyboardInput();
};
</script>

<style scoped>
:deep(.desktop-viewer-display canvas) {
  max-width: 100%;
  object-fit: contain;
}
</style>
