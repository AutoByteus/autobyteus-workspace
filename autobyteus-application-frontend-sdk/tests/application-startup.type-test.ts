import {
  startApplication,
  type ApplicationAgentEvent,
  type ApplicationAgentStreamEvent,
  type ApplicationBootstrappedContext,
  type ApplicationClient,
} from '../dist/index.js';
import { showComputerScreen, type ComputerScreenEndReason } from '../dist/computer-screen.js';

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
  onBootstrapped: ({ runtimeBootstrap, applicationClient, rootElement }) => {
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
});
