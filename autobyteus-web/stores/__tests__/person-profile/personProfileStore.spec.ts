import { flushPromises } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { GetPersonProfile } from '~/graphql/queries/personProfileQueries';
import { SetPersonAvatar } from '~/graphql/mutations/personProfileMutations';

const io = vi.hoisted(() => ({ query: vi.fn(), mutate: vi.fn() }));
vi.mock('~/utils/apolloClient', () => ({ getApolloClient: () => io }));
const { usePersonProfileStore } = await import('../../personProfileStore');

beforeEach(() => {
  setActivePinia(createPinia());
  io.query.mockReset(); io.mutate.mockReset();
});

// autobyteus-674 W-2 (REQ-002, REQ-005): the person's picture address, read once per page, set by this window's save.
describe('personProfileStore', () => {
  it('reads the picture once per page on first use (trimmed); later asks keep it', async () => {
    io.query.mockResolvedValue({ data: { personProfile: { avatarUrl: ' /rest/files/images/me.png ' } } });
    const store = usePersonProfileStore();
    expect(store.avatarUrl).toBeNull();
    void store.ensureLoaded(); void store.ensureLoaded();
    await flushPromises();
    await store.ensureLoaded();
    expect(store.avatarUrl).toBe('/rest/files/images/me.png');
    expect(io.query).toHaveBeenCalledTimes(1);
    expect(io.query).toHaveBeenCalledWith({ query: GetPersonProfile, fetchPolicy: 'network-only' });
  });

  it('no picture, a blank one, a failed read and a client that cannot read all leave the default icon (null), never a failed page', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    for (const answer of [
      () => Promise.resolve({ data: { personProfile: { avatarUrl: null } } }),
      () => Promise.resolve({ data: { personProfile: { avatarUrl: '  ' } } }),
      () => Promise.reject(new Error('offline')),
      () => undefined,
      () => { throw new Error('No Apollo client is bound'); },
    ]) {
      setActivePinia(createPinia());
      io.query.mockReset(); io.query.mockImplementation(answer);
      const store = usePersonProfileStore();
      await expect(store.ensureLoaded()).resolves.toBeUndefined();
      expect(store.avatarUrl).toBeNull();
    }
    warn.mockRestore();
  });

  it('a save sets what the node kept; Remove saves null; a refused save throws and keeps the last picture', async () => {
    const store = usePersonProfileStore();
    io.mutate.mockResolvedValueOnce({ data: { setPersonAvatar: { avatarUrl: '/rest/files/images/me.png' } } });
    await store.saveAvatar(' /rest/files/images/me.png ');
    expect(io.mutate).toHaveBeenLastCalledWith({ mutation: SetPersonAvatar, variables: { avatarUrl: '/rest/files/images/me.png' } });
    expect(store.avatarUrl).toBe('/rest/files/images/me.png');

    io.mutate.mockResolvedValueOnce({ data: null, errors: [{ message: 'refused' }] });
    await expect(store.saveAvatar('/rest/files/images/other.png')).rejects.toThrow('refused');
    expect(store.avatarUrl).toBe('/rest/files/images/me.png');

    io.mutate.mockResolvedValueOnce({ data: { setPersonAvatar: { avatarUrl: null } } });
    await store.saveAvatar(null);
    expect(io.mutate).toHaveBeenLastCalledWith({ mutation: SetPersonAvatar, variables: { avatarUrl: null } });
    expect(store.avatarUrl).toBeNull();

    // A save counts as the page's read: no read follows it.
    await store.ensureLoaded();
    expect(io.query).not.toHaveBeenCalled();
  });
});
