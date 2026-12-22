// The run list's menu (autobyteus-902): the node's Applications and Accounts, then this phone's Text size
// (autobyteus-525 REQ-001, autobyteus-534 REQ-001…003). A place closes the menu; a text size applies at once and keeps
// it open; Esc closes it and the focus goes back to the button.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { enableAutoUnmount, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { nextTick } from 'vue';
import MobileMenu from '../MobileMenu.vue';
import { useAppFontSizeStore } from '~/stores/appFontSizeStore';

enableAutoUnmount(afterEach);

const STORAGE_KEY = 'autobyteus.phone.textSize';

beforeEach(() => {
  setActivePinia(createPinia());
  window.localStorage.clear();
  document.documentElement.removeAttribute('style');
});

const mountOpen = async (props: { places?: boolean; openPlace?: 'applications' | 'accounts' | null } = {}) => {
  const wrapper = mount(MobileMenu, { props, attachTo: document.body });
  const button = wrapper.get('[data-testid="mobile-menu-button"]');
  expect(button.attributes('aria-label')).toBe('Menu');
  expect(button.attributes('aria-expanded')).toBe('false');
  await button.trigger('click');
  await nextTick();
  return wrapper;
};

describe('MobileMenu', () => {
  it('holds Applications and Accounts, a line, then Text size; the first place is focused (autobyteus-902)', async () => {
    useAppFontSizeStore().initializePhoneTextSize();
    const wrapper = await mountOpen({ places: true });
    const menu = wrapper.get('[data-testid="mobile-menu"]');
    expect(menu.attributes('role')).toBe('menu');
    expect(menu.attributes('aria-label')).toBe('Menu');
    expect(wrapper.get('[data-testid="mobile-menu-button"]').attributes('aria-expanded')).toBe('true');
    const rows = menu.findAll('[role="menuitem"]');
    expect(rows.map((row) => [row.attributes('data-testid'), row.text()])).toEqual([
      ['mobile-menu-applications', 'Applications'], ['mobile-menu-accounts', 'Accounts'],
    ]);
    expect(rows.every((row) => row.classes().includes('min-h-[3rem]') && row.attributes('aria-current') === undefined)).toBe(true);
    expect(menu.find('[role="separator"]').exists()).toBe(true);
    expect(menu.text().replace(/A(?![a-z])/g, '').replace(/\s+/g, '')).toBe('ApplicationsAccountsTextsize');
    expect(document.activeElement).toBe(rows[0]!.element);
  });

  it('marks the place that is open beside the list, never the menu button (autobyteus-902)', async () => {
    const wrapper = await mountOpen({ places: true, openPlace: 'accounts' });
    const marked = wrapper.findAll('[aria-current="page"]');
    expect(marked.map((row) => row.attributes('data-testid'))).toEqual(['mobile-menu-accounts']);
    expect(marked[0]!.classes()).toEqual(expect.arrayContaining(['bg-blue-50', 'text-blue-700', 'font-medium']));
    expect(wrapper.get('[data-testid="mobile-menu-button"]').classes()).not.toContain('bg-blue-50');
  });

  it.each(['applications', 'accounts'] as const)('a tap on %s closes the menu and asks for that screen (autobyteus-902)', async (place) => {
    const wrapper = await mountOpen({ places: true });
    await wrapper.get(`[data-testid="mobile-menu-${place}"]`).trigger('click');
    expect(wrapper.find('[data-testid="mobile-menu"]').exists()).toBe(false);
    expect(Object.keys(wrapper.emitted()).filter((name) => name.startsWith('open-'))).toEqual([`open-${place}`]);
  });

  it('without places (the demo) holds only Text size, headed, with three steps; the kept step is marked and focused', async () => {
    window.localStorage.setItem(STORAGE_KEY, 'large');
    useAppFontSizeStore().initializePhoneTextSize();
    const wrapper = await mountOpen();
    const menu = wrapper.get('[data-testid="mobile-menu"]');
    expect(menu.find('[role="menuitem"]').exists()).toBe(false);
    expect(menu.find('[role="separator"]').exists()).toBe(false);
    expect(menu.text()).not.toContain('Menu');
    expect(menu.get('[data-testid="mobile-text-size-header"]').text()).toBe('Text size');
    expect(menu.text().replace(/A/g, '').trim()).toBe('Text size');
    const group = menu.get('[data-testid="mobile-text-size"]');
    expect(group.attributes('role')).toBe('group');
    expect(group.attributes('aria-label')).toBe('Text size');
    const steps = group.findAll('button');
    expect(steps.map((step) => step.attributes('aria-label'))).toEqual(['Standard', 'Large', 'Largest']);
    expect(steps.map((step) => step.attributes('aria-pressed'))).toEqual(['false', 'true', 'false']);
    expect(steps.map((step) => step.text())).toEqual(['A', 'A', 'A']);
    // autobyteus-902: far enough apart to be told at a glance, fixed at every text size.
    expect(steps.map((step) => step.attributes('style'))).toEqual(['font-size: 14px;', 'font-size: 20px;', 'font-size: 28px;']);
    expect(group.get('.grid').classes()).toContain('grid-cols-3');
    expect(steps.every((step) => step.classes().includes('min-h-[44px]'))).toBe(true);
    expect(document.activeElement).toBe(steps[1]!.element);
  });

  it('a phone that saved Small opens with Standard marked (autobyteus-534 REQ-003)', async () => {
    window.localStorage.setItem(STORAGE_KEY, 'small');
    useAppFontSizeStore().initializePhoneTextSize();
    const wrapper = await mountOpen();
    const steps = wrapper.findAll('[data-testid="mobile-text-size"] button');
    expect(steps.map((step) => step.attributes('aria-pressed'))).toEqual(['true', 'false', 'false']);
    expect(document.activeElement).toBe(steps[0]!.element);
  });

  it('a tapped step applies to the whole phone at once and is kept; the menu stays open', async () => {
    useAppFontSizeStore().initializePhoneTextSize();
    const wrapper = await mountOpen({ places: true });
    const steps = wrapper.findAll('[data-testid="mobile-text-size"] button');
    expect(steps.map((step) => step.attributes('aria-pressed'))).toEqual(['true', 'false', 'false']);
    await steps[2]!.trigger('click');
    expect(steps.map((step) => step.attributes('aria-pressed'))).toEqual(['false', 'false', 'true']);
    expect(document.documentElement.getAttribute('data-phone-text-size')).toBe('largest');
    expect(parseFloat(document.documentElement.style.fontSize)).toBeCloseTo(123.529, 3);
    expect(window.localStorage.getItem(STORAGE_KEY)).toBe('largest');
    expect(wrapper.find('[data-testid="mobile-menu"]').exists()).toBe(true);
  });

  it('Esc closes the menu and returns the focus to the button; a tap outside closes it', async () => {
    useAppFontSizeStore().initializePhoneTextSize();
    const wrapper = await mountOpen({ places: true });
    await wrapper.get('[data-testid="mobile-menu"]').trigger('keydown', { key: 'Escape' });
    expect(wrapper.find('[data-testid="mobile-menu"]').exists()).toBe(false);
    expect(document.activeElement).toBe(wrapper.get('[data-testid="mobile-menu-button"]').element);
    await wrapper.get('[data-testid="mobile-menu-button"]').trigger('click');
    const outside = wrapper.get('button[aria-label="Close menu"]');
    await outside.trigger('click');
    expect(wrapper.find('[data-testid="mobile-menu"]').exists()).toBe(false);
  });
});
