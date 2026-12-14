import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { syncWslLayer } from '../../wslLayer'

// The one fixed script: unpack the bundle in a private folder and run its own installer.
const script = 'set -eu; umask 077; d=$(mktemp -d /run/autobyteus-layer.XXXXXX); trap \'rm -rf -- "$d"\' EXIT; ' +
  'tar -x --no-same-owner -f - -C "$d"; bash "$d/install-wsl-layer.sh" "$d"'
const id = 'a1'.repeat(32)
const bytes = Buffer.from([0, 1, 13, 10, 255])
let dir = '', bundle = ''
beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'layer-'))
  bundle = join(dir, 'wsl-layer.tar')
  await writeFile(bundle, bytes)
})
afterEach(() => rm(dir, { recursive: true, force: true }))
const host = (output: string) => ({ rootWithInput: vi.fn(async () => output) })
const signal = new AbortController().signal

it('hands the bundle to the fixed installer script, with a time limit and the start signal', async () => {
  const wsl = host('LAYER installed ' + id + ' restart')
  expect(await syncWslLayer(wsl, bundle, signal)).toEqual({ state: 'installed', id, restart: true })
  expect(wsl.rootWithInput).toHaveBeenCalledExactlyOnceWith(script, bytes, 120_000, signal)
})

it.each([
  ['LAYER unchanged ' + id, 'unchanged'],
  ['LAYER installed ' + id, 'installed'],
])('reads "%s"', async (output, state) => {
  expect(await syncWslLayer(host(output), bundle, signal)).toEqual({ state, id, restart: false })
})

it.each(['', 'LAYER installed', 'LAYER removed ' + id, 'LAYER unchanged abc', 'note: LAYER unchanged ' + id,
  'LAYER installed ' + id + ' later'])('rejects other output: "%s"', async output => {
  await expect(syncWslLayer(host(output), bundle, signal)).rejects.toThrow('did not report its result')
})

it('passes on a failed installer, and a missing bundle never reaches the Linux', async () => {
  const failing = { rootWithInput: vi.fn(async () => { throw new Error('exit 1') }) }
  await expect(syncWslLayer(failing, bundle, signal)).rejects.toThrow('exit 1')
  const wsl = host('LAYER unchanged ' + id)
  await expect(syncWslLayer(wsl, join(dir, 'missing.tar'), signal)).rejects.toThrow('ENOENT')
  expect(wsl.rootWithInput).not.toHaveBeenCalled()
})
