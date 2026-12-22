#!/usr/bin/env bash
# One case per run: bash case.sh <copy root> <case>. Stand-in Codex program, invented accounts, its own home.
set -eu
root=$1 name=$2
h=$(cd "$(mktemp -d)" && pwd -P); mkdir "$h/bin"
for c in claude agy grok codex dsh; do ln -s /usr/bin/false "$h/bin/$c"; done
cd "$root"
a=autobyteus-server-ts/tests/e2e/runtime/runtime-management
nat="$a/../../applications/autobyteus-runtime/native-application-tool-search.e2e.test.ts"
f=autobyteus-server-ts/app-move-$name.e2e.test.ts cfg=autobyteus-server-ts/vitest.move-$name.config.ts
trap 'rm -f "$f" "$cfg"; rm -rf "$h"' EXIT
echo "import base from './vitest.config'; export default {...base, cacheDir:'$h/vite', test:{...base.test, include:['app-move-$name.e2e.test.ts']}};" >"$cfg"
sed '/^it.each(providers)/,$d' "$a/runtime-accounts-graphql.e2e.test.ts" | sed '/appConfigProvider.config.setCustomAppDataDir/i\
  await writeFixtureApplication(path.join(fake.root,"bundle"));\
  fs.appendFileSync(path.join(fake.dataDir,".env"),"AUTOBYTEUS_APPLICATION_PACKAGE_ROOTS="+path.join(fake.root,"bundle")+"\\n");\
  states.set("codex-turn","complete"); states.set("codex-track-accounts","yes");states.set("codex-models","gpt-5.6-luna");
' >"$f"
echo 'import fsp from "node:fs/promises"; type Rec=Record<string,unknown>;' >>"$f"
sed -n '50,65p;136,171p' "$nat" | sed '/^  commands: {/a\
    inspect: async (input,context) => ({ status: (await context.agentExecution.get(input.bindingId))?.status ?? null, received: received.slice(), late: late.slice() }),\
    terminate: async (input,context) => (await context.agentExecution.terminate(input.bindingId))?.status,\
    reopen: async (input,context) => { const b = await context.agentExecution.reopen(input.bindingId); await context.agentExecution.subscribeEventStream({ bindingId: input.bindingId, memberAddress: null }, { onEvent: async e => { received.push(e.event.type) }, onClosed: async c => { received.push("CLOSED:"+c.reason) } }); return b.status; },\
    idle: async (input,context) => (await context.agentExecution.shutDownIfIdle(input.bindingId)).shutDown,\
    subscribe: async (input,context) => { await context.agentExecution.subscribeEventStream({ bindingId: input.bindingId, memberAddress: null }, { onEvent: async e => { late.push(e.event.type) } }); return true; },\
    continueTurn: async (input,context) => context.agentExecution.continueTurn({ address: { bindingId: input.bindingId, memberAddress: null }, turnId: input.turnId }),
' | sed "s/runtimeKind: 'autobyteus'/runtimeKind: 'codex_app_server'/" | sed 's/const subscriptions = \[\];/const subscriptions = []; const received=[]; const late=[];/;s/onEvent: () => {}/onEvent: async e => { received.push(e.event.type) }, onClosed: async c => { received.push("CLOSED:"+c.reason) }/' >>"$f"
cat "$(dirname "${BASH_SOURCE[0]}")/case-body.ts" >>"$f"
sed -i '' 's|../../helpers/|./tests/e2e/helpers/|g;s|../../../../src/|./src/|g' "$f"
(cd autobyteus-server-ts; env -i HOME="$h" TMPDIR="$h" PATH="$h/bin:$PATH" CASE="$name" NODE_ENV=test CI=true node_modules/.bin/vitest run --config "vitest.move-$name.config.ts" --no-watch --reporter=verbose "app-move-$name.e2e.test.ts") 2>&1
