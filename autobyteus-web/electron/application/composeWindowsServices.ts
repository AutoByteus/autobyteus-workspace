import { win32 as path } from 'node:path'
import { app } from 'electron'
import type { ElectronLaunchProfile } from '../launch-profile/electronLaunchProfile'
import { windowsDistribution } from '../launch-profile/windowsDistribution'
import { logger } from '../logger'
import { WindowsIpc, type WindowsRegistry } from '../windows/windowsIpc'
import { WindowsSetup } from '../windows/windowsSetup'
import { WindowsSharedFolders } from '../windows/windowsSharedFolders'
import { WslArchive } from '../windows/wslArchive'
import { WslHost } from '../windows/wslHost'

/** One profile, distribution and grant owner for setup, folder dialogs and server starts. */
export function composeWindowsServices(registry: WindowsRegistry, profile: ElectronLaunchProfile) {
  const log = (message: string) => logger.warn(message)
  const target = windowsDistribution(profile, path.dirname(process.execPath))
  const host = new WslHost(target)
  const folders = new WindowsSharedFolders(app.getPath('userData'), {
    profile: app.getPath('home'), testRoot: target.root, roaming: app.getPath('appData'), local: process.env.LOCALAPPDATA!,
  }, host, log)
  const setup = new WindowsSetup(host, new WslArchive(app.getVersion()),
    state => registry.broadcast('windows-setup:state', state), log)
  const ipc = new WindowsIpc(registry, setup, folders)
  return { setup, ipc, services: { host, folders, busy: () => ipc.busy() } }
}
