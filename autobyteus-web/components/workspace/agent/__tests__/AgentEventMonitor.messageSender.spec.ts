// autobyteus-677 W-1, W-2 (REQ-001, REQ-002, REQ-003): a conversation names who wrote each message. The person's own shows
// their picture and "You"; a message another node's owner wrote into a run of this node shows "Owner of node <name>" with
// the default icon; a delegation's work packet is a "New task" notice row, never "You". In a run another node runs, the
// rows show as before (the remote node's marks name its own peers). The run view, its feed, its rows, the user message,
// its avatar, the notice row and the profile store are production implementations; doubled: the remote runs (one run on
// "studio") and external Apollo.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { reactive } from 'vue';
import AgentEventMonitor from '../AgentEventMonitor.vue';
import { WORKSPACE_TOOL_REVEAL_KEY } from '~/composables/layout/useWorkspaceToolReveal';
import { resetAvatarObjectUrlsForTests } from '~/composables/useAvatarObjectUrl';
import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore';
import { GetPersonProfile } from '~/graphql/queries/personProfileQueries';
import type { Conversation } from '~/types/conversation';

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

const mountRunView = async (runId: string) => {
  const wrapper = mount(AgentEventMonitor, {
    props: { conversation: conversationOf(runId), runId, browseSubject: { kind: 'run', runId } },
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
    useWindowNodeContextStore().initializeFromWindowContext({ windowId: 1, entryId: 'embedded-local' }, NODE);
    io.query.mockReset().mockImplementation(({ query }: { query: unknown }) => Promise.resolve(
      query === GetPersonProfile ? { data: { personProfile: { avatarUrl: PICTURE } } } : { data: {} },
    ));
  });
  afterEach(() => resetAvatarObjectUrlsForTests());

  it('a run of this node: the packet is a "New task" notice; the peer owner is named with the icon; only the person\'s own shows "You" and the picture', async () => {
    const wrapper = await mountRunView('local-A');
    expect(wrapper.findAll('[data-testid="system-task-notification-label"]').map((label) => label.text())).toEqual(['New task']);
    expect(userRows(wrapper)).toEqual([
      { speaker: 'Owner of node studio', avatar: 'fallback', label: 'Owner of node studio' },
      { speaker: 'You', avatar: 'picture', label: 'You' },
    ]);
    expect(wrapper.findAll('[data-speaker="user"]').some((row) => row.text().includes('You have a new task'))).toBe(false);
  });

  it('a run another node runs: its rows show as before (674): the marks are that node\'s, so "You" with the icon', async () => {
    const wrapper = await mountRunView('remote-B');
    expect(userRows(wrapper)).toEqual([
      { speaker: 'You', avatar: 'fallback', label: 'You' },
      { speaker: 'You', avatar: 'fallback', label: 'You' },
    ]);
    expect(wrapper.findAll('[data-testid="system-task-notification-label"]').map((label) => label.text())).toEqual(['New task']);
  });
});
