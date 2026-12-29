// autobyteus-674 W-3 (REQ-002, REQ-004, AC-003): the person's messages show their picture in a run of this node, and the
// default icon in a run another node runs. The run view, its feed, its rows, the user message, its avatar and the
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

const conversationOf = (runId: string): Conversation => ({
  id: runId,
  createdAt: '2026-11-30T00:00:00.000Z',
  updatedAt: '2026-11-30T00:00:02.000Z',
  messages: [
    { type: 'user', text: 'Please draft the plan.', timestamp: new Date('2026-11-30T00:00:01.000Z') },
    { type: 'ai', text: 'Here it is.', timestamp: new Date('2026-11-30T00:00:02.000Z'), segments: [{ type: 'text', content: 'Here it is.' }], isComplete: true },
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

const userAvatar = (wrapper: Awaited<ReturnType<typeof mountRunView>>) =>
  wrapper.get('[data-speaker="user"] [data-test="person-avatar"]');

describe('the person\'s picture beside their messages (autobyteus-674)', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    resetAvatarObjectUrlsForTests();
    useWindowNodeContextStore().initializeFromWindowContext({ nodeSharesThisComputer: true, windowId: 1, entryId: 'embedded-local' }, NODE);
    io.query.mockReset().mockImplementation(({ query }: { query: unknown }) => Promise.resolve(
      query === GetPersonProfile ? { data: { personProfile: { avatarUrl: PICTURE } } } : { data: {} },
    ));
  });
  afterEach(() => resetAvatarObjectUrlsForTests());

  it('a run of this node: the person\'s message shows their picture in the 36 px round slot, named "You"', async () => {
    const wrapper = await mountRunView('local-A');
    const avatar = userAvatar(wrapper);
    expect(avatar.classes()).toEqual(expect.arrayContaining(['conv-avatar', 'h-9', 'w-9', 'rounded-full']));
    expect(avatar.attributes('aria-label')).toBe('You');
    expect(avatar.attributes('data-avatar-state')).toBe('picture');
    expect(avatar.get('img').attributes('src')).toBe(`${NODE}${PICTURE}`);
    expect(io.query.mock.calls.filter(([options]) => options.query === GetPersonProfile)).toHaveLength(1);
  });

  it('a run another node runs (AC-003): the person\'s message shows the default icon, and no picture is read', async () => {
    const fetchSpy = vi.fn(); vi.stubGlobal('fetch', fetchSpy);
    const wrapper = await mountRunView('remote-B');
    const avatar = userAvatar(wrapper);
    expect(avatar.attributes('data-avatar-state')).toBe('fallback');
    expect(avatar.find('img').exists()).toBe(false);
    expect(avatar.find('[data-test="person-avatar-icon"]').exists()).toBe(true);
    expect(wrapper.html()).not.toContain(PICTURE);
    expect(fetchSpy).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });

  it('no picture: the default icon, as before', async () => {
    io.query.mockImplementation(() => Promise.resolve({ data: { personProfile: { avatarUrl: null } } }));
    const wrapper = await mountRunView('local-A');
    expect(userAvatar(wrapper).attributes('data-avatar-state')).toBe('fallback');
  });
});
