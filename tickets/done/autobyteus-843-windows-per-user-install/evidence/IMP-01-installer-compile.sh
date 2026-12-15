# IMP-01 script — run as: env -i PATH=... HOME=<scratch> TMPDIR=<scratch> /bin/bash nsis-compile.sh
#!/bin/bash
# Compile the Windows installer script around a dummy app with the repo's electron-builder, the real NSIS include and
# the real `nsis` options read out of build.ts, then again with misspelled copies of the include (controls: each hook
# is compiled into the installer; the installer-only guard keeps customInstallMode out of the uninstaller pass).
# The icon is a scratch .ico made from a committed app PNG (the real build generates icon.ico from the SVG).
# Scratch only: nothing is installed or run, and the output is never used as an installer.
set -u
wt=/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-843-windows-per-user-install
web=$wt/autobyteus-web
s=/private/tmp/i843/nsis
rm -rf "$s"; mkdir -p "$s/app/resources" "$s/cache"
printf 'not a program\n' > "$s/app/AutoByteus.exe"; printf 'dummy\n' > "$s/app/resources/app.asar"
cp -R /Users/normy/Library/Caches/electron-builder/nsis "$s/cache/nsis"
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
# controls: one misspelled flag or function in a copy of the include each
sed 's/\${AndIfNot} \${UAC_IsInnerInstance}/${AndIfNot} ${UAC_IsInnerInstanceTypo}/' "$inc" > "$s/ctl-init.nsh"
sed 's/StrCpy \$isForceCurrentInstall "1"/StrCpy $isForceCurrentInstallTypo "1"/' "$inc" > "$s/ctl-mode.nsh"
sed 's/Page custom abtFolderCheck/Page custom abtFolderCheckTypo/' "$inc" > "$s/ctl-page.nsh"
build() { # $1 name, $2 include
  mkdir -p "$s/$1"
  node -e '
    const fs = require("fs"); const [dir, include, web, ev, icon] = process.argv.slice(1)
    const src = fs.readFileSync(`${web}/build/scripts/build.ts`, "utf8")
    const a = src.indexOf("\n  nsis: {") + 1, b = src.indexOf("\n  },", a)
    const nsis = new Function(`return {${src.slice(src.indexOf("{", a) + 1, b)}\n}`)()
    Object.assign(nsis, { include, installerIcon: icon, uninstallerIcon: icon, installerHeaderIcon: icon })
    fs.writeFileSync(`${dir}/package.json`, JSON.stringify({
      name: "autobyteus", version: "1.5.18-beta.1", description: "installer compile check", author: "check",
      build: { appId: "com.autobyteus.app", productName: "AutoByteus", electronVersion: ev, directories: { output: "out" },
        win: { target: ["nsis"], icon }, nsis } }, null, 2))
  ' "$s/$1" "$2" "$web" "$ev" "$s/icon.ico"
  (cd "$s/$1" && ELECTRON_BUILDER_CACHE="$s/cache" node "$cli" --prepackaged "$s/app" --win nsis --x64 --publish never) > "$s/$1.out" 2>&1
  local rc=$?
  grep -E "^  (•|⨯) |^!insertmacro|^Error|^warning|^Invalid|not defined|undefined|requires" "$s/$1.out" | sed 's/^  //' | cut -c1-200 | grep -v "version=\|loaded configuration" | head -12
  echo "$1 exit $rc"
  # A failed build can still leave an .exe: electron-builder first compiles the uninstaller pass under that name.
  if grep -q "path=out/__uninstaller-nsis-autobyteus.exe" "$s/$1.out"; then echo "$1: uninstaller pass compiled and signed (skipped)"; else echo "$1: uninstaller pass did not finish"; fi
  if [[ $rc == 0 ]]; then ls "$s/$1/out" | grep -i '\.exe$' | grep -v '^__'; else echo "$1: no installer (the installer pass failed)"; fi
}
echo "# $(date -u +%Y-%m-%dT%H:%M:%SZ) macOS $(sw_vers -productVersion) $(uname -m) Node $(node -v) electron-builder $(cd "$web" && node -e "console.log(require('electron-builder/package.json').version)") electron $ev"
echo "# commit $(git -C "$wt" rev-parse HEAD); uncommitted source:"; git -C "$wt" status --short -- autobyteus-web
for c in init mode page; do echo "# control $c differs from the real include by:"; diff "$inc" "$s/ctl-$c.nsh" | grep '^[<>]'; done
build real "$inc"
build ctl-init "$s/ctl-init.nsh"
build ctl-mode "$s/ctl-mode.nsh"
build ctl-page "$s/ctl-page.nsh"
