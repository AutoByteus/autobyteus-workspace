import { createHash } from 'node:crypto'
import { createReadStream } from 'node:fs'
import { mkdir, open, rm, stat, type FileHandle } from 'node:fs/promises'
import path from 'node:path'
import { ReleaseFiles } from './releaseFiles'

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

async function hashPrefix(handle: FileHandle, start: number, bytes: number) {
  const hash = createHash('sha256')
  if (bytes) {
    const stream = handle.createReadStream({ start, end: start + bytes - 1, autoClose: false })
    for await (const chunk of stream) hash.update(chunk)
  }
  return hash
}

export class WslArchive {
  constructor(readonly version: string,
    private readonly files: Pick<ReleaseFiles, 'json' | 'bytes' | 'wrongBytes'> = new ReleaseFiles(version)) {}

  describe() {
    return this.files.json(archiveName(this.version) + '.json', raw => parseArchive(raw, this.version))
  }

  /** How many bytes of the archive a download folder doesn't hold yet, by size; hashes decide later. */
  async missingBytes(folder: string, item: ArchiveDescription) {
    const size = await stat(path.join(folder, archiveName(this.version) + '.tar.gz')).then(file => file.size, () => 0)
    return Math.max(0, item.bytes - size)
  }

  // Join directly in the download folder, so the disk never needs two copies.
  // What has arrived stays; the joined hash is checked independently before import.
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
      for (const part of item.parts) {
        await this.receive(handle, offset, part, progress)
        offset += part.bytes
      }
      await handle.truncate(item.bytes)
    } finally { await handle.close() }
    const joined = createHash('sha256')
    for await (const chunk of createReadStream(file)) joined.update(chunk)
    if (joined.digest('hex') !== item.sha256) throw new ArchiveMismatch('Joined archive checksum mismatch')
    return file
  }

  // One part: keeps what is there and adds the rest. Only bytes proven wrong are cut, so a broken
  // connection or a closed app costs nothing.
  private async receive(handle: FileHandle, offset: number, part: ArchiveDescription['parts'][number],
    progress: (bytes: number) => void) {
    let have = Math.min(part.bytes, (await handle.stat()).size - offset)
    let hash = await hashPrefix(handle, offset, have)
    if (have === part.bytes) {
      if (hash.digest('hex') === part.sha256) return progress(offset + have)
      await handle.truncate(offset)
      hash = createHash('sha256')
      have = 0
    }
    progress(offset + have)
    for await (const chunk of this.files.bytes(part.file, have, part.bytes)) {
      hash.update(chunk)
      let cursor = 0
      while (cursor < chunk.byteLength) {
        const { bytesWritten } = await handle.write(chunk, cursor, chunk.byteLength - cursor, offset + have)
        if (!bytesWritten) throw new Error('Cannot write download: ' + part.file)
        cursor += bytesWritten
        have += bytesWritten
      }
      progress(offset + have)
    }
    if (hash.digest('hex') === part.sha256) return
    await handle.truncate(offset)
    this.files.wrongBytes(part.file)
    throw new ArchiveMismatch(part.file)
  }

  async remove(file: string) { await rm(file, { force: true }) }
}
