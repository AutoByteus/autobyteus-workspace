import { reactive } from 'vue';
import { localizationRuntime } from '~/localization/runtime/localizationRuntime';
import { useNodeStore } from '~/stores/nodeStore';
import { EMBEDDED_ENTRY_ID } from '~/types/node';
import type { DictationHome, VoiceInputAudioInputDevice, VoiceInputPermissionState } from '~/types/voiceInput';
import { selectVoiceAudioInputDevices, toVoicePermissionState } from '~/utils/voiceInputCapture';
import { createWebAudioCapture, type ComputerMicrophone } from './webAudioCapture';

/** This computer's microphone choice: every window of the packaged app shares the renderer's origin, so its storage. */
export const VOICE_INPUT_MICROPHONE_STORAGE_KEY = 'autobyteus.voiceInput.microphone';

const t = (key: string, params?: Record<string, string | number>): string => localizationRuntime.translate(key, params);

/** This computer's microphone facts, which the settings panel shows through the voice store's getters. */
export type ComputerMicrophoneState = {
  /** The microphone this computer records from; null = the system default. */
  deviceId: string | null;
  devices: VoiceInputAudioInputDevice[];
  permissionState: VoiceInputPermissionState;
};

export type ComputerDictationHome = DictationHome & {
  readonly entryId: string;
  readonly microphone: Readonly<ComputerMicrophoneState>;
  selectedUnavailable(): boolean;
  setMicrophone(deviceId: string | null): void;
  /** Reads the devices and the permission; the first call also follows device changes. */
  refreshAudioInputDevices(): Promise<void>;
};

const readMicrophoneChoice = (): string | null =>
  (typeof window === 'undefined' ? null : window.localStorage.getItem(VOICE_INPUT_MICROPHONE_STORAGE_KEY));

const queryMicrophonePermission = async (): Promise<VoiceInputPermissionState> => {
  if (typeof navigator === 'undefined' || !('permissions' in navigator) || !navigator.permissions?.query) return 'unknown';
  try {
    return toVoicePermissionState((await navigator.permissions.query({ name: 'microphone' as PermissionName })).state);
  } catch {
    return 'unknown';
  }
};

/**
 * Where a desktop window dictates (autobyteus-848, from `localVoiceInput.ts`): on the embedded node, with this
 * computer's microphone in the page. It owns the microphone choice (the renderer's storage), the devices and the
 * permission, and reads availability again when the window regains focus.
 */
export const createComputerDictationHome = (): ComputerDictationHome => {
  const entryId = EMBEDDED_ENTRY_ID;
  const microphone = reactive<ComputerMicrophoneState>({ deviceId: readMicrophoneChoice(), devices: [], permissionState: 'unknown' });
  let followsDeviceChanges = false;

  const refreshAudioInputDevices = async (): Promise<void> => {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.enumerateDevices) {
      microphone.devices = [];
      microphone.permissionState = 'unsupported';
      return;
    }
    if (!followsDeviceChanges && navigator.mediaDevices.addEventListener) {
      navigator.mediaDevices.addEventListener('devicechange', () => { void refreshAudioInputDevices(); });
      followsDeviceChanges = true;
    }
    microphone.permissionState = await queryMicrophonePermission();
    try {
      microphone.devices = selectVoiceAudioInputDevices(await navigator.mediaDevices.enumerateDevices(), t);
    } catch {
      microphone.devices = [];
    }
  };

  const access: ComputerMicrophone = {
    selectedDeviceId: () => microphone.deviceId,
    refresh: refreshAudioInputDevices,
    permissionState: () => microphone.permissionState,
    deviceCount: () => microphone.devices.length,
    selectedUnavailable: () => Boolean(
      microphone.deviceId && microphone.devices.length > 0 && !microphone.devices.some((device) => device.deviceId === microphone.deviceId),
    ),
    markPermissionDenied: () => { microphone.permissionState = 'denied'; },
  };

  return {
    entryId,
    microphone,
    selectedUnavailable: access.selectedUnavailable,
    nodeBaseUrl: () => useNodeStore().getEntryById(entryId)?.baseUrl || null,
    canRecord: async () => true,
    createCapture: () => createWebAudioCapture(access),
    subscribeRecheck: (listener) => {
      if (typeof window === 'undefined') return () => undefined;
      // A change made in another window (or on the node) shows when this window is used again.
      window.addEventListener('focus', listener);
      return () => window.removeEventListener('focus', listener);
    },
    setMicrophone: (deviceId) => {
      microphone.deviceId = deviceId;
      if (deviceId) window.localStorage.setItem(VOICE_INPUT_MICROPHONE_STORAGE_KEY, deviceId);
      else window.localStorage.removeItem(VOICE_INPUT_MICROPHONE_STORAGE_KEY);
    },
    refreshAudioInputDevices,
  };
};
