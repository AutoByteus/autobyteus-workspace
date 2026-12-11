import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import MobileApplicationLinkConfirm from '../MobileApplicationLinkConfirm.vue';

// autobyteus-781 UIS-004 (VIS-014): the phone asks every time, with the link's host; Cancel has the focus.
describe('MobileApplicationLinkConfirm', () => {
  it('asks to open the host in the browser; Open, Cancel and the scrim answer', async () => {
    const wrapper = mount(MobileApplicationLinkConfirm, { props: { url: 'https://docs.example.com/a?b=1' }, attachTo: document.body });
    expect(wrapper.get('[data-testid="mobile-application-link-title"]').text()).toBe('Open docs.example.com in your browser?');
    expect(wrapper.get('[role="alertdialog"]').attributes('aria-labelledby')).toBe('mobile-application-link-title');
    expect(document.activeElement).toBe(wrapper.get('[data-testid="mobile-application-link-cancel"]').element);
    await wrapper.get('[data-testid="mobile-application-link-open"]').trigger('click');
    await wrapper.get('[data-testid="mobile-application-link-cancel"]').trigger('click');
    await wrapper.get('[data-testid="mobile-application-link-confirm"]').trigger('click');
    expect(wrapper.emitted('open')).toHaveLength(1);
    expect(wrapper.emitted('cancel')).toHaveLength(2);
    wrapper.unmount();
  });
});
