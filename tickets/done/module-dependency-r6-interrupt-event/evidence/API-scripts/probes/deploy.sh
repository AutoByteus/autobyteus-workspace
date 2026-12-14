set -u
DEP=$TMPDIR/deploy-r6
rm -rf "$DEP"
echo "\$ pnpm -C <clone> --filter autobyteus-server-ts deploy $DEP --legacy --prod   (as autobyteus-web/scripts/prepare-server.mjs:191)"
pnpm -C "$(pwd)" --filter autobyteus-server-ts deploy "$DEP" --legacy --prod 2>&1 | tail -12
rc=${PIPESTATUS[0]}
echo "deploy exit code: $rc"
[ $rc -eq 0 ] || exit $rc
echo "--- deployed layout: core module present"
ls -la "$DEP/node_modules/autobyteus-ts/dist/memory/turn-interruption-trace.js" "$DEP/node_modules/autobyteus-ts/dist/memory/turn-interruption-trace.d.ts"
echo "deployed autobyteus-ts is a copy, not a link to the workspace: $( [ -L "$DEP/node_modules/autobyteus-ts" ] && echo 'LINK (resolves to '$(readlink -f "$DEP/node_modules/autobyteus-ts")')' || echo 'directory copy' )"
echo "deployed server rule module imports:"; grep -n "autobyteus-ts/memory" "$DEP/dist/agent-memory/domain/tool-result-interruption.js"
echo "--- built probe from the deployed folder:"
cd "$DEP" && node /tmp/api98r6/probes/built-probe.mjs
rc=$?
echo "resolved core path is inside the deployed folder: $(node -e 'const p=require("module").createRequire(process.cwd()+"/package.json").resolve("autobyteus-ts/memory/turn-interruption-trace.js");console.log(p.startsWith(process.cwd())?"yes "+p:"NO "+p)')"
rm -rf "$DEP"; echo "deployed folder removed"
exit $rc
