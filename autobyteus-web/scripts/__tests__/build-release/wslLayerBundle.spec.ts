// @vitest-environment node
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import * as tar from 'tar'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { packWslLayer, WSL_LAYER_EXTRA_RESOURCE } from '../../../build/scripts/wslLayerBundle'

const layer = path.resolve(__dirname, '../../../../autobyteus-server-ts/docker/wsl/layer')
let dir = '', source = '', archive = ''
const git = (...args: string[]) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', '-c', 'core.autocrlf=false', ...args], { cwd: dir })
const write = (name: string, text: string) => writeFileSync(path.join(source, name), text)

beforeEach(() => {
  dir = mkdtempSync(path.join(tmpdir(), 'bundle-'))
  source = path.join(dir, 'layer')
  archive = path.join(dir, 'out', 'wsl-layer.tar')
  mkdirSync(source)
  write('install-wsl-layer.sh', '#!/bin/bash\necho\n')
  write('wsl.conf', '[boot]\n')
  git('init', '-q')
  git('add', '.')
  git('commit', '-qm', 'layer')
})
afterEach(() => { vi.restoreAllMocks(); rmSync(dir, { recursive: true, force: true }) })

async function entries(file: string) {
  const found: { path: string; type: string; uid?: number; uname?: string }[] = []
  await tar.list({ file, onReadEntry: entry => found.push({ path: entry.path, type: entry.type, uid: entry.uid, uname: entry.uname }) })
  return found
}

describe('wslLayerBundle', () => {
  it('packs exactly the layer folder of this repository, byte for byte, without owners', async () => {
    await packWslLayer(layer, archive, false)
    const found = await entries(archive)
    const names = readdirSync(layer).sort()
    expect(found.map(entry => entry.path).sort()).toEqual(names)
    expect(names).toContain('install-wsl-layer.sh')
    expect(found.every(entry => entry.type === 'File' && !entry.uid && !entry.uname)).toBe(true)
    const out = path.join(dir, 'unpacked')
    mkdirSync(out)
    await tar.x({ file: archive, cwd: out })
    for (const name of names) expect(readFileSync(path.join(out, name)).equals(readFileSync(path.join(layer, name)))).toBe(true)
  })

  it.each([true, false])('fails on CR line endings and names the file (release build: %s)', async release => {
    write('wsl.conf', '[boot]\r\n')
    await expect(packWslLayer(source, archive, release)).rejects.toThrow('wsl.conf')
    expect(existsSync(archive)).toBe(false)
  })

  it('a release build fails on a file that differs from HEAD or is not in it', async () => {
    write('wsl.conf', '[boot]\nsystemd=false\n')
    await expect(packWslLayer(source, archive, true)).rejects.toThrow('wsl.conf differs from HEAD')
    git('checkout', '-q', '--', '.')
    write('extra.sh', 'echo\n')
    await expect(packWslLayer(source, archive, true)).rejects.toThrow('extra.sh differs from HEAD')
    expect(existsSync(archive)).toBe(false)
  })

  it('a local build only warns about an uncommitted change', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    write('wsl.conf', '[boot]\nsystemd=false\n')
    await packWslLayer(source, archive, false)
    expect(warn).toHaveBeenCalledExactlyOnceWith(expect.stringContaining('wsl.conf differs from HEAD'))
    expect((await entries(archive)).length).toBe(2)
  })

  it('the Windows app carries the bundle as resources/wsl-layer.tar', () => {
    expect(WSL_LAYER_EXTRA_RESOURCE).toEqual({ from: 'resources/wsl-layer.tar', to: 'wsl-layer.tar' })
    const build = readFileSync(path.resolve(__dirname, '../../../build/scripts/build.ts'), 'utf8')
    expect(build.slice(build.indexOf('  win: {'), build.indexOf('  nsis: {'))).toContain('extraResources: [WSL_LAYER_EXTRA_RESOURCE]')
    expect(build).toContain('await packWslLayer(')
  })
})
