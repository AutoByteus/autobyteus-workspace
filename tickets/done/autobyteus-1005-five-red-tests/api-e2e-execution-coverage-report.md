# API/E2E Execution Coverage Report — autobyteus-1005

## Round and classification

Round 1, IR-002, no base merge or prior result. Plan: api-e2e-coverage-investigation.md. Log: api-e2e-test-progress.md. History: api-e2e-revision-record.md API-REV-001. Small / Low, Direct Low-Risk → Delivery on pass. Test review: Not Required — direct low-risk route.

Evidence: /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1005-five-red-tests/tickets/in-progress/autobyteus-1005-five-red-tests/evidence

## Environments

Darwin arm64. Root commands from ticket worktree. E1: 096d01cdf5 Node 22.23.1 pnpm 10.28.2, env -i PATH HOME (private) TMPDIR. R: upstream headers in implementation-handoff.md Checks Run and investigation-notes.md Runtime Findings with raw INV outputs; see API-03-reuse.log for the consolidated headers, excerpts and 16-row checks; 31d9ebd977 for D1–4, 31d9ebd977 + D5 helper patch for INV-11–13, 8e95a57274 for IR-002, a76b79f826 for INV-03. Compared tree deltas; no base refresh, exact D5 patch verified by cmp. No claim that reused results ran again.

## Cases

| ID | UC/AC | Boundary | Command or steps | Env | Result | Evidence | Look for | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
|API-01|003|Core|Reuse IMP-01|R|Pass|IMP-01-core.log|6 discovery + 4 setup|D5 not imported. Exact anchored error and negative body check.|
|API-02|001/002|Nuxt|Reuse IMP-02,04,09–12|R|Pass|IMP-02-web.log, IMP-04-locale.log, IMP-09-render.log, IMP-10/11/12|33 incl. navigation 3, catalog 2, manager 10; locale 7; four DOM texts; guards exit 0|Only D5 outside web since. Removed temporary preview, not browser proof.|
|API-03|004–006|Readiness & isolation|Reuse IMP-03 readiness; INV-12 via IMP-16|R|Pass|IMP-03-harness.log; INV-12-sharing-node-and-units-helper.log|4 readiness; 17+10+2+3 units|No readiness change. Current D5 units only; same run as API-05.|
|API-04|005|Preflight|Reuse INV-11 via IMP-16, node test-support/live-e2e/run-live-e2e.mjs --preflight|R|Pass|INV-11-preflight-helper.log|16 passed; serper.search READY, missing search.serper.api-key|Run DB, no selector. No inference; separate compaction file has zero selected tests.|
|API-05|006|HTTPS sharing|Reuse INV-12 via IMP-16, zz-1005-probe and units per investigation-notes.md|R|Pass|INV-12-sharing-node-and-units-helper.log|16 passed; serper.search and openai.llm configured; outer 33 passed|Real fixture, invented entries. Both preflights report LOCAL_MODEL_UNAVAILABLE as a status.|
|API-06|007|Process|Reuse INV-03 RUN_CONTEXT_FILE_PROCESS_E2E=1 context-file-storage-runtime.e2e.test.ts|R|Pass|INV-03-context-files-base.log|4 passed incl. Team restart, draft binding and symlink refusals|No change since base to fixture, server, setup, shared reader or suite.|
|API-07|all|Gates|Reuse IMP-16–21/24–26 and INV-13|R|Pass|IMP-16-parity.log, INV-13-server-typecheck-helper.log, IMP-17–21, IMP-24–26|30210b4d19; server 0/712; standalone web 0/84; core and other gates exit 0|No code since IR-002. Nested Nuxt IMP-23 OOM: 160 extra inputs (IMP-26, known 1001 FU-004); unchanged gate passed standalone. Ad hoc IMP-14/15 non-gate diagnostics unchanged from base, SR-003 dropped FU-003.|
|API-08|all|Catalog and cycles scripts|node --test --test-concurrency=1 scripts/module-cycles/*.test.mjs scripts/test-catalog/*.test.mjs|E1|Pass|API-08.log|116 passed, 0 failed|Serial, excerpt|
|API-09|all|Server others|pnpm -C autobyteus-server-ts exec vitest run tests/architecture/others tests/unit/e2e-helpers tests/unit/setup tests/unit/test-setup tests/integration/others --exclude tests/unit/e2e-helpers/team-stream-clients-wait-for-connected.test.ts --no-watch --maxWorkers=1|E1|Pass|API-09.log|33 files, 150 passed|Serial, excerpt|
|API-10|all|Native history|pnpm test:native-input-history --maxWorkers=1|E1|Pass|API-10.log|2 passed|Serial, excerpt|
|API-11|all|Conversation order|pnpm test:conversation-order --maxWorkers=1|E1|Pass|API-11.log|3 files, 85 passed|Serial, excerpt|
|API-12|004|Live CLI|RUN_AGY_CONTEXT_FILES_E2E=1 AGY_CONTEXT_FILES_EVIDENCE_DIR=<scratch> pnpm -C autobyteus-server-ts exec vitest run tests/e2e/runtime/antigravity-runtime/agy-context-files-live.e2e.test.ts --no-watch --maxWorkers=1 --reporter=verbose|E1 isolated login|Pass|API-12-agy.log|LIVE-CF-001–003, 3 passed (3)|Default model, no CLI override, no skipped case|
|API-13|all|Ticket gates|pnpm check:test-catalog && pnpm check:module-cycles --ticket|E1|Pass|API-13.log|3771 tests; ticket scope; zero new pairs|Serial, excerpt|
|API-14|002|Chrome|cd autobyteus-web; node --input-type=module < ../tickets/in-progress/autobyteus-1005-five-red-tests/probes/settings-browser.mjs.txt|E1|Pass|API-14-browser.log|4/4 visible, exact and in own row; no browser errors|Two locales, Advanced panel, network-free fixture|

## Validation confidence scorecard

| Category | Repository | Final | Evidence, limits and possible improvement |
| --- | --- | --- | --- |
|Requirements and AC proof|100%|100%|API-01–06,12 cover every named check directly, including both vault sources. No missing in-scope criteria.|
|Changed-boundary execution directness|100%|100%|Actual tests, catalogs, binding and live streams, not prototype-only evidence. No untested delta.|
|Integration realism|95%|95%|API-04–06,12 real server and CLI. Synthetic data, injected 503 and deterministic provider on storage path; live external services not the intended contract.|
|Environment and fixture fidelity|95%|95%|Private homes, real CLI sign-in and invented sharing keys. Real vault contents excluded. Standalone typecheck avoids nested checkout artifact.|
|Failure, edge and lifecycle|95%|95%|API-01/03/04/06 plus base failures: privacy, missing keys, isolation, restart and refusals. Down-node misclassification is a separate follow-up.|
|User surface|90%|95%|API-02 DOM plus API-14 exact visible text in Chrome. Fixture, not packaged app; no shell change.|
|Durable coverage|95%|95%|Base reproduced failures; revised assertions, unchanged catalog contract, both gated paths. Sharing fixture is ticket-only; model output can vary.|

Post-repository: 670/7 = 95.7%. Final: 675/7 = 96.4%. Simple mean, all critical criteria covered, no category below 90%.

## Broader validation decision

Required — Browser. TESTING.md renderer layer; API-14 checks actual Chrome rendering and localization for both Advanced rows rather than relying solely on Nuxt test DOM. Single component build via Vite/Vue and an intercepted local page in a fresh Chrome context, not a second full Nuxt dev server on this loaded host. No product journey, visual fit, phone or Electron behavior changed. No benefit from running an installed app, a full E2E sweep, paid provider capability checks or real vault traffic.

## Acceptance-Criteria Proof

| Criterion | Critical | Cases | Result | Direct observation |
| --- | --- | --- | --- | --- |
|AC-001|Yes|API-02|Proven|3/3 ordered Team inspections pass with Tools.|
|AC-002|Yes|API-02,14|Proven|Unchanged catalog 2/2; four visible cells exactly equal SR-003, not fallback.|
|AC-003|Yes|API-01|Proven|6/6, including exact status-only 503 error, diagnostic excluded.|
|AC-004|Yes|API-12|Proven|3/3 no skips. One completed turn each, successful reads, red/green for standalone, two successful reads and blue plus NOTE-MARKER-6612 on member stream.|
|AC-005|Yes|API-03,04,07|Proven|16/16, serper.search READY and missing without selector, not SECRET_VAULT_UNAVAILABLE.|
|AC-006|Yes|API-03,05,07|Proven|Same 16/16 and served IDs configured per DEC-003.|
|AC-007|Yes|API-06|Proven|4/4 with real server process, including Team delivery and restart.|

## Compatibility, data and durable coverage

No compatibility behavior requested, implemented or protected. No obsolete stream fallback; the Team member stream alone supplies the reply. The harness binds a disposable test DB, no data transition (Not Affected), no upgrade or migration logic. No new or changed durable coverage by API/E2E. Ticket changes, all Updated by implementation:

| Path | Proof |
| --- | --- |
| autobyteus-web/pages/__tests__/team-org-definitions/org-definition-navigation.spec.ts | API-02 |
| autobyteus-ts/tests/unit/llm/openai-compatible-endpoint-discovery.test.ts | API-01 |
| autobyteus-server-ts/tests/e2e/runtime/antigravity-runtime/agy-context-files-live.e2e.test.ts | API-12 |
| test-support/live-e2e/live-e2e-harness.ts (shared support) | API-03–05, API-07 |

No added, moved, removed or disabled tests. Review attachments N/A on direct route. Production change only in web localization/messages/{en,zh-CN}/serverSettingDescriptions.ts.

## Dependencies mocked or emulated

| Cases | Substitution and limit |
| --- | --- |
|01|Injected fetch delivers real 503 Response; no remote request needed to verify the error contract.|
|02,14|Synthetic server settings and adjacent panes; real renderer lookup. Catalog integration reads the actual server definitions. No claim about Electron, layout, transport or phone.|
|03–05|Local built node and worker; no vault selector vs real test-owned sharing fixture with invented keys. Capability status only, not service reachability, model readiness or generation.|
|06|Deterministic inference, real storage, socket and restart.|
|10–11|Repository history fixtures, not live inference.|
|12|Synthetic PNGs and note; real AGY, not a transport double.|


## Temporary methods and cleanup

- API-08–13: serial runs exited. API-12 used agy 1.6.5 with a private login copy, not real HOME. Signed-in turns use quota; the test's local CLI history stayed in temporary HOME. Suite teardown closes sockets, server, runs and owned data. Login copy unlinked; scratch homes, frame files and raw output removed after extracting safe facts. No user AutoByteus data or real vault input. Pre-existing untracked SDK dist outputs left alone.
- API-14: Vite library build initially left a Node process reference in browser JS; first cell could not mount. Browser stack captured, fixed only the fixture compile-time NODE_ENV (production) and reran. No changed assertions. Chrome 159.0.8154.113 closed in finally; intercepted route, no listener. Scratch removed. No remaining setup deviation.
- API-13: ticket mode, origin/personal and base a76b79f826, HEAD 096d01cdf5. No new pairs, warnings or review finding. No integration/merge claim. Post-commit secret gate per TESTING.md required before sending.

## Latest authoritative result

Pass — 96.4%, all seven critical criteria proven. No accepted unverified parts, user-only checks, outstanding failures or evidence decisions. No claim of real provider preflight credentials, paid provider capability execution, full suite, release or delivery. FU-001/002 stand outside scope; CLI responses may vary on future runs. Next: Delivery on direct route.
