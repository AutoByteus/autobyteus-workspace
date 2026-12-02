#!/usr/bin/env bash
# API-10: an empty folder, no installation discoverable, no checkout on the path: create (docs command), install, pack, validate --target package, with npm and with pnpm.
set -uo pipefail
W=/root/.autobyteus-e2e/ab45-api
export HOME=$W/final/home
export PATH=/root/.autobyteus-e2e/bin:$PATH
unset NODE_ENV AUTOBYTEUS_INSTALLATION
OUT=$W/final/api10; rm -rf $OUT; mkdir -p $OUT/npm $OUT/pnpm
echo "HOME=$HOME (only .npmrc: @autobyteus:registry=$(sed -n 's/.*registry=//p' $HOME/.npmrc)); AUTOBYTEUS_INSTALLATION='${AUTOBYTEUS_INSTALLATION:-}' (unset); node $(node -v); npm $(npm -v); pnpm $(pnpm --version)"
check_project() { # $1 = project dir, $2 = label
  cd "$1" || return 1
  echo "--- $2: installed @autobyteus packages (version and dependency sections)"
  node -e '
    const fs=require("fs"),path=require("path");
    const root=fs.realpathSync(path.join(process.cwd(),"node_modules/@autobyteus/application-devkit"));
    const dirs=["application-devkit","application-frontend-sdk","application-backend-sdk"].map(n=>fs.realpathSync(path.join(process.cwd(),"node_modules/@autobyteus",n)));
    dirs.push(path.join(path.dirname(root),"application-sdk-contracts"));
    let bad=0;
    for (const d of dirs) {
      const m=JSON.parse(fs.readFileSync(path.join(d,"package.json"),"utf8"));
      const text=JSON.stringify({d:m.dependencies,p:m.peerDependencies,o:m.optionalDependencies});
      const leak=/workspace:|autobyteus-server-ts/.test(text);
      if (leak||m.version!=="0.1.0"||m.license!=="Apache-2.0") bad++;
      console.log(`${m.name}@${m.version} license=${m.license} workspace-or-server-dependency=${leak} deps=${Object.keys(m.dependencies||{}).join(",")||"-"}`);
    }
    console.log(bad===0?"all four at 0.1.0, Apache-2.0, no workspace: or autobyteus-server-ts dependency":"PROBLEM");
    process.exit(bad?1:0);'
  echo "exit $?"
  echo "--- $2: autobyteus-server-ts anywhere in node_modules: $(find node_modules -maxdepth 4 -name 'autobyteus-server-ts*' 2>/dev/null | wc -l)"
}
for pm in npm pnpm; do
  echo; echo "================ $pm ================"
  cd $OUT/$pm
  if [ $pm = npm ]; then
    echo "\$ npx --yes --package @autobyteus/application-devkit autobyteus-app create smoke-app --id smoke-app --name 'Smoke App'"
    npx --yes --package @autobyteus/application-devkit autobyteus-app create smoke-app --id smoke-app --name "Smoke App" 2>&1 | grep -v "^npm notice"; echo "exit ${PIPESTATUS[0]}"
    cd smoke-app; echo "\$ npm install"; npm install --no-audit --no-fund 2>&1 | tail -3; echo "exit ${PIPESTATUS[0]}"
    echo "\$ npm run build   (autobyteus-app pack)"; npm run build 2>&1 | tail -4; echo "exit ${PIPESTATUS[0]}"
    check_project $OUT/npm/smoke-app npm
    echo "\$ npx autobyteus-app validate --package-root dist/importable-package --target package"; npx autobyteus-app validate --package-root dist/importable-package --target package 2>&1 | tail -3; echo "exit ${PIPESTATUS[0]}"
  else
    echo "\$ pnpm dlx --package @autobyteus/application-devkit autobyteus-app create smoke-app --id smoke-app --name 'Smoke App'"
    pnpm dlx --package @autobyteus/application-devkit autobyteus-app create smoke-app --id smoke-app --name "Smoke App" 2>&1 | tail -4; echo "exit ${PIPESTATUS[0]}"
    cd smoke-app; echo "\$ pnpm install"; pnpm install 2>&1 | tail -4; echo "exit ${PIPESTATUS[0]}"
    echo "\$ pnpm build   (autobyteus-app pack)"; pnpm build 2>&1 | tail -4; echo "exit ${PIPESTATUS[0]}"
    check_project $OUT/pnpm/smoke-app pnpm
    echo "\$ pnpm exec autobyteus-app validate --package-root dist/importable-package --target package"; pnpm exec autobyteus-app validate --package-root dist/importable-package --target package 2>&1 | tail -3; echo "exit ${PIPESTATUS[0]}"
  fi
  echo "--- package files produced by pack"
  for f in application.json ui/index.html backend/bundle.json backend/dist/entry.mjs; do p=dist/importable-package/applications/smoke-app/$f; [ -f "$p" ] && echo "present: $p" || echo "MISSING: $p"; done
  echo "--- no installation discoverable here: AUTOBYTEUS_INSTALLATION='${AUTOBYTEUS_INSTALLATION:-}'; ~/Applications: $(ls $HOME/Applications 2>&1 | head -1); no repository on the path: $(git -C . rev-parse --show-toplevel 2>&1 | head -1)"
done
