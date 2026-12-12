#!/bin/bash
# SR-012: run in repo root after api-16-r3.sh packs the four packages. No published SDK.
set -euo pipefail
R=/private/tmp/api789
S="$R/starters"
mkdir -p "$S/tools" "$S/home" "$S/tmp"
if [ -z "${CLEAN_STARTER_HOME:-}" ]; then
  exec env -i PATH="$PATH" HOME="$S/home" TMPDIR="$S/tmp" LANG=en_US.UTF-8 CLEAN_STARTER_HOME=1 bash "$0"
fi
echo "$(date) $(git rev-parse --short HEAD) macOS arm64 $(node -v) npm $(npm -v)"
tgz() { ls "$R/sdk/packed/autobyteus-application-$1-"*.tgz; }
C=$(tgz sdk-contracts); B=$(tgz backend-sdk); F=$(tgz frontend-sdk); D=$(tgz devkit)
cat > "$S/tools/package.json" <<JSON
{"name":"tools","private":true,"dependencies":{"@autobyteus/application-devkit":"file:$D"},
 "overrides":{"@autobyteus/application-sdk-contracts":"file:$C"}}
JSON
( cd "$S/tools" && npm install --no-audit --no-fund )
node "$S/tools/node_modules/@autobyteus/application-devkit/dist/cli.js" create "$S/current" --id ts-journey --name "TS Journey"
cp -R autobyteus-application-devkit/tests/fixtures/starter-0.2.0 "$S/previous"
# 810's guide snippets: fill in their storage/readLeads and imports, and exercise 789's additions on the SAME client.
cat > "$S/current/src/backend/leads.ts" <<'TS'
import { defineApplication, type ApplicationHandlerContext } from '@autobyteus/application-backend-sdk'
function readLeads(context: ApplicationHandlerContext, limit: number) {
  return [{ title: context.storage.rootPath, createdAt: new Date() }].slice(0, limit)
}
export default defineApplication({
  definitionContractVersion: '7',
  queries: {
    listLeads: async (input: { limit: number }, context) => readLeads(context, input.limit),
  },
});
TS
cat > "$S/current/src/backend/leads.test.ts" <<'TS'
import { createTestHandlerContext } from '@autobyteus/application-backend-sdk/testing';
import backend from './leads.js';
import { expect, test } from 'vitest';
test('typed handler', async () => {
  const storage = { rootPath: 'stub', runtimePath:'', logsPath:'', appDatabasePath:'', appDatabaseUrl:'', assetsPath:null };
  const context = createTestHandlerContext({ storage });
  await expect(backend.queries.listLeads({ limit: 1 }, context)).resolves.toHaveLength(1);
});
TS
cat > "$S/current/src/frontend/leads.ts" <<'TS'
import type backend from '../backend/leads.js';
import { startApplication } from '@autobyteus/application-frontend-sdk';
import { mountAgentChat } from '@autobyteus/application-frontend-sdk/agent-chat';
startApplication<typeof backend>({
  rootElement: document.getElementById('app-root'),
  onBootstrapped: async ({ applicationClient }) => {
    const leads = await applicationClient.backend.query('listLeads', { limit: 5 });
    leads[0]?.createdAt.toLowerCase();
    // @ts-expect-error a Date comes as a string
    leads[0]?.createdAt.getTime();
    // @ts-expect-error limit required
    await applicationClient.backend.query('listLeads', {});
    const agent = applicationClient.agentCommunication;
    const target = { bindingId:'test', memberAddress:null };
    (await agent.readConversation(target, { before:null })).entries.map(entry => entry);
    void (await agent.reopen(target)).status;
    await agent.interrupt(target);
    mountAgentChat({ client:applicationClient, agentName:'Lead Finder', conversation:null }).dispose();
  },
});
TS
AB=$PWD/autobyteus-server-ts
for p in current previous; do
  (
    cd "$S/$p"
    echo "== $p"
    node - "$C" "$B" "$F" "$D" <<'JS'
const fs=require('node:fs'), m=require('./package.json'), a=require('./application.json')
console.log('starter', m.devDependencies['@autobyteus/application-devkit'], 'frontend contract', a.ui.frontendSdkContractVersion)
if(a.ui.frontendSdkContractVersion!=='7') throw Error('contract mismatch')
const [c,b,f,d] = process.argv.slice(2)
m.dependencies['@autobyteus/application-backend-sdk']='file:'+b
m.dependencies['@autobyteus/application-frontend-sdk']='file:'+f
m.devDependencies['@autobyteus/application-devkit']='file:'+d
m.overrides={'@autobyteus/application-sdk-contracts':'file:'+c}
fs.writeFileSync('package.json',JSON.stringify(m,null,2))
JS
    npm install --no-audit --no-fund
    npm ls @autobyteus/application-sdk-contracts
    if [ "$p" = current ]; then npm run typecheck; npm test -- --maxWorkers=2; fi
    npm run build
    npm run validate -- --target package
    npm run validate -- --autobyteus "$AB"
    node -e "let a=require('./application.json'); a.ui.frontendSdkContractVersion='6'; require('fs').writeFileSync('application.json',JSON.stringify(a,null,2))"
    if ( npm run build && npm run validate -- --target package ) > "$S/$p-invalid.log" 2>&1; then echo "accepted 6"; exit 1; fi
    grep -iE 'contract|version' "$S/$p-invalid.log"
  )
done
echo "exit 0 $(date)"
