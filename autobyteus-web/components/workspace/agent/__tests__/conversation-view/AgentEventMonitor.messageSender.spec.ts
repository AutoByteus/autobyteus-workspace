// autobyteus-677 W-1, W-2 (REQ-001, REQ-002, REQ-003): a conversation names who wrote each message. The person's own shows
// their picture and "You"; a message another node's owner wrote into a run of this node shows "Owner of node <name>" with
// the default icon; a delegation's work packet is a "New task" notice row, never "You".
// autobyteus-685 D2: in a run another node runs, only this node can have posted an owner message (`admitsOwner`, RC-35),
// so a message that node marks with a peer owner is this node's person's ("You", the picture) and an unmarked one is that
// node's owner's ("Owner of node <its name>", the icon); stored, live and pending rows alike.
// The run view, its feed, its rows, the user message, its avatar, the notice row, the pending-entry projection and the
// profile store are production implementations; doubled: the remote runs (one run on "studio") and external Apollo.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { reactive } from 'vue';
import AgentEventMonitor from '../../AgentEventMonitor.vue';
import { WORKSPACE_TOOL_REVEAL_KEY } from '~/composables/layout/useWorkspaceToolReveal';
import { resetAvatarObjectUrlsForTests } from '~/composables/useAvatarObjectUrl';
import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore';
import { GetPersonProfile } from '~/graphql/queries/personProfileQueries';
import type { Conversation } from '~/types/conversation';
import { localizationRuntime } from '~/localization/runtime/localizationRuntime';
import { handleAgentInputState } from '~/services/agentStreaming/handlers/agentInputStateHandler';
import { AgentContext } from '~/types/agent/AgentContext';
import { AgentRunState } from '~/types/agent/AgentRunState';

vi.mock('~/utils/remoteAccess/mobileRuntime', () => ({ isMobileRemoteAccessRuntime: () => false }));
vi.mock('~/stores/runTreeStore', () => ({
  useRunTreeStore: () => ({ peerRunOf: (id: string | null | undefined) => (id === 'remote-B' ? { nodeName: 'studio' } : null) }),
}));
vi.mock('~/stores/fileExplorer', () => ({ useFileExplorerStore: () => ({ openFile: vi.fn(), openFilePreview: vi.fn() }) }));
const io = vi.hoisted(() => ({ query: vi.fn() }));
vi.mock('~/utils/apolloClient', () => ({ getApolloClient: () => io }));
vi.mock('~/stores/activeContextStore', () => ({ useActiveContextStore: () => ({ activeWorkspaceTarget: null }) }));
vi.mock('~/stores/workspace', () => ({
  useWorkspaceStore: () => reactive({ activeWorkspace: { workspaceId: 'ws-1' }, resolveWorkspaceMetadataByRootPath: vi.fn() }),
}));

enableAutoUnmount(afterEach);

const NODE = 'http://127.0.0.1:29695';
const PICTURE = '/rest/files/images/me.png';
const PACKET = 'You have a new task from the agent with sender address "/lead" and sender run id "lead_run_1".\n\nDescription:\nDraft the plan.';

const conversationOf = (runId: string): Conversation => ({
  id: runId,
  createdAt: '2026-11-30T00:00:00.000Z',
  updatedAt: '2026-11-30T00:00:04.000Z',
  messages: [
    { type: 'ai', text: '', timestamp: new Date('2026-11-30T00:00:01.000Z'), isComplete: true,
      segments: [{ type: 'system_task_notification', senderId: 'system.task_delegation', content: PACKET, messageId: 'packet-1' }] },
    { type: 'user', text: 'From the owner of node "studio":\n\nstatus?', timestamp: new Date('2026-11-30T00:00:02.000Z'), messageId: 'm-peer', peerOwnerNode: 'studio' },
    { type: 'user', text: 'Please also add dates.', timestamp: new Date('2026-11-30T00:00:03.000Z'), messageId: 'm-own' },
    { type: 'ai', text: 'Done.', timestamp: new Date('2026-11-30T00:00:04.000Z'), segments: [{ type: 'text', content: 'Done.' }], isComplete: true },
  ],
} as Conversation);

/** A run studio runs, as this node sees it: studio marks this node's owner's message with its label for this node. */
const peerConversation = (): Conversation => ({
  id: 'remote-B',
  createdAt: '2026-11-30T00:00:00.000Z',
  updatedAt: '2026-11-30T00:00:04.000Z',
  messages: [
    { type: 'user', text: 'From the owner of node "alpha-as-studio-names-it":\n\nstatus?', timestamp: new Date('2026-11-30T00:00:02.000Z'), messageId: 'm-mine', peerOwnerNode: 'alpha-as-studio-names-it' },
    { type: 'user', text: 'Please also add dates.', timestamp: new Date('2026-11-30T00:00:03.000Z'), messageId: 'm-studio' },
    { type: 'ai', text: 'Done.', timestamp: new Date('2026-11-30T00:00:04.000Z'), segments: [{ type: 'text', content: 'Done.' }], isComplete: true },
  ],
} as Conversation);

const mountRunView = async (runId: string, conversation: Conversation = conversationOf(runId), historyContext: AgentContext | null = null) => {
  const wrapper = mount(AgentEventMonitor, {
    props: { conversation, runId, browseSubject: { kind: 'run', runId }, historyContext },
    global: {
      provide: { [WORKSPACE_TOOL_REVEAL_KEY as symbol]: vi.fn() },
      stubs: { AgentUserInputForm: true, CollaboratorAddFailureNotice: true },
    },
  });
  await flushPromises();
  return wrapper;
};

/** Each "user" row: its speaker (the phone's line), its avatar's state and name. */
const userRows = (wrapper: Awaited<ReturnType<typeof mountRunView>>) => wrapper.findAll('[data-speaker="user"]').map((row) => {
  const avatar = row.get('[data-test="person-avatar"]');
  return { speaker: row.get('.conv-speaker').text(), avatar: avatar.attributes('data-avatar-state'), label: avatar.attributes('aria-label') };
});

describe('who wrote each message (autobyteus-677)', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    resetAvatarObjectUrlsForTests();
    useWindowNodeContextStore().initializeFromWindowContext({ nodeSharesThisComputer: true, windowId: 1, entryId: 'embedded-local' }, NODE);
    io.query.mockReset().mockImplementation(({ query }: { query: unknown }) => Promise.resolve(
      query === GetPersonProfile ? { data: { personProfile: { avatarUrl: PICTURE } } } : { data: {} },
    ));
  });
  afterEach(async () => { resetAvatarObjectUrlsForTests(); await localizationRuntime.setPreference('en'); });

  it('a run of this node: the packet is a "New task" notice; the peer owner is named with the icon; only the person\'s own shows "You" and the picture', async () => {
    const wrapper = await mountRunView('local-A');
    expect(wrapper.findAll('[data-testid="system-task-notification-label"]').map((label) => label.text())).toEqual(['New task']);
    expect(userRows(wrapper)).toEqual([
      { speaker: 'Owner of node studio', avatar: 'fallback', label: 'Owner of node studio' },
      { speaker: 'You', avatar: 'picture', label: 'You' },
    ]);
    expect(wrapper.findAll('[data-speaker="user"]').some((row) => row.text().includes('You have a new task'))).toBe(false);
  });

  it('a run another node runs (685 D2): the message it marks is the person\'s own, "You" with the picture; an unmarked one is that node\'s owner\'s, with the icon', async () => {
    const wrapper = await mountRunView('remote-B', peerConversation());
    expect(userRows(wrapper)).toEqual([
      { speaker: 'You', avatar: 'picture', label: 'You' },
      { speaker: 'Owner of node studio', avatar: 'fallback', label: 'Owner of node studio' },
    ]);
    expect(wrapper.get('[data-speaker="user"] img').attributes('src')).toBe(`${NODE}${PICTURE}`);
    // The mark is the run's node's label for this node: it is never shown as a name here.
    expect(wrapper.text()).not.toContain('Owner of node alpha-as-studio-names-it');
    expect(wrapper.find('[data-peer-owner-node="studio"]').exists()).toBe(true);
  });

  it('a run another node runs (685 D2): a pending entry with `sender_peer_node` is "You"; one without is that node\'s owner\'s', async () => {
    const conversation = { id: 'remote-B', createdAt: '2026-11-30T00:00:00.000Z', updatedAt: '2026-11-30T00:00:00.000Z', messages: [] } as unknown as Conversation;
    const context = new AgentContext({} as never, new AgentRunState('remote-B', conversation));
    const entry = (messageId: string, content: string, senderPeerNode: string | null) => ({ message_id: messageId, dedupe_key: `d-${messageId}`,
      content, state: 'queued', sender_type: 'user', accepted_at: '2026-11-30T08:00:00.000Z', file_attachments: [], sender_peer_node: senderPeerNode });
    handleAgentInputState({ run_instance_id: 'remote-B', revision: 1, recoverableBlock: null,
      entries: [entry('m-mine', 'queued from here', 'alpha-as-studio-names-it'), entry('m-studio', 'queued on studio', null)] } as never, context);
    // The pending tray (autobyteus-688 C-3), shown after the rows.
    expect(context.state.pendingMessages.map((message) => [message.messageId, message.pendingInput?.state, message.peerOwnerNode ?? null]))
      .toEqual([['m-mine', 'queued', 'alpha-as-studio-names-it'], ['m-studio', 'queued', null]]);
    const wrapper = await mountRunView('remote-B', conversation, context);
    expect(userRows(wrapper)).toEqual([
      { speaker: 'You', avatar: 'picture', label: 'You' },
      { speaker: 'Owner of node studio', avatar: 'fallback', label: 'Owner of node studio' },
    ]);
  });

  it('a run another node runs, in Chinese: the run\'s node\'s owner is named with the existing text', async () => {
    await localizationRuntime.setPreference('zh-CN');
    const wrapper = await mountRunView('remote-B', peerConversation());
    expect(userRows(wrapper).map((row) => row.speaker)).toEqual(['You', '节点 studio 的所有者']);
  });
});
