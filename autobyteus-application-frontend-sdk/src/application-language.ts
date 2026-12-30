import {
  doesApplicationHostOriginMatch,
  isApplicationLanguageEnvelope,
  type ApplicationIframeLaunchHints,
} from "@autobyteus/application-sdk-contracts";

/** The language the application can use to choose its own texts. */
export type ApplicationLanguage = {
  /** AutoByteus's current language tag, or the browser's tag if the host has not sent one. */
  current: () => string;
  /** Listen for language switches in AutoByteus. Call the returned function to stop listening. */
  onChange: (listener: (language: string) => void) => () => void;
};

/** The startup handle owns the lifetime of the source. */
export type ApplicationLanguageSource = ApplicationLanguage & { dispose: () => void };

type LanguageMessageListener = (event: { data: unknown; origin: string; source: unknown }) => void;

type ApplicationLanguageWindow = {
  navigator: { language: string };
  parent: unknown;
  addEventListener: (type: "message", listener: LanguageMessageListener) => void;
  removeEventListener: (type: "message", listener: LanguageMessageListener) => void;
};

/** A standalone page: the browser's language when the page opened. */
export const createStandaloneLanguage = (
  languageWindow: Pick<ApplicationLanguageWindow, "navigator">,
): ApplicationLanguageSource => {
  const language = languageWindow.navigator.language;
  return { current: () => language, onChange: () => () => undefined, dispose: () => undefined };
};

/**
 * Inside AutoByteus. It listens from before the page says it is ready: AutoByteus sends the language right before the
 * bootstrap, so the application's first screen is already in it. Only the parent window's messages for this launch count.
 */
export const createStudioIframeLanguage = (
  languageWindow: ApplicationLanguageWindow,
  launchHints: ApplicationIframeLaunchHints,
): ApplicationLanguageSource => {
  const listeners = new Set<(language: string) => void>();
  let language = languageWindow.navigator.language;

  const onMessage: LanguageMessageListener = (event) => {
    if (event.source !== languageWindow.parent || !doesApplicationHostOriginMatch(launchHints.hostOrigin, event.origin)) return;
    if (!isApplicationLanguageEnvelope(event.data)) return;
    const { applicationId, iframeLaunchId, language: nextLanguage } = event.data.payload;
    if (applicationId !== launchHints.applicationId || iframeLaunchId !== launchHints.iframeLaunchId) return;
    language = nextLanguage;
    for (const listener of [...listeners]) listener(language);
  };
  languageWindow.addEventListener("message", onMessage);

  return {
    current: () => language,
    onChange: (listener) => {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    dispose: () => {
      languageWindow.removeEventListener("message", onMessage);
      listeners.clear();
    },
  };
};

const languages = new WeakMap<object, ApplicationLanguage>();

export const offerLanguage = (client: object, language: ApplicationLanguage): void => {
  languages.set(client, language);
};

/** A client created outside startup has no host language. */
export const languageFor = (client: object, own?: ApplicationLanguage): ApplicationLanguage =>
  own ?? languages.get(client) ?? createStandaloneLanguage(globalThis);
