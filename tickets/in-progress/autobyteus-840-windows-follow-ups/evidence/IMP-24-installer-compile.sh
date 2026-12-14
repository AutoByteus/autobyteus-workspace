#!/bin/bash
# Compile the Windows installer script around a dummy app with the repo's electron-builder, the real NSIS include
# and build.ts's nsis options, then once more with a broken copy of the include (control: customInit is compiled).
# The icon is a scratch .ico made from a committed app PNG (the real build generates icon.ico from the SVG).
# Scratch only: nothing is installed or run, and the output is never used as an installer.
set -u
web=/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-840-windows-follow-ups/autobyteus-web
s=/private/tmp/i840p3/nsis
rm -rf "$s"; mkdir -p "$s/app/resources" "$s/cache"
printf 'not a program\n' > "$s/app/AutoByteus.exe"; printf 'dummy\n' > "$s/app/resources/app.asar"
cp -R /Users/normy/Library/Caches/electron-builder/nsis "$s/cache/nsis"
cli=$(cd "$web" && node -e "console.log(require.resolve('electron-builder/cli.js'))")
ev=$(cd "$web" && node -e "console.log(require('electron/package.json').version)")
sed 's/\${If} \${isUpdated}/${If} ${isUpdatedTypo}/' "$web/build/windows/uninstall.nsh" > "$s/broken.nsh"
sips -z 256 256 "$web/public/icons/autobyteus-mobile-512.png" --out "$s/256.png" >/dev/null
node -e '
  const [png, out] = process.argv.slice(1); const fs = require("fs"); const data = fs.readFileSync(png)
  const head = Buffer.alloc(22); head.writeUInt16LE(1, 2); head.writeUInt16LE(1, 4)
  head.writeUInt16LE(1, 10); head.writeUInt16LE(32, 12); head.writeUInt32LE(data.length, 14); head.writeUInt32LE(22, 18)
  fs.writeFileSync(out, Buffer.concat([head, data]))
' "$s/256.png" "$s/icon.ico"
build() { # $1 name, $2 include
  mkdir -p "$s/$1"
  node -e '
    const [dir, include, web, ev] = process.argv.slice(1)
    const icon = `${dir}/../icon.ico`
    require("fs").writeFileSync(`${dir}/package.json`, JSON.stringify({
      name: "autobyteus", version: "1.5.17-beta.4", description: "installer compile check", author: "check",
      build: { appId: "com.autobyteus.app", productName: "AutoByteus", electronVersion: ev, directories: { output: "out" },
        win: { target: ["nsis"], icon },
        nsis: { include, oneClick: false, allowToChangeInstallationDirectory: true, perMachine: false,
          installerIcon: icon, uninstallerIcon: icon, installerHeaderIcon: icon, createDesktopShortcut: true,
          createStartMenuShortcut: true, shortcutName: "AutoByteus", differentialPackage: false } } }, null, 2))
  ' "$s/$1" "$2" "$web" "$ev"
  (cd "$s/$1" && ELECTRON_BUILDER_CACHE="$s/cache" node "$cli" --prepackaged "$s/app" --win nsis --x64 --publish never)
  local rc=$?; echo "$1 exit $rc"
  # A failed build can still leave an .exe: electron-builder first compiles the uninstaller pass under that name.
  if [[ $rc == 0 ]]; then ls "$s/$1/out" | grep -i '\.exe$'; else echo "$1: no installer (the installer pass failed)"; fi
}
echo "# $(date -u +%Y-%m-%dT%H:%M:%SZ) macOS $(sw_vers -productVersion) $(uname -m) Node $(node -v) electron-builder $(cd "$web" && node -e "console.log(require('electron-builder/package.json').version)") electron $ev"
echo "# commit $(git -C "$web" rev-parse HEAD); uncommitted source:"; git -C "$web/.." status --short -- autobyteus-web
echo "# control include differs from the real one by:"; diff "$web/build/windows/uninstall.nsh" "$s/broken.nsh"
build real "$web/build/windows/uninstall.nsh"
build control "$s/broken.nsh"
