import type { ApplicationComputerViewerRequest, ApplicationComputerViewerUpdate } from "./application-computers.js";

export const APPLICATION_IFRAME_CHANNEL = "autobyteus.application.host" as const;
export const APPLICATION_IFRAME_CONTRACT_VERSION = "4" as const;
export const APPLICATION_IFRAME_READY_EVENT = "autobyteus.application.ui.ready" as const;
export const APPLICATION_IFRAME_BOOTSTRAP_EVENT = "autobyteus.application.host.bootstrap" as const;
/**
 * The page asks AutoByteus to open an outside link (autobyteus-749, event L). Additive within contract "4": a host
 * without it ignores the event. The host never answers it.
 */
export const APPLICATION_IFRAME_OPEN_LINK_EVENT = "autobyteus.application.ui.open-link" as const;
/**
 * The page asks AutoByteus to dictate (autobyteus-39, app chat voice), and AutoByteus answers with the state and the
 * words: the page never gets the microphone or the audio. Additive within contract "4": a side without them ignores them.
 */
export const APPLICATION_IFRAME_VOICE_INPUT_REQUEST_EVENT = "autobyteus.application.ui.voice-input" as const;
export const APPLICATION_IFRAME_VOICE_INPUT_UPDATE_EVENT = "autobyteus.application.host.voice-input" as const;
/**
 * The page asks a host that has its own viewer of a computer's screen to show one there (autobyteus-986): the phone's
 * desktop viewer, with zoom and a keyboard. Additive within contract "4": a side without them ignores them, and a page
 * whose host never says `available` shows the screen itself.
 */
export const APPLICATION_IFRAME_COMPUTER_VIEWER_REQUEST_EVENT = "autobyteus.application.ui.computer-viewer" as const;
export const APPLICATION_IFRAME_COMPUTER_VIEWER_UPDATE_EVENT = "autobyteus.application.host.computer-viewer" as const;
/**
 * AutoByteus tells the page the user's language (autobyteus-1003): once right before the bootstrap, and at each change.
 * Its own event, because a built page refuses a bootstrap with a key it does not know. Additive within contract "4".
 */
export const APPLICATION_IFRAME_LANGUAGE_EVENT = "autobyteus.application.host.language" as const;
export const APPLICATION_IFRAME_QUERY_CONTRACT_VERSION = "autobyteusContractVersion" as const;
export const APPLICATION_IFRAME_QUERY_APPLICATION_ID = "autobyteusApplicationId" as const;
export const APPLICATION_IFRAME_QUERY_IFRAME_LAUNCH_ID = "autobyteusIframeLaunchId" as const;
export const APPLICATION_IFRAME_QUERY_HOST_ORIGIN = "autobyteusHostOrigin" as const;

const PACKAGED_HOST_ORIGIN = "file://" as const;

type UnknownRecord = Record<string, unknown>;

export type ApplicationHostTransport = {
  backendBaseUrl: string | null;
  backendNotificationsUrl: string | null;
  backendWebSocketBaseUrl: string | null;
  agentCommunicationWebSocketBaseUrl: string | null;
};

export type ApplicationIframeLaunchHints = {
  contractVersion: typeof APPLICATION_IFRAME_CONTRACT_VERSION;
  applicationId: string;
  iframeLaunchId: string;
  hostOrigin: string;
};

export type ApplicationIframeEnvelope<
  TPayload extends UnknownRecord = UnknownRecord,
> = {
  channel: typeof APPLICATION_IFRAME_CHANNEL;
  contractVersion: typeof APPLICATION_IFRAME_CONTRACT_VERSION;
  eventName: string;
  payload: TPayload;
};

export type ApplicationUiReadyPayload = {
  applicationId: string;
  iframeLaunchId: string;
};

export type ApplicationIframeReadySignal = ApplicationUiReadyPayload & {
  iframeOrigin: string;
};

export type ApplicationUiReadyEnvelope =
  ApplicationIframeEnvelope<ApplicationUiReadyPayload> & {
    eventName: typeof APPLICATION_IFRAME_READY_EVENT;
  };

export type ApplicationOpenLinkPayload = {
  applicationId: string;
  iframeLaunchId: string;
  /** The absolute URL to open; AutoByteus decides whether it opens. */
  url: string;
};

export type ApplicationOpenLinkEnvelope =
  ApplicationIframeEnvelope<ApplicationOpenLinkPayload> & {
    eventName: typeof APPLICATION_IFRAME_OPEN_LINK_EVENT;
  };

/**
 * What a page asks. `watch`: tell me whether dictation is available, now and on changes. A dictation is named by the
 * page's `dictationId` from `start` to its end.
 */
export type ApplicationVoiceInputRequest =
  | { kind: "watch" }
  | { kind: "start"; dictationId: string }
  | { kind: "stop"; dictationId: string }
  | { kind: "cancel"; dictationId: string };

export type ApplicationVoiceInputPhase = "starting" | "recording" | "transcribing";

/**
 * What AutoByteus tells a page. `status`: whether this window can dictate now, and whether any dictation in it runs or is
 * finishing. A `start` is followed by any number of `phase` updates and exactly one `ended`, unless the page cancels and
 * forgets the ID. `ended.text` is the words, or `null` (refused, cancelled, failed or no speech): AutoByteus has already
 * shown the user why, and the page does not learn it.
 */
export type ApplicationVoiceInputUpdate =
  | { kind: "status"; available: boolean; busy: boolean }
  | { kind: "phase"; dictationId: string; phase: ApplicationVoiceInputPhase }
  | { kind: "ended"; dictationId: string; text: string | null };

export type ApplicationVoiceInputRequestPayload = {
  applicationId: string;
  iframeLaunchId: string;
  request: ApplicationVoiceInputRequest;
};

export type ApplicationVoiceInputRequestEnvelope =
  ApplicationIframeEnvelope<ApplicationVoiceInputRequestPayload> & {
    eventName: typeof APPLICATION_IFRAME_VOICE_INPUT_REQUEST_EVENT;
  };

export type ApplicationVoiceInputUpdatePayload = {
  applicationId: string;
  iframeLaunchId: string;
  update: ApplicationVoiceInputUpdate;
};

export type ApplicationVoiceInputUpdateEnvelope =
  ApplicationIframeEnvelope<ApplicationVoiceInputUpdatePayload> & {
    eventName: typeof APPLICATION_IFRAME_VOICE_INPUT_UPDATE_EVENT;
  };

export type ApplicationComputerViewerRequestPayload = {
  applicationId: string;
  iframeLaunchId: string;
  request: ApplicationComputerViewerRequest;
};

export type ApplicationComputerViewerRequestEnvelope =
  ApplicationIframeEnvelope<ApplicationComputerViewerRequestPayload> & {
    eventName: typeof APPLICATION_IFRAME_COMPUTER_VIEWER_REQUEST_EVENT;
  };

export type ApplicationComputerViewerUpdatePayload = {
  applicationId: string;
  iframeLaunchId: string;
  update: ApplicationComputerViewerUpdate;
};

export type ApplicationComputerViewerUpdateEnvelope =
  ApplicationIframeEnvelope<ApplicationComputerViewerUpdatePayload> & {
    eventName: typeof APPLICATION_IFRAME_COMPUTER_VIEWER_UPDATE_EVENT;
  };

export type ApplicationLanguagePayload = {
  applicationId: string;
  iframeLaunchId: string;
  /** The language AutoByteus is shown in, as a language tag: `en` or `zh-CN` today. */
  language: string;
};

export type ApplicationLanguageEnvelope =
  ApplicationIframeEnvelope<ApplicationLanguagePayload> & {
    eventName: typeof APPLICATION_IFRAME_LANGUAGE_EVENT;
  };

export type ApplicationBootstrapPayload = {
  host: {
    origin: string;
  };
  application: {
    applicationId: string;
    localApplicationId: string;
    packageId: string;
    name: string;
  };
  iframeLaunchId: string;
  requestContext: {
    applicationId: string;
  };
  transport: ApplicationHostTransport;
};

export type ApplicationHostBootstrapEnvelope =
  ApplicationIframeEnvelope<ApplicationBootstrapPayload> & {
    eventName: typeof APPLICATION_IFRAME_BOOTSTRAP_EVENT;
  };

const isObjectRecord = (value: unknown): value is UnknownRecord => (
  Boolean(value) && typeof value === "object" && !Array.isArray(value)
);

const isNonEmptyString = (value: unknown): value is string =>
  typeof value === "string" && value.trim().length > 0;

const isNullableString = (value: unknown): value is string | null =>
  value === null || typeof value === "string";

const hasOnlyKeys = (record: UnknownRecord, keys: string[]): boolean => {
  const recordKeys = Object.keys(record);
  return recordKeys.length === keys.length && keys.every((key) => recordKeys.includes(key));
};

export const normalizeApplicationHostOrigin = (
  origin: string | null | undefined,
  protocol?: string | null,
): string => {
  const normalizedOrigin = (origin ?? "").trim();
  const normalizedProtocol = (protocol ?? "").trim().toLowerCase();

  if (
    normalizedProtocol === "file:"
    || normalizedOrigin === PACKAGED_HOST_ORIGIN
    || normalizedOrigin.startsWith(PACKAGED_HOST_ORIGIN)
  ) {
    return PACKAGED_HOST_ORIGIN;
  }

  if (!normalizedOrigin || normalizedOrigin === "null") {
    return "null";
  }

  return normalizedOrigin;
};

export const doesApplicationHostOriginMatch = (
  expectedNormalizedHostOrigin: string,
  actualOrigin: string | null | undefined,
): boolean => {
  const normalizedActualOrigin = (actualOrigin ?? "").trim();
  if (expectedNormalizedHostOrigin === PACKAGED_HOST_ORIGIN) {
    return normalizedActualOrigin === PACKAGED_HOST_ORIGIN || normalizedActualOrigin === "null";
  }

  return normalizedActualOrigin === expectedNormalizedHostOrigin;
};

/**
 * The `targetOrigin` a page posts to its host window with: the sending half of `doesApplicationHostOriginMatch`.
 * `postMessage` cannot name a `file:` origin, so the packaged desktop app's host is reached with "*".
 */
export const resolveApplicationHostTargetOrigin = (hostOrigin: string): string =>
  hostOrigin === PACKAGED_HOST_ORIGIN ? "*" : hostOrigin;

export const isApplicationIframeEnvelope = (
  value: unknown,
): value is ApplicationIframeEnvelope<UnknownRecord> => {
  if (!isObjectRecord(value)) {
    return false;
  }

  return (
    value.channel === APPLICATION_IFRAME_CHANNEL
    && typeof value.contractVersion === "string"
    && typeof value.eventName === "string"
    && isObjectRecord(value.payload)
  );
};

export const isApplicationUiReadyPayload = (
  value: unknown,
): value is ApplicationUiReadyPayload => {
  if (!isObjectRecord(value)) {
    return false;
  }

  return (
    hasOnlyKeys(value, ["applicationId", "iframeLaunchId"])
    && isNonEmptyString(value.applicationId)
    && isNonEmptyString(value.iframeLaunchId)
  );
};

export const isApplicationUiReadyEnvelope = (
  value: unknown,
): value is ApplicationUiReadyEnvelope => (
  isApplicationIframeEnvelope(value)
  && value.contractVersion === APPLICATION_IFRAME_CONTRACT_VERSION
  && value.eventName === APPLICATION_IFRAME_READY_EVENT
  && isApplicationUiReadyPayload(value.payload)
);

export const isApplicationOpenLinkPayload = (
  value: unknown,
): value is ApplicationOpenLinkPayload => {
  if (!isObjectRecord(value)) {
    return false;
  }

  return (
    hasOnlyKeys(value, ["applicationId", "iframeLaunchId", "url"])
    && isNonEmptyString(value.applicationId)
    && isNonEmptyString(value.iframeLaunchId)
    && isNonEmptyString(value.url)
  );
};

export const isApplicationOpenLinkEnvelope = (
  value: unknown,
): value is ApplicationOpenLinkEnvelope => (
  isApplicationIframeEnvelope(value)
  && value.contractVersion === APPLICATION_IFRAME_CONTRACT_VERSION
  && value.eventName === APPLICATION_IFRAME_OPEN_LINK_EVENT
  && isApplicationOpenLinkPayload(value.payload)
);

const isApplicationVoiceInputRequest = (value: unknown): value is ApplicationVoiceInputRequest => {
  if (!isObjectRecord(value)) {
    return false;
  }

  switch (value.kind) {
    case "watch":
      return hasOnlyKeys(value, ["kind"]);
    case "start":
    case "stop":
    case "cancel":
      return hasOnlyKeys(value, ["kind", "dictationId"]) && isNonEmptyString(value.dictationId);
    default:
      return false;
  }
};

const isApplicationVoiceInputUpdate = (value: unknown): value is ApplicationVoiceInputUpdate => {
  if (!isObjectRecord(value)) {
    return false;
  }

  switch (value.kind) {
    case "status":
      return hasOnlyKeys(value, ["kind", "available", "busy"])
        && typeof value.available === "boolean"
        && typeof value.busy === "boolean";
    case "phase":
      return hasOnlyKeys(value, ["kind", "dictationId", "phase"])
        && isNonEmptyString(value.dictationId)
        && (value.phase === "starting" || value.phase === "recording" || value.phase === "transcribing");
    case "ended":
      return hasOnlyKeys(value, ["kind", "dictationId", "text"])
        && isNonEmptyString(value.dictationId)
        && isNullableString(value.text);
    default:
      return false;
  }
};

export const isApplicationVoiceInputRequestEnvelope = (
  value: unknown,
): value is ApplicationVoiceInputRequestEnvelope => (
  isApplicationIframeEnvelope(value)
  && value.contractVersion === APPLICATION_IFRAME_CONTRACT_VERSION
  && value.eventName === APPLICATION_IFRAME_VOICE_INPUT_REQUEST_EVENT
  && hasOnlyKeys(value.payload, ["applicationId", "iframeLaunchId", "request"])
  && isNonEmptyString(value.payload.applicationId)
  && isNonEmptyString(value.payload.iframeLaunchId)
  && isApplicationVoiceInputRequest(value.payload.request)
);

export const isApplicationVoiceInputUpdateEnvelope = (
  value: unknown,
): value is ApplicationVoiceInputUpdateEnvelope => (
  isApplicationIframeEnvelope(value)
  && value.contractVersion === APPLICATION_IFRAME_CONTRACT_VERSION
  && value.eventName === APPLICATION_IFRAME_VOICE_INPUT_UPDATE_EVENT
  && hasOnlyKeys(value.payload, ["applicationId", "iframeLaunchId", "update"])
  && isNonEmptyString(value.payload.applicationId)
  && isNonEmptyString(value.payload.iframeLaunchId)
  && isApplicationVoiceInputUpdate(value.payload.update)
);

const isApplicationComputerViewerRequest = (value: unknown): value is ApplicationComputerViewerRequest => {
  if (!isObjectRecord(value)) {
    return false;
  }

  switch (value.kind) {
    case "watch":
      return hasOnlyKeys(value, ["kind"]);
    case "open":
      return hasOnlyKeys(value, ["kind", "viewId", "computerId", "mode"])
        && isNonEmptyString(value.viewId)
        && isNonEmptyString(value.computerId)
        && (value.mode === "view" || value.mode === "control");
    case "close":
      return hasOnlyKeys(value, ["kind", "viewId"]) && isNonEmptyString(value.viewId);
    default:
      return false;
  }
};

const isApplicationComputerViewerUpdate = (value: unknown): value is ApplicationComputerViewerUpdate => {
  if (!isObjectRecord(value)) {
    return false;
  }

  switch (value.kind) {
    case "available":
      return hasOnlyKeys(value, ["kind"]);
    case "closed":
      return hasOnlyKeys(value, ["kind", "viewId"]) && isNonEmptyString(value.viewId);
    default:
      return false;
  }
};

export const isApplicationComputerViewerRequestEnvelope = (
  value: unknown,
): value is ApplicationComputerViewerRequestEnvelope => (
  isApplicationIframeEnvelope(value)
  && value.contractVersion === APPLICATION_IFRAME_CONTRACT_VERSION
  && value.eventName === APPLICATION_IFRAME_COMPUTER_VIEWER_REQUEST_EVENT
  && hasOnlyKeys(value.payload, ["applicationId", "iframeLaunchId", "request"])
  && isNonEmptyString(value.payload.applicationId)
  && isNonEmptyString(value.payload.iframeLaunchId)
  && isApplicationComputerViewerRequest(value.payload.request)
);

export const isApplicationComputerViewerUpdateEnvelope = (
  value: unknown,
): value is ApplicationComputerViewerUpdateEnvelope => (
  isApplicationIframeEnvelope(value)
  && value.contractVersion === APPLICATION_IFRAME_CONTRACT_VERSION
  && value.eventName === APPLICATION_IFRAME_COMPUTER_VIEWER_UPDATE_EVENT
  && hasOnlyKeys(value.payload, ["applicationId", "iframeLaunchId", "update"])
  && isNonEmptyString(value.payload.applicationId)
  && isNonEmptyString(value.payload.iframeLaunchId)
  && isApplicationComputerViewerUpdate(value.payload.update)
);

export const isApplicationLanguageEnvelope = (
  value: unknown,
): value is ApplicationLanguageEnvelope => (
  isApplicationIframeEnvelope(value)
  && value.contractVersion === APPLICATION_IFRAME_CONTRACT_VERSION
  && value.eventName === APPLICATION_IFRAME_LANGUAGE_EVENT
  && hasOnlyKeys(value.payload, ["applicationId", "iframeLaunchId", "language"])
  && isNonEmptyString(value.payload.applicationId)
  && isNonEmptyString(value.payload.iframeLaunchId)
  && isNonEmptyString(value.payload.language)
);

const isApplicationHostTransport = (
  value: unknown,
): value is ApplicationHostTransport => {
  if (!isObjectRecord(value)) {
    return false;
  }

  return (
    hasOnlyKeys(value, ["backendBaseUrl", "backendNotificationsUrl", "backendWebSocketBaseUrl", "agentCommunicationWebSocketBaseUrl"])
    && isNullableString(value.backendBaseUrl)
    && isNullableString(value.backendNotificationsUrl)
    && isNullableString(value.backendWebSocketBaseUrl)
    && isNullableString(value.agentCommunicationWebSocketBaseUrl)
  );
};

export const isApplicationBootstrapPayload = (
  value: unknown,
): value is ApplicationBootstrapPayload => {
  if (!isObjectRecord(value)) {
    return false;
  }

  const host = value.host;
  const application = value.application;
  const requestContext = value.requestContext;
  const transport = value.transport;

  return (
    hasOnlyKeys(value, ["host", "application", "iframeLaunchId", "requestContext", "transport"])
    && isObjectRecord(host)
    && hasOnlyKeys(host, ["origin"])
    && isNonEmptyString(host.origin)
    && isObjectRecord(application)
    && hasOnlyKeys(application, ["applicationId", "localApplicationId", "packageId", "name"])
    && isNonEmptyString(application.applicationId)
    && isNonEmptyString(application.localApplicationId)
    && isNonEmptyString(application.packageId)
    && isNonEmptyString(application.name)
    && isNonEmptyString(value.iframeLaunchId)
    && isObjectRecord(requestContext)
    && hasOnlyKeys(requestContext, ["applicationId"])
    && isNonEmptyString(requestContext.applicationId)
    && isApplicationHostTransport(transport)
  );
};

export const isApplicationHostBootstrapEnvelope = (
  value: unknown,
): value is ApplicationHostBootstrapEnvelope => (
  isApplicationIframeEnvelope(value)
  && value.contractVersion === APPLICATION_IFRAME_CONTRACT_VERSION
  && value.eventName === APPLICATION_IFRAME_BOOTSTRAP_EVENT
  && isApplicationBootstrapPayload(value.payload)
);

const createIframeEnvelope = <Name extends string, Payload extends UnknownRecord>(
  eventName: Name,
  payload: Payload,
) => ({
  channel: APPLICATION_IFRAME_CHANNEL,
  contractVersion: APPLICATION_IFRAME_CONTRACT_VERSION,
  eventName,
  payload,
} as const);

export const createApplicationUiReadyEnvelope = (
  payload: ApplicationUiReadyPayload,
): ApplicationUiReadyEnvelope => createIframeEnvelope(APPLICATION_IFRAME_READY_EVENT, payload);

export const createApplicationOpenLinkEnvelope = (
  payload: ApplicationOpenLinkPayload,
): ApplicationOpenLinkEnvelope => createIframeEnvelope(APPLICATION_IFRAME_OPEN_LINK_EVENT, payload);

export const createApplicationVoiceInputRequestEnvelope = (
  payload: ApplicationVoiceInputRequestPayload,
): ApplicationVoiceInputRequestEnvelope => createIframeEnvelope(APPLICATION_IFRAME_VOICE_INPUT_REQUEST_EVENT, payload);

export const createApplicationVoiceInputUpdateEnvelope = (
  payload: ApplicationVoiceInputUpdatePayload,
): ApplicationVoiceInputUpdateEnvelope => createIframeEnvelope(APPLICATION_IFRAME_VOICE_INPUT_UPDATE_EVENT, payload);

export const createApplicationComputerViewerRequestEnvelope = (
  payload: ApplicationComputerViewerRequestPayload,
): ApplicationComputerViewerRequestEnvelope => createIframeEnvelope(APPLICATION_IFRAME_COMPUTER_VIEWER_REQUEST_EVENT, payload);

export const createApplicationComputerViewerUpdateEnvelope = (
  payload: ApplicationComputerViewerUpdatePayload,
): ApplicationComputerViewerUpdateEnvelope => createIframeEnvelope(APPLICATION_IFRAME_COMPUTER_VIEWER_UPDATE_EVENT, payload);

export const createApplicationLanguageEnvelope = (
  payload: ApplicationLanguagePayload,
): ApplicationLanguageEnvelope => createIframeEnvelope(APPLICATION_IFRAME_LANGUAGE_EVENT, payload);

export const createApplicationHostBootstrapEnvelope = (
  payload: ApplicationBootstrapPayload,
): ApplicationHostBootstrapEnvelope => createIframeEnvelope(APPLICATION_IFRAME_BOOTSTRAP_EVENT, payload);

export const readApplicationIframeLaunchHints = (
  search: string,
): ApplicationIframeLaunchHints | null => {
  const searchParams = new URLSearchParams(search);
  const contractVersion = searchParams.get(APPLICATION_IFRAME_QUERY_CONTRACT_VERSION)?.trim() ?? "";
  const applicationId = searchParams.get(APPLICATION_IFRAME_QUERY_APPLICATION_ID)?.trim() ?? "";
  const iframeLaunchId = searchParams.get(APPLICATION_IFRAME_QUERY_IFRAME_LAUNCH_ID)?.trim() ?? "";
  const hostOrigin = searchParams.get(APPLICATION_IFRAME_QUERY_HOST_ORIGIN)?.trim() ?? "";

  if (
    contractVersion !== APPLICATION_IFRAME_CONTRACT_VERSION
    || !applicationId
    || !iframeLaunchId
    || !hostOrigin
  ) {
    return null;
  }

  return {
    contractVersion: APPLICATION_IFRAME_CONTRACT_VERSION,
    applicationId,
    iframeLaunchId,
    hostOrigin,
  };
};
