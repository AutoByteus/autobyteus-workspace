import { useVoiceInputStore } from '~/stores/voiceInputStore';

/**
 * At window start, every window reads whether it can dictate from its dictation node (design AR-001; autobyteus-848 N-1:
 * the embedded node on the desktop, the open node on the phone), after the
 * node registry is known (20.windowNodeBootstrap). In the background: a window never waits for it.
 */
export default defineNuxtPlugin(() => {
  if (!process.client) return;
  void useVoiceInputStore().initialize();
});
