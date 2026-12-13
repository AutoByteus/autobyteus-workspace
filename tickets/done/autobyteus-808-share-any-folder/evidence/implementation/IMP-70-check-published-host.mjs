// IMP-70 (autobyteus-808 SR-027): the delivery check evidence/delivery/check-published-host.mjs, rerun against the
// contract-version-4 engine. Same inputs: the released apps' own tagged source (v1.5.16-beta.6, beta.7, beta.8) reads the
// candidate package's extension.json, as their Extensions page would before Install. Expected on each:
// unavailableReason "newerAutoByteus" ("Needs a newer AutoByteus"), so the app offers no Install and never starts the
// engine. The delivery script's start probe is left out: with no Install there is no start to make.
// Run from the main worktree root on Node 22.23+: node <path>/IMP-70-check-published-host.mjs ../autobyteus-808-extensions
// Reads tagged source and the candidate extension only: no install, catalog, daemon, provider or real app.
import { execFileSync } from 'node:child_process'
import { stripTypeScriptTypes } from 'node:module'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
const ext = resolve(process.argv[2])
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim()
const manifest = JSON.parse(readFileSync(resolve(ext, 'computer-engine', 'extension.json'), 'utf8'))
console.log('Node', process.version, 'package', git('-C', ext, 'rev-parse', 'HEAD'), manifest.id, manifest.version, 'contract', manifest.contractVersion)
const moduleUrl = (source) => 'data:text/javascript;base64,' + Buffer.from(stripTypeScriptTypes(source)).toString('base64')
let failed = 0
for (const tag of ['v1.5.16-beta.6', 'v1.5.16-beta.7', 'v1.5.16-beta.8']) {
  const source = (file) => git('show', tag + ':autobyteus-server-ts/src/' + file + '.ts')
  const version = moduleUrl(source('distribution/release-version'))
  const desc = moduleUrl(source('extensions/domain/extension-description').replace('../../distribution/release-version.js', version))
  const { readExtensionDescription, SUPPORTED_CONTRACT_VERSIONS } = await import(desc)
  const { unavailableReason } = await import(moduleUrl(source('extensions/domain/extension-availability').replace('./extension-description.js', desc)))
  const reason = unavailableReason(readExtensionDescription(manifest), { platform: 'darwin-arm64', runsInContainer: false })
  const ok = reason === 'newerAutoByteus'
  if (!ok) failed += 1
  console.log(tag, git('rev-parse', tag + '^{commit}'), 'supports', JSON.stringify(SUPPORTED_CONTRACT_VERSIONS), 'unavailableReason:', reason, ok ? 'PASS (Needs a newer AutoByteus, no Install)' : 'FAIL')
}
console.log(failed ? `FAIL: ${failed} released app(s) would offer the engine` : 'PASS: no released app offers the version-4 engine')
process.exitCode = failed ? 1 : 0
