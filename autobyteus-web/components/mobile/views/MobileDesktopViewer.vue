<template>
  <!-- The phone's desktop viewer (autobyteus-407): one desktop, the node's own or a computer on the Computers screen
       (autobyteus-996, titled "Computers" or with the computer's name), or a computer of an open application
       (autobyteus-986, titled with the application's name). View only and fitted
       by default; pinch to zoom in both modes; in View only also pan and Fit ↔ Fill; Control by a deliberate switch (or
       asked for by the application), with a keyboard bridge and the picture kept above the keyboard; full screen
       (in the Android app also landscape without Android's bars, in a browser its own full screen; autobyteus-432). -->
  <section
    class="fixed inset-0 z-20 flex h-[100dvh] flex-col bg-white text-slate-900"
    :style="coveredStyle"
    data-testid="mobile-desktop-viewer"
    :data-mode="mode"
    :data-full-screen="fullScreen ? 'true' : 'false'"
  >
    <template v-if="!fullScreen">
      <MobileScreenBar :title="title" @back="$emit('back')">
        <template #actions>
          <button
            v-if="scale > 1"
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

    <div ref="stage" class="relative min-h-0 flex-1 touch-none select-none overflow-hidden bg-[#1e1e1e]" data-testid="mobile-desktop-viewer-stage">
      <!-- The picture's own box (not a transform): noVNC fits the desktop into it, so a touch lands where it is seen. -->
      <div class="absolute" :style="pictureBox" data-testid="mobile-desktop-viewer-picture">
        <div ref="screen" class="desktop-viewer-display absolute inset-0" />
      </div>
      <!-- View only: gestures move the picture and never reach the desktop. -->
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
      @focus="session.setScreenTakesFocus(false)"
      @blur="session.setScreenTakesFocus(true)"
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
import { useControlTouchGestures } from '~/composables/mobile/useControlTouchGestures';
import { useDesktopFullScreenDisplay } from '~/composables/mobile/useDesktopFullScreenDisplay';
import { useKeyboardHeight } from '~/composables/mobile/useKeyboardHeight';
import { usePictureZoom } from '~/composables/usePictureZoom';
import { useMobileNavigation } from '~/composables/mobile/useMobileNavigation';
import { useLocalization } from '~/composables/useLocalization';
import { useDesktopConnection } from '~/composables/useDesktopConnection';
import { useVncSession } from '~/composables/useVncSession';
import type { DesktopMode, DesktopStreamEnd, DesktopTarget } from '~/utils/desktopStreamClient';

const props = defineProps<{
  /** Which desktop. Read once: another desktop is another viewer. */
  target: DesktopTarget;
  title: string;
  /** The mode of the first stream (an application that asked to take over); View only without it. */
  firstMode?: DesktopMode;
}>();
const emit = defineEmits<{
  (event: 'back'): void;
  /** The stream ended: refused (`not-allowed`), the computer gone or disconnected, or another reason. */
  (event: 'stream-ended', end: DesktopStreamEnd): void;
}>();

const { t } = useLocalization();
const navigation = useMobileNavigation();
const session = useVncSession(props.target);
const { isConnected, isConnecting, mode, streamEnd, typeText, pressKey, remoteClipboardText } = session;

const stage = ref<HTMLElement | null>(null);
const screen = ref<HTMLElement | null>(null);
const gestureLayer = ref<HTMLElement | null>(null);
const keyboardInput = ref<HTMLTextAreaElement | null>(null);
const { offer, openViewOnly, switchMode } = useDesktopConnection(session, screen, { firstMode: props.firstMode });

watch(streamEnd, (end) => { if (end) emit('stream-ended', end); });

const fullScreen = computed(() => navigation.desktopFullScreen.value);
const leaveFullScreen = () => { void navigation.back(); };
// A keyboard put away leaves the field its focus, and a touch would then bring it back: noVNC takes the focus again
// (CR-003). The field keeps it until such a touch, because a keyboard switched to floating gives the window its height
// back too and is still typed on.
const keyboard = useKeyboardHeight(keyboardInput, () => session.setScreenTakesFocus(true));
const zoom = usePictureZoom(gestureLayer, {
  // View only, full screen: one tap anywhere shows the controls again.
  onSingleTap: () => { if (fullScreen.value) leaveFullScreen(); },
  picture: () => screen.value?.querySelector('canvas') ?? null,
  area: { stage, keyboardHeight: () => keyboard.height.value, lastTouched: () => gestures.lastTouched() },
});
const { scale, box: pictureBox, reset: resetZoom } = zoom;
// Control: one finger is the computer's, two are the picture's.
const gestures = useControlTouchGestures(stage, {
  active: () => mode.value === 'control',
  picture: screen,
  zoom: () => zoom,
  input: session,
});
// iPhone: the keyboard lies over the page; the viewer takes the part still seen.
const coveredStyle = computed(() => (keyboard.seen.value
  ? { height: `${keyboard.seen.value.height}px`, top: `${keyboard.seen.value.top}px`, bottom: 'auto' }
  : undefined));

// The route's full screen decides; the display follows it, also when a page reopens with `full=1`. Entering and
// leaving it return to fit.
const display = useDesktopFullScreenDisplay({ onBrowserExit: () => { if (fullScreen.value) leaveFullScreen(); } });
watch(fullScreen, (on) => { display.apply(on); resetZoom(); }, { immediate: true });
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

// The zoom stays: a field zoomed to in View only is still there in Control.
const toggleMode = () => {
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

// While the field has the focus a touch on the picture leaves it there (see the textarea): noVNC would move it to its
// canvas, which closes the soft keyboard, and the page then moves under the finger (autobyteus-986). A field removed
// with the focus need not report a blur.
watch(keyboardInput, (field) => { if (!field) session.setScreenTakesFocus(true); });

/** Must run inside the tap: Android opens the soft keyboard only from a user gesture. */
const openKeyboard = () => {
  resetKeyboardInput();
  keyboardInput.value?.focus();
  // A field that kept the focus while its keyboard was put away reports no focus event now.
  session.setScreenTakesFocus(false);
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
