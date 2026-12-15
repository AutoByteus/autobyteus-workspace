type Translate = (key: string, params?: Record<string, string | number>) => string;

export function mergeTranscriptWithDraft(currentDraft: string, transcript: string): string {
  const trimmedTranscript = transcript.trim();
  if (!trimmedTranscript) return currentDraft;
  if (!currentDraft.trim()) return trimmedTranscript;
  const separator = /\s$/.test(currentDraft) ? '' : ' ';
  return `${currentDraft}${separator}${trimmedTranscript}`;
}

export function selectVoiceAudioInputDevices(devices: MediaDeviceInfo[], t: Translate) {
  const audioInputs = devices.filter((device) => device.kind === 'audioinput');
  const dedicatedInputs = audioInputs.filter(
    (device) => device.deviceId !== 'default' && device.deviceId !== 'communications',
  );
  const visibleInputs = dedicatedInputs.length > 0 ? dedicatedInputs : audioInputs;
  return visibleInputs.map((device, index) => ({
    deviceId: device.deviceId,
    label: device.label.trim() || t('settings.voiceInput.store.audioInputFallback', { index: index + 1 }),
  }));
}

export function toVoicePermissionState(state: PermissionState | null) {
  return state === 'granted' || state === 'prompt' || state === 'denied'
    ? state
    : 'unknown';
}
