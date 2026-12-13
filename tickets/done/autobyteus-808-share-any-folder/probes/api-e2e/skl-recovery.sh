#!/bin/bash
# SKL-R diagnostic: root of built superrepo. Argument: linked extensions checkout a0eb4a5.
# Splice the existing scripted CLI / virtual machine fixture into a temporary Vitest file; both production halves unchanged.
set -eu
X=$(cd "$1" && pwd -P)
F=autobyteus-server-ts/tests/unit/computers/skl-recovery-808.test.ts
test ! -e "$F"
H=$(mktemp -d /private/tmp/ab808r.XXXXXX)
trap 'rm -f "$F"; rm -rf "$H"' EXIT
sed -e '/^test(/,$d' -e '/import { checkDescription }/d' \
    -e "s|from '../computer-engine/|from '$X/computer-engine/|" \
    -e "s|import { after, before, test } from 'node:test'|import { afterAll as after, beforeAll as before, test, vi, expect } from 'vitest'|" \
    "$X/tests/computer-engine.test.mjs" > "$F"
cat >> "$F" <<'TS'
import { harness } from './computer-manager-harness.js'
test('SKL-R: next successful engine start applies a folder added while no computer runs', async () => {
  const ctx = await installed()
  const provider = engine()
  const h = harness(await fs.realpath(root))
  h.role.start.mockImplementation(hostFolders => provider.actions.start(ctx, {json:{hostFolders}}))
  h.role.stop.mockImplementation(async () => { await provider.actions.stop(ctx) })
  const research = await h.manager.createKept({name:'Research',kind:'plain',folders:[]})
  const id = research.computerId
  const waitState = state => vi.waitFor(async () => expect((await h.recordOf(id))?.state).toBe(state), {timeout:80000, interval:250})
  await waitState('ready')
  await h.manager.restartEngine()
  await waitState('stopped')
  await steer(ctx, 'fail-docker')
  await h.manager.startKept(id)
  await waitState('stopped')
  const failed = (await h.manager.list()).computers[0]
  expect(failed.note.message).toMatch(/Docker in the virtual machine did not answer/)
  console.log('After refusal:', failed.state, failed.note.message, 'core running:', h.engine.isRunning(), 'provider:', await provider.status(ctx))
  const reports = h.folder('Reports')
  await h.folders.add({path:reports, name:'Reports'})
  console.log('Listed while stopped:', (await h.folders.view()).added)
  await unsteer(ctx, 'fail-docker')
  await h.manager.startKept(id)
  await waitState('ready')
  const yaml = await fs.readFile(path.join(ctx.shortDir, 'c', 'lima.yaml'),'utf8')
  const requested = (await h.folders.hostFolders()).map(f=>f.mountPoint)
  const applied = h.engine.applied().map(f=>f.mountPoint)
  console.log('Requested:', requested, 'core applied:', applied, 'actual configuration:', yaml.split('\n').filter(l=>l.includes('mountPoint:')), 'calls:', await limaCalls(ctx))
  await h.manager.restartEngine()
  expect(applied).toEqual(requested)
  expect(requested.filter(point=>!yaml.includes(point)), 'missing from the VM configuration after retry').toEqual([])
},100000)
TS
env -i PATH="$PATH" HOME="$H" TMPDIR="$TMPDIR" pnpm -C autobyteus-server-ts exec vitest run tests/unit/computers/skl-recovery-808.test.ts --no-watch
