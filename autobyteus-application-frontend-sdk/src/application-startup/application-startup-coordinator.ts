import type { ApplicationBackendCalls } from "@autobyteus/application-sdk-contracts";
import { createApplicationClient } from "../application-client.js";
import { createApplicationBackendMountTransport } from "../create-application-backend-mount-transport.js";
import type {
  ApplicationBootstrapProvider,
  ApplicationStartupWindow,
} from "./application-bootstrap-provider.js";
import { resolveApplicationStartupWindow } from "./application-bootstrap-provider.js";
import { offerLanguage, type ApplicationLanguageSource } from "../application-language.js";
import type { ApplicationExternalLinks } from "../application-external-links.js";
import { offerVoiceInput, type ApplicationVoiceInput } from "../application-voice-input.js";
import { offerHostComputerViewer, type HostComputerViewer } from "../host-computer-viewer.js";
import type {
  ApplicationStartupHandle,
  ApplicationStartupState,
  StartApplicationOptions,
} from "./application-startup-types.js";
import { renderDefaultApplicationStartupScreen } from "./default-application-startup-screen.js";
import { resolveApplicationBootstrapProvider } from "./resolve-application-bootstrap-provider.js";

type ApplicationStartupCoordinatorDependencies = {
  startupWindow?: ApplicationStartupWindow;
  provider?: ApplicationBootstrapProvider;
  render?: typeof renderDefaultApplicationStartupScreen;
};

const toErrorMessage = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

export const startApplicationWithDependencies = <D extends ApplicationBackendCalls = ApplicationBackendCalls>(
  options: StartApplicationOptions<D>,
  dependencies: ApplicationStartupCoordinatorDependencies = {},
): ApplicationStartupHandle => {
  if (!options.rootElement) {
    throw new Error("An application root element is required.");
  }

  const rootElement = options.rootElement;
  const abortController = new AbortController();
  const render = dependencies.render ?? renderDefaultApplicationStartupScreen;
  let state: ApplicationStartupState = "resolving_provider";
  let disposed = false;
  let language: ApplicationLanguageSource | null = null;
  let externalLinks: ApplicationExternalLinks | null = null;
  let voiceInput: ApplicationVoiceInput | null = null;
  let hostComputerViewer: HostComputerViewer | null = null;

  const setState = (
    nextState: ApplicationStartupState,
    errorMessage?: string,
  ): void => {
    if (disposed) {
      return;
    }
    state = nextState;
    render({
      rootElement, state, errorMessage,
      language: language?.current() ?? dependencies.startupWindow?.navigator.language ?? navigator.language,
    });
  };

  const run = async (): Promise<void> => {
    try {
      const provider = dependencies.provider
        ?? resolveApplicationBootstrapProvider(
          dependencies.startupWindow ?? resolveApplicationStartupWindow(),
        );
      language = provider.createLanguage();
      setState("acquiring_bootstrap");
      const runtimeBootstrap = await provider.acquire(abortController.signal);
      if (disposed) {
        return;
      }
      setState("starting_application");
      externalLinks = provider.createExternalLinks();
      voiceInput = provider.createVoiceInput();
      hostComputerViewer = provider.createHostComputerViewer();

      const applicationClient = createApplicationClient<D>({
        applicationId: runtimeBootstrap.application.applicationId,
        transport: createApplicationBackendMountTransport({
          backendBaseUrl: runtimeBootstrap.transport.backendBaseUrl,
          backendNotificationsUrl: runtimeBootstrap.transport.backendNotificationsUrl,
          backendWebSocketBaseUrl: runtimeBootstrap.transport.backendWebSocketBaseUrl,
          agentCommunicationWebSocketBaseUrl:
            runtimeBootstrap.transport.agentCommunicationWebSocketBaseUrl,
        }),
      });
      offerLanguage(applicationClient, language);
      if (voiceInput) offerVoiceInput(applicationClient, voiceInput);
      if (hostComputerViewer) offerHostComputerViewer(applicationClient, hostComputerViewer);
      await Promise.resolve(options.onBootstrapped({
        runtimeBootstrap,
        applicationClient,
        rootElement,
        openExternalLink: externalLinks.openExternalLink,
        language: { current: language.current, onChange: language.onChange },
      }));
      if (!disposed) {
        state = "handoff_complete";
      }
    } catch (error) {
      if (!disposed) {
        setState("startup_failed", toErrorMessage(error));
        language?.dispose();
        language = null;
      }
    }
  };

  setState(state);
  void run();

  return {
    dispose: () => {
      if (disposed) {
        return;
      }
      disposed = true;
      state = "disposed";
      abortController.abort();
      language?.dispose();
      externalLinks?.dispose();
      voiceInput?.dispose();
      hostComputerViewer?.dispose();
    },
    getState: () => state,
  };
};

/**
 * Starts the page. `startApplication<typeof backend>(…)`, with the backend imported by `import type`, types the
 * context's `applicationClient.backend.query`/`command` from the backend's handlers; nothing changes at run time.
 */
export const startApplication = <D extends ApplicationBackendCalls = ApplicationBackendCalls>(
  options: StartApplicationOptions<D>,
): ApplicationStartupHandle => startApplicationWithDependencies(options);
