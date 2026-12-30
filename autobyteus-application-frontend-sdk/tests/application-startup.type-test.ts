import {
  startApplication,
  type ApplicationAgentEvent,
  type ApplicationAgentStreamEvent,
  type ApplicationBootstrappedContext,
  type ApplicationClient,
  type ApplicationLanguage,
} from '../dist/index.js';
import { showComputerScreen, type ComputerScreenEndReason } from '../dist/computer-screen.js';
import { mountAgentChat, type AgentChatTexts } from '../dist/agent-chat/index.js';
import { mountComputerViewer, type ComputerViewerHandle } from '../dist/computer-viewer/index.js';

type Equal<Left, Right> =
  (<Value>() => Value extends Left ? 1 : 2) extends
  (<Value>() => Value extends Right ? 1 : 2) ? true : false;
type Assert<Condition extends true> = Condition;
type ApplicationCapabilityGroup = Exclude<keyof ApplicationClient, 'getApplicationInfo'>;
type ExactApplicationCapabilityGroups = Assert<Equal<
  ApplicationCapabilityGroup,
  'backend' | 'notifications' | 'agentCommunication' | 'computers' | 'requiredExtensions'
>>;
type BackendNotificationAliasAbsent = Assert<Equal<
  Extract<keyof ApplicationClient['backend'], 'subscribeNotifications'>,
  never
>>;
type ExactApplicationAgentStreamEvent = Assert<Equal<
  ApplicationAgentStreamEvent,
  | { type: 'TURN_STARTED' }
  | { type: 'TEXT_DELTA'; delta: string }
  | { type: 'TURN_COMPLETED' }
  | { type: 'TURN_INTERRUPTED' }
  | { type: 'ERROR'; message: string }
  | { type: 'TOOL_STARTED'; invocationId: string; toolName: string; arguments: Record<string, unknown> | null }
  | {
    type: 'TOOL_FINISHED';
    invocationId: string;
    toolName: string;
    outcome: 'SUCCEEDED' | 'FAILED' | 'INTERRUPTED' | 'DENIED';
    error: string | null;
  }
>>;
type ApplicationAgentProducerIsRequired = Assert<Equal<
  Extract<ApplicationAgentEvent['producer'], null>,
  never
>>;

const exactApplicationCapabilityGroups: ExactApplicationCapabilityGroups = true;
const backendNotificationAliasAbsent: BackendNotificationAliasAbsent = true;
const exactApplicationAgentStreamEvent: ExactApplicationAgentStreamEvent = true;
const applicationAgentProducerIsRequired: ApplicationAgentProducerIsRequired = true;
void exactApplicationCapabilityGroups;
void backendNotificationAliasAbsent;
void exactApplicationAgentStreamEvent;
void applicationAgentProducerIsRequired;

const rootElement = document.createElement('div');

startApplication({
  rootElement,
  onBootstrapped: ({ runtimeBootstrap, applicationClient, rootElement, language }) => {
    const pageLanguage: ApplicationLanguage = language;
    const chat = mountAgentChat({ client: applicationClient, language: pageLanguage, agentName: 'Guide', conversation: null });
    const texts: AgentChatTexts = { agentName: '向导', launcherLabel: undefined, suggestions: ['开始'] };
    chat.setTexts(texts);
    chat.setTexts({});
    // @ts-expect-error language belongs to the mount, not the set of changeable texts
    chat.setTexts({ language });
    chat.dispose();
    rootElement.lang = pageLanguage.current();
    const stop = pageLanguage.onChange((tag) => { rootElement.lang = tag; });
    stop();
    // @ts-expect-error only the startup handle disposes the language source
    language.dispose();
    rootElement.dataset.applicationId = runtimeBootstrap.application.applicationId;
    applicationClient.getApplicationInfo();
    applicationClient.backend.query('sample.query');
    applicationClient.notifications.subscribe(() => undefined);
    applicationClient.agentCommunication.connect({
      bindingId: 'binding-1',
      memberAddress: null,
    });
    // @ts-expect-error the current notification capability exposes only subscribe
    applicationClient.notifications.subscribeNotifications(() => undefined);
  },
});

const context = null as unknown as ApplicationBootstrappedContext;
context.rootElement.querySelector('#mounted');
// autobyteus-749: an app opens a link from its own code through the context.
context.openExternalLink('https://example.com/docs');

// autobyteus-752: the page lists its computers and shows one's screen through the `computer-screen` entry.
const pageClient = null as unknown as ApplicationClient;
void pageClient.computers.list().then(([computer]) => {
  if (computer?.state !== 'ready') return;
  const screen = showComputerScreen(pageClient, rootElement, computer.computerId, { mode: 'view' });
  screen.setMode('control');
  const stop = screen.onEnded((reason: ComputerScreenEndReason) => void reason);
  stop();
  screen.close();
  // @ts-expect-error the screen's modes are view and control
  screen.setMode('watch');
  // autobyteus-995: what the SDK's own viewer needs of a screen stays off the published one.
  // @ts-expect-error internal to the SDK
  screen.onPicture(() => {});
  // @ts-expect-error internal to the SDK
  screen.focus();
  // @ts-expect-error internal to the SDK
  screen.openHostViewer();
  // @ts-expect-error `showComputerScreen` takes no colour around the picture
  showComputerScreen(pageClient, rootElement, computer.computerId, { mode: 'view', background: 'transparent' });

  // autobyteus-995: the ready-made viewer of one computer, through the `computer-viewer` entry.
  const viewer: ComputerViewerHandle = mountComputerViewer({
    client: pageClient, element: rootElement, computerId: computer.computerId, language: context.language,
  });
  viewer.giveBack();
  viewer.dispose();
  // @ts-expect-error the viewer has no start mode: it opens in View only
  mountComputerViewer({ client: pageClient, element: rootElement, computerId: computer.computerId, mode: 'control' });
});
