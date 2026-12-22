import {
  createApplicationVoiceInputRequestEnvelope,
  doesApplicationHostOriginMatch,
  isApplicationVoiceInputUpdateEnvelope,
  type ApplicationIframeLaunchHints,
  type ApplicationVoiceInputRequest,
  type ApplicationVoiceInputUpdate,
} from "@autobyteus/application-sdk-contracts";

/**
 * The page's line to AutoByteus for dictation (autobyteus-39, app chat voice). The page never records: it asks AutoByteus,
 * which answers with availability, the state of the page's dictation and the words.
 */
export type ApplicationVoiceInput = {
  request: (request: ApplicationVoiceInputRequest) => void;
  /** Every update AutoByteus sends this page; returns how to stop. */
  subscribe: (listener: (update: ApplicationVoiceInputUpdate) => void) => () => void;
  dispose: () => void;
};

type VoiceMessageListener = (event: { data: unknown; origin: string; source: unknown }) => void;

export type ApplicationVoiceWindow = {
  parent: unknown;
  addEventListener: (type: "message", listener: VoiceMessageListener) => void;
  removeEventListener: (type: "message", listener: VoiceMessageListener) => void;
};

/** The packaged desktop app's host origin; a `file:` parent is reached with "*", as the ready event is. */
const PACKAGED_HOST_ORIGIN = "file://";

/** Inside AutoByteus (studio-iframe mode, after bootstrap). Only the parent window's updates for this launch count. */
export const createStudioIframeVoiceInput = (
  voiceWindow: ApplicationVoiceWindow,
  launchHints: ApplicationIframeLaunchHints,
): ApplicationVoiceInput => {
  const targetOrigin = launchHints.hostOrigin === PACKAGED_HOST_ORIGIN ? "*" : launchHints.hostOrigin;
  const listeners = new Set<(update: ApplicationVoiceInputUpdate) => void>();

  const onMessage: VoiceMessageListener = (event) => {
    if (event.source !== voiceWindow.parent || !doesApplicationHostOriginMatch(launchHints.hostOrigin, event.origin)) return;
    if (!isApplicationVoiceInputUpdateEnvelope(event.data)) return;
    const { applicationId, iframeLaunchId, update } = event.data.payload;
    if (applicationId !== launchHints.applicationId || iframeLaunchId !== launchHints.iframeLaunchId) return;
    for (const listener of [...listeners]) listener(update);
  };
  voiceWindow.addEventListener("message", onMessage);

  return {
    request: (request) => {
      const parentWindow = voiceWindow.parent as { postMessage?: (message: unknown, targetOrigin: string) => void };
      parentWindow.postMessage?.(createApplicationVoiceInputRequestEnvelope({
        applicationId: launchHints.applicationId,
        iframeLaunchId: launchHints.iframeLaunchId,
        request,
      }), targetOrigin);
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    dispose: () => {
      voiceWindow.removeEventListener("message", onMessage);
      listeners.clear();
    },
  };
};

/**
 * Each client's voice service, for the `agent-chat` entry only (the client's public shape does not change): kept here,
 * beside the client, so the panel finds it from the client the app passes on.
 */
const voiceInputs = new WeakMap<object, ApplicationVoiceInput>();

export const offerVoiceInput = (client: object, voiceInput: ApplicationVoiceInput): void => {
  voiceInputs.set(client, voiceInput);
};

/** A client's voice service; `null` when its host offers none (a standalone page, or a client not from startup). */
export const voiceInputOf = (client: object): ApplicationVoiceInput | null => voiceInputs.get(client) ?? null;
