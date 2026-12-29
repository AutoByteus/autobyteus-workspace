// Typed backend calls (autobyteus-810, AC-002): a page typed from its backend definition's type.
import {
  createApplicationClient,
  startApplication,
  type ApplicationBootstrappedContext,
  type ApplicationClient,
  type JsonSerialized,
} from '../dist/index.js';
import { showComputerScreen } from '../dist/computer-screen.js';
import { mountComputerViewer } from '../dist/computer-viewer/index.js';
import { mountAgentChat } from '../dist/agent-chat/index.js';

type Equal<Left, Right> =
  (<Value>() => Value extends Left ? 1 : 2) extends
  (<Value>() => Value extends Right ? 1 : 2) ? true : false;
type Assert<Condition extends true> = Condition;

// What `typeof backend` is for a `defineApplication({...})` (the frontend SDK reads it structurally).
type Lead = { id: string; createdAt: Date; note?: string; score: number | undefined; format: () => string };
declare const backend: {
  definitionContractVersion: '7';
  queries: {
    listLeads: (input: { limit: number }, context: unknown) => Promise<Lead[]>;
    status: (input: unknown, context: unknown) => { ok: boolean };
    latest: (input: { since?: string } | undefined, context: unknown) => Promise<Lead | null>;
  };
  commands: {
    saveLead: (input: { name: string }, context: unknown) => Promise<{ id: string }>;
  };
};

startApplication<typeof backend>({
  rootElement: document.createElement('div'),
  onBootstrapped: async ({ applicationClient }) => {
    const leads = await applicationClient.backend.query('listLeads', { limit: 5 });
    // A Date arrives as a string; functions and undefined members are dropped.
    type LeadsArrive = Assert<Equal<typeof leads, { id: string; createdAt: string; note?: string; score?: number }[]>>;
    const leadsArrive: LeadsArrive = true;
    void leadsArrive;
    const created: string = leads[0]!.createdAt;
    void created;

    // @ts-expect-error a query the backend does not have
    void applicationClient.backend.query('listLead', { limit: 5 });
    // @ts-expect-error a field the input does not have
    void applicationClient.backend.query('listLeads', { limits: 5 });
    // @ts-expect-error the input is required
    void applicationClient.backend.query('listLeads');
    // @ts-expect-error the wrong field type
    void applicationClient.backend.query('listLeads', { limit: '5' });

    // A handler that does not declare its input takes any; one that accepts undefined may be called without.
    const status = await applicationClient.backend.query('status');
    const statusOk: boolean = status.ok;
    void statusOk;
    const latest = await applicationClient.backend.query('latest');
    void latest?.createdAt.toUpperCase();

    const saved = await applicationClient.backend.command('saveLead', { name: 'Ada' });
    const savedId: string = saved.id;
    void savedId;
    // @ts-expect-error commands and queries are separate
    void applicationClient.backend.command('listLeads', { limit: 5 });
  },
});

// The untyped default is today's: any name, any input, an unknown result.
startApplication({
  rootElement: null,
  onBootstrapped: async ({ applicationClient }) => {
    const result = await applicationClient.backend.query('anything', { any: 'input' });
    type Untyped = Assert<Equal<typeof result, unknown>>;
    const untyped: Untyped = true;
    void untyped;
    void applicationClient.backend.command('other');
  },
});
type DefaultContext = Assert<Equal<ApplicationBootstrappedContext['applicationClient'], ApplicationClient>>;
const defaultContext: DefaultContext = true;
void defaultContext;

// A typed client is accepted where the SDK takes a client: the computer screen and the computer viewer.
declare const typedClient: ApplicationClient<typeof backend>;
const screen = showComputerScreen(typedClient, document.createElement('div'), 'computer-1', { mode: 'view' });
screen.close();
mountComputerViewer({ client: typedClient, element: document.createElement('div'), computerId: 'computer-1' }).dispose();
// …and anywhere an untyped `ApplicationClient` is taken (an app's own helpers, the agent chat).
const asUntyped: ApplicationClient = typedClient;
void asUntyped;
// The agent chat (autobyteus-789) takes the typed client as it is, and its conversation calls keep their types.
const chat = mountAgentChat({ client: typedClient, agentName: 'Lead Finder', conversation: null });
chat.dispose();
const address = { bindingId: 'binding-1', memberAddress: null };
void typedClient.agentCommunication.readConversation(address, { before: null }).then((page) => page.entries.length);
void typedClient.agentCommunication.reopen(address).then((binding) => binding.status);
void typedClient.agentCommunication.interrupt(address);
// And `createApplicationClient` gives the same typed view.
declare const transport: Parameters<typeof createApplicationClient>[0]['transport'];
const created = createApplicationClient<typeof backend>({ applicationId: 'app', transport });
void created.backend.query('listLeads', { limit: 1 });

// JsonSerialized on its own.
type JsonCases = Assert<Equal<JsonSerialized<{ when: Date; list: (string | undefined)[]; skip: undefined }>,
  { when: string; list: (string | null)[] }>>;
const jsonCases: JsonCases = true;
void jsonCases;
