#!/bin/bash
# IMP-03 script. Run from anywhere: env -i PATH="$PATH" HOME="$HOME" /bin/bash IMP-03-installer-compile.sh <empty scratch dir>
# Compiles the Windows installer and uninstaller around a dummy app with the repo's electron-builder, the real NSIS
# include and the real `nsis` options read out of build.ts, then once per hook with a broken copy of the include
# (controls: each hook is really compiled; NSIS warnings are errors). The icon is a scratch .ico made from a committed
# app PNG (the real build generates icon.ico from the SVG). Nothing is installed or run; the output is thrown away.
set -u
wt=/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1049-windows-app-folder
web=$wt/autobyteus-web
s=$1
mkdir -p "$s/app/resources" "$s/cache"
printf 'not a program\n' > "$s/app/AutoByteus.exe"; printf 'dummy\n' > "$s/app/resources/app.asar"
cp -R "$HOME/Library/Caches/electron-builder/nsis" "$s/cache/nsis"
cli=$(cd "$web" && node -e "console.log(require.resolve('electron-builder/cli.js'))")
ev=$(cd "$web" && node -e "console.log(require('electron/package.json').version)")
sips -z 256 256 "$web/public/icons/autobyteus-mobile-512.png" --out "$s/256.png" >/dev/null
node -e '
  const [png, out] = process.argv.slice(1); const fs = require("fs"); const data = fs.readFileSync(png)
  const head = Buffer.alloc(22); head.writeUInt16LE(1, 2); head.writeUInt16LE(1, 4)
  head.writeUInt16LE(1, 10); head.writeUInt16LE(32, 12); head.writeUInt32LE(data.length, 14); head.writeUInt32LE(22, 18)
  fs.writeFileSync(out, Buffer.concat([head, data]))
' "$s/256.png" "$s/icon.ico"
inc="$web/build/windows/installer.nsh"

# One broken copy per hook. Each misspells one name inside that hook only.
sed 's/\${AndIfNot} \${UAC_IsInnerInstance}/${AndIfNot} ${UAC_IsInnerInstanceTypo}/' "$inc" > "$s/ctl-customInit.nsh"
sed 's/\${IfNot} \${UAC_IsAdmin}/${IfNot} ${UAC_IsAdminTypo}/' "$inc" > "$s/ctl-entry-section.nsh"
sed 's/RMDir \/r "\${DIR}\\locales"/RMDir \/r "$abtTypo\\locales"/' "$inc" > "$s/ctl-customInstall.nsh"
sed 's/StrCpy \$isForceCurrentInstall "1"/StrCpy $isForceCurrentInstallTypo "1"/' "$inc" > "$s/ctl-customInstallMode.nsh"
sed 's/Page custom abtFolderCheck/Page custom abtFolderCheckTypo/' "$inc" > "$s/ctl-folder-page.nsh"
sed 's/SetOutPath \$TEMP/SetOutPath $abtTypo/' "$inc" > "$s/ctl-customUnInstall.nsh"
controls="customInit entry-section customInstall customInstallMode folder-page customUnInstall"

build() { # $1 name, $2 include
  mkdir -p "$s/$1"
  node -e '
    const fs = require("fs"); const [dir, include, web, ev, icon] = process.argv.slice(1)
    const src = fs.readFileSync(`${web}/build/scripts/build.ts`, "utf8")
    const a = src.indexOf("\n  nsis: {") + 1, b = src.indexOf("\n  },", a)
    const nsis = new Function(`return {${src.slice(src.indexOf("{", a) + 1, b)}\n}`)()
    Object.assign(nsis, { include, installerIcon: icon, uninstallerIcon: icon, installerHeaderIcon: icon })
    fs.writeFileSync(`${dir}/package.json`, JSON.stringify({
      name: "autobyteus", version: "1.5.23-beta.1", description: "installer compile check", author: "check",
      build: { appId: "com.autobyteus.app", productName: "AutoByteus", electronVersion: ev, directories: { output: "out" },
        win: { target: ["nsis"], icon }, nsis } }, null, 2))
  ' "$s/$1" "$2" "$web" "$ev" "$s/icon.ico"
  (cd "$s/$1" && DEBUG=electron-builder ELECTRON_BUILDER_CACHE="$s/cache" node "$cli" --prepackaged "$s/app" --win nsis --x64 --publish never) > "$s/$1.out" 2>&1
  local rc=$?
  grep -E "^  (•|⨯) |^!insertmacro|^Error|^warning|^Invalid|not defined|undefined|unknown variable|requires|resolving function" "$s/$1.out" \
    | sed 's/^  //' | cut -c1-200 | grep -v "version=\|loaded configuration\|^• executing\|^• spawning" | grep -iE 'error|warn|invalid|typo|not defined|undefined|unknown|failed|building|block map' | head -6
  echo "$1 exit $rc"
  # A failed build can still leave an .exe: electron-builder first compiles the uninstaller pass under that name.
  if grep -q "path=out/__uninstaller-nsis-autobyteus.exe" "$s/$1.out"; then echo "$1: uninstaller pass compiled"; else echo "$1: uninstaller pass did not finish"; fi
  if [[ $rc == 0 ]]; then ls "$s/$1/out" | grep -i '\.exe$' | grep -v '^__'; else echo "$1: no installer"; fi
}
echo "# $(date -u +%Y-%m-%dT%H:%M:%SZ) macOS $(sw_vers -productVersion) $(uname -m) Node $(node -v) electron-builder $(cd "$web" && node -e "console.log(require('electron-builder/package.json').version)") electron $ev"
echo "# commit $(git -C "$wt" rev-parse HEAD); uncommitted source:"; git -C "$wt" status --short -- autobyteus-web
for c in $controls; do echo "# control $c differs from the real include by:"; diff "$inc" "$s/ctl-$c.nsh" | grep '^[<>]'; done
build real "$inc"
for c in $controls; do build "ctl-$c" "$s/ctl-$c.nsh"; done
