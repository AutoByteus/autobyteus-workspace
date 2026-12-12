#!/bin/bash
# Starter from the packed packages (API-01's kept tarballs), installed with npm, the way verify-packed's npm run does:
# a tools folder with the devkit, `create`, then the starter's three SDK dependencies pointed at the tarballs with the
# contracts override. Used by API-05, API-06, API-07.
set -euo pipefail
T=/private/tmp/ab810-api/sdk-tarballs
S=/private/tmp/ab810-api/starter
tgz() { ls "$T"/autobyteus-$1-*.tgz; }
CONTRACTS=$(tgz application-sdk-contracts); BACKEND=$(tgz application-backend-sdk); FRONTEND=$(tgz application-frontend-sdk); DEVKIT=$(tgz application-devkit)
echo "# starter setup $(date); node $(node -v); npm $(npm -v)"; echo "$CONTRACTS $BACKEND $FRONTEND $DEVKIT"
rm -rf "$S"; mkdir -p "$S/tools"
cat > "$S/tools/package.json" <<JSON
{ "name": "tools", "version": "0.0.0", "private": true,
  "dependencies": { "@autobyteus/application-devkit": "file:$DEVKIT" },
  "overrides": { "@autobyteus/application-sdk-contracts": "file:$CONTRACTS" } }
JSON
( cd "$S/tools" && npm install --no-audit --no-fund )
node "$S/tools/node_modules/@autobyteus/application-devkit/dist/cli.js" create "$S/ts-journey" --id ts-journey --name "TS Journey"
node -e '
const fs=require("fs");const f=process.argv[1];const m=JSON.parse(fs.readFileSync(f,"utf8"));
const [c,b,fe,d]=process.argv.slice(2);
m.dependencies["@autobyteus/application-backend-sdk"]="file:"+b;m.dependencies["@autobyteus/application-frontend-sdk"]="file:"+fe;
m.devDependencies["@autobyteus/application-devkit"]="file:"+d;m.overrides={"@autobyteus/application-sdk-contracts":"file:"+c};
fs.writeFileSync(f,JSON.stringify(m,null,2)+"\n");' "$S/ts-journey/package.json" "$CONTRACTS" "$BACKEND" "$FRONTEND" "$DEVKIT"
( cd "$S/ts-journey" && npm install --no-audit --no-fund && git init -q && git add -A && git -c user.email=probe@example.invalid -c user.name=probe commit -qm starter && echo "starter committed (local git only, to restore files)" )
echo "== starter ready"
