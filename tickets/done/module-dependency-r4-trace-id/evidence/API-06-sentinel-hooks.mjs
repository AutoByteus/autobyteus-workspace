// A resolve hook that answers ONE import: the built writer's `import ... from "autobyteus-ts/memory/models/raw-trace-item.js"`.
// The answer is a module that re-exports the real one and replaces only `createRawTraceId` with a marker.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

const OWNER = 'autobyteus-ts/memory/models/raw-trace-item.js'
let cached
export async function resolve(specifier, context, nextResolve) {
  const resolved = await nextResolve(specifier, context)
  if (specifier === OWNER && /external-runtime-memory-writer[^/]*\.js$/.test(context.parentURL ?? '')) {
    if (!cached) {
      const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'api98r4-sentinel-mod-')), 'owner-with-sentinel.mjs')
      fs.writeFileSync(file, `export * from ${JSON.stringify(resolved.url)};\nexport const createRawTraceId = () => 'rt_SENTINEL_FROM_OWNER';\n`)
      cached = pathToFileURL(file).href
    }
    return { url: cached, shortCircuit: true }
  }
  return resolved
}
