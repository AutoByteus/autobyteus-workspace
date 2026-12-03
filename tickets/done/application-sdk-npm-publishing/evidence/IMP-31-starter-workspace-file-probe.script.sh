#!/bin/bash
# IMP-31: which pnpm-workspace.yaml a starter can ship so that `pnpm install`, `pnpm run build` and `pnpm add` work on pnpm 10.28.2, 11 and the latest.
# The starter is created by the devkit built from the commit and its dependencies point at the tarballs of IMP-27; only the workspace file differs.
#   shipped   = the file the starter ships now (packages + allowBuilds), plus the contracts override the tarballs need
#   allowOnly = allowBuilds only (no `packages`), plus the same override
unset NODE_ENV
export COREPACK_ENABLE_DOWNLOAD_PROMPT=0 HOME=/tmp/ab45-home-probe
W=/home/autobyteus/workspace/.codex/worktrees/application-sdk-npm-publishing
T=/tmp/ab45-tarballs6
CLI=$W/autobyteus-application-devkit/dist/cli.js
OVERRIDE=$(printf 'overrides:\n  "@autobyteus/application-sdk-contracts": file:%s/autobyteus-application-sdk-contracts-0.1.0.tgz\n' $T)
probe() { # variant pnpm-version
  local variant=$1 v=$2 d
  d=$(mktemp -d /tmp/ab45-probe-XXXX); cd $d
  node $CLI create app --id probe-app --name Probe >/dev/null 2>&1
  cd app
  python3 - <<PY
import json
d=json.load(open('package.json'))
for sec in ('dependencies','devDependencies'):
    for n in list(d.get(sec,{})):
        if n.startswith('@autobyteus/'):
            d[sec][n]='file:$T/autobyteus-'+n.split('/')[1]+'-0.1.0.tgz'
json.dump(d,open('package.json','w'),indent=2)
PY
  case $variant in
    shipped) printf '\n%s\n' "$OVERRIDE" >> pnpm-workspace.yaml ;;
    allowOnly) printf 'allowBuilds:\n  esbuild: true\n%s\n' "$OVERRIDE" > pnpm-workspace.yaml ;;
  esac
  local version out code
  version=$(corepack pnpm@$v --version)
  out=$(corepack pnpm@$v install 2>&1); code=$?
  echo "variant=$variant pnpm=$version: install exit=$code"
  echo "$out" | grep -iE "warn|err|ignored|Done in" | head -3 | cut -c1-170 | sed 's/^/    /'
  if [ $code -eq 0 ]; then
    corepack pnpm@$v run build >/dev/null 2>&1; echo "    build exit=$?"
    corepack pnpm@$v add zod >/dev/null 2>&1; echo "    add zod exit=$?"
  fi
  cd /; rm -rf $d
}
echo "--- the starter's own pnpm-workspace.yaml (templates/basic):"; cat $W/autobyteus-application-devkit/templates/basic/pnpm-workspace.yaml; echo
for v in 10.28.2 11 latest; do probe shipped $v; done
for v in 10.28.2 11 latest; do probe allowOnly $v; done
echo "--- pnpm 9, a workspace file without \`packages\` (why the starter lists packages)"
probe allowOnly 9
