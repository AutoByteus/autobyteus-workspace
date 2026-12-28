import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import ChatWorkspaceMenu from '../../ChatWorkspaceMenu.vue'
import { useWorkspaceStore } from '~/stores/workspace'
import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore'

/** The workspace menu's group "Shared File System" (autobyteus-834; VIS-15, VIS-40, VIS-41). */
const node = vi.hoisted(() => ({ shares: [] as unknown[], fails: false, asked: 0 }))
vi.mock('~/utils/apolloClient', () => ({
  getApolloClient: () => ({
    query: vi.fn(async () => {
      node.asked += 1
      if (node.fails) throw new Error('Cannot query field "fileShares"')
      return { data: { fileShares: node.shares } }
    }),
    mutate: vi.fn(),
  }),
}))

const share = (name: string, state: string, computer: string | null = 'linux-box') =>
  ({ computer, name, path: `/Volumes/autobyteus-files/${name}`, state })
const workspace = (workspaceId: string, name: string, absolutePath: string, isTemp = false) =>
  ({ workspaceId, name, absolutePath, isTemp, workspaceConfig: {} })

let wrapper: VueWrapper | null = null
const openMenu = async (chosen: Record<string, unknown> = { kind: 'existing', workspaceId: 'temp_ws_default' }) => {
  wrapper = mount(ChatWorkspaceMenu, { props: { workspace: chosen as never }, attachTo: document.body })
  await wrapper.get('[data-test="chat-workspace-trigger"]').trigger('click')
  await flushPromises()
  return wrapper
}
const lines = (menu: VueWrapper) => menu.findAll('[data-test="chat-workspace-shared-line"]').map((line) => line.text())
const offered = (menu: VueWrapper) => menu.findAll('[data-test^="chat-workspace-shared-"][data-option]').map((option) => option.attributes('data-test'))

beforeEach(() => {
  setActivePinia(createPinia())
  useWorkspaceStore().workspaces = {
    temp_ws_default: workspace('temp_ws_default', 'temp', '/Users/me/.autobyteus/temp_workspace', true),
    ws_notes: workspace('ws_notes', 'notes', '/Users/me/notes'),
  } as never
  useWindowNodeContextStore().$patch({ entryId: 'embedded-local' } as never)
  node.shares = [share('projects', 'connected')]
  node.fails = false
  node.asked = 0
})

afterEach(() => {
  wrapper?.unmount()
  wrapper = null
  vi.restoreAllMocks()
})

describe('ChatWorkspaceMenu shared folders (autobyteus-834)', () => {
  it('reads the shares when it opens and lists them by name after your workspaces, with computer and path', async () => {
    node.shares = [share('projects', 'connected'), share('photos', 'ok', null)]
    const menu = await openMenu()
    expect(node.asked).toBe(1)
    expect(offered(menu)).toEqual(['chat-workspace-shared-photos', 'chat-workspace-shared-projects'])
    expect(lines(menu)).toEqual(['This computer · /Volumes/autobyteus-files/photos', 'linux-box · /Volumes/autobyteus-files/projects'])
    const text = menu.get('[role="listbox"]').text()
    expect(text.indexOf('Your workspaces')).toBeLessThan(text.indexOf('Shared File System'))
  })

  it('chooses a shared folder as "Open another folder…" does, and then offers it no longer', async () => {
    const menu = await openMenu()
    await menu.get('[data-test="chat-workspace-shared-projects"]').trigger('click')
    expect(menu.emitted('select')).toEqual([[{ kind: 'folder', rootPath: '/Volumes/autobyteus-files/projects' }]])
    wrapper!.unmount()
    const chosen = await openMenu({ kind: 'folder', rootPath: '/Volumes/autobyteus-files/projects' })
    expect(offered(chosen)).toEqual([])
    expect(chosen.text()).not.toContain('Shared File System')
  })

  it('offers no share that is already a workspace', async () => {
    useWorkspaceStore().workspaces.ws_shared = workspace('ws_shared', 'projects', '/Volumes/autobyteus-files/projects/') as never
    const menu = await openMenu()
    expect(offered(menu)).toEqual([])
  })

  it('says why a share cannot be used now, in the place of its path', async () => {
    node.shares = [
      share('a', 'unreachable'), share('b', 'off'), share('c', 'diskAway'), share('d', 'diskAway', null),
      share('e', 'notAllowedHere'), share('f', 'notAllowedThere'), share('g', 'folderGone', null), share('h', 'ended'),
      share('i', 'connecting'),
    ]
    const menu = await openMenu()
    expect(lines(menu)).toEqual([
      'linux-box can’t be reached', 'Shared File System is off on linux-box', 'Its disk isn’t connected to linux-box',
      'Its disk isn’t connected to this computer', 'macOS doesn’t let AutoByteus use it',
      'macOS on linux-box doesn’t let AutoByteus use its disk', 'Its folder isn’t there any more', 'No longer shared',
      'linux-box · /Volumes/autobyteus-files/i',
    ])
  })

  it('is found by the search, which says so when nothing matches', async () => {
    node.shares = [share('projects', 'connected'), share('photos', 'connected')]
    const menu = await openMenu()
    const search = menu.get('[data-test="chat-workspace-search"]')
    await search.setValue('proj')
    expect(offered(menu)).toEqual(['chat-workspace-shared-projects'])
    expect(menu.find('[data-test="chat-workspace-search-empty"]').exists()).toBe(false)
    await search.setValue('zzz')
    expect(offered(menu)).toEqual([])
    expect(menu.find('[data-test="chat-workspace-search-empty"]').exists()).toBe(true)
  })

  it('has no group on a node that cannot say', async () => {
    node.fails = true
    const menu = await openMenu()
    expect(offered(menu)).toEqual([])
    expect(menu.text()).not.toContain('Shared File System')
  })
})
