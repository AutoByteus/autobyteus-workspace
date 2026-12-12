#!/bin/bash
# API-16 round 3. No edits to either reviewed manifest. npm lock changes only inside the scratch clone.
set -euo pipefail
A=$PWD; LR="${A%api-e2e}lead-radar-api-e2e"
R=/private/tmp/api789
run(){ echo "+ $*"; env -i PATH="$PATH" HOME="$R/home" TMPDIR="$R/tmp" LANG=en_US.UTF-8 COPYFILE_DISABLE=1 "$@"; }
echo "API-16 $(date) macOS arm64 AB $(git rev-parse --short HEAD) LR $(git -C "$LR" rev-parse --short HEAD)"
mkdir -p "$R"/{home,tmp,sdk/packed}
if [ "${1:-}" != "after-pack" ]; then
for p in sdk-contracts frontend-sdk backend-sdk devkit; do
  run pnpm -C "autobyteus-application-$p" build
  run pnpm -C "autobyteus-application-$p" pack --pack-destination "$R/sdk/packed" > "$R/pack-$p.log"
done
fi
run pnpm install --store-dir "$(dirname "$(pnpm store path)")" --frozen-lockfile --offline --child-concurrency=1
shasum -a 256 "$R/sdk/packed/"*.tgz
git clone -q --no-local "$LR" "$R/lr-fresh"
cd "$R/lr-fresh"
mkdir .local-sdk; cp "$R/sdk/packed/"*.tgz .local-sdk/
node --input-type=module <<'JS'
import fs from 'node:fs';
const pkg=JSON.parse(fs.readFileSync('package.json','utf8'));
for(const group of [pkg.dependencies,pkg.devDependencies,pkg.overrides]) for(const [name,value] of Object.entries(group)) if(name.startsWith('@autobyteus/application-')) {
  const match=fs.readdirSync('.local-sdk').find(file=>file.startsWith(name.substring(1).replace('/','-')+'-0.'));
  if(!match) throw Error(name);
  group[name]='file:.local-sdk/'+match;
  console.log(name,value,'->',group[name]);
}
fs.writeFileSync('package.json',JSON.stringify(pkg,null,2)+'\n');
JS
rm package-lock.json
run npm install --package-lock-only --include=dev --no-audit --no-fund
run npm ci --include=dev --no-audit --no-fund
node -e 'for(const p of ["sdk-contracts","frontend-sdk","backend-sdk","devkit"]){const v=require("./node_modules/@autobyteus/application-"+p+"/package.json").version; console.log(p,v); if(v!=="0.3.0") process.exit(1)}'
run npm run build
run npm run validate -- --target package
run npm run package:release
run bash scripts/check_secrets.sh
(cd release; shasum -a256 -c *.sha256; tar -tzf *.tar.gz | grep '/agents/lead-radar/agent.md$')
mkdir "$R/lr120-nometa"; cp release/*.tar.gz "$R/lr120-nometa/"
echo "API-16 OK $(date)"
