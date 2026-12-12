import { afterEach, describe, expect, it } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import MobileTextSheet from '../MobileTextSheet.vue';
import MobileMultiChoiceSheet from '../MobileMultiChoiceSheet.vue';
import MobileModelSettingRows from '../MobileModelSettingRows.vue';
import MobileApplicationSettingRow from '../../applications/MobileApplicationSettingRow.vue';

// autobyteus-789 (DC-P01..P06, UC-014, UC-017): the phone's setting rows and their sheets.
const mounted: VueWrapper[] = [];
const mountIt = (component: unknown, props: Record<string, unknown>): VueWrapper => {
  const wrapper = mount(component as never, { props: props as never, attachTo: document.body }) as VueWrapper;
  mounted.push(wrapper);
  return wrapper;
};
const inBody = (testId: string) => document.body.querySelector<HTMLElement>(`[data-testid="${testId}"]`);
afterEach(() => { mounted.splice(0).forEach((wrapper) => wrapper.unmount()); document.body.innerHTML = ''; });

describe('MobileTextSheet', () => {
  it('an empty value reads "Not set" in grey; the sheet edits it and Enter is Done, trimmed', async () => {
    const wrapper = mountIt(MobileTextSheet, { label: 'Your name in the disclosure line', modelValue: '', testId: 'name', help: 'Shown under every draft.' });
    const value = wrapper.get('[data-testid="name-value"]');
    expect(value.text()).toBe('Not set');
    expect(value.classes()).toContain('text-slate-400');
    expect(wrapper.get('[data-testid="name-help"]').text()).toBe('Shown under every draft.');
    await wrapper.get('[data-testid="name-toggle"]').trigger('click');
    expect(wrapper.get('[data-testid="name-toggle"]').attributes('aria-expanded')).toBe('true');
    const input = inBody('name-input') as HTMLInputElement;
    expect(input.getAttribute('aria-describedby')).toBe('name-sheet-help');
    input.value = '  Ryan  ';
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    await wrapper.vm.$nextTick();
    expect(wrapper.emitted('update:modelValue')).toEqual([['Ryan']]);
    expect(inBody('name-sheet')).toBeNull();
  });

  it('a number takes digits only and shows its range when it has no help', async () => {
    const wrapper = mountIt(MobileTextSheet, { label: 'Maximum leads per search', modelValue: '8', testId: 'max', kind: 'number', min: 1, max: 20 });
    expect(wrapper.get('[data-testid="max-value"]').classes()).toContain('font-medium');
    await wrapper.get('[data-testid="max-toggle"]').trigger('click');
    const input = inBody('max-input') as HTMLInputElement;
    expect(input.getAttribute('inputmode')).toBe('numeric');
    expect(inBody('max-sheet')?.textContent).toContain('From 1 to 20.');
    input.value = '1a2.';
    input.dispatchEvent(new Event('input'));
    await wrapper.vm.$nextTick();
    expect(input.value).toBe('12');
    (inBody('max-done') as HTMLButtonElement).click();
    await wrapper.vm.$nextTick();
    expect(wrapper.emitted('update:modelValue')).toEqual([['12']]);
  });
});

describe('MobileMultiChoiceSheet', () => {
  const options = Array.from({ length: 9 }, (_, index) => ({ value: `s${index}`, label: `Site ${index}` }));
  const summaryOf = (modelValue: string[]) =>
    mountIt(MobileMultiChoiceSheet, { label: 'Sites to search', options, modelValue, testId: 'sites' }).get('[data-testid="sites-value"]').text();

  it('summarizes the choice: All 9, None, one or two by name, else N of M', () => {
    expect(summaryOf(options.map((option) => option.value))).toBe('All 9');
    expect(summaryOf([])).toBe('None');
    expect(summaryOf(['s3', 's1'])).toBe('Site 1, Site 3');
    expect(summaryOf(['s0', 's1', 's2', 's3', 's4', 's5'])).toBe('6 of 9');
  });

  it('the sheet shows every option as a check box with "N of M chosen"; a tap toggles in the options\' order', async () => {
    const wrapper = mountIt(MobileMultiChoiceSheet, { label: 'Sites to search', options, modelValue: ['s5', 's1'], testId: 'sites' });
    await wrapper.get('[data-testid="sites-toggle"]').trigger('click');
    expect(inBody('sites-count')?.textContent).toBe('2 of 9 chosen');
    const boxes = [...document.body.querySelectorAll<HTMLElement>('[data-testid="sites-option"]')];
    expect(boxes).toHaveLength(9);
    expect(boxes.map((box) => box.getAttribute('aria-checked'))).toEqual(['false', 'true', 'false', 'false', 'false', 'true', 'false', 'false', 'false']);
    boxes[3]!.click();
    boxes[5]!.click();
    expect(wrapper.emitted('update:modelValue')).toEqual([[['s1', 's3', 's5']], [['s1']]]);
    expect(inBody('sites-sheet')).not.toBeNull();
  });
});

describe('MobileApplicationSettingRow', () => {
  it('an on/off setting is a switch; a key shows its state with a lock and opens nothing', async () => {
    const flag = mountIt(MobileApplicationSettingRow, {
      field: { key: 'digest', label: 'Daily digest', kind: 'boolean', description: 'One email a day.' },
      state: null, draft: { kind: 'boolean', value: null }, disabled: false,
    });
    expect(flag.get('[role="switch"]').attributes('aria-checked')).toBe('false');
    await flag.get('[role="switch"]').trigger('click');
    expect(flag.emitted('update:draft')).toEqual([[{ kind: 'boolean', value: true }]]);
    expect(flag.get('[data-testid="mobile-application-setting-digest-help"]').text()).toBe('One email a day.');

    const key = mountIt(MobileApplicationSettingRow, {
      field: { key: 'apiKey', label: 'Tavily key', kind: 'secret' },
      state: { kind: 'SECRET', secretState: 'NOT_SET' }, draft: { kind: 'secret', mode: 'keep', value: '' }, disabled: false,
    });
    expect(key.get('[data-testid="mobile-application-setting-apiKey-value"]').text()).toBe('Not set');
    expect(key.get('[data-testid="mobile-application-setting-apiKey-value"]').classes()).toContain('text-amber-700');
    expect(key.find('[aria-label="Changed on your computer"]').exists()).toBe(true);
    expect(key.find('button').exists()).toBe(false);
  });
});

describe('MobileModelSettingRows', () => {
  const claudeSchema = {
    thinking_enabled: { type: 'boolean', default: false },
    reasoning_effort: { type: 'string', title: 'Reasoning Effort', enum: ['low', 'medium', 'high'], default: 'medium', description: 'How hard it thinks.' },
    verbosity: { type: 'string', enum: ['low', 'high'] },
    temperature: { type: 'number', minimum: 0, maximum: 1 },
  };

  it('Thinking is a switch; a choice is a row with "Default" only when the schema has none; labels are the desktop\'s', async () => {
    const wrapper = mountIt(MobileModelSettingRows, { schema: claudeSchema, modelConfig: { thinking_enabled: false } });
    const thinking = wrapper.get('[data-testid="mobile-run-model-setting-thinking"] [role="switch"]');
    expect(thinking.attributes('aria-checked')).toBe('false');
    expect(wrapper.get('[data-testid="mobile-run-model-setting-reasoning_effort-toggle"]').text()).toContain('Reasoning Effort');
    expect(wrapper.get('[data-testid="mobile-run-model-setting-reasoning_effort-value"]').text()).toBe('medium');
    expect(wrapper.get('[data-testid="mobile-run-model-setting-verbosity-toggle"]').text()).toContain('Verbosity');
    expect(wrapper.get('[data-testid="mobile-run-model-setting-verbosity-value"]').text()).toBe('Default');

    await wrapper.get('[data-testid="mobile-run-model-setting-reasoning_effort-toggle"]').trigger('click');
    expect(inBody('mobile-run-model-setting-reasoning_effort-sheet-note')?.textContent).toBe('How hard it thinks.');
    const efforts = [...document.body.querySelectorAll<HTMLElement>('[data-testid="mobile-run-model-setting-reasoning_effort-option"]')];
    expect(efforts.map((option) => option.textContent?.trim())).toEqual(['low', 'medium', 'high']);
    // The desktop's rule: choosing a thinking effort while Thinking is off turns it on.
    efforts[2]!.click();
    expect(wrapper.emitted('update:config')?.at(-1)?.[0]).toEqual({ thinking_enabled: true, reasoning_effort: 'high' });

    await thinking.trigger('click');
    expect(wrapper.emitted('update:config')?.at(-1)?.[0]).toEqual({ thinking_enabled: true });
  });

  it('a decimal setting opens the text sheet with a sign and a point allowed; empty removes it', async () => {
    const wrapper = mountIt(MobileModelSettingRows, { schema: claudeSchema, modelConfig: { thinking_enabled: false } });
    await wrapper.get('[data-testid="mobile-run-model-setting-temperature-toggle"]').trigger('click');
    const input = inBody('mobile-run-model-setting-temperature-input') as HTMLInputElement;
    expect(input.getAttribute('inputmode')).toBe('decimal');
    expect(inBody('mobile-run-model-setting-temperature-sheet')?.textContent).toContain('From 0 to 1.');
    input.value = '0.4x';
    input.dispatchEvent(new Event('input'));
    (inBody('mobile-run-model-setting-temperature-done') as HTMLButtonElement).click();
    await wrapper.vm.$nextTick();
    expect(wrapper.emitted('update:config')?.at(-1)?.[0]).toEqual({ thinking_enabled: false, temperature: 0.4 });
  });

  it('disabled (a live run\'s settings): every row shows its value and opens nothing', () => {
    const wrapper = mountIt(MobileModelSettingRows, { schema: claudeSchema, modelConfig: { thinking_enabled: true, reasoning_effort: 'high' }, disabled: true });
    expect(wrapper.get('[data-testid="mobile-run-model-setting-thinking"] [role="switch"]').attributes('disabled')).toBeDefined();
    expect(wrapper.get('[data-testid="mobile-run-model-setting-reasoning_effort-toggle"]').attributes('disabled')).toBeDefined();
    expect(wrapper.get('[data-testid="mobile-run-model-setting-reasoning_effort-value"]').text()).toBe('high');
  });

  it('applies the schema defaults as an automatic write when asked (New run)', async () => {
    const schema = { temperature: { type: 'number', default: 0.7 }, top_k: { type: 'integer' } };
    const wrapper = mountIt(MobileModelSettingRows, { schema, modelConfig: null, applyDefaults: true });
    await wrapper.vm.$nextTick();
    expect(wrapper.emitted('update:config')).toEqual([[{ temperature: 0.7 }]]);
    expect(wrapper.find('[data-testid="mobile-run-model-setting-thinking"]').exists()).toBe(false);
    expect(mountIt(MobileModelSettingRows, { schema, modelConfig: null }).emitted('update:config')).toBeUndefined();
  });
});
