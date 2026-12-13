import { LinuxServerManager } from './linuxServerManager'
import { WindowsServerManager, type WindowsServices } from './windowsServerManager'
import { MacOSServerManager } from './macOSServerManager'
import { BaseServerManager } from './baseServerManager'
import { logger } from '../logger'
import type { EmbeddedServerLaunchConfig } from './embeddedServerLaunchConfig'

/**
 * Factory to create the appropriate server manager based on platform
 */
export class ServerManagerFactory {
  /**
   * Create a server manager instance appropriate for the current platform
   */
  static createServerManager(config: EmbeddedServerLaunchConfig, services?: WindowsServices): BaseServerManager {
    const platform = process.platform
    
    logger.info(`Creating server manager for platform: ${platform}`)
    
    switch (platform) {
      case 'linux':
        return new LinuxServerManager(config)
      case 'win32':
        if (!services) throw new Error('Missing Windows services')
        return new WindowsServerManager(config, services)
      case 'darwin':
        return new MacOSServerManager(config)
      default:
        logger.warn(`Unknown platform: ${platform}, falling back to Linux server manager`)
        return new LinuxServerManager(config)
    }
  }
}
