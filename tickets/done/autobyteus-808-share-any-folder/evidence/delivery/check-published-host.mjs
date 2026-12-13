// Run from the workspace ticket root on Node 22.23.1: node <path>/check-published-host.mjs ../autobyteus-808-extensions
// Inspect only tagged source and the candidate extension. No install/catalog, daemon, provider or real app.
import { execFileSync } from 'node:child_process'
import { stripTypeScriptTypes } from 'node:module'
import { mkdtempSync, rmSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
const ext = resolve(process.argv[2])
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim()
const pkg = resolve(ext, 'computer-engine')
const manifest = JSON.parse(readFileSync(resolve(pkg, 'extension.json'), 'utf8'))
const { default: engine } = await import(pathToFileURL(resolve(pkg, 'server/index.mjs')))
console.log('Node', process.version, 'package', git('-C', ext, 'rev-parse', 'HEAD'), manifest.id, manifest.version, 'contract', manifest.contractVersion)
const root = mkdtempSync('/private/tmp/ab808-contract-')
try {
  for (const tag of ['v1.5.16-beta.6', 'v1.5.16-beta.7', 'v1.5.16-beta.8']) {
    const source = file => git('show', tag + ':autobyteus-server-ts/src/' + file + '.ts')
    const moduleUrl = source => 'data:text/javascript;base64,' + Buffer.from(stripTypeScriptTypes(source)).toString('base64')
    const version = moduleUrl(source('distribution/release-version'))
    const desc = moduleUrl(source('extensions/domain/extension-description').replace('../../distribution/release-version.js', version))
    const { readExtensionDescription } = await import(desc)
    const { unavailableReason } = await import(moduleUrl(source('extensions/domain/extension-availability').replace('./extension-description.js', desc)))
    const { engineHostFolders } = await import(moduleUrl(source('computers/computer-folders')))
    const reason = unavailableReason(readExtensionDescription(manifest), { platform: 'darwin-arm64', runsInContainer: false })
    const hostFolders = await engineHostFolders(root, 'darwin')
    console.log(tag, git('rev-parse', tag + '^{commit}'), 'unavailableReason:', reason, 'fields:', hostFolders.map(f => Object.keys(f).join('+')))
    // Throw on any context access; never provision or start anything. The role validates inputs first.
    const ctx = new Proxy({}, {get() { throw new Error('test boundary: context accessed') }})
    try { await engine.actions.start(ctx, {json: {hostFolders}, bytes: null}) }
    catch (error) {
      console.log('start:', error.message)
      if (reason === null && error.message.startsWith('start refuses the mount point undefined')) {
        console.log('INCOMPATIBLE: eligible, then rejected before VM setup')
        continue
      }
      throw error
    }
    throw new Error('Unexpected successful start')
  }
} finally { rmSync(root, {recursive: true}) }
