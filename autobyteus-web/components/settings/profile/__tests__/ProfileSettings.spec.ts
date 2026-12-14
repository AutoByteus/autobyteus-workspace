import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import ProfileSettings from '../ProfileSettings.vue';
import { resetAvatarObjectUrlsForTests } from '~/composables/useAvatarObjectUrl';
import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore';
import { usePersonProfileStore } from '~/stores/personProfileStore';
import { SetPersonAvatar } from '~/graphql/mutations/personProfileMutations';
import { localizationRuntime } from '~/localization/runtime/localizationRuntime';

// The Profile section with its real store, avatar and texts; doubled: the node (Apollo) and the upload route.
const node = vi.hoisted(() => ({ avatarUrl: null as string | null, refuse: false }));
const io = vi.hoisted(() => ({ query: vi.fn(), mutate: vi.fn() }));
vi.mock('~/utils/apolloClient', () => ({ getApolloClient: () => io }));
const upload = vi.hoisted(() => ({ uploadFile: vi.fn() }));
vi.mock('~/stores/fileUploadStore', () => ({ useFileUploadStore: () => upload }));

const NODE = 'http://127.0.0.1:29695';

const pick = async (wrapper: ReturnType<typeof mount>, file: File) => {
  const input = wrapper.get('[data-testid="settings-profile-file-input"]');
  Object.defineProperty(input.element, 'files', { value: [file], configurable: true });
  await input.trigger('change');
  await flushPromises();
};

beforeEach(async () => {
  await localizationRuntime.setPreference('en');
  setActivePinia(createPinia());
  resetAvatarObjectUrlsForTests();
  useWindowNodeContextStore().initializeFromWindowContext({ nodeSharesThisComputer: true, windowId: 1, entryId: 'embedded-local' }, NODE);
  node.avatarUrl = null; node.refuse = false;
  io.query.mockReset().mockImplementation(() => Promise.resolve({ data: { personProfile: { avatarUrl: node.avatarUrl } } }));
  io.mutate.mockReset().mockImplementation(({ variables }: { variables: { avatarUrl: string | null } }) => {
    if (node.refuse) return Promise.resolve({ data: null, errors: [{ message: 'refused' }] });
    node.avatarUrl = variables.avatarUrl;
    return Promise.resolve({ data: { setPersonAvatar: { avatarUrl: node.avatarUrl } } });
  });
  upload.uploadFile.mockReset().mockResolvedValue('/rest/files/images/me.png');
});
afterEach(async () => { resetAvatarObjectUrlsForTests(); await localizationRuntime.setPreference('en'); });

// autobyteus-674 W-4 (REQ-001, AC-001): Settings → Profile sets, changes and removes the person's picture.
describe('Settings → Profile', () => {
  it('shows the texts and the default icon; Upload saves the uploaded picture, which the preview and the rows\' store show', async () => {
    const wrapper = mount(ProfileSettings);
    await flushPromises();
    expect(wrapper.text()).toContain('Your picture');
    expect(wrapper.text()).toContain('Shown beside your messages on this node, on the desktop and the phone.');
    expect(wrapper.get('[data-testid="settings-profile-preview"]').attributes('data-avatar-state')).toBe('fallback');
    expect(wrapper.get('[data-testid="settings-profile-upload"]').text()).toBe('Upload picture');
    expect(wrapper.find('[data-testid="settings-profile-remove"]').exists()).toBe(false);
    expect(wrapper.get('[data-testid="settings-profile-file-input"]').attributes('accept')).toBe('image/png,image/jpeg,image/webp');

    const file = new File([new Uint8Array([137, 80, 78, 71])], 'me.png', { type: 'image/png' });
    await pick(wrapper, file);
    expect(upload.uploadFile).toHaveBeenCalledWith(file);
    expect(io.mutate).toHaveBeenCalledWith({ mutation: SetPersonAvatar, variables: { avatarUrl: '/rest/files/images/me.png' } });
    expect(usePersonProfileStore().avatarUrl).toBe('/rest/files/images/me.png');
    expect(wrapper.get('[data-testid="settings-profile-preview"] img').attributes('src')).toBe(`${NODE}/rest/files/images/me.png`);
    expect(wrapper.get('[data-testid="settings-profile-upload"]').text()).toBe('Change picture');
    expect(wrapper.get('[data-testid="settings-profile-remove"]').text()).toBe('Remove picture');
  });

  it('Change replaces the picture; Remove saves null and the default icon returns', async () => {
    node.avatarUrl = '/rest/files/images/me.png';
    const wrapper = mount(ProfileSettings);
    await flushPromises();
    expect(wrapper.get('[data-testid="settings-profile-preview"]').attributes('data-avatar-state')).toBe('picture');

    upload.uploadFile.mockResolvedValue('/rest/files/images/me-2.webp');
    await pick(wrapper, new File([new Uint8Array([1])], 'me-2.webp', { type: 'image/webp' }));
    expect(usePersonProfileStore().avatarUrl).toBe('/rest/files/images/me-2.webp');

    await wrapper.get('[data-testid="settings-profile-remove"]').trigger('click');
    await flushPromises();
    expect(io.mutate).toHaveBeenLastCalledWith({ mutation: SetPersonAvatar, variables: { avatarUrl: null } });
    expect(usePersonProfileStore().avatarUrl).toBeNull();
    expect(wrapper.get('[data-testid="settings-profile-preview"]').attributes('data-avatar-state')).toBe('fallback');
    expect(wrapper.find('[data-testid="settings-profile-remove"]').exists()).toBe(false);
  });

  it('speaks Simplified Chinese when the app does', async () => {
    await localizationRuntime.setPreference('zh-CN');
    const wrapper = mount(ProfileSettings);
    await flushPromises();
    expect(wrapper.text()).toContain('你的头像');
    expect(wrapper.text()).toContain('在此节点上显示在你的消息旁，桌面端和手机端均可见。');
    expect(wrapper.get('[data-testid="settings-profile-upload"]').text()).toBe('上传头像');
  });

  it('refuses a file of another type before uploading, and says so when the node refuses a save (the picture stays)', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    node.avatarUrl = '/rest/files/images/me.png';
    const wrapper = mount(ProfileSettings);
    await flushPromises();

    await pick(wrapper, new File(['GIF89a'], 'me.gif', { type: 'image/gif' }));
    expect(upload.uploadFile).not.toHaveBeenCalled();
    expect(wrapper.get('[data-testid="settings-profile-error"]').text()).toBe('Choose a PNG, JPEG or WebP image.');

    node.refuse = true;
    await pick(wrapper, new File([new Uint8Array([1])], 'me.jpg', { type: 'image/jpeg' }));
    expect(wrapper.get('[data-testid="settings-profile-error"]').text()).toBe('Your picture could not be saved. Please try again.');
    expect(usePersonProfileStore().avatarUrl).toBe('/rest/files/images/me.png');
    warn.mockRestore();
  });
});
