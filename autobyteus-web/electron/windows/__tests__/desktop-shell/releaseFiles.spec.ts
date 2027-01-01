import { createHash } from 'node:crypto'
import { mkdtemp, readFile, rm, stat } from 'node:fs/promises'
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { ReleaseFiles, releaseLimits } from '../../releaseFiles'
import { ArchiveMismatch, WslArchive } from '../../wslArchive'

// The app's download against three local servers: GitHub, the mirror and our website. The app only
// accepts an https address for the mirror, so `request` maps a test address onto the local server.

const version = '1.5.22'
const mirrorAddress = 'https://mirror.test/'
const content = (seed: string, bytes: number) =>
  Buffer.alloc(bytes, createHash('sha256').update(seed).digest('hex'))
const digest = (data: Buffer) => ({ bytes: data.length, sha256: createHash('sha256').update(data).digest('hex') })
const partName = (n: number) => `autobyteus-wsl-${version}-x64.tar.gz.00${n}`
const descriptionName = `autobyteus-wsl-${version}-x64.json`
const parts = [content('first', 10_000), content('second', 6_000)]
const whole = Buffer.concat(parts)
const description = {
  version, format: 'tar.gz' as const, unpackedBytes: 1, ...digest(whole),
  parts: parts.map((data, i) => ({ file: partName(i + 1), ...digest(data) })),
}
const files = new Map<string, Buffer>([
  [partName(1), parts[0]], [partName(2), parts[1]], [descriptionName, Buffer.from(JSON.stringify(description))],
])
const [first, total] = [partName(1), parts[0].length]

type Asked = { name: string; start: number; end: number; sample: boolean; response: ServerResponse }

/** Serves the release files with ranges. `fault` answers a request itself by returning true. */
class Source {
  url = ''
  readonly asked: { name: string; start: number; end: number }[] = []
  fault: (asked: Asked) => boolean | void = () => false
  private readonly server = createServer((request, response) => this.answer(request, response))

  async listen() {
    await new Promise<void>(resolve => this.server.listen(0, '127.0.0.1', resolve))
    this.url = `http://127.0.0.1:${(this.server.address() as AddressInfo).port}`
  }

  close() {
    this.server.closeAllConnections()
    this.server.close()
  }

  private answer(request: IncomingMessage, response: ServerResponse) {
    const name = request.url!.split('/').pop()!
    const data = files.get(name)
    const range = /^bytes=(\d+)-(\d+)$/.exec(request.headers.range ?? '')
    const start = range ? Number(range[1]) : 0
    const end = range ? Number(range[2]) : (data?.length ?? 1) - 1
    this.asked.push({ name, start, end })
    if (!data) return void response.writeHead(404).end()
    if (this.fault({ name, start, end, sample: Boolean(range) && end < data.length - 1, response })) return
    if (!range) return void response.end(data)
    head(response, start, end, data.length)
    response.end(data.subarray(start, end + 1))
  }
}

const head = (response: ServerResponse, start: number, end: number, size: number) =>
  response.writeHead(206, { 'content-range': `bytes ${start}-${end}/${size}`, 'content-length': end - start + 1 })

const status = (code: number) => ({ response }: Asked) => { response.writeHead(code).end(); return true }
const silent = () => true
/** Sends the first bytes of the asked range, then breaks the connection or says nothing more. */
function only(bytes: number, then: 'break' | 'stall', { name, start, end, response }: Asked) {
  const data = files.get(name)!
  head(response, start, end, data.length)
  response.write(data.subarray(start, start + bytes), () => {
    if (then === 'break') setTimeout(() => response.socket?.destroy(), 30)
  })
  return true
}

let github: Source, mirror: Source, website: Source
let answer: (response: ServerResponse, path: string) => void
let asked: number
let requested: string[]
let dir: string
let slept: number
const defaults = { ...releaseLimits }

const says = (url: unknown) => (response: ServerResponse) => void response.end(JSON.stringify({ url }))
const sleepAnHour = () => { slept += 3_600_000 }
const pass = (ms: number) => { slept += ms } // time passes while a connection fails

const request: typeof fetch = (input, init) => {
  requested.push(String(input))
  return fetch(String(input).replace(mirrorAddress, mirror.url + '/'), init)
}
const releaseFiles = () => new ReleaseFiles(version, request,
  { github: github.url + '/releases/download/', website: website.url + '/rest/download-mirror' })
const mirrorRequests = () => requested.filter(url => url.startsWith(mirrorAddress)).length

async function collect(source: ReleaseFiles, name = first, start = 0, size = total) {
  const chunks: Uint8Array[] = []
  for await (const chunk of source.bytes(name, start, size)) chunks.push(chunk)
  return Buffer.concat(chunks)
}

beforeEach(async () => {
  github = new Source()
  mirror = new Source()
  website = new Source()
  website.fault = ({ name, response }) => { asked++; answer(response, name); return true }
  files.set('download-mirror', Buffer.from('the website'))
  files.set('elsewhere', Buffer.from('a page it redirects to'))
  await Promise.all([github.listen(), mirror.listen(), website.listen()])
  answer = says(mirrorAddress)
  asked = 0
  requested = []
  slept = 0
  const now = Date.now.bind(Date)
  vi.spyOn(Date, 'now').mockImplementation(() => now() + slept)
  Object.assign(releaseLimits,
    { question: 1_000, description: 1_000, race: 700, sampleBytes: 1_000, quiet: 1_000, pause: 5 })
  dir = await mkdtemp(join(tmpdir(), 'release-files-'))
})

afterEach(async () => {
  Object.assign(releaseLimits, defaults)
  vi.restoreAllMocks()
  for (const source of [github, mirror, website]) source.close()
  await rm(dir, { recursive: true, force: true })
})

it('keeps the limits of the download', () => {
  expect(defaults).toEqual({
    question: 5_000, questions: 3, description: 8_000, race: 8_000, sampleBytes: 4 * 1024 * 1024,
    quiet: 30_000, pause: 2_000, giveUp: 120_000, sleepMargin: 10_000,
  })
})

// Who may use the mirror

it('takes everything from GitHub when the website says no, after a break and wrong bytes too', async () => {
  answer = says(null)
  let breaks = 1
  github.fault = asked => asked.name === first && breaks-- > 0 ? only(4_000, 'break', asked) : false
  const source = releaseFiles()

  expect(await source.json(descriptionName, raw => raw)).toEqual(description)
  expect(await collect(source)).toEqual(parts[0])
  source.wrongBytes(first)
  expect(await collect(source)).toEqual(parts[0])
  expect(await collect(source, partName(2), 0, parts[1].length)).toEqual(parts[1])

  expect(mirrorRequests()).toBe(0)
  expect(mirror.asked).toEqual([])
  expect(github.asked.filter(a => a.name === first).map(a => a.start)).toEqual([0, 4_000, 0])
  expect(asked).toBe(4) // before every connection: the part, after the break, again, the next part
})

it.each([
  ['an error', (response: ServerResponse) => void response.writeHead(500).end()],
  ['a redirect, even to a yes', (response: ServerResponse, path: string) => {
    if (path === 'elsewhere') says(mirrorAddress)(response)
    else response.writeHead(302, { location: 'elsewhere' }).end()
  }],
  ['a page', (response: ServerResponse) => void response.end('<!doctype html>')],
  ['nothing in it', (response: ServerResponse) => void response.end('{}')],
  ['null', (response: ServerResponse) => void response.end('null')],
  ['no address', says(5)],
  ['an address without TLS', says('http://mirror.test/')],
  ['no web address', says('mirror.test')],
  ['silence', () => {}],
])('does not use the mirror when the website answers with %s', async (_name, reply) => {
  releaseLimits.question = 200
  answer = reply

  expect(await collect(releaseFiles())).toEqual(parts[0])

  expect(asked).toBe(3)
  expect(requested.filter(url => url.includes('mirror.test'))).toEqual([])
  expect(mirror.asked).toEqual([])
})

it('does not use the mirror when the website cannot be reached', async () => {
  website.close()

  expect(await collect(releaseFiles())).toEqual(parts[0])

  expect(mirrorRequests()).toBe(0)
})

it('asks again after a break and follows the new answer', async () => {
  github.fault = asked => asked.sample ? silent() : false
  mirror.fault = asked => {
    if (asked.sample) return false
    answer = says(null) // a VPN is switched on, and the connection breaks
    return only(4_000, 'break', asked)
  }

  expect(await collect(releaseFiles())).toEqual(parts[0])

  expect(mirrorRequests()).toBe(2) // the speed sample and the stream that broke
  expect(github.asked.at(-1)).toMatchObject({ start: 4_000, end: total - 1 })
})

it('tests both sources once it may use the mirror', async () => {
  answer = says(null)
  github.fault = asked => {
    if (asked.sample) return silent()
    if (asked.start) return false
    answer = says(mirrorAddress) // the VPN is switched off, and the connection breaks
    return only(4_000, 'break', asked)
  }

  expect(await collect(releaseFiles())).toEqual(parts[0])

  expect(mirror.asked).toEqual([
    { name: first, start: 4_000, end: 4_999 }, { name: first, start: 4_000, end: total - 1 },
  ])
})

it("takes the description from GitHub, and the mirror's only when GitHub's cannot be read", async () => {
  const source = releaseFiles()
  expect(await source.json(descriptionName, raw => raw)).toEqual(description)
  expect(asked).toBe(0)

  github.fault = status(500)
  expect(await source.json(descriptionName, raw => raw)).toEqual(description)
  expect(mirror.asked).toHaveLength(1)

  mirror.fault = status(404)
  await expect(source.json(descriptionName, raw => raw)).rejects.toThrow(descriptionName + ': HTTP 500')

  answer = says(null)
  await expect(source.json(descriptionName, raw => raw)).rejects.toThrow('HTTP 500')
  expect(mirror.asked).toHaveLength(2)
})

// The faster source

it.each([
  ['GitHub is slow', 'mirror', () => { github.fault = asked => only(10, 'stall', asked) }],
  ['GitHub fails', 'mirror', () => { github.fault = status(500) }],
  ['the mirror is slow', 'github', () => { mirror.fault = asked => only(10, 'stall', asked) }],
  ['the mirror does not answer', 'github', () => { mirror.fault = silent }],
  ['the mirror lacks the file', 'github', () => { mirror.fault = status(404) }],
  ['the mirror answers with the whole file', 'github', () => {
    mirror.fault = ({ name, response }) => { response.end(files.get(name)); return true }
  }],
  ['the mirror has another size', 'github', () => {
    mirror.fault = ({ start, end, response }) => {
      head(response, start, end, total + 1).end(parts[0].subarray(start, end + 1))
      return true
    }
  }],
])('takes the other source when %s', async (_name, winner, arrange) => {
  arrange()
  // A source that is only slow or faulty for the sample would be fine for the stream.
  const faster = winner === 'mirror' ? mirror : github
  const source = releaseFiles()

  expect(await collect(source)).toEqual(parts[0])

  expect(faster.asked).toEqual([{ name: first, start: 0, end: 999 }, { name: first, start: 0, end: total - 1 }])
  expect((winner === 'mirror' ? github : mirror).asked).toEqual([{ name: first, start: 0, end: 999 }])
})

it('takes the source that delivered more when neither finishes the sample in time', async () => {
  github.fault = asked => asked.sample ? only(100, 'stall', asked) : false
  mirror.fault = asked => asked.sample ? only(500, 'stall', asked) : false

  expect(await collect(releaseFiles())).toEqual(parts[0])

  expect(mirror.asked.at(-1)).toEqual({ name: first, start: 0, end: total - 1 })
})

it('keeps the source for the next part and tests only once', async () => {
  github.fault = silent
  const source = releaseFiles()

  expect(await collect(source)).toEqual(parts[0])
  expect(await collect(source, partName(2), 0, parts[1].length)).toEqual(parts[1])

  expect(mirror.asked.map(a => [a.name, a.end])).toEqual([[first, 999], [first, total - 1], [partName(2), 5_999]])
  expect(github.asked).toHaveLength(1)
  expect(asked).toBe(2)
})

// Going on after a break

it('goes on at the same byte when the connection breaks or stands still', async () => {
  answer = says(null)
  const faults = [(a: Asked) => only(3_000, 'break', a), (a: Asked) => only(2_000, 'stall', a), status(503), silent]
  github.fault = asked => faults.shift()?.(asked) ?? false

  expect(await collect(releaseFiles())).toEqual(parts[0])

  expect(github.asked.map(a => a.start)).toEqual([0, 3_000, 5_000, 5_000, 5_000])
})

it('goes on by itself when the network is away for less than two minutes', async () => {
  answer = says(null)
  let failures = 11
  github.fault = asked => failures-- > 0 ? (pass(10_000), status(503)(asked)) : false

  expect(await collect(releaseFiles())).toEqual(parts[0])
})

it('gives up after two minutes of trying without a byte', async () => {
  answer = says(null)
  github.fault = asked => { pass(10_000); return status(503)(asked) }

  await expect(collect(releaseFiles())).rejects.toThrow('HTTP 503')

  expect(github.asked).toHaveLength(12)
})

it('starts the two minutes again with every byte', async () => {
  answer = says(null)
  let attempt = 0
  github.fault = asked => {
    if (attempt++ % 2) return only(500, 'break', asked)
    pass(10_000) // twenty such waits are more than three minutes, with bytes in between
    return status(503)(asked)
  }

  expect(await collect(releaseFiles())).toEqual(parts[0])

  expect(github.asked).toHaveLength(40)
})

it('has the full two minutes after the PC slept with a connection open', async () => {
  answer = says(null)
  let attempt = 0
  github.fault = asked => {
    attempt++
    if (attempt === 11) {
      setTimeout(() => { sleepAnHour(); asked.response.socket?.destroy() }, 30)
      return true
    }
    if (attempt > 22) return false
    pass(10_000)
    return status(503)(asked)
  }

  expect(await collect(releaseFiles())).toEqual(parts[0])
})

it('has the full two minutes after the PC slept during a pause', async () => {
  answer = says(null)
  releaseLimits.pause = 100
  let attempt = 0
  github.fault = asked => {
    attempt++
    if (attempt === 11) setTimeout(sleepAnHour, 50) // the failed answer is in, the pause is running
    if (attempt > 22) return false
    pass(10_000)
    return status(503)(asked)
  }

  expect(await collect(releaseFiles())).toEqual(parts[0])
})

it('asks again before the mirror when the PC slept during the speed test', async () => {
  github.fault = asked => asked.sample ? silent() : false
  mirror.fault = () => { sleepAnHour(); answer = says(null) } // and woke up in another country

  expect(await collect(releaseFiles())).toEqual(parts[0])

  expect(mirrorRequests()).toBe(1)
  expect(asked).toBe(2)
  expect(github.asked.at(-1)).toMatchObject({ start: 0, end: total - 1 })
})

it('asks again when the PC slept during the question', async () => {
  answer = response => {
    sleepAnHour()
    answer = says(null)
    says(mirrorAddress)(response)
  }

  expect(await collect(releaseFiles())).toEqual(parts[0])

  expect(mirrorRequests()).toBe(0)
  expect(asked).toBe(2)
})

it('does not go on with a connection from before the sleep', async () => {
  github.fault = asked => asked.sample ? silent() : false
  mirror.fault = ({ name, start, end, sample, response }) => {
    if (sample) return false
    head(response, start, end, total).write(files.get(name)!.subarray(0, 4_000))
    setTimeout(() => { sleepAnHour(); answer = says(null); response.end(files.get(name)!.subarray(4_000)) }, 100)
    return true
  }

  expect(await collect(releaseFiles())).toEqual(parts[0])

  expect(mirrorRequests()).toBe(2)
  expect(github.asked.at(-1)).toMatchObject({ start: 4_000 })
})

// The archive on disk, from the two sources

const archiveFile = () => join(dir, `autobyteus-wsl-${version}-x64.tar.gz`)

it('after giving up and a restart of the app loads only what is missing', async () => {
  answer = says(null)
  let broken = false
  github.fault = asked => {
    if (asked.name === descriptionName) return false
    if (broken) { pass(10_000); return status(503)(asked) }
    broken = true
    return only(4_000, 'break', asked)
  }
  const before = new WslArchive(version, releaseFiles())
  await expect(before.fetch(dir, await before.describe(), () => {})).rejects.toThrow('HTTP 503')
  expect((await stat(archiveFile())).size).toBe(4_000)

  github.fault = () => false
  github.asked.length = 0
  const after = new WslArchive(version, releaseFiles())
  const item = await after.describe()
  expect(await after.missingBytes(dir, item)).toBe(whole.length - 4_000)
  expect(await readFile(await after.fetch(dir, item, () => {}))).toEqual(whole)

  expect(github.asked.map(a => [a.name, a.start])).toEqual([[descriptionName, 0], [first, 4_000], [partName(2), 0]])
})

it('refuses wrong bytes from the mirror and then takes that part from GitHub', async () => {
  github.fault = asked => asked.sample ? silent() : false
  mirror.fault = ({ name, start, end, response }) => {
    if (name !== first) return false
    head(response, start, end, total).end(content('republished', total).subarray(start, end + 1))
    return true
  }
  const archive = new WslArchive(version, releaseFiles())
  const item = await archive.describe()

  await expect(archive.fetch(dir, item, () => {})).rejects.toThrow(ArchiveMismatch)
  expect((await stat(archiveFile())).size).toBe(0)

  mirror.asked.length = 0
  expect(await readFile(await archive.fetch(dir, item, () => {}))).toEqual(whole)
  expect(mirror.asked.filter(a => a.name === first)).toEqual([])
})

it('takes a doubted part from the mirror only if the description came from there and it still may', async () => {
  github.fault = status(500)
  const source = releaseFiles()
  await source.json(descriptionName, raw => raw)
  source.wrongBytes(first)

  expect(await collect(source).catch(() => 'github')).toEqual(parts[0])
  expect(mirror.asked.slice(1)).toEqual([{ name: first, start: 0, end: total - 1 }])

  answer = says(null)
  github.fault = () => false
  mirror.asked.length = 0
  expect(await collect(source)).toEqual(parts[0])
  expect(mirror.asked).toEqual([])
})
