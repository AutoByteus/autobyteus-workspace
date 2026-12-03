#!/usr/bin/env bash
# API-11 (AC-004) and API-21 (locator refusals on real folders): commands that need an installation, with none discoverable or a wrong one.
set -uo pipefail
W=/root/.autobyteus-e2e/ab45-api
export HOME=$W/final/home PATH=/root/.autobyteus-e2e/bin:$PATH
unset NODE_ENV AUTOBYTEUS_INSTALLATION
P=$W/final/api10/npm/smoke-app; cd $P
BETA7=$W/ex-beta7/squashfs-root
runcmd() { # label, then the command words
  local label="$1"; shift
  echo; echo "---- $label"; echo "\$ $*"
  out=$("$@" 2>&1); code=$?
  echo "$out" | head -14
  traces=$(echo "$out" | grep -cE '^\s+at |node:internal|Error: ' || true)
  echo "exit $code; lines of output: $(echo "$out" | wc -l); stack-trace-looking lines: $traces"
}
before=$(ps -eo pid,args | grep -cE 'autobyteus-engine-runner|squashfs-root/autobyteus' | tr -d ' ')
echo "AUTOBYTEUS_INSTALLATION='${AUTOBYTEUS_INSTALLATION:-}' (unset); HOME=$HOME (empty: no ~/Applications); platform linux (no standard location)"
echo "== AC-004: no installation discoverable"
runcmd "validate (standalone enabled in the starter)" npx autobyteus-app validate --package-root dist/importable-package
runcmd "dev" timeout 60 npx autobyteus-app dev --no-open --port 18950
runcmd "start" timeout 60 npx autobyteus-app start --port 18951
echo "== still engine-free"
runcmd "pack" npx autobyteus-app pack
runcmd "validate --target package" npx autobyteus-app validate --package-root dist/importable-package --target package
echo "== API-21: locator refusals on real folders"
mkdir -p $W/final/not-an-installation; echo '{}' > $W/final/not-an-installation/package.json
runcmd "wrong explicit path (does not exist)" npx autobyteus-app validate --package-root dist/importable-package --autobyteus $W/final/does-not-exist
runcmd "folder that is not an installation" npx autobyteus-app validate --package-root dist/importable-package --autobyteus $W/final/not-an-installation
runcmd "the packed .AppImage file" npx autobyteus-app validate --package-root dist/importable-package --autobyteus $W/dl-beta7/AutoByteus_personal_linux-arm64-1.5.15-beta.7.AppImage
runcmd "wrong --autobyteus with a good AUTOBYTEUS_INSTALLATION (an explicit wrong path never falls through)" env AUTOBYTEUS_INSTALLATION=$BETA7 npx autobyteus-app validate --package-root dist/importable-package --autobyteus $W/final/does-not-exist
runcmd "AUTOBYTEUS_INSTALLATION alone (the environment variable, no option)" env AUTOBYTEUS_INSTALLATION=$BETA7 npx autobyteus-app validate --package-root dist/importable-package
runcmd "--autobyteus wins over AUTOBYTEUS_INSTALLATION (variable names v1.5.14, option names beta.7)" env AUTOBYTEUS_INSTALLATION=$W/ex-v1514/squashfs-root npx autobyteus-app validate --package-root dist/importable-package --autobyteus $BETA7
runcmd "the folder one level up (resources/server of the installation) as a server folder" npx autobyteus-app validate --package-root dist/importable-package --autobyteus $BETA7/resources/server
after=$(ps -eo pid,args | grep -cE 'autobyteus-engine-runner|squashfs-root/autobyteus' | tr -d ' ')
echo; echo "engine processes before: $before, after: $after (counts include this grep's own line)"
