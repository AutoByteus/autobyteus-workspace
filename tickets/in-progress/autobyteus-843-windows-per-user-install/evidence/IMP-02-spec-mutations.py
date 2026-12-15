import subprocess, shutil, sys
wt = '/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-843-windows-per-user-install'
inc = f'{wt}/autobyteus-web/build/windows/installer.nsh'
saved = '/private/tmp/i843/data/installer.nsh.real'
shutil.copy(inc, saved)
real = open(saved).read()
old = subprocess.run(['git', '-C', wt, 'show', '940936fd26:autobyteus-web/build/windows/uninstall.nsh'], capture_output=True, text=True, check=True).stdout

def rep(old_, new_):
    assert real.count(old_) == 1, old_
    return real.replace(old_, new_)

variants = {
 'V0 the include as it was before this ticket': old,
 'V1 the refusal also stops the elevated inner run': rep('  ${AndIfNot} ${UAC_IsInnerInstance}\n', ''),
 'V2 the force reaches the uninstaller too': rep('  !ifndef BUILD_UNINSTALLER\n    StrCpy $isForceCurrentInstall "1"\n  !endif\n', '  StrCpy $isForceCurrentInstall "1"\n'),
 'V3 the folder check changes $INSTDIR': rep('    ClearErrors\n', '    StrCpy $INSTDIR $abtTarget\n    ClearErrors\n'),
 'V4 something runs after the go-back Abort': rep('    SendMessage $HWNDPARENT 0x408 -1 0\n    Abort\n', '    SendMessage $HWNDPARENT 0x408 -1 0\n    Abort\n    StrCpy $abtTarget ""\n'),
 'V5 a folder that existed is removed': rep('    ${If} $abtExisted == "0"\n      RMDir "$abtTarget"\n    ${EndIf}\n    Abort\n', '    RMDir "$abtTarget"\n    Abort\n'),
 'V6 a non-ASCII character': rep('; Hooks of electron-builder', '; → Hooks of electron-builder'),
}
try:
    for name, text in variants.items():
        open(inc, 'w', encoding='utf-8').write(text)
        out = subprocess.run(['env', '-i', 'PATH=/Users/normy/.local/bin:/Users/normy/.nvm/versions/node/v22.21.1/bin:/opt/homebrew/bin:/usr/bin:/bin:/usr/sbin:/sbin', 'HOME=/private/tmp/i843/home', 'TMPDIR=/private/tmp/i843/tmp', 'LANG=C.UTF-8', '/bin/bash', '/private/tmp/i843/script/web-tests.sh', '/private/tmp/i843/data/mut.log', 'updater/__tests__/windowsInstallerUpdate.spec', '--', 'scripts/__tests__/build-release/windowsInstallerPerUser.spec.ts'], capture_output=True, text=True).stdout
        log = open('/private/tmp/i843/data/mut.log').read()
        fails = sorted({l.split(' > ')[-1].strip() for l in log.splitlines() if l.startswith(' FAIL ') and ' > ' in l})
        print(f'== {name}')
        print('   ' + ' | '.join(l.strip() for l in out.splitlines() if 'Tests ' in l))
        for f in fails: print('   fails:', f[:110])
        sys.stdout.flush()
finally:
    shutil.copy(saved, inc)
print('restored identical:', open(inc).read() == real)
