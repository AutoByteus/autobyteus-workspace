/**
 * autobyteus-685 E3-1: removing a node from the list through the registry IPC answers the new list and how this app's
 * credential on that node was revoked; the window shows it as a step. The list change is made whatever the revocation
 * does. Electron, the registry file and the node-access service are doubles; nothing touches real user data.
 */
import { it, expect, vi, beforeEach } from 'vitest'

const mocks = vi.hoisted(() => ({
  detectManaged: vi.fn(),
  updaterOptions: [] as Array<{ recoverAfterFailedInstall?: () => void; testFeedUrl?: string }>,
  serverManager: { stopServer: vi.fn(), isServerProcessGone: vi.fn(), setRuntimeEnvOverrides: vi.fn() },
  logger: { error: vi.fn(), warn: vi.fn(), info: vi.fn(), debug: vi.fn(), close: vi.fn(), child: vi.fn() },
  ipcMain: { handle: vi.fn(), on: vi.fn() },
  app: { setDesktopName: vi.fn(), on: vi.fn(), quit: vi.fn(), exit: vi.fn(), relaunch: vi.fn(), getPath: vi.fn(() => '/test-owned-data'), getVersion: vi.fn(() => '1.5.15-test'), isPackaged: false },
}))

vi.mock('electron', () => ({
  app: mocks.app,
  BrowserWindow: { getAllWindows: () => [] }, dialog: {}, ipcMain: mocks.ipcMain, shell: {},
}))
vi.mock('../../../updater/linuxManagedInstall', () => ({ detectLinuxManagedInstall: mocks.detectManaged }))
vi.mock('electron-is-dev', () => ({ default: true }))
vi.mock('../../../logger', () => { mocks.logger.child.mockReturnValue(mocks.logger); return { logger: mocks.logger } })
vi.mock('../../../server/serverManagerFactory', () => ({ ServerManagerFactory: { createServerManager: () => mocks.serverManager } }))
vi.mock('../../../server/serverStatusManager', () => ({ ServerStatusManager: class { on() {} } }))
vi.mock('../../../updater/appUpdater', () => ({
  AppUpdater: class { constructor(options: (typeof mocks.updaterOptions)[number]) { mocks.updaterOptions.push(options) } },
}))
vi.mock('../../../updater/disabledAppUpdater', () => ({ DisabledAppUpdater: class {} }))
vi.mock('../../../browser/browser-runtime', () => ({ BrowserRuntime: class {}, startBrowserRuntime: vi.fn() }))
vi.mock('../../../browser/register-browser-shell-ipc-handlers', () => ({ registerBrowserShellIpcHandlers: vi.fn() }))
vi.mock('../../../browser/browser-bridge-auth-registry', () => ({ BrowserBridgeAuthRegistry: class {} }))
vi.mock('../../../shell/workspace-shell-window', () => ({ WorkspaceShellWindow: class {} }))
vi.mock('../../../shell/workspace-shell-window-registry', () => ({ WorkspaceShellWindowRegistry: class { broadcast() {} closeNodeWindow() {} } }))
vi.mock('../../../local-file-protocol/local-file-protocol', () => ({ installLocalFileProtocol: vi.fn() }))
vi.mock('../../../../client-data-migrations/electron-file-runner', () => ({ runElectronFileMigrations: vi.fn() }))
vi.mock('../../../rendererConsoleDiagnostics', () => ({ attachRendererConsoleDiagnostics: vi.fn(), attachRendererLoadFailureDiagnostics: vi.fn() }))

vi.mock('../../../nodeRegistryStore', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../../nodeRegistryStore')>()),
  saveNodeRegistrySnapshot: vi.fn(),
}))

import { ElectronApplication } from '../../electronApplication'
import type { NodeCredentialRevocation, NodeEntry, NodeRegistryChangeResult, NodeRegistrySnapshot } from '../../../nodeRegistryTypes'
import { saveNodeRegistrySnapshot } from '../../../nodeRegistryStore'

type ApplicationInternals = {
  nodeRegistrySnapshot: NodeRegistrySnapshot
  nodeAccess: { nodeRemoved: (entryId: string, baseUrl: string) => Promise<NodeCredentialRevocation>; refresh: () => void } | null
  installIpcHandlers: () => void
}

const remote: NodeEntry = { id: 'remote-1', name: 'beta', baseUrl: 'http://localhost:8001', nodeType: 'remote', createdAt: 't', updatedAt: 't' }
const embedded: NodeEntry = { id: 'embedded-local', name: 'Embedded Node', baseUrl: 'http://127.0.0.1:29695', nodeType: 'embedded', createdAt: 't', updatedAt: 't' }

const registryIpcWith = (revocation: NodeCredentialRevocation | null) => {
  const application = new ElectronApplication({
    profile: { name: 'e2e', baseDataRoot: '/test-owned-data', clientEndpoint: { host: '127.0.0.1', port: 54330 }, updaterEnabled: false } as never,
  }) as unknown as ApplicationInternals
  application.nodeRegistrySnapshot = { version: 3, nodes: [embedded, remote] }
  const nodeRemoved = vi.fn(async () => revocation!)
  application.nodeAccess = revocation ? { nodeRemoved, refresh: vi.fn() } : null
  application.installIpcHandlers()
  const handler = mocks.ipcMain.handle.mock.calls.find(([channel]) => channel === 'upsert-node-registry')![1] as
    (event: unknown, change: unknown) => Promise<NodeRegistryChangeResult>
  return { application, handler, nodeRemoved }
}

beforeEach(() => { vi.clearAllMocks() })

it('a removal answers the new list and the revocation, awaited, after the list change is saved', async () => {
  const refused: NodeCredentialRevocation = { outcome: 'refused', code: 'HTTP_500', message: 'The node answered HTTP 500.' }
  const { application, handler, nodeRemoved } = registryIpcWith(refused)
  const answer = await handler({}, { type: 'remove', entryId: 'remote-1' })
  expect(nodeRemoved).toHaveBeenCalledWith('remote-1', 'http://localhost:8001')
  expect(answer.revocation).toEqual(refused)
  expect(answer.snapshot.nodes.map((node) => node.id)).toEqual(['embedded-local'])
  expect(application.nodeRegistrySnapshot.nodes.map((node) => node.id)).toEqual(['embedded-local'])
  expect(saveNodeRegistrySnapshot).toHaveBeenCalledTimes(1)
})

it('without the node-access service there was no credential to revoke', async () => {
  const { handler } = registryIpcWith(null)
  await expect(handler({}, { type: 'remove', entryId: 'remote-1' })).resolves.toMatchObject({ revocation: { outcome: 'noCredential' } })
})

it('a change that removes nothing answers the list only', async () => {
  const { handler, nodeRemoved } = registryIpcWith({ outcome: 'revoked' })
  const answer = await handler({}, { type: 'rename', entryId: 'remote-1', name: 'beta two' })
  expect(answer).not.toHaveProperty('revocation')
  expect(answer.snapshot.nodes.find((node) => node.id === 'remote-1')?.name).toBe('beta two')
  expect(nodeRemoved).not.toHaveBeenCalled()
})
