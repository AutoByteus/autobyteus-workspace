/** The part of Electron's `app.commandLine` this uses. */
type CommandLineSwitches = Readonly<{ appendSwitch(name: string, value?: string): void }>

/**
 * autobyteus-623 (REQ-005): an isolated (e2e) app never reads, creates or prompts for an OS secret-store item. The
 * installed app and a local build share the item's name ("<app name> Safe Storage" on macOS), so without this a test
 * build reads the user's real key or opens a keychain dialog. Must run before the app is ready.
 * - macOS: a mock keychain (an in-memory key).
 * - Linux: the basic password store (no keyring).
 * - Windows: nothing needed; DPAPI is bound to the user and the data folder, which is the e2e data root.
 */
export function applyE2ESecretStoreIsolation(commandLine: CommandLineSwitches, platform: NodeJS.Platform): void {
  if (platform === 'darwin') commandLine.appendSwitch('use-mock-keychain')
  else if (platform === 'linux') commandLine.appendSwitch('password-store', 'basic')
}
