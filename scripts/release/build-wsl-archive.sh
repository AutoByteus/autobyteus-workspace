#!/bin/bash
# Called from the repository root on the x64 release runner, also for a build without publication.
set -euo pipefail
version=$(node -p "require('./autobyteus-web/package.json').version")
base=autobyteus-wsl-$version-x64
out=$(mktemp -d)
work=$(mktemp -d)
layer=autobyteus-server-ts/docker/wsl
container=
cleanup() {
  if [[ -n $container ]]; then docker rm -v "$container" >/dev/null; fi
  rm -rf "$work"
}
trap cleanup EXIT
# Build the release image from this exact checkout; the Docker release tag need not exist yet.
docker build -f autobyteus-server-ts/docker/Dockerfile.monorepo -t "abt-server:$version" .
docker build -f "$layer/Dockerfile.wsl" --build-arg "RELEASE_IMAGE=abt-server:$version" -t "abt-wsl:$version" "$layer"
container=$(docker create "abt-wsl:$version")
docker export "$container" | tar --delete .dockerenv | gzip -n -1 |
  split --bytes=1900000000 --numeric-suffixes=1 --suffix-length=3 - "$out/$base.tar.gz."
archive=$work/archive.tar.gz
cat "$out/$base".tar.gz.* >"$archive"
unpacked=$(bash "$layer/check-archive.sh" "$archive" "$version")
node --input-type=module - "$out" "$base" "$version" "$archive" "$unpacked" <<'JS'
import { createReadStream } from 'node:fs'
import { readdir, stat, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { join } from 'node:path'
const [out, base, version, archive, used] = process.argv.slice(2)
const unpackedBytes = Number(used)
if (!Number.isSafeInteger(unpackedBytes) || unpackedBytes <= 0) throw new Error('Invalid archive size: ' + used)
async function describe(path) {
  const hash = createHash('sha256')
  for await (const chunk of createReadStream(path)) hash.update(chunk)
  return { bytes: (await stat(path)).size, sha256: hash.digest('hex') }
}
const parts = []
for (const file of (await readdir(out)).sort()) {
  const part = { file, ...await describe(join(out, file)) }
  if (part.bytes > 1900000000 || !part.bytes) throw new Error(file)
  parts.push(part)
}
const description = { version, format: 'tar.gz', ...await describe(archive), unpackedBytes, parts }
console.log(description)
await writeFile(join(out, base + '.json'), JSON.stringify(description, null, 2) + '\n')
JS
echo "path=$out" >> "$GITHUB_OUTPUT"
