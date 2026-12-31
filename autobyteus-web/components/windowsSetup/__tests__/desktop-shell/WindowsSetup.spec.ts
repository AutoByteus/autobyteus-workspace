import { stubWindowsLock } from '~/utils/__tests__/windowsOperationFixture'
import { afterEach, beforeEach, it, expect, vi } from 'vitest'
import { mount, flushPromises, type VueWrapper } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createRouter, createMemoryHistory } from 'vue-router'
import { useServerStore } from '~/stores/serverStore'
import { useWindowsSetupStore } from '~/stores/windowsSetupStore'
import { useFirstStartEngineInstall } from '~/composables/useFirstStartEngineInstall'
import { useLocalization } from '~/composables/useLocalization'
import { ServerStatus } from '~/types/serverStatus'
import type { WindowsSetupState } from '~/shared/windows'
import WindowsSetup from '../../WindowsSetup.vue'
import WindowsFirstStartView from '../../WindowsFirstStartView.vue'
import WslNetworkSetupCard from '~/components/settings/phone/WslNetworkSetupCard.vue'

const extensions = vi.hoisted(() => ({ itemOf: vi.fn(), install: vi.fn() }))
vi.mock('~/stores/extensionsStore', () => ({ useExtensionsStore: () => extensions }))
vi.mock('~/stores/windowsSharedFoldersStore', () => ({
  useWindowsSharedFoldersStore: () => ({ load: vi.fn(), changing: false }),
}))

const state = (): WindowsSetupState => ({
  step: 'wsl', status: 'needsUser', drive: 'D', freshlySetUp: false, failure: null,
  drives: [
    { letter: 'D', folder: 'D:\\Apps\\AutoByteus', fits: true, freeBytes: 44e9 },
    { letter: 'C', folder: 'C:\\AutoByteus', fits: false, freeBytes: 11e9, reason: 'C_WOULD_KEEP_LESS_THAN_10_GB' },
  ],
  steps: { wsl: 'running', download: 'waiting', setUp: 'waiting', start: 'waiting' },
  progress: { doneBytes: 0, totalBytes: 2e9 },
})
let view: VueWrapper
let locks: ReturnType<typeof stubWindowsLock>
beforeEach(() => { locks = stubWindowsLock() })
afterEach(() => locks.mockRestore())
const original = window.electronAPI
const act = vi.fn()
const restart = vi.fn()
beforeEach(() => {
  setActivePinia(createPinia())
  vi.clearAllMocks()
  window.electronAPI = {
    actWindowsSetup: act, restartWsl: restart,
    getWindowsSetupState: async () => state(), onWindowsSetupState: () => () => {},
    getYourAutoByteusInfo: vi.fn()
      .mockResolvedValueOnce({ wslNetworkingRequested: 'mirrored', wslConfigNewerThanVm: true })
      .mockResolvedValue({ wslNetworkingRequested: 'mirrored', wslConfigNewerThanVm: false }),
  } as any
})
afterEach(() => { view?.unmount(); window.electronAPI = original; vi.useRealTimers() })

it('pauses while choosing; one action when the drive panel closes', async () => {
  vi.useFakeTimers()
  view = mount(WindowsFirstStartView, { props: { state: state() } })
  await view.get('[data-testid="windows-drive-change"]').trigger('click')
  expect(view.get('[data-testid="windows-drive-C"] input').attributes('disabled')).toBeDefined()
  await vi.advanceTimersByTimeAsync(2000)
  expect(act).not.toHaveBeenCalled()
  await view.get('[data-testid="windows-drive-done"]').trigger('click')
  await vi.advanceTimersByTimeAsync(1500)
  expect(act).toHaveBeenCalledExactlyOnceWith('turnOnWsl')
})

it('names the folder the data goes to, for the chosen drive and for each drive, in both languages (AC-013)', async () => {
  const { setPreference } = useLocalization()
  view = mount(WindowsFirstStartView, { props: { state: state() } })
  const line = () => view.get('[data-testid="windows-drive-line"] span').text()
  expect(line()).toBe('Needs about 10 GB of free space. Goes to D:\\Apps\\AutoByteus.')
  await view.get('[data-testid="windows-drive-change"]').trigger('click')
  expect(view.get('[data-testid="windows-drive-D"]').text()).toContain('D:\\Apps\\AutoByteus')
  expect(view.get('[data-testid="windows-drive-C"]').text()).toContain('C:\\AutoByteus')
  await view.get('[data-testid="windows-drive-done"]').trigger('click')
  const locked: WindowsSetupState = { ...state(), step: 'download', status: 'running' }
  await view.setProps({ state: locked })
  expect(line()).toBe('Setting up in D:\\Apps\\AutoByteus (about 10 GB).')
  await setPreference('zh-CN')
  try {
    expect(line()).toBe('正在设置到 D:\\Apps\\AutoByteus（约 10 GB）。')
    await view.setProps({ state: state() })
    expect(line()).toBe('需要约 10 GB 可用空间，将放在 D:\\Apps\\AutoByteus。')
  } finally { await setPreference('en') }
})

it.each(['NOT_X64', 'WINDOWS_TOO_OLD', 'VIRTUALIZATION_OFF'] as const)('shows %s instead of starting any step', code => {
  view = mount(WindowsFirstStartView, { props: { state: {
    ...state(), step: 'check', failure: { code, detail: '' }, status: 'failed',
  } } })
  expect(view.find('[data-testid="windows-first-start-steps"]').exists()).toBe(false)
  expect(view.get('[data-testid="windows-blocked"]').text()).not.toContain('windowsSetup.')
  expect(view.find('button').exists()).toBe(code !== 'NOT_X64')
})

it.each([
  ['wsl', 'WSL_PROMPT_REFUSED', 'your IT department may need to turn on WSL'],
  ['download', 'DOWNLOAD_FAILED', 'Check your internet connection'],
  ['download', 'ARCHIVE_MISMATCH', 'downloads the damaged part again'],
  ['setUp', 'C_BELOW_5_GB', 'at least 5 GB free'],
] as const)('offers a retry on the failed %s step for %s (AC-B9)', async (step, code, advice) => {
  const snapshot = state()
  if (step !== 'wsl') snapshot.steps.wsl = 'done'
  if (step === 'setUp') snapshot.steps.download = 'done'
  snapshot.steps[step] = 'running'
  view = mount(WindowsFirstStartView, { props: { state: {
    ...snapshot, step, status: 'failed', failure: { code, detail: 'technical detail' },
  } } })
  const line = view.get('[data-testid="windows-step-' + step + '"]')
  expect(line.text()).toContain(advice)
  expect(line.text()).not.toContain('technical detail')
  expect(act).not.toHaveBeenCalled()
  await line.get('[data-testid="windows-try-again"]').trigger('click')
  expect(act).toHaveBeenCalledExactlyOnceWith('tryAgain')
})

it('waits for Check again when neither drive fits (AC-B4)', async () => {
  view = mount(WindowsFirstStartView, { props: { state: {
    ...state(), step: 'check', drive: null, status: 'needsUser', failure: { code: 'NO_DRIVE_FITS', detail: '' },
    steps: { wsl: 'waiting', download: 'waiting', setUp: 'waiting', start: 'waiting' },
    drives: [{ letter: 'C', folder: 'C:\\AutoByteus', freeBytes: 11e9, fits: false }, { letter: 'D', folder: 'D:\\AutoByteus', freeBytes: 1e9, fits: false }],
  } } })
  const alert = view.get('[data-testid="windows-no-space"]')
  expect(alert.text()).toContain('Not enough free space')
  expect(alert.text()).toContain('at least 10 GB free on C:')
  expect(act).not.toHaveBeenCalled()
  await alert.get('[data-testid="windows-check-space"]').trigger('click')
  expect(act).toHaveBeenCalledExactlyOnceWith('checkAgain')
})

it.each(['setUp', 'start'] as const)('shows BIOS guidance and copies WSL text on %s', async step => {
  const detail = 'WSL: HCS_E_HYPERV_NOT_INSTALLED (0x80370102)'
  view = mount(WindowsFirstStartView, { props: { state: {
    ...state(), step, failure: { code: step === 'start' ? 'START_FAILED' : 'IMPORT_FAILED', detail }, status: 'failed',
  } } })
  const line = view.get('[data-testid="windows-step-' + step + '"]')
  expect(line.text()).toContain('BIOS')
  expect(line.text()).not.toContain('0x80370102')
  await line.findAll('button')[1].trigger('click')
  expect(view.emitted('copy')?.[0]).toEqual([detail])
})

it('later opening, update and rollback remain distinct from initial setup and never offer reset', async () => {
  const server = useServerStore()
  server.status = ServerStatus.UPDATING
  server.targetVersion = '1.6.1'
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/', component: { template: '<div />' } }] })
  view = mount(WindowsSetup, { global: { plugins: [router] } })
  await flushPromises()
  expect(view.text()).toContain('Updating AutoByteus to 1.6.1')
  server.status = ServerStatus.RUNNING
  server.updateFailure = { kind: 'update-failed', targetVersion: '1.6.1', version: '1.6.0', message: 'Starter refused.' }
  await flushPromises()
  expect(view.text()).toContain("The update didn't finish")
  expect(view.text()).toContain('1.6.0')
  expect(view.text()).toContain('Starter refused.')
  expect(view.text()).not.toMatch(/Reset|isn’t responding/)
  await view.get('[data-testid="windows-continue"]').trigger('click')
  expect(view.find('[data-testid="windows-setup"]').exists()).toBe(false)
})

it.each(['notInstalled', 'installed', 'notAvailableHere', 'failed'])('offers first install once: %s', async status => {
  const setup = useWindowsSetupStore()
  const run = useFirstStartEngineInstall()
  extensions.itemOf.mockReturnValue({ id: 'computer-engine', state: status, notAvailableReason: status === 'notAvailableHere' ? 'platform' : null })
  await run()
  expect(extensions.itemOf).not.toHaveBeenCalled()
  setup.state = { ...state(), step: 'ready', freshlySetUp: true }
  await run(); await run()
  expect(extensions.itemOf).toHaveBeenCalledExactlyOnceWith('computer-engine')
  expect(extensions.install).toHaveBeenCalledTimes(status === 'notInstalled' ? 1 : 0)
})

it('uses the fixed port and warns before an explicit WSL restart, then shows the NAT fallback', async () => {
  restart.mockResolvedValue({ ok: true })
  view = mount(WslNetworkSetupCard, { props: { port: 34567 } })
  await flushPromises()
  expect(view.text()).toContain('Saved.')
  expect(view.text()).toContain('-LocalPorts 34567')
  await view.get('[data-testid="wsl-setup-restart"]').trigger('click')
  expect(view.get('[role="alertdialog"]').text()).toContain('Docker Desktop')
  expect(restart).not.toHaveBeenCalled()
  await view.get('[data-testid="wsl-restart-confirm"]').trigger('click')
  await flushPromises()
  expect(restart).toHaveBeenCalledOnce()
  expect(view.text()).toContain('Windows did not turn on mirrored networking')
})

it('explains Docker discovery instead of declaring its published port unreachable; re-reads on focus', async () => {
  view = mount(WslNetworkSetupCard, { props: { port: 29695, dockerName: 'Work' } })
  await flushPromises()
  expect(view.text()).toContain("can't list the ways to reach Work")
  expect(view.text()).not.toContain('Windows lets only this PC')
  expect(view.text()).toContain('-LocalPorts 29695')
  window.dispatchEvent(new Event('focus'))
  await flushPromises()
  expect(view.text()).toContain('Windows did not turn on mirrored networking')
  expect(restart).not.toHaveBeenCalled()
})

/** A later opening: the setup is finished, so the window shows the node's start. */
async function openedWindow(status: ServerStatus) {
  window.electronAPI.getWindowsSetupState = async () => ({ ...state(), step: 'ready', drives: [] })
  const server = useServerStore()
  server.status = status
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/', component: { template: '<div />' } }] })
  view = mount(WindowsSetup, { global: { plugins: [router] } })
  await flushPromises()
  return server
}
const note = () => view.find('[data-testid="windows-starting-note"]')
const delayed = 'Startup is taking longer than usual. Waiting for the backend; see logs for details.'

it.each([
  ['en', 'Show details', "This version can't run on this PC yet. AutoByteus updates itself when a version can."],
  ['zh-CN', '显示详情', '这个版本暂时还不能在这台电脑上运行。有合适的版本时，AutoByteus 会自动更新。'],
] as const)('explains NEEDS_NEW_IMAGE on Windows without a Docker command, even in details (%s)', async (locale, show, reason) => {
  const { setPreference } = useLocalization()
  await setPreference(locale)
  try {
    const server = await openedWindow(ServerStatus.UPDATING)
    server.updateServerStatus({
      status: ServerStatus.RUNNING, baseUrl: 'http://localhost:29695', urls: server.urls, healthCheckStatus: 'ok',
      diagnostic: {
        kind: 'update-failed', code: 'NEEDS_NEW_IMAGE', version: '1.5.16', targetVersion: '1.5.17',
        message: 'This update needs a new Docker image: autobyteus-docker upgrade --all --tag 1.5.17',
      },
    })
    await flushPromises()
    const body = view.get('[data-testid="windows-update-failed"]').text()
    expect(body).toContain('1.5.16')
    expect(body).toContain('1.5.17')
    expect(view.text()).toContain(reason)
    await view.findAll('button').find(button => button.text() === show)!.trigger('click')
    expect(view.get('[data-testid="windows-details"] pre').text()).toBe(reason)
    expect(view.text()).not.toMatch(/docker/i)
    await view.get('[data-testid="windows-continue"]').trigger('click')
    expect(view.find('[data-testid="windows-setup"]').exists()).toBe(false)
    expect(server.status).toBe(ServerStatus.RUNNING)
  } finally { await setPreference('en') }
})

it('says from the start that restarting WSL can take about two minutes (CR-18)', async () => {
  const setup = useWindowsSetupStore()
  restart.mockReturnValue(new Promise(() => {}))
  const server = await openedWindow(ServerStatus.RESTARTING)
  expect(note().exists()).toBe(false)
  void setup.restartWsl()
  await flushPromises()
  expect(view.get('[data-testid="windows-starting"]').text()).toContain('Restarting WSL and AutoByteus…')
  expect(note().text()).toBe('This can take about two minutes.')
  // The slow-start report does not replace it: the screen keeps one note.
  server.updateServerStatus({ status: ServerStatus.RESTARTING, message: delayed } as any)
  await flushPromises()
  expect(view.findAll('[data-testid="windows-starting-note"]').map(line => line.text())).toEqual(['This can take about two minutes.'])
})

it.each([ServerStatus.STARTING, ServerStatus.RESTARTING])('adds a line once a %s is reported slow, and drops it when it ends', async status => {
  const server = await openedWindow(status)
  server.updateServerStatus({ status } as any)
  await flushPromises()
  expect(note().exists()).toBe(false)
  server.updateServerStatus({ status, message: delayed } as any)
  await flushPromises()
  expect(note().text()).toBe('Still starting. This can take a few minutes.')
  expect(view.text()).not.toContain(delayed)
  server.updateServerStatus({ status: ServerStatus.ERROR, message: 'Backend port 42817 is in use' } as any)
  await flushPromises()
  expect(note().exists()).toBe(false)
  expect(view.find('[data-testid="windows-not-answering"]').exists()).toBe(true)
})

it('shows no slow-start line while an update runs', async () => {
  const server = await openedWindow(ServerStatus.STARTING)
  server.updateServerStatus({ status: ServerStatus.STARTING, message: delayed } as any)
  server.updateServerStatus({ status: ServerStatus.UPDATING, targetVersion: '1.6.1' } as any)
  await flushPromises()
  expect(view.text()).toContain('Updating AutoByteus to 1.6.1')
  expect(note().exists()).toBe(false)
})

it('names the Windows program that holds the port, as Mac and Linux do (CR-17)', async () => {
  const server = await openedWindow(ServerStatus.STARTING)
  const restartServer = vi.spyOn(server, 'restartServer').mockResolvedValue()
  server.updateServerStatus({ status: ServerStatus.ERROR, message: 'Backend port 42817 is in use', diagnostic: {
    kind: 'port-conflict', port: 42817, inspection: 'available', observedAt: 'now',
    owners: [{ pid: 912, executable: 'node.exe' }, { pid: 4 }],
  } } as any)
  await flushPromises()
  const card = view.get('[data-testid="windows-not-answering"]')
  expect(card.get('[data-testid="windows-port-conflict"]').text()).toContain('Backend port 42817 is already in use.')
  expect(card.findAll('li').map(line => line.text())).toEqual(['node.exe (PID 912)', 'Unknown application (PID 4)'])
  expect(card.text()).toContain('stop or reconfigure it, then click Restart AutoByteus.')
  expect(card.text()).not.toContain('Restart Server')
  expect(card.text()).not.toContain('Restarting it usually helps')
  expect(card.text()).not.toMatch(/Reset/)
  await card.get('[data-testid="windows-restart"]').trigger('click')
  expect(restartServer).toHaveBeenCalledOnce()
})

/** A first install whose node did not start: the window still shows the setup, at its last step. */
async function firstStartFailed(diagnostic?: Record<string, unknown>) {
  window.electronAPI.getWindowsSetupState = async () => ({
    ...state(), step: 'start', status: 'failed', failure: { code: 'START_FAILED', detail: 'technical detail' },
    steps: { wsl: 'done', download: 'done', setUp: 'done', start: 'running' },
  })
  const server = useServerStore()
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/', component: { template: '<div />' } }] })
  view = mount(WindowsSetup, { global: { plugins: [router] } })
  await flushPromises()
  server.updateServerStatus({ status: ServerStatus.ERROR, message: 'Backend port 42817 is in use', diagnostic } as any)
  await flushPromises()
  return view.get('[data-testid="windows-step-start"]')
}

it('names the program that holds the port on a first install too (CR-20)', async () => {
  const step = await firstStartFailed({
    kind: 'port-conflict', port: 42817, inspection: 'available', observedAt: 'now', owners: [{ pid: 912, executable: 'node.exe' }],
  })
  expect(step.text()).toContain("Your AutoByteus didn't start.")
  expect(step.get('[data-testid="windows-port-conflict"]').text()).toContain('Backend port 42817 is already in use.')
  expect(step.findAll('li').map(line => line.text())).toEqual(['node.exe (PID 912)'])
  expect(step.text()).toContain('stop or reconfigure it, then click Try again.')
  expect(step.text()).not.toContain('Restart Server')
  expect(step.find('[data-testid="windows-try-again"]').exists()).toBe(true)
  expect(view.find('[data-testid="windows-not-answering"]').exists()).toBe(false)
})

it('adds nothing to a first install that failed for another reason (CR-20)', async () => {
  const step = await firstStartFailed()
  expect(step.text()).toContain("Your AutoByteus didn't start.")
  expect(view.find('[data-testid="windows-port-conflict"]').exists()).toBe(false)
})

it('names the button each Windows screen has, in Chinese too (O-1)', async () => {
  const conflict = { kind: 'port-conflict', port: 42817, inspection: 'available', observedAt: 'now', owners: [{ pid: 912 }] }
  const { setPreference } = useLocalization()
  await setPreference('zh-CN')
  try {
    const step = await firstStartFailed(conflict)
    expect(step.get('[data-testid="windows-port-conflict"]').text()).toContain('然后点击“重试”。')
    expect(step.get('[data-testid="windows-try-again"]').text()).toBe('重试')
    view.unmount()
    setActivePinia(createPinia())
    const server = await openedWindow(ServerStatus.STARTING)
    server.updateServerStatus({ status: ServerStatus.ERROR, message: 'x', diagnostic: conflict } as any)
    await flushPromises()
    expect(view.get('[data-testid="windows-port-conflict"]').text()).toContain('然后点击“重启 AutoByteus”。')
    expect(view.get('[data-testid="windows-restart"]').text()).toBe('重启 AutoByteus')
  } finally { await setPreference('en') }
})

it('says plainly when Windows did not restart, keeping both buttons and the details to copy (FU-792-14)', async () => {
  const pending = (detail: string): WindowsSetupState => ({ ...state(), failure: { code: 'RESTART_PENDING', detail } })
  view = mount(WindowsFirstStartView, { props: { state: pending('') } })
  const step = () => view.get('[data-testid="windows-step-wsl"]')
  expect(view.find('[data-testid="windows-restart-failed"]').exists()).toBe(false)
  expect(step().text()).not.toContain('Copy details')

  await view.setProps({ state: pending('shutdown.exe refused (203)') })
  const line = view.get('[data-testid="windows-restart-failed"]')
  expect(line.text()).toBe('Windows did not restart. Restart your PC from the Start menu; AutoByteus continues after you sign in.')
  expect(line.attributes('role')).toBe('alert')
  expect(step().text()).not.toContain('(203)')
  await step().findAll('button').find(button => button.text() === 'Copy details')!.trigger('click')
  expect(view.emitted('copy')).toEqual([['shutdown.exe refused (203)']])
  await view.get('[data-testid="windows-restart-now"]').trigger('click')
  expect(act).toHaveBeenCalledExactlyOnceWith('restartNow')

  await step().findAll('button').find(button => button.text() === 'Later')!.trigger('click')
  expect(view.find('[data-testid="windows-restart-failed"]').exists()).toBe(true)

  const { setPreference } = useLocalization()
  await setPreference('zh-CN')
  try {
    expect(view.get('[data-testid="windows-restart-failed"]').text()).toBe('Windows 未能重新启动。请从“开始”菜单重新启动电脑；登录后 AutoByteus 会继续。')
  } finally { await setPreference('en') }
})

