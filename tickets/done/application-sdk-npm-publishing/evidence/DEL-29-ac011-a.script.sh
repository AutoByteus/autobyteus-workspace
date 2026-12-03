#!/usr/bin/env bash
# AC-011 part A (AC-001, AC-002, AC-004 against the registry): an empty folder outside any checkout, a throwaway HOME,
# an empty npm config and cache (so nothing comes from this machine's earlier installs), the public registry.
set -uo pipefail
R=/root/.autobyteus-e2e/ab45-dr004
export HOME=$R/home NPM_CONFIG_USERCONFIG=$R/npmrc NPM_CONFIG_CACHE=$R/npm-cache PATH=/tmp/sm-bin:$PATH
unset NODE_ENV AUTOBYTEUS_INSTALLATION NPM_CONFIG_REGISTRY
now() { date -u +%T; }
settle() { echo "\$ $*"; out=$("$@" 2>&1); code=$?; echo "$out" | head -${LINES_MAX:-14} | cut -c1-230; echo "exit $code"; return $code; }
cd $R/work && rm -rf app-npm app-pnpm
echo "$(now) cwd $(pwd); inside a git checkout? $(git rev-parse --is-inside-work-tree 2>&1 | head -1); node $(node -v) npm $(npm -v); registry $(npm config get registry); AUTOBYTEUS_INSTALLATION='${AUTOBYTEUS_INSTALLATION:-}'; HOME=$HOME"
echo "no AutoByteus installation at the standard places: $(ls -d $HOME/.local/share/AutoByteus /opt/autobyteus-desktop /Applications/AutoByteus.app 2>&1 | grep -c 'No such')/3 absent"

echo; echo "=== AC-001 with npm: create (npx, the published devkit) and npm install"
settle npx --yes --package @autobyteus/application-devkit autobyteus-app create app-npm --id app-npm --name "App Npm"
cd app-npm && settle npm install --no-audit --no-fund
echo "--- installed @autobyteus packages (from the registry)"
for p in node_modules/@autobyteus/*; do node -e 'const p=require(process.argv[1]+"/package.json");const d={...p.dependencies,...p.peerDependencies,...p.optionalDependencies};const bad=Object.entries(d).filter(([k,v])=>String(v).startsWith("workspace:")||k==="autobyteus-server-ts");console.log(p.name+"@"+p.version+" license="+p.license+" workspace:/server deps="+(bad.length?JSON.stringify(bad):"none"))' "$PWD/$p"; done
echo "resolved from: $(node -e 'const l=require("./package-lock.json");const k=Object.keys(l.packages).filter(x=>x.includes("@autobyteus/")).map(x=>l.packages[x].resolved).join("\n");console.log(k)' | sed -E 's#(https://registry.npmjs.org)/.*/-/#\1/…/-/#' | sort -u | tr '\n' ' ')"
echo "starter scripts: $(node -p 'JSON.stringify(require("./package.json").scripts)')"

echo; echo "=== AC-002: pack with no AutoByteus installation"
settle npx autobyteus-app pack; echo "pack files:"; find dist/importable-package -maxdepth 4 -type f | sort | head -8

echo; echo "=== AC-004: validate, dev and start with no installation: exit 1, how to fix, no stack trace"
for c in "validate --package-root dist/importable-package" "dev --no-open" "start"; do echo "--- autobyteus-app $c"; out=$(timeout 60 npx autobyteus-app $c 2>&1); code=$?; echo "$out" | head -4 | cut -c1-260; echo "exit $code; stack-trace lines ('    at '): $(echo "$out" | grep -c '^ *at ')"; done
echo "engine processes left: $(ps -eo args | grep -cE '[s]quashfs-root/autobyteus .*autobyteus-engine-runner')"

echo; echo "=== AC-001 with pnpm, the docs' literal command (pnpm dlx)"
cd $R/work
settle pnpm dlx --package @autobyteus/application-devkit autobyteus-app create app-pnpm --id app-pnpm --name "App Pnpm"
cd app-pnpm && echo "pnpm $(pnpm --version)" && settle pnpm install
for p in node_modules/@autobyteus/*; do node -e 'const p=require(process.argv[1]+"/package.json");const d={...p.dependencies,...p.peerDependencies,...p.optionalDependencies};const bad=Object.entries(d).filter(([k,v])=>String(v).startsWith("workspace:")||k==="autobyteus-server-ts");console.log(p.name+"@"+p.version+" workspace:/server deps="+(bad.length?JSON.stringify(bad):"none"))' "$(readlink -f $p)"; done
echo "esbuild's install script ran: $(ls node_modules/.pnpm | grep -c '^esbuild@') esbuild dir(s); build: $(pnpm run build 2>&1 | tail -1 | cut -c1-120)"
settle pnpm exec autobyteus-app pack
echo "$(now) done"
