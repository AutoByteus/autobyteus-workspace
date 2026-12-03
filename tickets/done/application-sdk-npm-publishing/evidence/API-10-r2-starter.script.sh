#!/usr/bin/env bash
# API-10 / API-10b / API-10c round 2: the shipped starter, from the packed tarballs through the scoped registry, no extra file, on npm and on pnpm 10.28.2 / 11.29.0 / 12.25.1.
# Usage: api10-r2.sh <label>   (label names the registry mode in the output folder)
set -uo pipefail
W=/root/.autobyteus-e2e/ab45-api
label=$1
export HOME=$W/final/home COREPACK_HOME=/root/.cache/node/corepack COREPACK_ENABLE_DOWNLOAD_PROMPT=0 COREPACK_ENABLE_AUTO_PIN=0
export PATH=/root/.autobyteus-e2e/bin:$PATH
unset NODE_ENV AUTOBYTEUS_INSTALLATION
OUT=$W/final/api10-r2-$label; rm -rf $OUT; mkdir -p $OUT
now() { date -u +%H:%M:%S; }
echo "HOME=$HOME (.npmrc: $(cat $HOME/.npmrc)); registry mode: $label; AUTOBYTEUS_INSTALLATION='${AUTOBYTEUS_INSTALLATION:-}' (unset); node $(node -v); npm $(npm -v)"
echo "registry time field for the devkit: $(curl -s 'http://127.0.0.1:18874/@autobyteus%2fapplication-devkit' | node -e 'const d=JSON.parse(require("fs").readFileSync(0,"utf8")); console.log(d.time["0.1.0"])')"
starter_report() { # dir label
  cd "$1" || return
  echo "--- $2: starter files (ls -A): $(ls -A | tr '\n' ' ')"
  echo "--- $2: .gitignore: $(tr '\n' '|' < .gitignore 2>/dev/null || echo MISSING); stray 'gitignore' file: $([ -e gitignore ] && echo YES || echo no)"
  echo "--- $2: pnpm-workspace.yaml as created:"; sed 's/^/      /' pnpm-workspace.yaml 2>/dev/null || echo "      MISSING"
}
after_install_report() { # label
  echo "--- $1: pnpm-workspace.yaml after the install:"; sed 's/^/      /' pnpm-workspace.yaml 2>/dev/null
  esb=$(find node_modules/.pnpm -path '*esbuild/bin/esbuild' -size +1000k 2>/dev/null | head -1)
  echo "--- $1: esbuild's install script ran (native binary in place at esbuild/bin/esbuild, >1 MB): $([ -n "$esb" ] && echo YES || echo no)"
  echo "--- $1: packages found: $(ls node_modules/@autobyteus | tr '\n' ' ')"
}
check_manifests() { # dir label
  node -e '
    const fs=require("fs"),path=require("path"); const cwd=process.cwd();
    const root=fs.realpathSync(path.join(cwd,"node_modules/@autobyteus/application-devkit"));
    const dirs=["application-devkit","application-frontend-sdk","application-backend-sdk"].map(n=>fs.realpathSync(path.join(cwd,"node_modules/@autobyteus",n))); dirs.push(path.join(path.dirname(root),"application-sdk-contracts"));
    let bad=0; for (const d of dirs){const m=JSON.parse(fs.readFileSync(path.join(d,"package.json"),"utf8")); const leak=/workspace:|autobyteus-server-ts/.test(JSON.stringify({d:m.dependencies,p:m.peerDependencies,o:m.optionalDependencies})); if(leak||m.version!=="0.1.0"||m.license!=="Apache-2.0")bad++;}
    console.log(bad===0?"all four at 0.1.0, Apache-2.0, no workspace: or autobyteus-server-ts dependency":"PROBLEM in installed manifests"); process.exit(bad?1:0)'
  echo "    exit $?"
}
echo; echo "================ npm ================"
mkdir -p $OUT/npm && cd $OUT/npm
echo "\$ npx --yes --package @autobyteus/application-devkit autobyteus-app create smoke-app --id smoke-app --name 'Smoke App'"
npx --yes --package @autobyteus/application-devkit autobyteus-app create smoke-app --id smoke-app --name "Smoke App" 2>&1 | grep -v "^npm notice"; echo "exit ${PIPESTATUS[0]}"
starter_report $OUT/npm/smoke-app npm
echo "\$ npm install"; npm install --no-audit --no-fund 2>&1 | tail -2; echo "exit ${PIPESTATUS[0]}"
echo "\$ npm run build"; npm run build 2>&1 | tail -2; echo "exit ${PIPESTATUS[0]}"
check_manifests . npm
echo "\$ npx autobyteus-app validate --package-root dist/importable-package --target package"; npx autobyteus-app validate --package-root dist/importable-package --target package 2>&1 | tail -2; echo "exit ${PIPESTATUS[0]}"
for v in 10.28.2 11.29.0 12.25.1; do
  echo; echo "================ pnpm $v ================  ($(now))"
  mkdir -p $OUT/pnpm-$v && cd $OUT/pnpm-$v
  echo "\$ pnpm dlx --package @autobyteus/application-devkit autobyteus-app create smoke-app --id smoke-app --name 'Smoke App'   (pnpm $(corepack pnpm@$v --version 2>&1 | tail -1))"
  corepack pnpm@$v dlx --package @autobyteus/application-devkit autobyteus-app create smoke-app --id smoke-app --name "Smoke App" 2>&1 | tail -3; echo "exit ${PIPESTATUS[0]}"
  starter_report $OUT/pnpm-$v/smoke-app pnpm-$v
  echo "\$ pnpm install"; corepack pnpm@$v install 2>&1 | grep -v "^Progress\|^Packages\|^+\|Content-addressable\|Virtual store\|hard linked" | sed '/^$/d' | head -10; echo "exit ${PIPESTATUS[0]}"
  after_install_report pnpm-$v
  echo "\$ pnpm build"; corepack pnpm@$v run build 2>&1 | tail -2; echo "exit ${PIPESTATUS[0]}"
  check_manifests . pnpm-$v
  echo "\$ pnpm exec autobyteus-app validate --package-root dist/importable-package --target package"; corepack pnpm@$v exec autobyteus-app validate --package-root dist/importable-package --target package 2>&1 | tail -2; echo "exit ${PIPESTATUS[0]}"
done
echo; echo "leftover processes: $(ps -eo args | grep -cE '[a]utobyteus-app (dev|start)')"
