#!/bin/bash
# API-07 DR-003: one fresh Lead Radar checkout, beta.7 server + web from the release worktree.
# Usage: bash .../api-07-dr003.sh build <new-folder> [<LR checkout> [<absolute packed SDK folder>]]
#        bash .../api-07-dr003.sh ui|phone <folder> [<built beta.7 worktree> [<case filter>]]
set -euo pipefail
op=$1; root=$2
case "$root" in /*) ;; *) echo "Use an absolute scratch path"; exit 1;; esac
cache="$HOME/Library/Caches/ms-playwright"
core="$HOME/.cache/node/corepack"
auth="$HOME/.codex/auth.json"
base=(env -i PATH="$PATH" HOME="$root/home" TMPDIR="$root/tmp" LANG=en_US.UTF-8 COREPACK_HOME="$core")
if [[ "$op" = build ]]; then
  src=${3:-/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-789-lead-radar-api-e2e}
  mkdir -m 700 "$root"
  mkdir "$root"/{home,tmp}
  git clone -q --no-local --depth 1 "$src" "$root/lr"
fi
cd "$root/lr"
echo "API-07 DR-003 $op $(date) $(uname -sm) Node $(node -v) LR $(git rev-parse HEAD) isolated env"
git diff --stat
if [[ "$op" = build ]]; then
  if [[ -n "${4:-}" ]]; then
    # In a disposable clone only. Regenerate the scratch lock; override the contracts used by all three consumers.
    mkdir .local-sdk
    cp "$4/"*.tgz .local-sdk/
    "${base[@]}" node --input-type=module <<'JS'
import fs from 'node:fs';
const pkg=JSON.parse(fs.readFileSync('package.json','utf8'));
pkg.overrides={'@autobyteus/application-sdk-contracts':'local'};
for (const group of [pkg.dependencies,pkg.devDependencies,pkg.overrides]) for(const name of Object.keys(group)){
  if(!name.startsWith('@autobyteus/application-'))continue;
  const matches=fs.readdirSync('.local-sdk').filter(f=>f.startsWith(name.substring(1).replace('/','-')+'-0.'));
  if(matches.length!==1)throw Error(name);
  group[name]='file:.local-sdk/'+matches[0];
  console.log(name,group[name]);
}
fs.writeFileSync('package.json',JSON.stringify(pkg,null,2)+'\n');
JS
    rm package-lock.json
    "${base[@]}" npm install --package-lock-only --include=dev --no-audit --no-fund
  fi
  "${base[@]}" npm ci --include=dev
  if [[ -n "${4:-}" ]]; then
    "${base[@]}" node --input-type=module <<'JS'
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const lock=JSON.parse(fs.readFileSync('package-lock.json','utf8'));
for(const name of ['frontend-sdk','backend-sdk','sdk-contracts','devkit']){
  const path='node_modules/@autobyteus/application-'+name;
  const matches=Object.keys(lock.packages).filter(p=>p.endsWith(path));
  assert.deepEqual(matches,[path]);
  const {resolved,integrity}=lock.packages[path];
  assert.ok(resolved.startsWith('file:.local-sdk/'));
  assert.equal(integrity,'sha512-'+createHash('sha512').update(fs.readFileSync(resolved.slice(5))).digest('base64'));
  console.log(name, resolved, 'integrity matches local pack');
}
JS
    panel=node_modules/@autobyteus/application-frontend-sdk/dist/agent-chat/agent-chat.js
    shasum -a 256 "$panel"
    cmp "$panel" "$4/../tree/autobyteus-application-frontend-sdk/dist/agent-chat/agent-chat.js"
    grep -B3 'void settle(true);$' "$panel"
  fi
  "${base[@]}" npm run typecheck
  "${base[@]}" npm test -- --maxWorkers=2
  "${base[@]}" npm run build
  "${base[@]}" npm run validate -- --target package
  "${base[@]}" COPYFILE_DISABLE=1 npm run package:release
  "${base[@]}" scripts/check_secrets.sh
  "${base[@]}" npm ls @autobyteus/application-frontend-sdk @autobyteus/application-devkit @autobyteus/application-backend-sdk @autobyteus/application-sdk-contracts
  (cd release; shasum -c lead-radar-1.2.0.tar.gz.sha256; shasum -a 256 lead-radar-1.2.0.tar.gz)
elif [[ "$op" = ui || "$op" = phone ]]; then
  ab=${3:-/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-789-finalize}
  test -f "$ab/autobyteus-server-ts/dist/app.js"
  test -d "$ab/autobyteus-web/node_modules"
  file="$PWD/release/lead-radar-1.2.0.tar.gz"
  shasum -a 256 "$file"
  args=("tests/e2e/lead-radar.$op.e2e.test.ts" --no-watch --no-file-parallelism --reporter=verbose)
  if [[ -n "${4:-}" ]]; then args+=(-t "$4"); fi
  echo "beta.7, $ab; no shots, local scripted model and search stand-in; npx vitest run ${args[*]}"
  "${base[@]}" PLAYWRIGHT_BROWSERS_PATH="$cache" LEAD_RADAR_E2E_CODEX_AUTH="$auth" RUN_LEAD_RADAR_E2E=1 \
    AUTOBYTEUS_SERVER_DIR="$ab/autobyteus-server-ts" AUTOBYTEUS_WEB_DIR="$ab/autobyteus-web" LEAD_RADAR_RELEASE_FILE="$file" \
    npx vitest run "${args[@]}"
else
  exit 2
fi
echo "exit 0 $(date)"
