import { afterEach, beforeEach, it, expect, vi } from 'vitest'
import { nextTick } from 'vue'
import { createPinia, setActivePinia } from 'pinia'
import { mount, enableAutoUnmount } from '@vue/test-utils'
import TeamChangeConfirmDialog from '../TeamChangeConfirmDialog.vue'

vi.mock('~/composables/chat/useChatModelCatalog', () => ({ useChatModelCatalog: () => ({
  ensureCatalog: vi.fn(), schemaFor: () => null, modelLabel: (_: string, id: string) => id,
}) }))

enableAutoUnmount(afterEach)
beforeEach(() => setActivePinia(createPinia()))
const selection = (llmModelIdentifier: string) => ({ runtimeKind: 'codex_app_server', llmModelIdentifier, llmConfig: null })
const change = {
  team: 'Review', teamRunId: 'copy', index: 2, total: 3, saving: false, decide: vi.fn(),
  confirmation: { setting: selection('new'), kept: ['/lead'], overridden: [{ address: '/writer', selection: selection('old') }] },
}
const open = () => mount(TeamChangeConfirmDialog, { attachTo: document.body, props: { change } })
const press = (key: string, shiftKey = false) => document.activeElement?.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key, shiftKey }))

it('names only replaced settings, focuses Cancel, traps Tab in either direction and cancels on Escape', async () => {
  const view = open()
  await nextTick()
  const dialog = document.querySelector('[role="dialog"]')!
  const [cancel, save] = dialog.querySelectorAll('button')
  expect(dialog.querySelector('h2')!.textContent).toBe('Change all members of Review? (2 of 3)')
  expect(dialog.querySelector('p')!.textContent).toContain('except lead.')
  expect(dialog.querySelectorAll('li')).toHaveLength(1)
  expect(dialog.querySelector('li')!.textContent).toContain('writer')
  expect(dialog.querySelector('li')!.textContent).toContain('old')
  expect(cancel!.textContent).toBe('Cancel')
  expect(save!.textContent?.trim()).toBe('Save')
  expect(document.activeElement).toBe(cancel)
  press('Tab', true)
  expect(document.activeElement).toBe(save)
  press('Tab')
  expect(document.activeElement).toBe(cancel)
  press('Escape')
  expect(view.emitted('cancel')).toHaveLength(1)
  expect(view.emitted('confirm')).toBeUndefined()
})

it('uses the short title for one Team, then disables both actions while saving', async () => {
  const view = open()
  await view.setProps({ change: { ...change, index: 1, total: 1 } })
  expect(document.querySelector('[role="dialog"] h2')?.textContent).toBe('Change all members?')
  const buttons = document.querySelectorAll<HTMLButtonElement>('[role="dialog"] button')
  buttons[1]!.click()
  expect(view.emitted('confirm')).toHaveLength(1)
  await view.setProps({ change: { ...change, saving: true } })
  expect([...buttons].every(button => button.disabled)).toBe(true)
  buttons[0]!.blur()
  press('Tab')
  expect(document.activeElement).toBe(document.querySelector('[role="dialog"] h2'))
  press('Escape')
  expect(view.emitted('cancel')).toBeUndefined()
})

it('recaptures Tab and handles Escape after focus falls to the page, then returns to the opener', async () => {
  const opener = document.body.appendChild(document.createElement('button'))
  opener.focus()
  const view = open()
  await nextTick()
  const cancel = document.querySelector<HTMLButtonElement>('[role="dialog"] button')!
  cancel.blur()
  expect(document.activeElement).toBe(document.body)
  press('Tab')
  expect(document.activeElement).toBe(cancel)
  cancel.blur()
  press('Escape')
  expect(view.emitted('cancel')).toHaveLength(1)
  view.unmount()
  expect(document.activeElement).toBe(opener)
  opener.remove()
})
