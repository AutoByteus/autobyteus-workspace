import { expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent, nextTick, reactive, ref } from 'vue'
import { useRequestInFeed } from '~/composables/userActionRequests/useRequestInFeed'

it.each([
  ['keep top', 60, 180, 0, true],
  ['move only far enough', 60, 280, 30, true],
  ['cap at the new heading', 60, 580, 100, true],
  ['pin a clipped top', -25, 180, -25, false],
  ['leave the reader alone', 300, 540, 0, false],
] as const)('changes the form and keeps focus safe: %s', async (_, start, bottom, shift, inForm) => {
  const state = reactive({ formRequestId: 'A' })
  const wrapper = mount(defineComponent({
    setup() {
      const feed = ref<HTMLElement>()
      useRequestInFeed(state, () => false, () => {}, () => feed.value ?? null, move => move(feed.value!))
      return { state, feed }
    },
    template: `<div ref="feed">
      <div v-for="id in ['A','B']" :key="id" :data-user-action-request="id">
        <section v-if="id === state.formRequestId" tabindex="-1"><textarea /></section>
      </div>
      <input />
    </div>`,
  }), { attachTo: document.body })
  const feed = wrapper.element as HTMLElement
  const rect = (el: Element, top: number, bottom: number) => {
    el.getBoundingClientRect = () => ({ top, bottom } as DOMRect)
  }
  rect(feed, 0, 250)
  rect(wrapper.get('[data-user-action-request=A]').element, start, start + 140)
  rect(wrapper.get('[data-user-action-request=B]').element, start + 40, bottom)
  feed.scrollTop = 100
  wrapper.get(inForm ? 'textarea' : 'input').element.focus()
  state.formRequestId = 'B'
  await nextTick()
  await nextTick()
  expect(document.activeElement).toBe(wrapper.get(inForm ? 'section' : 'input').element)
  expect(feed.scrollTop).toBe(100 + shift)
  wrapper.unmount()
})
