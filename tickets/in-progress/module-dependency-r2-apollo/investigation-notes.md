# Round 2 investigation · autobyteus-98 / module-dependency-r2-apollo
## Meta and request
2026-12-12. User “Let's go with the next round round two yes ... analyze ... responsibility ... how do they really incorporate” responding to the Apollo recommendation. One cause, no generic common bucket, same umbrella. Read get_project_task project_f34a9537-07d7-449a-b78f-16368f1aa619 autobyteus-98 with three comments. No running nodes, node 8001, user data or rule changes.
Git: git fetch origin personal → ef4ec629c42ba068b3e7dae62091df1f75a12947; git worktree add -q -b codex/module-dependency-r2-apollo /home/autobyteus/workspace/.codex/worktrees/module-dependency-r2-apollo origin/personal succeeded, upstream unset for safety. Target origin/personal. Round 1 already finalized, see tickets/done/module-dependency-analysis/{analysis,investigation-notes,follow-ups,requirements-doc,design-spec,solution-revision-record}.md (rank 2, remaining FU-001, SR-011). New increment and records here, not reopening the closed archive. No bootstrap blocker.
Authorities read 2026-12-12: solution-designer/SKILL.md, references/{requirements-engineering,finding-the-cause,project-documents,handoff,ticket-scope}.md, root and autobyteus-web AGENTS.md, TESTING.md. Investigation in progress.

## Source log and existing supported paths (2026-12-12; paths relative to autobyteus-web unless noted)
- **UC-001 Read.** Maintainer changes how bound Apollo is accessed. git log -3 --oneline -- autobyteus-web/utils/apolloClient.ts: 2396303c53 typed queries, 256cee925e one key; tickets/done/test-and-tooling-hygiene-294/code-review-report.md CR-001 deliberately removed old slots. git grep -nE 'BOUND_APOLLO_CLIENT_KEY|NuxtAppLike|__boundApolloClient|registerBoundApolloClient|buildBoundApolloClient|plugins/30\.apollo' (excluding ticket history): plugin lines 10–21 defines the field, its structural type and #app augmentation; 99–104 writes it. utils/apolloClient.ts:3 imports the plugin at runtime only for the field key. Only plugins/__tests__/apollo.client.spec.ts also consumes it. Plugin imports transport and credential helpers at lines 6–8, not the getter. This is a backwards dependency for a name, not runtime recursion. No product failure alleged.
- **UC-002 Read.** nuxt.config.ts (ssr false, Pinia module, demo pre-plugin); plugins/20.windowNodeBootstrap.client.ts obtains initial window binding; 21.mobileRemoteAccessBootstrap.client.ts restores a phone session when applicable. 30.apollo.client.ts:106–120 creates and registers the client on the app, client-side. utils/apolloClient.ts:6–12 obtains the current app on each read and throws explicitly if unbound. The invariant is a fail-loud wiring contract (also prior analysis rank 2), not a new supported early-use workflow. Nuxt absence is a different framework error. Neither outcome may silently select a different node/client.
- **UC-003 Read.** User opens/refreshes Projects or writes a change: docs/projects.md:76, components/projects/ProjectsList.vue:133, stores/projectStore.ts:73–110,164–189; for desktop + phone Runs, stores/runHistoryLoadActions.ts:97–190, tests/e2e/mobile-shell-probe.mjs:2–32,902ff (MSP-01 desktop and production /mobile views, test-owned stacks, scripted, no provider). Each operation gets a client for that app; endpoint is not fixed at app birth. plugins/30.apollo.client.ts:67–96,113–118, stores/windowNodeContextStore.ts:49–87, utils/remoteAccess/{mobileSessionBootstrap,authorizedTransport}.ts: latest endpoint and current auth headers per operation. services/nodeCollaboration/directNodeApolloClient.ts:12ff is intentionally different (other node, no bound headers or global error path); docs/settings.md:432.
- **UC-004 Read.** GraphQL/network/refusal flows in plugin:31–65, utils/nodeCredentialRefusal.ts, docs/settings.md Needs connecting, plugins/__tests__/apollo.client.spec.ts:28ff (desktop remote invalid vs required, embedded and browser/phone controls). Pre-existing setup test checks an object against the writer's imported key, not the real reader. vitest.config.mts setupFiles → tests/setup/websocket.ts:24 replaces the entire reader; rg -l on mocks found 159 files using the simple vi.mock/doMock spelling. Store doubles cannot establish correct wiring.
- **External contracts Read.** Offline dependency inspection only: git archive HEAD package.json pnpm-lock.yaml pnpm-workspace.yaml autobyteus-*/package.json applications/*/package.json into a disposable directory; pnpm 10.28.2 install --offline --frozen-lockfile --ignore-scripts there (unbuilt devkit bin warnings unrelated; not validation). Nuxt 3.21.11 dist/app/entry.js:41,60–67 applies plugins before mounting; dist/app/nuxt.js:137–194,220–250 resolves component/context app or throws, not a process client. @apollo/client 3.14.0 link/http/{createHttpLink,selectURI}.js selects the URI when handling the operation, accepting a callback unless overridden. No protocol, credential, cache policy, persisted state, migration, data loss or UI change indicated.

## Measured baseline and reproduction
Node 22.23.5, TypeScript 5.9.3, Vue compiler-sfc 3.5.44; repository's checker over ef4ec629c4 Git blobs with PARSER_DIR pointing at the disposable install. From root after normal install, repeat below (REF=ef4ec629c4 for baseline, HEAD for the new version). Read-only diagnostic, not accepted gate evidence; no product code loaded, no temporary product edits.
```sh
REF=ef4ec629c4 node --input-type=module <<'JS'
import { analyzeRevision } from './scripts/module-cycles/check.mjs'
import { openRepository, resolveCommit } from './scripts/module-cycles/git-snapshot.mjs'
import { loadParsers, createImportReader } from './scripts/module-cycles/imports.mjs'
import { fileViewId, valueFileViewId } from './scripts/module-cycles/dependency-graph.mjs'
const repo = openRepository('.'), parsers = loadParsers(process.env.PARSER_DIR || repo.root)
const rev = resolveCommit(repo,process.env.REF||'HEAD'), web = 'autobyteus-web'
const {inputs, projection:g} = analyzeRevision(repo,rev,'probe',createImportReader(parsers))
console.log(rev,parsers.identity,inputs,g.counts.get(web))
const reader=web+'/utils/apolloClient.ts',plugin=web+'/plugins/30.apollo.client.ts'
for(const p of g.pairs.values()) if(p.root===web&&p.left==='plugins'&&p.right==='utils')
  console.log(p.depth,p.forward.kinds,p.backward.kinds,p.backward.occurrences)
console.log('readers',new Set(g.occurrences.filter(o=>o.target===reader).map(o=>o.file)).size)
for(const v of [fileViewId(web),valueFileViewId(web)]){
  const view=g.views.get(v)
  for(const start of [reader,plugin]){
    const reached=new Set([start])
    for(const node of reached) for(const {from,to} of view.edges.values()) if(from===node) reached.add(to)
    console.log(v,start,'cycle size',view.components.find(c=>c.includes(start))?.length||0,'other files reachable',reached.size-1,'plugin',reached.has(plugin),'reader',reached.has(reader))
  }
}
JS
```
4,687 inputs. Web 1,587 files; reciprocal pair counts 12/73/82. plugins → utils: 5/1/1 value occurrences across aggregation depths 1/2/3. Reverse: only utils/apolloClient.ts:3 at each depth. 84 distinct production files directly import that reader. Neither reader nor plugin in a multi-file strongly connected component. Reader transitively reaches 134 other web files, 131 excluding type-only edges (plugin reaches 133/130, never the reader). A structural measure, NOT a bundle-size, load-time or runtime claim. One cause, not three defects. Prior FU-001 cut model to verify again after edits.

## Scope implications
Preserve typed current-app use, no process binding, no client/cache recreation by readers. Only local ownership placement should change. No external contract or deployment change. Risk: a mismatched key could affect all 84 importers yet pass tests with mocked getters; require a real registration/read round trip and working renderer journeys. No Product Design request. Supplements: none; earlier archive is historical evidence only.
