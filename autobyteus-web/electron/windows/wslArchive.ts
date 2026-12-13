import { createHash } from 'node:crypto'
import { createReadStream } from 'node:fs'
import { mkdir, open, rm, type FileHandle } from 'node:fs/promises'
import path from 'node:path'

const releases = 'https://github.com/AutoByteus/autobyteus-workspace/releases/download/'
const archiveName = (version: string) => 'autobyteus-wsl-' + version + '-x64'
type Digest = { sha256: string; bytes: number }
export type ArchiveDescription = Digest & {
  version: string
  format: 'tar.gz'
  unpackedBytes: number
  parts: (Digest & { file: string })[]
}
export class ArchiveMismatch extends Error {}

const validSize = (n: unknown) => Number.isSafeInteger(n) && Number(n) > 0
function validDigest(value: unknown): value is Digest {
  const part = value as Digest
  return validSize(part?.bytes) && typeof part.sha256 === 'string' && /^[a-f0-9]{64}$/.test(part.sha256)
}

export function parseArchive(raw: unknown, version: string): ArchiveDescription {
  const item = raw as ArchiveDescription
  if (!validDigest(item) || item.version !== version || item.format !== 'tar.gz'
    || !/^\d+\.\d+\.\d+(?:-beta\.\d+)?$/.test(version) || !validSize(item.unpackedBytes)
    || !Array.isArray(item.parts) || !item.parts.length || item.parts.length > 999
    || item.parts.some((p, i) => !validDigest(p) || p.bytes > 1_900_000_000
      || p.file !== archiveName(version) + '.tar.gz.' + String(i + 1).padStart(3, '0'))
    || item.parts.reduce((n, p) => n + p.bytes, 0) !== item.bytes) {
    throw new ArchiveMismatch('Invalid WSL release description for ' + version)
  }
  return item
}

async function matches(handle: FileHandle, start: number, part: Digest) {
  const hash = createHash('sha256')
  const stream = handle.createReadStream({ start, end: start + part.bytes - 1, autoClose: false })
  for await (const chunk of stream) hash.update(chunk)
  return hash.digest('hex') === part.sha256
}

export class WslArchive {
  constructor(readonly version: string, private readonly request = fetch) {}

  private async get(name: string) {
    const response = await this.request(releases + 'v' + this.version + '/' + name)
    if (!response.ok) throw new Error(name + ': HTTP ' + response.status)
    return response
  }

  async describe() {
    const response = await this.get(archiveName(this.version) + '.json')
    return parseArchive(await response.json(), this.version)
  }

  // Join directly in the download folder, so the disk never needs two copies.
  // Resume only whole verified parts. The joined hash is checked independently before import.
  async fetch(dir: string, item: ArchiveDescription, progress: (bytes: number) => void) {
    await mkdir(dir, { recursive: true })
    const file = path.join(dir, archiveName(this.version) + '.tar.gz')
    // Windows refuses truncate on append handles. Never truncate a previously verified prefix on open.
    const handle = await open(file, 'r+').catch((error: NodeJS.ErrnoException) => {
      if (error.code !== 'ENOENT') throw error
      return open(file, 'wx+')
    })
    try {
      let offset = 0
      const length = (await handle.stat()).size
      for (const part of item.parts) {
        if (length >= offset + part.bytes && await matches(handle, offset, part)) {
          offset += part.bytes
          progress(offset)
          continue
        }
        await handle.truncate(offset)
        const { body } = await this.get(part.file)
        if (!body) throw new Error('Empty download: ' + part.file)
        const reader = body.getReader()
        const hash = createHash('sha256')
        let written = 0
        try {
          while (true) {
            const { done, value } = await reader.read()
            if (done) break
            if (written + value.byteLength > part.bytes) throw new ArchiveMismatch(part.file)
            hash.update(value)
            let cursor = 0
            while (cursor < value.byteLength) {
              const { bytesWritten } = await handle.write(value, cursor, value.byteLength - cursor, offset + written)
              if (!bytesWritten) throw new Error('Cannot write download: ' + part.file)
              cursor += bytesWritten
              written += bytesWritten
            }
            progress(offset + written)
          }
          if (written !== part.bytes || hash.digest('hex') !== part.sha256) throw new ArchiveMismatch(part.file)
        } catch (error) {
          await reader.cancel().catch(() => {})
          await handle.truncate(offset)
          throw error
        }
        offset += written
      }
      await handle.truncate(item.bytes)
    } finally { await handle.close() }
    const joined = createHash('sha256')
    for await (const chunk of createReadStream(file)) joined.update(chunk)
    if (joined.digest('hex') !== item.sha256) throw new ArchiveMismatch('Joined archive checksum mismatch')
    return file
  }

  async remove(file: string) { await rm(file, { force: true }) }
}
