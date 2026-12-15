import { subscribePageResume } from '~/services/liveStreamLifecycle/pageResumeSignal';
import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore';
import type { DictationHome } from '~/types/voiceInput';
import { getActiveRemoteAccessCredential } from '~/utils/remoteAccess/authorizedTransport';
import { getShellBridge } from '~/utils/remoteAccess/shellBridge';
import { createShellVoiceCapture } from './shellVoiceCapture';

/**
 * Where the phone dictates (autobyteus-848): on the node this page is open on, and only that one, with the app's
 * microphone. The app says in its `hello` whether it records; a browser has no bridge, so it never dictates. The page
 * reads availability again when it resumes (the phone shell's own resume signal).
 */
export const createPhoneDictationHome = (): DictationHome => {
  let appRecords: boolean | null = null;

  return {
    nodeBaseUrl: () => {
      // Before pairing (and after Unpair) this window can still have a base URL, but no authorized node.
      if (!getActiveRemoteAccessCredential()) return null;
      const base = useWindowNodeContextStore().nodeBaseUrl;
      return base && new URL(base).origin === window.location.origin ? base : null;
    },
    canRecord: async () => {
      if (appRecords !== null) return appRecords;
      const hello = await getShellBridge()?.hello() ?? null;
      // An unanswered hello says nothing; only an answer is kept for this page.
      if (hello) appRecords = hello.recording;
      return hello?.recording === true;
    },
    createCapture: () => createShellVoiceCapture(getShellBridge()),
    subscribeRecheck: (listener) => subscribePageResume(() => listener()),
  };
};
