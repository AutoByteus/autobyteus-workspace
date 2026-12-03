#!/usr/bin/env bash
# API-10b: `pnpm install` of the freshly created starter on three pnpm versions, without and with candidate settings (a probe: nothing here changes the product).
set -uo pipefail
W=/root/.autobyteus-e2e/ab45-api
export HOME=$W/final/home; unset NODE_ENV
SRC=$W/final/api10/pnpm/smoke-app
echo "starter under test: files copied from a starter created by the packed devkit 0.1.0 (templates/basic): $(ls $SRC | tr '\n' ' ')"
echo "starter package.json has a pnpm/packageManager setting: $(grep -c 'pnpm\|packageManager' $SRC/package.json) lines (0 = none)"
run() { # label version variant
  d=$W/final/matrix-$1-$2; rm -rf $d; mkdir -p $d; cp -r $SRC/{application.json,autobyteus-app.config.mjs,package.json,README.md,src} $d/; cd $d
  case $3 in
    none) ;;
    packageJsonField) python3 - <<'PY'
import json; d=json.load(open('package.json')); d['pnpm']={'onlyBuiltDependencies':['esbuild']}; json.dump(d,open('package.json','w'),indent=2)
PY
    ;;
    allowBuilds) printf 'allowBuilds:\n  esbuild: true\n' > pnpm-workspace.yaml ;;
  esac
  echo; echo "---- pnpm $2, starter variant: $3"; echo "\$ pnpm install   (pnpm $(corepack pnpm@$2 --version 2>&1 | tail -1))"
  corepack pnpm@$2 install 2>&1 | grep -v "^Progress\|^Packages\|^+\|Content-addressable\|Virtual store\|hard linked" | sed '/^$/d' | head -12
  echo "exit ${PIPESTATUS[0]}"
  if [ -d node_modules ]; then echo "\$ pnpm build"; corepack pnpm@$2 run build 2>&1 | tail -2; echo "exit ${PIPESTATUS[0]}"; fi
}
for v in 10.28.2 11.29.0 12.25.1; do
  run m $v none
done
for v in 11.29.0 12.25.1; do
  run m $v packageJsonField
  run m $v allowBuilds
done
run m 10.28.2 allowBuilds
