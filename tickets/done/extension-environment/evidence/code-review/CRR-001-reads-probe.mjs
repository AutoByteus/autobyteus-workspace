// Usage: node CRR-001-reads-probe.mjs <checkout with a built server>. Opens nothing: `gnome-shell --version` only prints.
import path from 'node:path'
import { pathToFileURL } from 'node:url'
const dist = path.join(process.argv[2], 'autobyteus-server-ts/dist/extensions')
const load = (file) => import(pathToFileURL(path.join(dist, file)).href)
const { userDesktopReader } = await load('services/user-desktop.js')
const { ExtensionManager } = await load('services/extension-manager.js')
const { readExtensionCatalogEntry } = await load('domain/extension-description.js')
const { unavailableReason, notAvailableText } = await load('domain/extension-availability.js')

const platform = 'linux-x64'
const entryOf = (id, desktop) => readExtensionCatalogEntry({ id, name: id, description: '', version: '2.0.1', contractVersion: 8,
  offeredOn: 'every-node', platforms: [platform], needsThisComputer: true, ...(desktop ? { requires: { desktop } } : {}),
  packageUrl: 'https://example.invalid/x.tgz', sha256: '0'.repeat(64) })
const GNOME = entryOf('desktop-control', [{ name: 'GNOME', session: 'wayland', minVersion: '48' }])

// 1. The reader with the environment of the packaged desktop app's node (PATH and XDG_* only).
const seen = await userDesktopReader(platform, process.env)()
console.log('1 packaged node environment:', JSON.stringify(seen), '->', unavailableReason(GNOME, { platform, runsInContainer: false, userDesktop: seen }) ?? 'available')

// 2. How often one request asks for the desktop, on a desktop that calls itself GNOME without GNOME Shell.
let asked = 0, programs = 0
const read = userDesktopReader(platform, { XDG_CURRENT_DESKTOP: 'Budgie:GNOME' }, async () => { programs++; return null })
const catalog = { status: 'verified', entries: [entryOf('plain', null)] }
const manager = new ExtensionManager({ platform, isDesktopNode: true, runsInContainer: false,
  readUserDesktop: () => { asked++; return read() },
  catalog: { current: () => catalog, fetch: async () => catalog },
  store: { read: async () => ({}), packagedIds: async () => [], packageDir: () => '/nonexistent', dataDir: () => '/nonexistent/data',
    stagedPackageDir: () => '/nonexistent/new', shortDir: () => '/nonexistent/s', folder: () => '/nonexistent' },
  installer: { discard: async () => undefined, stage: async () => { throw new Error('not here') } },
  log: { append: () => undefined }, host: {} })
const count = async (name, run) => { asked = programs = 0; await run(); console.log(`2 ${name}: desktop asked ${asked}x, gnome-shell started ${programs}x`) }
await count('list', () => manager.list({ refreshCatalog: true }))
await count('install', () => manager.install('plain'))

// 3. A lowest version named for a desktop whose version is not read.
const KDE = entryOf('kde', [{ name: 'KDE', session: 'wayland', minVersion: '6' }])
const kdeHost = { platform, runsInContainer: false, userDesktop: await userDesktopReader(platform, { XDG_CURRENT_DESKTOP: 'KDE', XDG_SESSION_TYPE: 'wayland' })() }
const reason = unavailableReason(KDE, kdeHost)
console.log('3 KDE with minVersion 6 on KDE:', reason, '-', notAvailableText(reason, KDE, kdeHost))
