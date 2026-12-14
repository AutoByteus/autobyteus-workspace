import { mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import PersonAvatar from '../PersonAvatar.vue';
import { resetAvatarObjectUrlsForTests } from '~/composables/useAvatarObjectUrl';
import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore';

const NODE = 'http://127.0.0.1:29695';

beforeEach(() => {
  setActivePinia(createPinia());
  resetAvatarObjectUrlsForTests();
  useWindowNodeContextStore().initializeFromWindowContext({ nodeSharesThisComputer: true, windowId: 1, entryId: 'embedded-local' }, NODE);
});
afterEach(() => resetAvatarObjectUrlsForTests());

// autobyteus-674 W-1 (REQ-002, REQ-003): the person's avatar, "You"; their picture in the caller's slot, else the icon.
describe('PersonAvatar', () => {
  it('shows the person\'s picture in the slot the caller sized, against the bound node, named "You"', () => {
    const wrapper = mount(PersonAvatar, {
      props: { avatarUrl: '/rest/files/images/me.png' },
      attrs: { class: 'h-9 w-9 rounded-full' },
    });
    const root = wrapper.get('[data-test="person-avatar"]');
    expect(root.classes()).toEqual(expect.arrayContaining(['h-9', 'w-9', 'rounded-full', 'overflow-hidden']));
    expect(root.attributes('role')).toBe('img');
    expect(root.attributes('aria-label')).toBe('You');
    expect(root.attributes('data-avatar-state')).toBe('picture');
    const image = wrapper.get('[data-test="person-avatar-image"]');
    expect(image.attributes('src')).toBe(`${NODE}/rest/files/images/me.png`);
    expect(image.classes()).toEqual(expect.arrayContaining(['h-full', 'w-full', 'object-cover']));
    expect(wrapper.find('[data-test="person-avatar-icon"]').exists()).toBe(false);
  });

  it.each([null, '', '   '])('with no picture (%j) shows today\'s person icon', (avatarUrl) => {
    const wrapper = mount(PersonAvatar, { props: { avatarUrl } });
    expect(wrapper.get('[data-test="person-avatar"]').attributes('data-avatar-state')).toBe('fallback');
    expect(wrapper.get('[data-test="person-avatar-icon"]').classes()).toEqual(expect.arrayContaining(['h-8', 'w-8', 'text-sky-600']));
    expect(wrapper.find('img').exists()).toBe(false);
  });

  it('a picture that cannot be shown (a broken address) falls back to the icon; a late error of a replaced one changes nothing', async () => {
    const wrapper = mount(PersonAvatar, { props: { avatarUrl: '/old.png' } });
    const old = wrapper.get('img');
    await wrapper.setProps({ avatarUrl: '/new.png' });
    await old.trigger('error');
    expect(wrapper.get('img').attributes('src')).toBe('/new.png');
    await wrapper.get('img').trigger('error');
    expect(wrapper.find('img').exists()).toBe(false);
    expect(wrapper.find('[data-test="person-avatar-icon"]').exists()).toBe(true);
  });
});
