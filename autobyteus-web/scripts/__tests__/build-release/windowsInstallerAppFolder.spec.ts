// @vitest-environment node
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { windowsDistribution } from '../../../electron/launch-profile/windowsDistribution'
import { WslHost } from '../../../electron/windows/wslHost'

// How the installer behaves is Windows' to show: the isolated Windows runners run it over real copies and real data
// (autobyteus-1049, AC-001..AC-018). Here the include is read, with the templates it relies on: the program goes
// into App, and nothing deletes the data beside it.
const web = path.resolve(__dirname, '../../..')
const lines = (text: string) => text.split(/\r?\n/).map((line) => line.trim()).filter((line) => line && !line.startsWith(';'))
const include = readFileSync(path.join(web, 'build/windows/installer.nsh'), 'utf8')
const code = lines(include)

// The code lines of `!macro <name>`.
const macro = (name: string): string[] => {
  const from = code.findIndex((line) => line === `!macro ${name}` || line.startsWith(`!macro ${name} `))
  expect(from, `!macro ${name} is defined`).toBeGreaterThanOrEqual(0)
  return code.slice(from + 1, code.indexOf('!macroend', from))
}
const defined = (name: string) => new RegExp(`^!define ${name} "([^"]+)"`, 'm').exec(include)![1]
// Asserts that each line is there, in this order.
const inOrder = (all: string[], wanted: string[]) => {
  let at = -1
  for (const line of wanted) {
    const next = all.indexOf(line, at + 1)
    expect(next, `"${line}" follows`).toBeGreaterThan(at)
    at = next
  }
}

const builder = createRequire(createRequire(__filename).resolve('electron-builder/package.json'))
const templates = path.join(path.dirname(builder.resolve('app-builder-lib/package.json')), 'templates/nsis')
const template = (file: string) => lines(readFileSync(path.join(templates, file), 'utf8'))

describe('what the installer relies on in electron-builder\'s templates', () => {
  it('runs a section from customHeader before section "install"', () => {
    inOrder(template('installer.nsi'), ['!insertmacro customHeader', 'Section "install" INSTALL_SECTION_ID'])
  })

  it('runs no old uninstaller for a copy without an UninstallString', () => {
    const all = template('include/installUtil.nsh')
    const old = all.slice(all.indexOf('Function uninstallOldVersion'), all.indexOf('!macro uninstallOldVersion ROOT_KEY'))
    inOrder(old, [
      '!insertmacro readReg $uninstallString "$rootKey" "${UNINSTALL_REGISTRY_KEY}" UninstallString',
      '${if} $uninstallString == ""', 'ClearErrors', 'Return', 'UninstallLoop:',
    ])
  })

  it('reads an all-users copy\'s folder from HKLM again in the section that installs, and runs customInstall after the files', () => {
    inOrder(template('multiUser.nsh'), [
      '!macro setInstallModePerAllUsers',
      'ReadRegStr $perMachineInstallationFolder HKLM "${INSTALL_REGISTRY_KEY}" InstallLocation',
      'StrCpy $INSTDIR $perMachineInstallationFolder',
    ])
    inOrder(template('installer.nsi'), ['Section "install" INSTALL_SECTION_ID', '!insertmacro setInstallModePerAllUsers', '!include "installSection.nsh"'])
    inOrder(template('installSection.nsh'), ['!insertmacro installApplicationFiles', '!insertmacro customInstall'])
  })
})

describe('Windows installer: the program in App, the data beside it (autobyteus-1049)', () => {
  it('uses the app\'s words for the two folders', async () => {
    const app = defined('ABT_APP_FOLDER')
    const linux = defined('ABT_LINUX_FOLDER')
    // A folder the app's own default (D:\AutoByteus) can't produce.
    const target = windowsDistribution({ name: 'production' } as any, `D:\\Apps\\Mine\\${app}`)
    expect(target.directory('D')).toBe('D:\\Apps\\Mine')
    const host = new WslHost(target)
    vi.spyOn(host, 'powershell').mockResolvedValue(JSON.stringify({ base: `D:\\Apps\\Mine\\${linux}`, diskBytes: 1 }))
    await expect(host.distribution()).resolves.toMatchObject({ folder: 'D:\\Apps\\Mine' })
  })

  it('puts a silent first install and the folder page\'s choice into App inside the install folder', () => {
    inOrder(macro('customInit'), [
      '${ElseIf} ${Silent}', '!insertmacro abtInstallFolder $INSTDIR', 'StrCpy $INSTDIR "$INSTDIR\\${ABT_APP_FOLDER}"',
    ])
    // A final App is dropped before the app's name is added: installing again never makes App\App.
    inOrder(macro('abtInstallFolder'), [
      '${If} $R1 == "${ABT_APP_FOLDER}"', 'StrCpy ${DIR} $R1', 'StrCpy ${DIR} "${DIR}\\${APP_FILENAME}"',
    ])
    const page = macro('customPageAfterChangeDir')
    inOrder(page, [
      'StrCpy $abtTarget $INSTDIR', '!insertmacro abtInstallFolder $abtTarget',
      'StrCpy $INSTDIR "$abtTarget\\${ABT_APP_FOLDER}"', 'Abort', 'abtRefuse:',
    ])
  })

  it('moves a copy from before into App on its update', () => {
    inOrder(macro('customInit'), [
      '${If} ${isUpdated}', '${If} $hasPerMachineInstallation != "1"', '!insertmacro abtFindOldFolder HKCU $R3',
      '${If} $R3 != ""', 'StrCpy $INSTDIR "$R3\\${ABT_APP_FOLDER}"',
    ])
  })

  it('knows a copy from before by X:\\AutoByteus, or by its App without an uninstaller after an interrupted run', () => {
    expect(macro('abtFindOldFolder')).toEqual(expect.arrayContaining([
      'ReadRegStr $R0 ${ROOT} "${INSTALL_REGISTRY_KEY}" InstallLocation',
      'StrCpy $R1 $R0 "" 1',
      '${If} $R1 == ":\\AutoByteus"',
      '${ElseIf} $R1 == ":\\AutoByteus\\${ABT_APP_FOLDER}"',
      '!insertmacro abtReadUninstallString ${ROOT} $R2',
    ]))
  })

  it('takes the old copy\'s uninstaller away, and stops when it is still there', () => {
    inOrder(macro('abtTakeOldEntry'), [
      '!insertmacro abtFindOldFolder ${ROOT} ${FOLDER}',
      '${If} ${FOLDER} != ""',
      'DeleteRegValue ${ROOT} "${UNINSTALL_REGISTRY_KEY}" UninstallString',
      'DeleteRegValue ${ROOT} "${UNINSTALL_REGISTRY_KEY}" QuietUninstallString',
      'DeleteRegValue ${ROOT} "${INSTALL_REGISTRY_KEY}" KeepShortcuts',
      '!insertmacro abtReadUninstallString ${ROOT} $R0',
      '${If} $R0 != ""',
      'SetErrorLevel 2',
      'Quit',
    ])
  })

  it('does it in a section of its own, for all users only with admin rights and for both their copies', () => {
    const header = macro('customHeader')
    expect(header[0]).toBe('!ifndef BUILD_UNINSTALLER')
    expect(header.at(-1)).toBe('!endif')
    inOrder(header, [
      'Section "-abtOldCopy"',
      '${If} $hasPerMachineInstallation == "1"',
      '${IfNot} ${UAC_IsAdmin}', 'Return',
      '!insertmacro abtTakeOldEntry HKLM $abtOldMachine',
      'WriteRegStr HKLM "${INSTALL_REGISTRY_KEY}" InstallLocation "$abtOldMachine\\${ABT_APP_FOLDER}"',
      '!insertmacro abtTakeOldEntry HKCU $abtOldUser',
      'DeleteRegValue HKCU "${INSTALL_REGISTRY_KEY}" InstallLocation',
      '${Else}',
      '!insertmacro abtTakeOldEntry HKCU $abtOldUser',
      'SectionEnd',
    ])
  })

  it('deletes the old program by name after the new one is installed, and only its two folders whole', () => {
    const old = macro('abtDeleteOldProgram')
    for (const line of old) {
      expect(line).toMatch(/^(Delete "\$\{DIR\}\\[^\\"*]+"|RMDir \/r "\$\{DIR\}\\(locales|resources)")$/)
    }
    expect(old).toContain('Delete "${DIR}\\${APP_EXECUTABLE_FILENAME}"')
    expect(old).toContain('RMDir /r "${DIR}\\resources"')
    expect(macro('customInstall')).toEqual([
      '${If} $abtOldMachine != ""', '!insertmacro abtDeleteOldProgram $abtOldMachine', '${EndIf}',
      '${If} $abtOldUser != ""', '!insertmacro abtDeleteOldProgram $abtOldUser', '${EndIf}',
    ])
  })

  it('never renames or moves anything, deletes whole folders nowhere else, and removes the data only by empty folder', () => {
    expect(code.filter((line) => /^(Rename|CopyFiles)\b/.test(line))).toEqual([])
    expect(code.filter((line) => /^RMDir \/r\b/.test(line)))
      .toEqual(['RMDir /r "${DIR}\\locales"', 'RMDir /r "${DIR}\\resources"'])
    expect(code.filter((line) => /^(Delete|RMDir)\b/.test(line) && /linux|downloads/i.test(line)))
      .toEqual(['RMDir "$R3\\downloads"'])
  })

  it('tells a person who runs the installer over an all-users copy from before to update from the app', () => {
    inOrder(macro('customInit'), [
      '!insertmacro abtFindOldFolder HKLM $R3', '!insertmacro abtFindOldFolder HKCU $R4', '${If} "$R3$R4" == ""', '${Else}',
    ])
    expect(macro('customInit')).toContain('MessageBox MB_OK|MB_ICONEXCLAMATION "AutoByteus is already installed for all users on this PC.$\\r$\\n$\\r$\\nDon\'t uninstall it: that could delete your agents, chats and settings. Open AutoByteus and install the update from there."')
  })

  it('suggests no folder like X:\\AutoByteus', () => {
    expect(code.filter((line) => line.startsWith('MessageBox') && /[A-Z]:\\AutoByteus/.test(line))).toEqual([])
  })

  it('asks about the data wherever its Linux folder is, names that folder and keeps it by default', () => {
    const uninstall = macro('customUnInstall')
    expect(uninstall[0]).toBe('${IfNot} ${isUpdated}')
    expect(uninstall[1]).toBe('IfSilent abtKeep')
    inOrder(uninstall, [
      '${GetFileName} $R2 $R3', 'StrCmp $R3 "${ABT_LINUX_FOLDER}" 0 abtKeep', '${GetParent} $R2 $R3',
    ])
    const question = uninstall.find((line) => line.startsWith('MessageBox MB_YESNO'))!
    expect(question).toContain('MB_DEFBUTTON2')
    expect(question).toContain('The data is in $R3.')
    expect(question).toMatch(/IDNO abtKeep$/)
    inOrder(uninstall, ['abtRemoved:', 'RMDir "$R2"', 'RMDir "$R3\\downloads"', 'RMDir "$R3"', 'abtKeep:'])
  })

  it('removes App after Keep, Remove and a silent uninstall, and the folder around it only when empty', () => {
    const uninstall = macro('customUnInstall')
    expect(uninstall.slice(uninstall.indexOf('abtKeep:') + 1)).toEqual([
      'SetRegView lastused',
      'SetOutPath $TEMP',
      'RMDir "$INSTDIR"',
      '${GetFileName} $INSTDIR $R0',
      '${If} $R0 == "${ABT_APP_FOLDER}"',
      '${GetParent} $INSTDIR $R0',
      'RMDir "$R0"',
      '${EndIf}',
      '${EndIf}',
    ])
  })
})
