import type { WindowsSetup } from '../windows/windowsSetup'
import type { ServerStatusManager } from '../server/serverStatusManager'
import type { WindowsServerManager } from '../server/windowsServerManager'

/** Only the composition connects first-start setup to the server's lifecycle. */
export async function startWindowsNode(
  setup: Pick<WindowsSetup, 'ensureSetUp' | 'retryStart' | 'started' | 'startFailed'>,
  status: Pick<ServerStatusManager, 'initializeServer'>,
  retry?: Pick<WindowsServerManager, 'stopServer'>,
) {
  try {
    if (retry) {
      // Consume START_FAILED before awaiting stop, so a second click cannot start another retry.
      setup.retryStart()
      await retry.stopServer()
    } else await setup.ensureSetUp()
    await status.initializeServer()
    setup.started()
  } catch (error) {
    setup.startFailed(error)
    throw error
  }
}
