import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

// The installed app builds the installer's arguments, and one up to 1.5.17-beta.3 passes no `/S`. So the new
// installer also makes itself silent when it is an update (840-F4). Windows runs these hooks; here they are read.
// The installer's other hooks (843) are read by `scripts/__tests__/build-release/windowsInstallerPerUser.spec.ts`.
const read = (file: string) => readFileSync(path.resolve(__dirname, '../../..', file), 'utf8')

describe('Windows installer of an app update', () => {
  it('makes itself silent first when it is an update, and nowhere else', () => {
    const text = read('build/windows/installer.nsh')
    const macro = /^!macro customInit\r?\n([\s\S]*?)^!macroend/m.exec(text)?.[1]
    const code = macro?.split(/\r?\n/).map((line) => line.trim()).filter((line) => line && !line.startsWith(';'))

    expect(code?.slice(0, 3)).toEqual(['${If} ${isUpdated}', 'SetSilent silent', '${EndIf}'])
    expect(text.match(/^\s*SetSilent\b/gm)).toHaveLength(1)
  })

  it('is built with the include that holds the hook', () => {
    const nsis = /^  nsis: \{\r?\n([\s\S]*?)^  \}/m.exec(read('build/scripts/build.ts'))?.[1]

    expect(nsis).toContain("include: 'build/windows/installer.nsh'")
  })
})
