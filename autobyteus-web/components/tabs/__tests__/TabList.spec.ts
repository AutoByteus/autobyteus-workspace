import { mount } from '@vue/test-utils';
import { describe, it, expect, vi } from 'vitest';

const { TabStub } = vi.hoisted(() => ({
  TabStub: {
    name: 'Tab',
    template: '<button class="tab-stub" @click="$emit(\'select\', name)">{{ name }}</button>',
    props: ['name', 'selected'],
  },
}));

vi.mock('../Tab.vue', () => ({
  default: TabStub,
}));

import TabList from '../TabList.vue';

describe('TabList.vue', () => {

  // Sample tab data for testing
  const sampleTabs = [
    { name: 'Tab1' },
    { name: 'Tab2' },
    { name: 'Tab3' },
  ];
  
  it('renders the correct number of Tab components', () => {
    const wrapper = mount(TabList, {
      props: {
        tabs: sampleTabs,
        selectedTab: 'Tab1'
      },
      global: {
        stubs: { Tab: TabStub },
      },
    });

    // Expecting three Tab components
    expect(wrapper.findAllComponents(TabStub).length).toBe(3);
  });

  it('passes the correct props to each Tab component', () => {
    const wrapper = mount(TabList, {
      props: {
        tabs: sampleTabs,
        selectedTab: 'Tab1'
      },
      global: {
        stubs: { Tab: TabStub },
      },
    });

    const tabs = wrapper.findAllComponents(TabStub);
    for (let i = 0; i < sampleTabs.length; i++) {
      expect(tabs[i].props().name).toBe(sampleTabs[i].name);
      expect(tabs[i].props().selected).toBe(sampleTabs[i].name === 'Tab1');
    }
  });

  it('keeps the tab row single-line and natively horizontally scrollable', () => {
    const wrapper = mount(TabList, {
      props: {
        tabs: sampleTabs,
        selectedTab: 'Tab1',
      },
      global: {
        stubs: { Tab: TabStub },
      },
    });

    expect(wrapper.classes()).toContain('flex-nowrap');
    expect(wrapper.classes()).toContain('overflow-x-auto');
    expect(wrapper.classes()).not.toContain('flex-wrap');
  });

  it('keeps native overflow free of custom indicator chrome', () => {
    const wrapper = mount(TabList, {
      props: {
        tabs: sampleTabs,
        selectedTab: 'Tab1',
      },
      global: {
        stubs: { Tab: TabStub },
      },
    });

    expect(wrapper.find('[data-test="tab-list-affordance-layer"]').exists()).toBe(false);
    expect(wrapper.find('[data-test="tab-list-left-fade"]').exists()).toBe(false);
    expect(wrapper.find('[data-test="tab-list-right-fade"]').exists()).toBe(false);
    expect(wrapper.find('[data-test="tab-list-scroll-left"]').exists()).toBe(false);
    expect(wrapper.find('[data-test="tab-list-scroll-right"]').exists()).toBe(false);
  });

  it('emits the select event with the correct tab name when a Tab is clicked', async () => {
    const wrapper = mount(TabList, {
      props: {
        tabs: sampleTabs,
        selectedTab: 'Tab1'
      },
      global: {
        stubs: { Tab: TabStub },
      },
    });

    // Simulating a click on the second tab
    await wrapper.findAllComponents(TabStub)[1].trigger('click');

    // Expecting the emitted event's payload to be 'Tab2'
    expect(wrapper.emitted().select[0]).toEqual(['Tab2']);
  });

  it('keeps a pinned tab in sight and brings the others out from behind it (autobyteus-927)', async () => {
    const wrapper = mount(TabList, {
      attachTo: document.body,
      props: { tabs: [{ name: 'builder', pinned: true }, { name: 'files' }], selectedTab: 'builder' },
    });
    const [pinned, other] = wrapper.findAll('.tab-stub');
    expect(pinned!.classes()).toContain('sticky');
    expect(other!.classes()).not.toContain('sticky');

    const list = wrapper.get('[role="tablist"]').element as HTMLElement;
    const scrolled: number[] = [];
    list.scrollTo = ((options: ScrollToOptions) => { scrolled.push(options.left!); }) as typeof list.scrollTo;
    Object.defineProperties(list, { scrollWidth: { value: 600 }, clientWidth: { value: 300 } });
    list.scrollLeft = 120;
    const box = (left: number, width: number) => ({ left, right: left + width, width } as DOMRect);
    list.getBoundingClientRect = () => box(0, 300);
    Object.defineProperty(pinned!.element, 'offsetWidth', { value: 80 });
    // The other tab stands under the pinned one.
    other!.element.getBoundingClientRect = () => box(40, 60);

    await wrapper.setProps({ selectedTab: 'files' });
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(scrolled.at(-1)).toBe(120 + 40 - 84);

    await wrapper.setProps({ selectedTab: 'builder' });
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(scrolled.at(-1)).toBe(0);
    wrapper.unmount();
  });
});
