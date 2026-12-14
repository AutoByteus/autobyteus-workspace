import { BaseServerManager } from './baseServerManager'
import type { EmbeddedServerLaunchConfig } from './embeddedServerLaunchConfig'
import { logger } from '../logger'
import { AppDataService } from './services/AppDataService'

/** Only native servers have a local server bundle and a desktop-managed data directory. */
export abstract class NativeServerManager extends BaseServerManager {
  protected appDataDir: string = ''
  protected firstRun: boolean = false
  protected serverDir: string = ''
  protected appDataService: AppDataService

  constructor(launchConfig: EmbeddedServerLaunchConfig) {
    super(launchConfig)
    this.appDataService = new AppDataService(launchConfig.baseDataRoot, this.serverUrl)
    this.appDataDir = this.appDataService.getAppDataDir()
    this.firstRun = this.appDataService.isFirstRun()
    this.appDataService.initialize()
  }

  /**
   * Validate that all required files and directories exist.
   */
  protected validateServerEnvironment(serverDir: string): string[] {
    return this.appDataService.validateEnvironment(serverDir)
  }

  /**
   * Get path to the server executable based on the platform.
   * Must be implemented by subclasses.
   */
  protected abstract getServerRoot(): string;

  /**
   * Get the application's data directory path.
   */
  public getAppDataDir(): string {
    return this.appDataService.getAppDataDir()
  }

  /**
   * Reset the app data directory to a clean state.
   */
  public async resetAppDataDir(): Promise<void> {
    try {
      await this.appDataService.resetAppDataDir()
      this.appDataDir = this.appDataService.getAppDataDir()
      this.firstRun = this.appDataService.isFirstRun()
    } catch (error) {
      logger.error('Failed to reset app data directory:', error)
      throw error
    }
  }

  protected async prepareStart(): Promise<void> {
    const serverRoot = this.getServerRoot()
    this.serverDir = serverRoot

    logger.info(`Server installation directory: ${this.serverDir}`)
    logger.info(`App data directory: ${this.appDataDir}`)

    this.firstRun = this.appDataService.isFirstRun()
    if (this.firstRun) {
      this.appDataService.initializeFirstRun(this.serverDir)
      this.firstRun = this.appDataService.isFirstRun()
    }

    const validationErrors = this.validateServerEnvironment(this.serverDir)
    if (validationErrors.length > 0) {
      const errorMessage = `Server environment validation failed:\n- ${validationErrors.join('\n- ')}`
      logger.error(errorMessage)
      throw new Error(errorMessage)
    }
  }
}
