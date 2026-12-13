import { createHash } from 'node:crypto'
import { win32 as path } from 'node:path'
import type { ElectronLaunchProfile } from '../launch-profile/electronLaunchProfile'

const resumePrefix = '--resume-wsl-e2e='

/** The sole source of WSL identity. Use the existing, canonical, validated launch root. */
export function windowsDistribution(profile: ElectronLaunchProfile) {
  const root = profile.name === 'e2e' ? profile.paths.root : null
  if (root !== null && !/^[a-z]:\\/i.test(root)) throw new Error('WSL tests require a local Windows drive.')
  const id = root && createHash('sha256').update(root.toLowerCase()).digest('hex').slice(0, 20)
  const name = id ? 'AutoByteus-E2E-' + id : 'AutoByteus'
  const drive = root ? root[0].toUpperCase() : null
  return {
    name, drive, root,
    directory(letter: string) {
      if (!/^[A-Z]$/.test(letter) || (drive && drive !== letter)) throw new Error('Invalid WSL setup drive')
      return path.join(root ?? letter + ':\\', name)
    },
    // RunOnce does not inherit the original test launcher's environment.
    resume: root ? ' ' + resumePrefix + Buffer.from(JSON.stringify([root, profile.clientEndpoint.port])).toString('base64url') : '',
  }
}

/** Re-enter through resolveElectronLaunchProfile (including protection of production paths and port). */
export function wslResumeEnvironment(env: NodeJS.ProcessEnv, argv: string[]): NodeJS.ProcessEnv {
  const resume = argv.find(arg => arg.startsWith(resumePrefix))
  if (!resume) return env
  const [root, port] = JSON.parse(Buffer.from(resume.slice(resumePrefix.length), 'base64url').toString('utf8'))
  if (typeof root !== 'string' || !Number.isInteger(port)) throw new Error('Invalid WSL test resume')
  return {
    ...env, AUTOBYTEUS_ELECTRON_LAUNCH_PROFILE: 'e2e',
    AUTOBYTEUS_ELECTRON_DATA_ROOT: root, AUTOBYTEUS_ELECTRON_SERVER_PORT: String(port),
  }
}
