#!/usr/bin/env bash
# API-12 (AC-003) and API-13 (AC-007): validate against the real released engines.
set -uo pipefail
W=/root/.autobyteus-e2e/ab45-api
export HOME=$W/final/home PATH=/root/.autobyteus-e2e/bin:$PATH
unset NODE_ENV AUTOBYTEUS_INSTALLATION
BETA7=$W/ex-beta7/squashfs-root; V1514=$W/ex-v1514/squashfs-root
BRIEF=/home/autobyteus/workspace/.codex/worktrees/application-sdk-npm-publishing/applications/brief-studio
P=$W/final/p12; rm -rf $P; mkdir -p $W/final; cd $W/final
npx --yes --package @autobyteus/application-devkit autobyteus-app create p12 --id p12 --name "P12" 2>&1 | grep -v "^npm notice"
cd $P && npm install --no-audit --no-fund 2>&1 | tail -1
# a Team slot with complete package defaults, as Brief Studio declares it (fixture copied from the repository's sample)
rm -rf src/agent-teams/* && cp -r $BRIEF/agent-teams/brief-studio-team src/agent-teams/
for a in writer researcher; do python3 - "$P/src/agent-teams/brief-studio-team/agents/$a/agent-config.json" <<'PY'
import json,sys
p=sys.argv[1]; d=json.load(open(p)); d['toolNames']=[t for t in d['toolNames'] if t!='get_brief_context']; json.dump(d,open(p,'w'),indent=2); open(p,'a').write('\n')
PY
done
python3 - "$BRIEF" <<'PY'
import json,sys
p='application.json'; d=json.load(open(p))
d['executionResourceSlots']=json.load(open(sys.argv[1]+'/application.json'))['executionResourceSlots']
json.dump(d,open(p,'w'),indent=2); open(p,'a').write('\n')
PY
settle() { echo "\$ $*"; out=$("$@" 2>&1); code=$?; echo "$out" | head -${LINES_MAX:-12}; echo "exit $code"; }
echo "devkit used: $(node -p "require('$P/node_modules/@autobyteus/application-devkit/package.json').version") (installed from the packed tarballs through the scoped registry)"
echo; echo "=== API-12 (AC-003): validate against the real released engine v1.5.15-beta.7 (extracted AppImage, Electron Node $(ELECTRON_RUN_AS_NODE=1 $BETA7/autobyteus -p process.versions.node))"
settle npx autobyteus-app pack
echo "--- a valid package with a Team slot"
settle npx autobyteus-app validate --package-root dist/importable-package --autobyteus $BETA7
echo "--- a defect only the engine detects: the Team's package default launch config is incomplete (null)"
python3 - <<'PY'
import json
p='src/agent-teams/brief-studio-team/team-config.json'; d=json.load(open(p)); d['defaultLaunchConfig']=None; json.dump(d,open(p,'w'),indent=2); open(p,'a').write('\n')
PY
npx autobyteus-app pack >/dev/null 2>&1
echo "(a) devkit checks only:"; settle npx autobyteus-app validate --package-root dist/importable-package --target package
echo "(b) with the engine (beta.7):"; settle npx autobyteus-app validate --package-root dist/importable-package --autobyteus $BETA7
echo "(c) the same engine's own diagnostics, called directly (control; what the engine says without the devkit):"
ELECTRON_RUN_AS_NODE=1 $BETA7/autobyteus -e "import('$BETA7/resources/server/dist/index.js').then((m)=>m.validateStandaloneApplicationPackage({packageRoot:'$P/dist/importable-package',localApplicationId:'p12'})).then(()=>console.log('engine: valid'),(e)=>{console.log('engine says: '+e.message)})" 2>&1 | grep -v "AgentFactory" | tail -2
echo "--- restored defaults pass again"
python3 - <<'PY'
import json
p='src/agent-teams/brief-studio-team/team-config.json'; d=json.load(open(p)); d['defaultLaunchConfig']={"llmModelIdentifier":"gpt-5.6-luna","runtimeKind":"codex_app_server","llmConfig":None}; json.dump(d,open(p,'w'),indent=2); open(p,'a').write('\n')
PY
npx autobyteus-app pack >/dev/null 2>&1
settle npx autobyteus-app validate --package-root dist/importable-package --autobyteus $BETA7

echo; echo "=== API-13 (AC-007): v1.5.14 is older than the devkit's minimum; a configuration-declaring package"
python3 - <<'PY'
import json
p='application.json'; d=json.load(open(p))
d['configurationFields']=[{"key":"disclosureName","label":"Your name","kind":"text","required":True,"maxLength":80}]
json.dump(d,open(p,'w'),indent=2); open(p,'a').write('\n')
PY
npx autobyteus-app pack >/dev/null 2>&1; grep -c configurationFields dist/importable-package/applications/p12/application.json | sed 's/^/configurationFields entries in the packed manifest (lines): /'
echo "(control) what the v1.5.14 engine says to this package when asked directly, without the devkit's refusal:"
ELECTRON_RUN_AS_NODE=1 $V1514/autobyteus -e "import('$V1514/resources/server/dist/index.js').then((m)=>m.validateStandaloneApplicationPackage({packageRoot:'$P/dist/importable-package',localApplicationId:'p12'})).then(()=>console.log('engine: valid'),(e)=>{console.log('engine says: '+e.message)})" 2>&1 | grep -v "AgentFactory" | tail -2
before=$(ps -eo args | grep -c "[s]quashfs-root/autobyteus")
echo "--- validate"; settle npx autobyteus-app validate --package-root dist/importable-package --autobyteus $V1514
echo "--- dev"; settle timeout 120 npx autobyteus-app dev --no-open --port 18960 --autobyteus $V1514
echo "--- start"; settle timeout 120 npx autobyteus-app start --port 18961 --autobyteus $V1514
echo "--- AUTOBYTEUS_INSTALLATION names v1.5.14 (no option)"; settle env AUTOBYTEUS_INSTALLATION=$V1514 npx autobyteus-app validate --package-root dist/importable-package
echo "--- --target package on v1.5.14 needs no installation and passes"; settle npx autobyteus-app validate --package-root dist/importable-package --target package --autobyteus $V1514
after=$(ps -eo args | grep -c "[s]quashfs-root/autobyteus")
echo "processes running from an extracted installation, before: $before, after: $after; port 18960 refused: $(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:18960/); port 18961 refused: $(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:18961/)"
echo "--- control: the same package on beta.7 (the engine accepts configurationFields)"; settle npx autobyteus-app validate --package-root dist/importable-package --autobyteus $BETA7
