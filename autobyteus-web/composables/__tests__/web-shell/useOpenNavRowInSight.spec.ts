import { expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, ref } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import { useOpenNavRowInSight } from '~/composables/layout/useOpenNavRowInSight'

it('resumes following a new page or builder conversation, not ordinary query changes after scrolling', async () => {
  const router = createRouter({ history: createMemoryHistory(), routes: [
    { path: '/:page', component: { render: () => null } },
  ] })
  await router.push('/agents')
  const builderRunId = ref<string | null>(null)
  const menu = mount(defineComponent({
    setup() {
      const section = ref<HTMLElement | null>(null)
      useOpenNavRowInSight(section, builderRunId)
      return () => h('div', { ref: section }, h('div', { 'data-nav-active': '' }, h('button')))
    },
  }), { global: { plugins: [router] } })
  const box = menu.element as HTMLElement
  Object.defineProperty(box, 'clientHeight', { value: 100 })
  menu.get('button').element.getBoundingClientRect = () => new DOMRect(0, 100, 50, 20)
  const scrollAway = async () => {
    await menu.trigger('wheel')
    box.scrollTop = 0
  }
  const go = async (path: string, runId: string | null = null) => {
    await router.push(path)
    builderRunId.value = runId
    await nextTick()
    await nextTick()
  }
  await scrollAway()
  await go('/agents?view=detail&id=first')
  expect(box.scrollTop).toBe(0)
  await go('/chat?id=one')
  expect(box.scrollTop).toBeGreaterThan(0)
  await scrollAway()
  await go('/chat?id=two')
  expect(box.scrollTop).toBe(0)
  await go('/chat?id=three', 'three')
  expect(box.scrollTop).toBeGreaterThan(0)
  await scrollAway()
  await go('/chat?id=four', 'four')
  expect(box.scrollTop).toBeGreaterThan(0)
  menu.unmount()
})
