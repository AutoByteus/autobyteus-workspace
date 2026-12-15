import type { ExtensionItem } from "./extension-item.js";

/** The Voice Input extension's id: the extension the dictation routes call (autobyteus-848, N-1/N-2). */
export const VOICE_INPUT_EXTENSION_ID = "voice-input";

/**
 * The one rule of "this node can dictate" (autobyteus-848 N-1): Voice Input is installed, turned on and ready. A node
 * without the extension cannot.
 */
export const isVoiceInputAvailable = (items: readonly ExtensionItem[]): boolean => {
  const voiceInput = items.find((item) => item.id === VOICE_INPUT_EXTENSION_ID);
  return voiceInput?.state === "installed" && voiceInput.enabled === true && voiceInput.ready === true;
};
