// @vitest-environment node
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

// How the installer behaves is Windows' to show: the isolated Windows runners check the pages, the elevation and the
// go-back (autobyteus-843, AC-1…AC-6). Here the include is read: what each hook does, in which order, and what it
// never does.
const web = path.resolve(__dirname, '../../..')
const read = (file: string) => readFileSync(path.join(web, file), 'utf8')
const include = () => read('build/windows/installer.nsh')

// The code lines between `open` and the next `close` line: no blanks, no comments.
const body = (open: string, close: string): string[] => {
  const all = include().split(/\r?\n/).map((line) => line.trim())
  const from = all.indexOf(open)
  expect(from, `${open} is defined`).toBeGreaterThanOrEqual(0)
  return all.slice(from + 1, all.indexOf(close, from)).filter((line) => line && !line.startsWith(';'))
}

describe('Windows installer for the current user only (autobyteus-843)', () => {
  it('forces the current user in the installer and never in the uninstaller', () => {
    expect(body('!macro customInstallMode', '!macroend')).toEqual([
      '!ifndef BUILD_UNINSTALLER',
      'StrCpy $isForceCurrentInstall "1"',
      '!endif',
    ])
    expect(include()).not.toContain('isForceMachineInstall')
  })

  it('refuses a copy for all users unless it is an update or the update\'s elevated inner run', () => {
    expect(body('!macro customInit', '!macroend').slice(3, 18)).toEqual([
      '${If} $hasPerMachineInstallation == "1"',
      '${AndIfNot} ${isUpdated}',
      '${AndIfNot} ${UAC_IsInnerInstance}',
      '${If} ${Silent}',
      'SetErrorLevel 2',
      '${Else}',
      '!insertmacro abtFindOldFolder HKLM $R3',
      '!insertmacro abtFindOldFolder HKCU $R4',
      '${If} "$R3$R4" == ""',
      expect.stringMatching(/^MessageBox MB_OK\|MB_ICONINFORMATION ".*first uninstall it in Settings > Apps \(choose Keep.*run this installer again\."$/),
      '${Else}',
      // 1049: with a copy from before on the PC, uninstalling first could delete its data.
      expect.stringMatching(/^MessageBox MB_OK\|MB_ICONEXCLAMATION ".*Don't uninstall it.*install the update from there\."$/),
      '${EndIf}',
      '${EndIf}',
      'Quit',
    ])
  })

  it('checks the folder in a page that is never shown and goes back to the folder page when it is refused', () => {
    const text = include()
    expect(text.match(/^[ \t]*Page custom .*$/gm)).toEqual(['  Page custom abtFolderCheck'])
    expect(text).not.toContain('MUI_PAGE_')

    const check = body('Function abtFolderCheck', 'FunctionEnd')
    expect(check.slice(0, 3)).toEqual(['${If} ${isUpdated}', 'Abort', '${EndIf}'])
    expect(check.slice(-2)).toEqual(['SendMessage $HWNDPARENT 0x408 -1 0', 'Abort'])
    expect(check.indexOf('ClearErrors')).toBeGreaterThan(-1)
    expect(check.indexOf('ClearErrors')).toBeLessThan(check.indexOf('CreateDirectory "$abtTarget"'))
    expect(check.indexOf('CreateDirectory "$abtTarget"')).toBeLessThan(check.findIndex((line) => line.startsWith('FileOpen')))
    expect(check.filter((line) => line.startsWith('FileOpen'))).toEqual(['FileOpen $0 "$abtTarget\\.autobyteus-write-check" w'])
  })

  it('removes only what its probe made, and leaves a refused folder as it was chosen', () => {
    const check = body('Function abtFolderCheck', 'FunctionEnd')
    const removals = check.filter((line) => line.startsWith('RMDir'))
    expect(removals).toEqual(['RMDir "$abtTarget"', 'RMDir "$abtTarget"'])
    for (const [index, line] of check.entries()) {
      if (line.startsWith('RMDir')) expect(check[index - 1]).toBe('${If} $abtExisted == "0"')
    }
    expect(check.slice(check.indexOf('abtRefuse:')).filter((line) => line.startsWith('StrCpy $INSTDIR'))).toEqual([])
  })

  it('is built with its include and the options the hooks rely on', () => {
    const build = read('build/scripts/build.ts')
    const nsis = build.slice(build.indexOf('  nsis: {'), build.indexOf('  mac: {'))
    expect(nsis).toContain("include: 'build/windows/installer.nsh'")
    expect(nsis).toMatch(/^ {4}oneClick: false,/m)
    expect(nsis).toMatch(/^ {4}allowToChangeInstallationDirectory: true,/m)
    expect(nsis).toMatch(/^ {4}perMachine: false,/m)
    expect(existsSync(path.join(web, 'build/windows/installer.nsh'))).toBe(true)
    expect(existsSync(path.join(web, 'build/windows/uninstall.nsh'))).toBe(false)
  })

  it('stays ASCII: NSIS may read a script without a byte order mark as ANSI', () => {
    expect(include()).toMatch(/^[\x00-\x7f]*$/)
  })
})
