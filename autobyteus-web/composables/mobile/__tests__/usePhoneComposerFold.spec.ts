import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, h, nextTick, ref } from 'vue';
import { mount, type VueWrapper } from '@vue/test-utils';
import { usePhoneComposerFold } from '~/composables/agentInput/usePhoneComposerFold';

/**
 * phone-fold-composer-836: the fold rules on their own (TR-001…004, 008, 010; DEC-003). A host renders a conversation
 * (with a link, a button and plain text) and a composer region with its text field, as `AgentEventMonitor` does.
 */

class FakeVisualViewport extends EventTarget {
  width = 412;
  height = 800;
  resize(height: number, width = this.width) {
    this.width = width;
    this.height = height;
    this.dispatchEvent(new Event('resize'));
  }
}

let viewport: FakeVisualViewport;
const setWindow = (innerWidth: number, screenWidth: number, screenHeight: number) => {
  Object.defineProperty(window, 'innerWidth', { configurable: true, value: innerWidth });
  Object.defineProperty(window, 'screen', { configurable: true, value: { width: screenWidth, height: screenHeight } });
};

const mountHost = (overrides: { phoneRuntime?: boolean; hasComposer?: boolean; dictating?: boolean } = {}) => {
  const runId = ref('run-1');
  const notDelivered = ref<string | null>(null);
  const hasComposer = ref(overrides.hasComposer ?? true);
  const region = ref<HTMLElement | null>(null);
  let fold!: ReturnType<typeof usePhoneComposerFold>;
  const Host = defineComponent({
    setup() {
      fold = usePhoneComposerFold({
        phoneRuntime: overrides.phoneRuntime ?? true,
        hasComposer,
        dictating: () => overrides.dictating ?? false,
        runId: () => runId.value,
        notDelivered: () => notDelivered.value,
        region,
        field: () => region.value?.querySelector('textarea') ?? null,
      });
      return () => h('div', [
        h('div', {
          'data-testid': 'feed',
          onPointerdown: fold.onFeedPointerDown,
          onClick: fold.onFeedClick,
        }, [
          h('p', { 'data-testid': 'text' }, 'Plain conversation text'),
          h('div', { 'data-user-action-request': 'one' }, [
            h('span', { 'data-testid': 'question' }, 'Which?'),
            h('button', { type: 'button', onClick: (e: Event) => (e.target as Element).remove() },
              [h('span', { 'data-testid': 'choice' }, 'Pick me')]),
            h('input'),
          ]),
          h('img', { 'data-testid': 'picture' }),
          h('a', { href: '#x', 'data-testid': 'link' }, 'a link'),
          h('button', { type: 'button', 'data-testid': 'card' }, [h('span', { 'data-testid': 'card-inner' }, 'Show Details')]),
          h('div', { class: 'cursor-pointer', 'data-testid': 'chip' }, 'file.ts'),
          h('div', { 'data-no-fold': '', 'data-testid': 'no-fold' }, 'marked'),
        ]),
        h('div', { ref: region, 'data-testid': 'region', style: fold.folded.value ? 'display: none' : '' }, [
          h('textarea', { 'data-testid': 'field' }),
        ]),
      ]);
    },
  });
  const wrapper = mount(Host, { attachTo: document.body });
  return { wrapper, fold: () => fold, runId, notDelivered, hasComposer, region };
};

const tap = async (wrapper: VueWrapper, testId: string, holdMs = 0) => {
  const element = wrapper.get(`[data-testid="${testId}"]`).element;
  element.dispatchEvent(new Event('pointerdown', { bubbles: true }));
  if (holdMs) vi.advanceTimersByTime(holdMs);
  element.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  await nextTick();
};

describe('usePhoneComposerFold', () => {
  let wrappers: VueWrapper[] = [];
  const host = (overrides?: Parameters<typeof mountHost>[0]) => {
    const mounted = mountHost(overrides);
    wrappers.push(mounted.wrapper);
    return mounted;
  };

  beforeEach(() => {
    vi.useFakeTimers();
    viewport = new FakeVisualViewport();
    Object.defineProperty(window, 'visualViewport', { configurable: true, value: viewport });
    setWindow(412, 412, 915);
    window.getSelection()?.removeAllRanges();
  });
  afterEach(() => {
    wrappers.forEach((wrapper) => wrapper.unmount());
    wrappers = [];
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('folds on a plain tap on a phone (TR-001), and unfolds with the field focused in the same call (TR-003)', async () => {
    const { wrapper, fold } = host();
    expect(fold().available.value).toBe(true);
    await tap(wrapper, 'text');
    expect(fold().folded.value).toBe(true);

    fold().unfold();
    // Synchronously, before any render: the region is shown and the field has focus (iOS opens the keyboard then).
    expect(fold().folded.value).toBe(false);
    expect(document.activeElement).toBe(wrapper.get('[data-testid="field"]').element);
    expect((wrapper.get('[data-testid="region"]').element as HTMLElement).style.display).toBe('');
  });

  it('never folds for a tap on something that acts on a tap (TR-002)', async () => {
    const { wrapper, fold } = host();
    for (const testId of ['link', 'card', 'card-inner', 'chip', 'no-fold', 'picture', 'question', 'choice']) {
      await tap(wrapper, testId);
      expect(fold().folded.value, testId).toBe(false);
    }
  });

  it('never folds for a long press, or a tap that clears a text selection (TR-002)', async () => {
    const { wrapper, fold } = host();
    await tap(wrapper, 'text', 600);
    expect(fold().folded.value).toBe(false);

    const text = wrapper.get('[data-testid="text"]').element;
    const range = document.createRange();
    range.selectNodeContents(text);
    window.getSelection()!.addRange(range);
    await tap(wrapper, 'text');
    expect(fold().folded.value).toBe(false);
  });

  it.each(['textarea', 'input'])('one plain tap blurs the focused %s and folds with the keyboard up (AC-004)', async selector => {
    const { wrapper, fold } = host();
    const field = wrapper.get<HTMLInputElement | HTMLTextAreaElement>(selector).element;
    field.focus();
    viewport.resize(480);
    await nextTick();
    await tap(wrapper, 'text');
    expect(document.activeElement).not.toBe(field);
    expect(fold().folded.value).toBe(true);
    expect(fold().buttonsAway.value).toBe(false);

    await tap(wrapper, 'text'); // A second tap before the keyboard finishes closing changes nothing.
    viewport.resize(800);
    await nextTick();
    expect(fold().folded.value).toBe(true);
    expect(fold().buttonsAway.value).toBe(false);
  });

  it('only closes the request keyboard when already folded, then shows the buttons again', async () => {
    const { wrapper, fold } = host();
    await tap(wrapper, 'text');
    const answer = wrapper.get('input').element;
    answer.focus();
    viewport.resize(480);
    await nextTick();
    expect(fold().buttonsAway.value).toBe(true);
    await tap(wrapper, 'text');
    expect(document.activeElement).not.toBe(answer);
    expect(fold().folded.value).toBe(true);
    expect(fold().buttonsAway.value).toBe(true);
    viewport.resize(800);
    await nextTick();
    expect(fold().buttonsAway.value).toBe(false);
    expect(fold().folded.value).toBe(true);
  });

  it('only dismisses the keyboard while dictating', async () => {
    const { wrapper, fold } = host({ dictating: true });
    const field = wrapper.get('textarea').element;
    field.focus();
    viewport.resize(480);
    await tap(wrapper, 'text');
    expect(document.activeElement).not.toBe(field);
    expect(fold().folded.value).toBe(false);
  });

  it('after Android Back (keyboard gone, focus kept), one tap folds and blurs the field (round 2)', async () => {
    const { wrapper, fold } = host();
    const field = wrapper.get('[data-testid="field"]').element as HTMLTextAreaElement;
    field.focus();
    viewport.resize(480);
    viewport.resize(800); // Back put the keyboard away; the field still has focus
    expect(document.activeElement).toBe(field);
    await tap(wrapper, 'text');
    expect(fold().folded.value).toBe(true);
    expect(document.activeElement).not.toBe(field);
  });

  it('a small viewport change with the field focused is not a keyboard (under 100 px)', async () => {
    const { wrapper, fold } = host();
    (wrapper.get('[data-testid="field"]').element as HTMLTextAreaElement).focus();
    viewport.resize(720); // 80 px: a browser bar, not a keyboard
    await tap(wrapper, 'text');
    expect(fold().folded.value).toBe(true);
  });

  it('is a phone only: an iPad keeps the box (DEC-003), and widening opens it (TR-010)', async () => {
    setWindow(820, 820, 1180);
    const ipad = host();
    expect(ipad.fold().available.value).toBe(false);
    await tap(ipad.wrapper, 'text');
    expect(ipad.fold().folded.value).toBe(false);

    setWindow(412, 412, 915);
    const phone = host();
    await tap(phone.wrapper, 'text');
    expect(phone.fold().folded.value).toBe(true);
    setWindow(820, 820, 1180);
    window.dispatchEvent(new Event('resize'));
    await nextTick();
    expect(phone.fold().available.value).toBe(false);
    expect(phone.fold().folded.value).toBe(false);
    setWindow(412, 412, 915);
    window.dispatchEvent(new Event('resize'));
    await nextTick();
    expect(phone.fold().folded.value).toBe(false);
  });

  it('a phone in landscape still folds: its shorter screen side is under 600 px', async () => {
    setWindow(915, 915, 412);
    const { wrapper, fold } = host();
    await tap(wrapper, 'text');
    expect(fold().folded.value).toBe(true);
  });

  it('never applies off the phone runtime (UC-008) or without a box (UC-009)', async () => {
    const desktop = host({ phoneRuntime: false });
    await tap(desktop.wrapper, 'text');
    expect(desktop.fold().available.value).toBe(false);
    expect(desktop.fold().folded.value).toBe(false);

    const readOnly = host({ hasComposer: false });
    await tap(readOnly.wrapper, 'text');
    expect(readOnly.fold().folded.value).toBe(false);
  });

  it('opens the box for another run (TR-010) and for a message not delivered (TR-008)', async () => {
    const { wrapper, fold, runId, notDelivered } = host();
    await tap(wrapper, 'text');
    runId.value = 'run-2';
    await nextTick();
    expect(fold().folded.value).toBe(false);

    await tap(wrapper, 'text');
    expect(fold().folded.value).toBe(true);
    notDelivered.value = 'not_sent';
    await nextTick();
    expect(fold().folded.value).toBe(false);
  });

  it('steps aside until the keyboard is gone, including while Send blurs a request field', async () => {
    const { wrapper, fold } = host();
    await tap(wrapper, 'text');
    const answer = wrapper.get('input').element;
    answer.focus();
    viewport.resize(700); // exactly the shared 100px threshold
    await nextTick();
    expect(fold().buttonsAway.value).toBe(true);
    answer.blur();
    await nextTick();
    expect(fold().buttonsAway.value).toBe(true);
    viewport.resize(800);
    await nextTick();
    expect(fold().buttonsAway.value).toBe(false);
    expect(fold().folded.value).toBe(true);
  });

  it('folds even if the request field loses focus between pointerdown and click', async () => {
    const { wrapper, fold } = host();
    const answer = wrapper.get('input').element;
    answer.focus();
    viewport.resize(450);
    await wrapper.get('p').trigger('pointerdown');
    answer.blur();
    viewport.resize(800);
    await wrapper.get('p').trigger('click');
    expect(fold().folded.value).toBe(true);
  });

  it('keeps focus for half a second on unfold and consumes plain taps even while folded', async () => {
    const { wrapper, fold } = host();
    await tap(wrapper, 'text');
    const plain = new MouseEvent('click', { bubbles: true, cancelable: true });
    wrapper.get('p').element.dispatchEvent(plain);
    expect(plain.defaultPrevented).toBe(true);
    fold().unfold();
    const press = new MouseEvent('mousedown', { cancelable: true });
    fold().onMouseDown(press);
    expect(press.defaultPrevented).toBe(true);
    expect(fold().settling.value).toBe(true);
    vi.advanceTimersByTime(500);
    expect(fold().settling.value).toBe(false);
  });

  it('removes its listeners when the host unmounts (no module state)', async () => {
    const removeWindow = vi.spyOn(window, 'removeEventListener');
    const removeViewport = vi.spyOn(viewport, 'removeEventListener');
    const { wrapper } = host();
    wrapper.unmount();
    wrappers = wrappers.filter((mounted) => mounted !== wrapper);
    expect(removeWindow).toHaveBeenCalledWith('resize', expect.any(Function));
    expect(removeViewport).toHaveBeenCalledWith('resize', expect.any(Function));
  });
});
