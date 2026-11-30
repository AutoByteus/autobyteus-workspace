import { localizationRuntime } from '~/localization/runtime/localizationRuntime';
import { useNodeStore } from '~/stores/nodeStore';
import { GetExtensions } from '~/graphql/queries/extensionsQueries';
import { directNodeApolloClient } from '~/services/nodeCollaboration/directNodeApolloClient';
import { callExtensionAction, ExtensionActionError } from '~/services/extensions/extensionActionClient';
import { EMBEDDED_ENTRY_ID } from '~/types/node';
import { isMobileRemoteAccessRuntime } from '~/utils/remoteAccess/mobileRuntime';
import type { ExtensionList } from '~/types/extensions';
import type { VoiceInputPermissionState } from '~/types/voiceInput';
import { selectVoiceAudioInputDevices, toVoicePermissionState } from '~/utils/voiceInputCapture';
import type { useVoiceInputStore } from '~/stores/voiceInputStore';

/**
 * This computer's Voice Input, as the voice store composes it (autobyteus-654 C): whether the embedded node has it on and
 * ready, which microphone this computer uses, and the transcription of a recording. Plain functions on the one public
 * store; they call its other actions through it.
 */
type VoiceInputStore = ReturnType<typeof useVoiceInputStore>;
export type VoiceTranscription = { text: string; noSpeech: boolean; detectedLanguage: string | null };

/** This computer's microphone choice: every window of the packaged app shares the renderer's origin, so its storage. */
export const VOICE_INPUT_MICROPHONE_STORAGE_KEY = 'autobyteus.voiceInput.microphone';

const t = (key: string, params?: Record<string, string | number>): string => localizationRuntime.translate(key, params);

export const readMicrophoneChoice = (): string | null =>
  (typeof window === 'undefined' ? null : window.localStorage.getItem(VOICE_INPUT_MICROPHONE_STORAGE_KEY));

export const initializeLocalVoiceInput = async (store: VoiceInputStore): Promise<void> => {
  if (store.initialized) {
    return;
  }

  store.initialized = true;
  if (!store.focusListenerRegistered && typeof window !== 'undefined') {
    // A change made in another window (or on the node) shows when this window is used again.
    window.addEventListener('focus', () => { void store.refreshAvailability(); });
    store.focusListenerRegistered = true;
  }
  await Promise.all([store.refreshAvailability(), store.refreshAudioInputDevices()]);
  store.registerMediaDeviceListener();
};

/**
 * Reads this computer's Voice Input from the embedded node, in every window (design AR-001): at window start, when
 * a voice surface mounts, on focus, after this window changes it, and when a dictation finds it off or gone. Its
 * cached catalog is enough (no catalog fetch).
 */
export const refreshAvailability = async (store: VoiceInputStore): Promise<void> => {
  const generation = ++store.availabilityGeneration;
  // The phone has no computer of its own to dictate with (voice on the phone is a later stage).
  const embedded = isMobileRemoteAccessRuntime() ? null : useNodeStore().getEntryById(EMBEDDED_ENTRY_ID);
  const item = !embedded?.baseUrl ? null : await directNodeApolloClient(embedded.baseUrl)
    .query<{ extensions: ExtensionList }>({ query: GetExtensions, variables: { refreshCatalog: false } })
    .then((result) => result.data?.extensions?.extensions.find((extension) => extension.id === 'voice-input') ?? null, () => null);
  if (generation === store.availabilityGeneration) store.voiceInput = item;
};

export const setMicrophone = (store: VoiceInputStore, deviceId: string | null): void => {
  store.microphoneDeviceId = deviceId;
  if (deviceId) window.localStorage.setItem(VOICE_INPUT_MICROPHONE_STORAGE_KEY, deviceId);
  else window.localStorage.removeItem(VOICE_INPUT_MICROPHONE_STORAGE_KEY);
};

export const transcribe = async (store: VoiceInputStore, audioData: ArrayBuffer): Promise<VoiceTranscription> => {
  const embedded = useNodeStore().getEntryById(EMBEDDED_ENTRY_ID);
  if (!embedded?.baseUrl) throw new Error(t('settings.voiceInput.store.notEnabledYet'));
  try {
    return await callExtensionAction(embedded.baseUrl, 'voice-input', 'transcribe', { wav: audioData }) as VoiceTranscription;
  } catch (error) {
    if (error instanceof ExtensionActionError && (error.code === 'EXTENSION_OFF' || error.code === 'EXTENSION_NOT_INSTALLED')) {
      store.voiceInput = null;
      void store.refreshAvailability();
    }
    throw error;
  }
};

export const queryMicrophonePermission = async (): Promise<VoiceInputPermissionState> => {
  if (typeof navigator === 'undefined' || !('permissions' in navigator) || !navigator.permissions?.query) {
    return 'unknown';
  }

  try {
    const status = await navigator.permissions.query({ name: 'microphone' as PermissionName });
    return toVoicePermissionState(status.state);
  } catch {
    return 'unknown';
  }
};

export const registerMediaDeviceListener = (store: VoiceInputStore): void => {
  if (store.mediaDeviceListenerRegistered || typeof navigator === 'undefined' || !navigator.mediaDevices?.addEventListener) {
    return;
  }

  navigator.mediaDevices.addEventListener('devicechange', () => {
    void store.refreshAudioInputDevices();
  });
  store.mediaDeviceListenerRegistered = true;
};

export const refreshAudioInputDevices = async (store: VoiceInputStore): Promise<void> => {
  if (typeof navigator === 'undefined' || !navigator.mediaDevices?.enumerateDevices) {
    store.audioInputDevices = [];
    store.microphonePermissionState = 'unsupported';
    return;
  }

  store.microphonePermissionState = await store.queryMicrophonePermission();

  try {
    const devices = await navigator.mediaDevices.enumerateDevices();
    store.audioInputDevices = selectVoiceAudioInputDevices(devices, t);
  } catch {
    store.audioInputDevices = [];
  }
};
