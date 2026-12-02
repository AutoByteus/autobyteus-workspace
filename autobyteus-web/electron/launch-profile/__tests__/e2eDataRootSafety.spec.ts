import * as fs from 'fs'
import os from 'os'
import * as path from 'path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  getResolvedSafeE2EDataRootPath,
  projectCanonicalPathWithoutMutation,
  protectedProductionPaths,
  resolveAccountHome,
  resolveExistingSafeE2EDataRoot,
} from '../e2eDataRootSafety'

describe('E2E data-root safety', () => {
  const cleanupRoots: string[] = []

  const tempRoot = (): string => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'autobyteus-safe-root-test-'))
    cleanupRoots.push(root)
    return root
  }

  afterEach(() => {
    for (const root of cleanupRoots.splice(0)) {
      fs.rmSync(root, { recursive: true, force: true })
    }
  })

  it('authorizes an existing canonical directory disjoint from production paths', () => {
    const fixture = tempRoot()
    const selected = path.join(fixture, 'selected')
    const production = path.join(fixture, 'production')
    fs.mkdirSync(selected)
    fs.mkdirSync(production)

    const resolved = resolveExistingSafeE2EDataRoot({
      selectedPath: selected,
      protectedPaths: [production],
    })

    expect(getResolvedSafeE2EDataRootPath(resolved)).toBe(fs.realpathSync(selected))
  })

  it('rejects missing roots without creating through a symlinked ancestor', () => {
    const fixture = tempRoot()
    const production = path.join(fixture, 'production')
    const alias = path.join(fixture, 'alias')
    const missing = path.join(alias, 'new-root')
    fs.mkdirSync(production)
    fs.writeFileSync(path.join(production, 'sentinel.txt'), 'unchanged')
    fs.symlinkSync(production, alias, 'dir')

    expect(projectCanonicalPathWithoutMutation(missing)).toBe(
      path.join(fs.realpathSync(production), 'new-root'),
    )
    expect(() => resolveExistingSafeE2EDataRoot({
      selectedPath: missing,
      protectedPaths: [production],
    })).toThrow('must already exist')
    expect(fs.existsSync(missing)).toBe(false)
    expect(fs.readFileSync(path.join(production, 'sentinel.txt'), 'utf8')).toBe('unchanged')
  })

  it('rejects selected-root symlinks and protected ancestors', () => {
    const fixture = tempRoot()
    const production = path.join(fixture, 'production')
    const selected = path.join(fixture, 'selected')
    const selectedAlias = path.join(fixture, 'selected-alias')
    fs.mkdirSync(production)
    fs.mkdirSync(selected)
    fs.symlinkSync(selected, selectedAlias, 'dir')

    expect(() => resolveExistingSafeE2EDataRoot({
      selectedPath: selectedAlias,
      protectedPaths: [production],
    })).toThrow('must not be a symbolic link')

    const protectedChild = path.join(production, 'child')
    fs.mkdirSync(protectedChild)
    expect(() => resolveExistingSafeE2EDataRoot({
      selectedPath: protectedChild,
      protectedPaths: [production],
    })).toThrow('overlaps protected production path')
  })
})

// autobyteus-623 REQ-007/REQ-008: the one per-platform list of production folders, and the account home it is used with.
describe('protectedProductionPaths', () => {
  it('lists the app folder and each platform\'s application and log folders under the given home', () => {
    expect(protectedProductionPaths('/h', 'darwin')).toEqual([path.join('/h', '.autobyteus'),
      path.join('/h', 'Library', 'Application Support', 'autobyteus'), path.join('/h', 'Library', 'Application Support', 'AutoByteus'),
      path.join('/h', 'Library', 'Logs', 'AutoByteus')])
    expect(protectedProductionPaths('/h', 'linux')).toEqual([path.join('/h', '.autobyteus'),
      path.join('/h', '.config', 'autobyteus'), path.join('/h', '.config', 'AutoByteus')])
    expect(protectedProductionPaths('/h', 'linux', { XDG_CONFIG_HOME: '/cfg' })).toEqual([path.join('/h', '.autobyteus'),
      path.join('/cfg', 'autobyteus'), path.join('/cfg', 'AutoByteus')])
    expect(protectedProductionPaths('/h', 'win32')).toEqual([path.join('/h', '.autobyteus'),
      path.join('/h', 'AppData', 'Roaming', 'autobyteus'), path.join('/h', 'AppData', 'Roaming', 'AutoByteus')])
  })
})

describe('resolveAccountHome', () => {
  afterEach(() => { vi.restoreAllMocks() })

  it('takes the home from the OS account record, not HOME', () => {
    vi.spyOn(os, 'userInfo').mockReturnValue({ homedir: '/made-up/account-home' } as os.UserInfo<string>)
    vi.spyOn(os, 'homedir').mockReturnValue('/made-up/scratch-home')
    expect(resolveAccountHome()).toBe('/made-up/account-home')
  })

  it('uses HOME\'s folder when the OS has no record for the user', () => {
    vi.spyOn(os, 'userInfo').mockImplementation(() => { throw new Error('no passwd entry') })
    vi.spyOn(os, 'homedir').mockReturnValue('/made-up/scratch-home')
    expect(resolveAccountHome()).toBe('/made-up/scratch-home')
  })
})
