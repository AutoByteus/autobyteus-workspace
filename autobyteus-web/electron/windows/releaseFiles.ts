import { setTimeout as pause } from 'node:timers/promises'

// Where the app loads a release file from: GitHub, or our download mirror when our website says
// this app may use it (it says so in mainland China). Nothing contacts the mirror, not even by a
// name lookup, unless the website has just given its address.

export const releaseAddresses = {
  github: 'https://github.com/AutoByteus/autobyteus-workspace/releases/download/',
  website: 'https://autobyteus.com/rest/download-mirror',
}

/** Times in ms, and the size of the speed sample. Only tests change them. */
export const releaseLimits = {
  question: 5_000, // one question to the website,
  questions: 3, // asked this often when there is no usable answer
  description: 8_000,
  race: 8_000,
  sampleBytes: 4 * 1024 * 1024,
  quiet: 30_000, // a connection ends after this long without a byte
  pause: 2_000, // before trying again when a connection delivered nothing
  giveUp: 120_000, // of trying without a written byte
  sleepMargin: 10_000, // a step this far over its own limit means the PC slept
}

/** The time spent trying since the last written byte. */
class Trying {
  spent = 0

  /** Adds the step that began at `since`. A step the PC slept through starts the time over. */
  add(since: number, limit: number) {
    const took = Math.max(0, Date.now() - since)
    const slept = took > limit + releaseLimits.sleepMargin
    this.spent = slept ? 0 : this.spent + took
    return slept
  }
}

export class ReleaseFiles {
  private chosen?: { mirror: string; base: string }
  private describedByMirror = false
  private readonly doubted = new Set<string>()

  constructor(readonly version: string, private readonly request = fetch,
    private readonly addresses = releaseAddresses) {}

  /** The first source whose answer `parse` accepts: GitHub, then the mirror when allowed. */
  async json<T>(name: string, parse: (raw: unknown) => T): Promise<T> {
    const load = async (base: string) => {
      const response = await this.request(this.url(base, name), { signal: AbortSignal.timeout(releaseLimits.description) })
      if (!response.ok) throw new Error(name + ': HTTP ' + response.status)
      return parse(await response.json())
    }
    try {
      const value = await load(this.addresses.github)
      this.describedByMirror = false
      return value
    } catch (error) {
      const mirror = await this.mirror(new Trying())
      if (!mirror) throw error
      const value = await load(mirror).catch(() => { throw error })
      this.describedByMirror = true
      return value
    }
  }

  /** From now on this file comes only from where the accepted description came from. */
  wrongBytes(name: string) {
    this.doubted.add(name)
  }

  /** The bytes of a file from `start` to `total`, in order, going on after breaks. */
  async *bytes(name: string, start: number, total: number): AsyncGenerator<Uint8Array> {
    const trying = new Trying()
    for (let at = start; at < total;) {
      const before = at
      let silentSince: number | undefined
      try {
        const base = await this.source(name, at, total, trying)
        silentSince = Date.now()
        for await (const chunk of this.stream(base, name, at, total)) {
          yield chunk // the caller has written it when the next one is asked for
          at += chunk.byteLength
          trying.spent = 0
          silentSince = Date.now()
        }
      } catch (error) {
        this.chosen = undefined
        if (silentSince !== undefined) trying.add(silentSince, releaseLimits.quiet)
        if (trying.spent >= releaseLimits.giveUp) throw error
        if (at === before) {
          const since = Date.now()
          await pause(releaseLimits.pause)
          trying.add(since, releaseLimits.pause)
        }
      }
    }
  }

  private url(base: string, name: string) {
    return new URL('v' + this.version + '/' + name, base).href
  }

  /** The mirror's address, asked now; null when this app may not use it. */
  private async mirror(trying: Trying): Promise<string | null> {
    while (true) {
      const since = Date.now()
      const url = await this.ask()
      // An answer the PC slept through is old, so a yes is asked for again.
      if (!trying.add(since, releaseLimits.question * releaseLimits.questions) || !url) return url
    }
  }

  private async ask(): Promise<string | null> {
    for (let attempt = 0; attempt < releaseLimits.questions; attempt++) {
      try {
        const response = await this.request(this.addresses.website,
          { redirect: 'manual', cache: 'no-store', signal: AbortSignal.timeout(releaseLimits.question) })
        if (response.status !== 200) continue
        const { url } = await response.json() as { url?: unknown }
        if (url === null) return null
        if (typeof url === 'string' && new URL(url).protocol === 'https:') return url
      } catch {
        // No usable answer: ask again, and in the end it means no.
      }
    }
    return null
  }

  /** The source of the next connection. The website is asked before every one. */
  private async source(name: string, at: number, total: number, trying: Trying): Promise<string> {
    while (true) {
      const mirror = await this.mirror(trying)
      if (!mirror) {
        this.chosen = undefined
        return this.addresses.github
      }
      if (this.doubted.has(name)) return this.describedByMirror ? mirror : this.addresses.github
      if (this.chosen?.mirror === mirror) return this.chosen.base
      const since = Date.now()
      let base: string
      let slept = false
      try { base = await this.faster(name, mirror, at, total) }
      finally { slept = trying.add(since, releaseLimits.race) }
      if (slept) continue // the website's answer is old: ask again before touching the mirror
      this.chosen = { mirror, base }
      return base
    }
  }

  // Both sources are asked for the same next bytes. The first to deliver all of them wins, after
  // the time limit the one with more. The sample is thrown away.
  private async faster(name: string, mirror: string, at: number, total: number): Promise<string> {
    const end = Math.min(at + releaseLimits.sampleBytes, total) - 1
    const bases = [this.addresses.github, mirror]
    const got = [0, 0]
    const cancel = new AbortController()
    const samples = bases.map(async (base, index) => {
      try {
        for await (const chunk of this.range(base, name, at, end, total, cancel.signal)) got[index] += chunk.byteLength
        return base
      } catch (error) {
        got[index] = 0
        throw error
      }
    })
    let timer: NodeJS.Timeout | undefined
    const timeUp = new Promise<string>((resolve, reject) => {
      timer = setTimeout(() => {
        const more = got[1] > got[0] ? 1 : 0
        if (got[more]) resolve(bases[more])
        else reject(new Error(name + ': no source delivered anything'))
      }, releaseLimits.race)
    })
    try {
      const firstComplete = Promise.any(samples).catch((error: AggregateError) => { throw error.errors[0] })
      return await Promise.race([firstComplete, timeUp])
    } finally {
      clearTimeout(timer)
      cancel.abort()
    }
  }

  // The rest of the file from one source. Silence ends the connection, and so does a gap the PC
  // slept through, after which the website has to be asked again.
  private async *stream(base: string, name: string, at: number, total: number): AsyncGenerator<Uint8Array> {
    const cancel = new AbortController()
    const chunks = this.range(base, name, at, total - 1, total, cancel.signal)
    let arrived = Date.now()
    try {
      while (true) {
        const timer = setTimeout(() => cancel.abort(new Error(name + ': no data arrived in time')), releaseLimits.quiet)
        const { done, value } = await chunks.next().finally(() => clearTimeout(timer))
        if (done) return
        if (Date.now() - arrived > releaseLimits.quiet + releaseLimits.sleepMargin) {
          throw new Error(name + ': the connection is from before the PC slept')
        }
        arrived = Date.now()
        yield value
      }
    } finally {
      cancel.abort()
    }
  }

  /** The bytes `at` to `end` of a source's file. Only a 206 for that start and size counts. */
  private async *range(base: string, name: string, at: number, end: number, total: number,
    signal: AbortSignal): AsyncGenerator<Uint8Array> {
    const response = await this.request(this.url(base, name), { headers: { Range: `bytes=${at}-${end}` }, signal })
    const reader = response.body?.getReader()
    try {
      const range = response.headers.get('content-range') ?? ''
      if (response.status !== 206 || !range.startsWith(`bytes ${at}-`) || !range.endsWith(`/${total}`) || !reader) {
        throw new Error(`${name}: not the asked bytes (HTTP ${response.status} ${range})`)
      }
      let left = end - at + 1
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        if (value.byteLength > left) throw new Error(name + ': more bytes than asked for')
        left -= value.byteLength
        yield value
      }
      if (left) throw new Error(name + ': the answer ended early')
    } finally {
      await reader?.cancel().catch(() => {})
    }
  }
}
