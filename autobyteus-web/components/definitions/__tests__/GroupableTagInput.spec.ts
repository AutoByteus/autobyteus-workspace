import { describe, it, expect } from 'vitest';
import { mount } from '@vue/test-utils';
import GroupableTagInput from '../GroupableTagInput.vue';

describe('GroupableTagInput', () => {
  const mockSource = {
    type: 'flat' as const,
    tags: ['Tag1', 'Tag2']
  };

  it('renders "Clear All" button when there are removable tags', () => {
    const wrapper = mount(GroupableTagInput, {
      props: {
        modelValue: ['Tag1', 'Tag2'],
        source: mockSource
      }
    });

    // Find the button with text "Clear All"
    const clearAllBtn = wrapper.findAll('button').find((b) => /clear all/i.test(b.text()));
    expect(clearAllBtn?.exists()).toBe(true);
  });

  it('emits update:modelValue with only mandatory tags when "Clear All" is clicked', async () => {
    const wrapper = mount(GroupableTagInput, {
      props: {
        modelValue: ['Tag1', 'Tag2'],
        source: mockSource
      }
    });

    const clearAllBtn = wrapper.findAll('button').find((b) => /clear all/i.test(b.text()));
    await clearAllBtn?.trigger('click');

    expect(wrapper.emitted('update:modelValue')).toBeTruthy();
    // Should remove all since none are mandatory
    expect(wrapper.emitted('update:modelValue')![0]).toEqual([[]]);
  });
  
  it('renders "Clear All" button inside the input container', () => {
     const wrapper = mount(GroupableTagInput, {
      props: {
        modelValue: ['Tag1'],
        source: mockSource
      }
    });
    
    // Check structure: The button should be a sibling of the input
    const input = wrapper.find('input[type="text"]');
    const clearAllBtn = wrapper.findAll('button').find((b) => /clear all/i.test(b.text()));
    
    expect(input.exists()).toBe(true);
    expect(clearAllBtn?.exists()).toBe(true);
    
    // Verify they share the same parent
    expect(input.element.parentElement).toBe(clearAllBtn?.element.parentElement);
  });

  // A host form's Enter key presses the form's first submit button, so a picker button without a type adds tools.
  it('has no submit button, so a host form never presses one of its buttons on Enter', () => {
    const wrapper = mount(GroupableTagInput, {
      props: {
        modelValue: ['Tag1'],
        source: { type: 'grouped', groups: [{ name: 'Group', tags: ['Tag1', 'Tag2'], allowAll: true }] }
      }
    });

    const types = wrapper.findAll('button').map((button) => button.attributes('type'));
    expect(types.length).toBeGreaterThanOrEqual(3);
    expect(types.every((type) => type === 'button')).toBe(true);
  });

  it('keeps Enter in the search box from submitting the host form', () => {
    const wrapper = mount(GroupableTagInput, { props: { modelValue: [], source: mockSource } });
    const search = wrapper.findAll('input[type="text"]')[1]!;

    const enter = new KeyboardEvent('keydown', { key: 'Enter', cancelable: true });
    search.element.dispatchEvent(enter);

    expect(enter.defaultPrevented).toBe(true);
  });
});
