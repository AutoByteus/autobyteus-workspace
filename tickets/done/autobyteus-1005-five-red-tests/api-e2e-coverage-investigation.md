# API/E2E Coverage Investigation — autobyteus-1005

## Independent Group Pick

Recorded before reading the implementation plan. Compared a76b79f826...096d01cdf5 with TEST-CATALOG.md after SR-001 and SR-003. The only cross-cutting change is #7: the live harness. No change to tool exposure, server owners, run outcomes, storage, schema or production streams.

| Group | Reason | Cross-cutting |
| --- | --- | --- |
| team-org-definitions | D1 page inspection and order | — |
| settings | D2 settings catalog alignment | — |
| web-shell | D2 locale resolution | — |
| ts-llm | D3 discovery fixture | — |
| antigravity-runtime | D4 real agent file turns | — |
| context-files | preserved attachment E2E and D4 input | — |
| teams | D4 Team command and member identity | — |
| streaming | D4 stream selection | — |
| secrets | D5 capability preflight | #7 |
| compaction | second harness consumer | #7 |
| others | live helper units and required workspace guards | #7, always |

| Union | Pick | Action |
| --- | --- | --- |
| All eleven above | Both | Keep selections, include other checks reading the whole tree |
| nodes, model-routing, llm-providers | Implementation only | Include search candidates. node-info, model-router, usage-limit-router-deadline, model-routing-settings, server-settings-service and custom-llm-provider-runtime-sync-service test producers or unrelated logic, not the new display strings or local mock. No upstream change. |

## Investigation meta and authority

First round after implementation-handoff.md and implementation-revision-record.md IR-002. Approved requirements-doc.md SR-001; investigation-notes.md, solution-revision-record.md, design-spec.md SR-003 and handoff-solution-designer.md; follow-ups.md. No behavioral supplements. Reviewed evidence/INV-prototype*.patch (only D5 helper version authoritative for D5), probes/preflight-own-sharing-node.probe.ts.txt, Checks Run and logs. IMP-F01 resolved. Direct Small / Low: independent design and source review records N/A, no prior API/DR. Current investigation for api-e2e-revision-record.md API-REV-001.

## Changed behavior, surfaces and durable coverage inventory

UC and AC share a suffix. No added or missing scenario. Rejected Team-stream receipt is not a supported path.

| UC | Status / REQ / upstream | Boundary and existing test | Decision |
| --- | --- | --- | --- |
|001|Changed 001 D1 INV-01|Nuxt pages/__tests__/team-org-definitions/org-definition-navigation.spec.ts|Still Valid after IR: exact five section list including Tools between Members and Instructions across returns. AgentTeamDetail and page probe do not consume this test helper.|
|002|Changed 002 D2 INV-01|Web tests/integration/settings/server-setting-descriptions-catalog.integration.test.ts, ServerSettingsManager.spec.ts, locale specs|Still Valid: checks full en equality and nonempty distinct zh-CN keys; inspect actual two rows in both languages too. Only web-equivalent renderer text changes.|
|003|Changed 003 D3 INV-02|Core tests/unit/llm/openai-compatible-endpoint-discovery.test.ts|Still Valid after IR: real Response body, exact 503 and negative disclosure assertion. No network needed.|
|004|Changed 004 D4 INV-05/06|Server tests/e2e/runtime/antigravity-runtime/agy-context-files-live.e2e.test.ts|Still Valid after IR: real REST, WS and signed-in CLI; direct turns use single-agent paths, Team sends after both connections ready, member receives. Prototype insufficient.|
|005|Changed 005 D5 INV-04|real-e2e-provider-capabilities.e2e.test.ts through run-live-e2e.mjs; live-e2e-* units|Still Valid: local worker binding and release, run vault vs GraphQL; preflight distinguishes missing from error.|
|006|Passing through 005 D5 INV-10|same plus ticket probe|Still Valid: sharing fixture and private grant, served IDs configured. No live keys per DEC-003.|
|007|Passing through 006 DS-004|Server tests/e2e/runtime/context-files/context-file-storage-runtime.e2e.test.ts|Still Valid: gated built process, attachment bytes, restart and refusal; independent of changed live reader.|

Searched gated and ordinary tests for both setting names, description keys, discovery class/message, expectTeamOrder, LIVE-CF-, harness imports, owner and database guards. No removed public names. Both LiveE2eHarness.open consumers identified; real-e2e-compaction-quality uses the same lifecycle, but paid execution out of scope. Cover with compaction units; preflight only. Other groups excluded: no runtime, model, tools, transport contract, identity/permissions, storage, lifecycle, build, shell/mobile, navigation, app, integration, or deployment behavior changes. No other client consumes these test-local helpers. Persisted state Not Affected per design and IR-002: run DB already migrated, release after vault reset. No legacy fallback, alias or dual reader.

## Project execution discovery

Root /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1005-five-red-tests; codex/autobyteus-1005-five-red-tests. No merge. Node 22 + pnpm workspace. No fresh-start input from TESTING.md in base diff: no new workspace package dependency (existing test-support → server tests path), no lock/config/build changes. No conflicting guidelines.

| Instruction/config | Setup and constraints |
| --- | --- |
|AGENTS.md, TESTING.md (only guideline), TEST-CATALOG.md; autobyteus-{server-ts,web}/AGENTS.md and README.md Tests/Testing|One narrow run at a time (host load above 20), env -i PATH, resolved private HOME, TMPDIR; no ambient app, grant, API keys or DB. No Docker or GUI app needed.|
|package.json, autobyteus-{server-ts,web,ts}/package.json, server/core vitest.config.ts and web vitest.config.mts|Already installed, server built and Nuxt prepared per investigation. Source Vitest; server serialized with Prisma global setup under tests/.tmp; scoped single-file integration static path check has no build dependency. Nuxt --run capped workers.|
|tests/e2e/helpers/{agy-live-model,studio-runtime-test-server,agent-stream-frames}.ts in server and AGY suite header|Real agy available. Copy only documented CLI login into private home (file present); no CLI override. Suite creates free-port node, synthetic images/note and workspace, checks offered model and launch, cleans via afterAll. Retain safe frame facts only; remove scratch HOME.|
|test-support/live-e2e/run-live-e2e.mjs and server tests/helpers/migrated-test-database.ts|Built server before worker; use only preflight. Existing fixtures clean their test nodes.|
|web pages/settings.vue, components/settings/ServerSettingsManager.vue, composables/useLocalization.ts|Browser fixture for Advanced settings only; private headless Chrome via playwright-core, compiled Vue component with actual locale catalogs; stub stores with two predefined rows. Check cells in each language, browser errors and cleanup. Not a shell or full-stack journey; no phone raw settings page under test.|

## Planned Cases

| ID | UC/AC | Reality | Boundary | Kind | Steps | Reason |
| --- | --- | --- | --- | --- | --- | --- |
|API-01|003|No user sequence|Core|Reused|IMP-01|D5 does not touch core|
|API-02|001–002|No user sequence|Web|Reused|IMP-02/04/09–12|D5 outside web; includes others|
|API-03|004–006|No user sequence|Guard and units|Reused|IMP-03 readiness; INV-12 units with IMP-16|No change to readiness or tested D5|
|API-04|005|No user sequence|Run DB|Reused|INV-11 with IMP-16|Exact D5 patch|
|API-05|006|UC-006, as written|Sharing|Reused|INV-12 with IMP-16|Exact D5 patch; one-off fixture sufficient alongside durable preflight|
|API-06|007|No user sequence|Built server|Reused|INV-03|Changed files not in its path|
|API-07|all|No user sequence|Type and guard gates|Reused|INV-13, IMP-16–21/24–26|Only ticket docs since 8e95a57274|
|API-08|all|No user sequence|others scripts|Existing Test|node --test scripts/module-cycles/*.test.mjs scripts/test-catalog/*.test.mjs|Remaining tooling|
|API-09|all|No user sequence|others server|Existing Test|Vitest architecture, helpers except readiness, setup, prompt removal|Remaining tree checks|
|API-10|all|No user sequence|others history|Existing Test|pnpm test:native-input-history --maxWorkers=1|Catalog always|
|API-11|all|No user sequence|others history|Existing Test|pnpm test:conversation-order --maxWorkers=1|Catalog always|
|API-12|004|No user sequence|Live CLI|Existing Test|RUN_AGY_CONTEXT_FILES_E2E=1 server vitest full file verbose|Check all three real turns|
|API-13|all|No user sequence|Gates|Existing Test|pnpm check:test-catalog and check:module-cycles --ticket|API gate|
|API-14|002|UC-002, as written|Chrome|Temporary Probe|Read two settings in en and zh-CN in browser fixture|Catalog regression test already durable; verify display not fallback|

Reality checks: existing suites/gates or one UC as written; no combined sequences. Progress log required. All durable additions, updates, moves, removals at API stage: none. Proceed: yes; no ambiguity or reroute. Excluded: native-video-node.mjs is a long-lived pairing fixture, not a standalone check; no phone/media change. No live provider capability or compaction runs, real test vault or offline-node behavior (FU-001/002); unrelated mock typing dropped by SR-003. No user-only checks. No change to release or product build.

## Group Evaluation

After the run, evaluated the complete file lists from pnpm test-catalog:files; no membership changes needed.

| Group | Files | Answer | Reason | Implementation comparison |
| --- | --- | --- | --- | --- |
|team-org-definitions|44|Still one feature|Inspection/navigation follows linked definitions; even run checks here prove definition admission and tools from a definition.|Agree|
|ts-llm|115|Still one feature|Model discovery, metadata, input/output adapters, refusal handling and provider requests implement the core LLM client interface. D3 tests its failure contract.|Agree|
|antigravity-runtime|63|Still one feature|The real and scripted checks, including files and Teams, test the AGY backend from launch to CLI actions and streamed outcomes; the live check specifically needs AGY.|Agree|
|others|59|Cross-cutting|D5 support only. No edited test in this group; eight scripts, six web specs, two core, 38 server and four history checks covered. One additional file is a phone fixture, not a standalone assertion.|Agree on scope|

API-14 fixture startup needed a production environment constant for Vue in library mode; same component, expectations and case after correction. Final browser fixture retained as probes/settings-browser.mjs.txt for reproduction, not a catalog test.
