import { readFile } from 'node:fs/promises'

import type { WslHost } from './wslHost'

// Unpack the bundle in a private folder and run its own installer. It uses only bash, mktemp and
// tar, which every released archive has, and holds nothing of the user's.
const install = 'set -eu; umask 077; d=$(mktemp -d /run/autobyteus-layer.XXXXXX); trap \'rm -rf -- "$d"\' EXIT; '
  + 'tar -x --no-same-owner -f - -C "$d"; bash "$d/install-wsl-layer.sh" "$d"'

export type WslLayer = { state: 'unchanged' | 'installed'; id: string; restart: boolean }

/** Bring the Linux's own files (autobyteus-server-ts/docker/wsl/layer) to this app's version.
 * The installer in the bundle decides whether anything changes. */
export async function syncWslLayer(
  host: Pick<WslHost, 'rootWithInput'>, bundlePath: string, signal: AbortSignal,
): Promise<WslLayer> {
  const output = await host.rootWithInput(install, await readFile(bundlePath), 120_000, signal)
  const line = output.match(/^LAYER (unchanged|installed) ([0-9a-f]{64})( restart)?$/m)
  if (!line) throw new Error('The Linux layer installer did not report its result: ' + output)
  return { state: line[1] as WslLayer['state'], id: line[2], restart: !!line[3] }
}
