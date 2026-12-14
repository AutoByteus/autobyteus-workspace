import { execFile } from 'node:child_process'
import { mkdir, readdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import { promisify } from 'node:util'
import * as tar from 'tar'

/** The Linux layer the Windows app carries, to bring an existing install's Linux to its version. */
export const WSL_LAYER_EXTRA_RESOURCE = { from: 'resources/wsl-layer.tar', to: 'wsl-layer.tar' }

const run = promisify(execFile)

async function committed(directory: string, name: string): Promise<Buffer | null> {
  try {
    return (await run('git', ['show', 'HEAD:./' + name], { cwd: directory, encoding: 'buffer' })).stdout
  } catch {
    return null
  }
}

/**
 * Pack the layer folder. The installer in the Linux identifies the layer by its bytes, and the
 * Linux archive was built from the same commit on Linux, so the bytes must be the committed ones:
 * never CRLF, and in a release build (`release`) exactly HEAD's.
 */
export async function packWslLayer(directory: string, archive: string, release: boolean): Promise<void> {
  const names = (await readdir(directory, { withFileTypes: true }))
    .filter(entry => entry.isFile()).map(entry => entry.name).sort()
  if (!names.length) throw new Error('No Linux layer files in ' + directory)
  for (const name of names) {
    const bytes = await readFile(path.join(directory, name))
    if (bytes.includes('\r')) throw new Error(`Linux layer file ${name} has CR line endings; it must be LF`)
    if ((await committed(directory, name))?.equals(bytes)) continue
    const message = `Linux layer file ${name} differs from HEAD`
    if (release) throw new Error(message)
    console.warn(message)
  }
  await mkdir(path.dirname(archive), { recursive: true })
  await tar.create({ file: archive, cwd: directory, portable: true }, names)
}
