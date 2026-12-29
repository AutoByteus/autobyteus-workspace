# Implementation Handoff — autobyteus-1005

**IR-002 · D5 corrected · Ready for direct API/E2E.** Source commit `8e95a57274` on `codex/autobyteus-1005-five-red-tests`; target `origin/personal` at `a76b79f826`. Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1005-five-red-tests`. All ticket links below are local to `tickets/in-progress/autobyteus-1005-five-red-tests/`.

## Upstream Artifact Package

- [Requirements](requirements-doc.md) SR-001 approved; [investigation](investigation-notes.md), [solution history](solution-revision-record.md), [design](design-spec.md) SR-003 Ready; [handoff](handoff-solution-designer.md). No behavior-defining supplements.
- [D4 prototype](evidence/INV-prototype.patch) and [D5 replacement](evidence/INV-prototype-d5-helper.patch). Direct implementation, no architecture review selected; design review report and revision record N/A. Rework triggered by IR-001 IMP-F01 ([evidence](evidence/IMP-05-types.log)), resolved by SR-003.

## Current Implementation Summary

Rework [IR-002](implementation-revision-record.md), SR-001 / SR-002 / SR-003. ARCH-REV, CRR, API-REV and DR: N/A. D1–D4 from 31d9ebd977 unchanged. D5 uses the server test database helper instead of importing Prisma into shared test support. Six mapped implementation files (+39/−31), plus the designer's Case 44 entry; neither SDK output committed.

**IMP-F01 resolved.** The harness validates the configured run location, calls useMigratedTestDatabase, opens the selected vault and retains the returned release operation. On close the vault resets before that operation restores the worker database. The dependency stays in the server package. IMP-16 checks that the committed code exactly matches the tested revision; IMP-17 brings the harness back to 12 baseline diagnostics, with no TS2307. No typecheck suppression or baseline change.

## Routing Classification

- `task_size=Small`, `architectural_risk=Low` per design § Task Size And Architectural Risk. Confirmed: three tests, one test harness and four text entries. No production logic, contract, persistence, security, concurrency or deployment change.
- Route: **Direct API/E2E**. Lightweight self-review: **Yes**. Checked the full source delta against D1–D5, existing stream protocol, activation and release order, assertion strength, dependency direction and scope. No new design impact or requirement gap.

## Reviewed Behavior Implementation Trace / Key Files

| UC / AC | Path and outcome |
| --- | --- |
| 001 | Web pages/__tests__/team-org-definitions/org-definition-navigation.spec.ts:110–114: Tools after Members, same full array comparison on each return. 3/3. |
| 002 | Web localization/messages/{en,zh-CN}/serverSettingDescriptions.ts → ServerSettingsManager.vue:232–235. Both keys in server order, English identical and Chinese from SR-002. Unchanged catalog checks 2/2; rendered text inspected. |
| 003 | Core tests/unit/llm/openai-compatible-endpoint-discovery.test.ts:124–134: return real Response(503) with private diagnostic text. One rejected probe checked for exact status message and absence of the diagnostic. 6/6. |
| 004 | Server tests/e2e/runtime/antigravity-runtime/agy-context-files-live.e2e.test.ts:96–132,232–240: both connections wait for CONNECTED. Send via Team, read only alpha's stream from memberStreamPath. Direct runs still use their own streams. All file, color, marker and turn checks kept. Live rerun pending. |
| 005 | test-support/live-e2e/live-e2e-harness.ts:1227–1254,1368–1374 verifies the run location before binding it through tests/helpers/migrated-test-database.ts:12–25. INV-11 shows 16/16, including serper.search READY and missing. |
| 006 | Same vault selector, no alternate key path. INV-12 shows 16/16 with the test-owned node and served keys configured. DEC-003, not a check of the real node. |
| 007 | context-file-storage-runtime untouched. INV-03 already 4/4 on a76b79f826; not rerun here. |

Scope Guardrail respected: Yes. Existing red evidence confirmed from INV-01/02/04/05, captured on the same baseline code; no repeat of the failing live turns.

## Design Health, Compatibility and Persisted Data

- Bug Fix / Local Implementation Defect / No Refactor Needed for the five behaviors. Matched SR-003. The initial Design Impact was addressed by reusing the existing test owner (DESIGN.md rules 1, 4, 5, 11 and docs/design-cases.md Case 44). run-live-e2e.mjs:32–54 starts the server before its worker, so that database exists and the helper does not copy. withoutAmbientTestDatabaseUrls restores the setup URLs before close uses the release callback; the shared test database is restored, not used as the run's source.
- No compatibility or old path retained. Removed obsolete per-agent filtering from the local turn helper (all three calls now receive single-agent frames), and the unused private runtimeRoot field (only read by a void expression; the actual local root remains in open). No other dead code identified. No new shared shape or size pressure: both production text catalogs <60 lines, largest delta 30, the existing test harness stayed at 1,376 lines. Shared principles reapplied; no deliberate deviation.
- Not Affected per design § Persisted Data / State Transition Decision. No migration, old-shape reader or storage change. Uses only the run database already migrated by the test server.
- Risks: FU-001/002 stand. FU-003 dropped by SR-003, no change to unrelated mocks. The real AGY suite uses CLI quota and may add conversations; no provider credentials or real vault needed for implementation.

## Test Impact Plan

IR-002 before source edits on 0ead7aef62: `git diff --name-only 31d9ebd977..HEAD` is ticket documents/evidence and docs/design-cases.md only. D5 will change only the shared test harness. Re-listed the catalog; `rg -l` over all files for useMigratedTestDatabase, migrated-test-database, releaseDatabase, LiveE2eHarness and live-e2e-harness yields the same two caller tests (secrets, compaction) and three unit files (others); no group changes. Existing helper is not modified; test-keyrings users unaffected. No tests added/moved.

Reuse IMP-01/02/04/09–12, readiness from IMP-03, and AC-007 evidence (no exercised file changes). D5 supersedes IMP-05 and the live units from IMP-03: compare committed code to INV-prototype-d5-helper.patch, reuse INV-11–13 on exact match, rerun focused harness diagnostics. Run remaining web and core production typechecks, catalog, ticket cycles, licensing, hygiene and post-commit secret scan. IMP-14/15 ad hoc mocks out of scope (SR-003). No merge. No provider or live suite run here.

IR-001, recorded before editing on be85b9788c (only ticket materials since a76b79f826). Source: TESTING.md, TEST-CATALOG.md and package AGENTS.md. Listed all groups with `pnpm --silent test-catalog:files <group IDs from TEST-CATALOG.md>`, including gated files. Counts and tests below refer to that list.

| Group | Reason | Cross-cutting kind |
| --- | --- | --- |
| team-org-definitions | D1 page navigation expectation | — |
| settings, web-shell | D2 Server Settings table and localization catalogs | Texts |
| ts-llm | D3 library discovery test | — |
| antigravity-runtime, context-files, teams, streaming | D4 AGY Team member reading attachments, including the already repaired gated case | No change to protocol, run status, tools or storage |
| secrets, compaction | D5 both users of the live harness | Shared test infrastructure (#7) |
| others | D5 harness units; architecture, helpers and global guards on every ticket | Always; #7 |
| nodes, model-routing, llm-providers | Search hits for the two settings and discovery caller | Checking impact, not changing their behavior |

Unaffected groups (no product logic changes):

- Other runtimes, accounts, installs, switching, run lifecycle, conversation UI, composer, history, agent tools, memory, projects, files, applications and collaboration: no production change to how runs or their clients work. Only a file-local test reader changes.
- Other network/access, integrations, migrations, server lifecycle, extensions, release/build, mobile, desktop, other library and SDK groups: no server composition, package, client, contract, persisted data or deploy change. Only the test worker opens its own database. No other harness callers. No new workspace-package import: the server test helper is imported by path. The external package remains a server dependency.

Search: `rg -l` across the full list of test paths, plus `rg` in helpers, product and test-support. No public owner or name removed or renamed.

| Name or owner | Terms | Tests found |
| --- | --- | --- |
| Team headings | expectTeamOrder, Members … Instructions … Handoffs | org-definition-navigation.spec, AgentTeamDetail.spec, agent-team-detail-probe |
| Table and catalogs | serverSettingDescription, settings.server.description., server-setting-description-, OWNER_RUN_NETWORK_VISIBLE, AUTOBYTEUS_MODEL_ROUTING_TIME_LIMIT_MINUTES | server-setting-descriptions-catalog, ServerSettingsManager, server-settings-service, node-info, model-routing-settings, model-router, usage-limit-router-deadline |
| Discovery | OpenAICompatibleEndpointDiscovery, Model discovery failed with status | openai-compatible-endpoint-discovery, custom-llm-provider-runtime-sync-service |
| Local connect and turn (agentRunId filter) | LIVE-CF-, agy-context-files-live, AGY_CONTEXT_FILES_EVIDENCE_DIR, turn(…frames, const turn = async (frames: Wire[], connect("agent-team" | Only agy-context-files-live owns/calls these helpers; separate helpers in agy-context-files-transport, agy-skill-definition-changes-transport, agy-skill-update-notice-roots, delegated-copy-member-contact-host, delegated-copy-model-change, task-copy-idle-lifetime, delegated-team-lazy-member-activation |
| LiveE2eHarness | LiveE2eHarness, live-e2e-harness, test:e2e:real:preflight, withoutAmbientTestDatabaseUrls, databaseTargetsMatch | real-e2e-provider-capabilities, real-e2e-compaction-quality and three live-e2e-* unit files below |

| Test or case | Group | Decision | AC | Reason |
| --- | --- | --- | --- | --- |
| org-definition-navigation.spec.ts | team-org-definitions | Needs Update | 001 | Three failures (INV-01); preserve exact ordered comparison, like AgentTeamDetail and agent-team-detail-probe |
| server-setting-descriptions-catalog.integration.test.ts; ServerSettingsManager.spec.ts; localization and glossary checks | settings, web-shell | Still Valid | 002 | INV-01: missing text, not a bad check. Compare server text, catalog keys and table lookup including fallback. Inspect the two languages. |
| openai-compatible-endpoint-discovery.test.ts | ts-llm | Needs Update | 003 | INV-02: supply real 503 body, assert it stays private and status exact |
| agy-context-files-live.e2e.test.ts, LIVE-CF-001–003 | antigravity-runtime | Needs Update | 004 | INV-05: listen to the intended agent; test both direct and Team sends with unchanged assertions |
| context-file-storage-runtime.e2e.test.ts | context-files | Still Valid | 007 | INV-03 already 4/4; no path shared with changed reader |
| live-e2e-{harness,compaction-boundary,compaction-observation}.test.ts, team-stream-clients-wait-for-connected.test.ts | others | Still Valid | 004–006 | Imported worker, target isolation, existing helpers and stream readiness |
| real-e2e-provider-capabilities preflight, ticket probe with invented keys | secrets | Still Valid | 005–006 | INV-04 fails on the run vault; verify both sources, missing and configured respectively. No provider requests. |
| real-e2e-compaction-quality and live provider execution | compaction, secrets | Still Valid | 005–006 | Same open/close; real provider execution excluded. Preflight exercises the shared binding. |
| All other others files | others | Still Valid | Cross-cutting | Required group; run scoped units, gates and guards, remaining executable coverage with API/E2E |
| All other picked tests and search hits above | All listed | Still Valid | 001–007 | Independent clients, producers, mocks, or unrelated features of a group. No changes to their inputs, production logic, shared stream/transport code or test setup. |

Selected implementation checks: focused web and discovery reproductions, server harness and readiness units, locale checks, typechecks (core has no script: tsc --noEmit), guards, licensing, hygiene, catalog, ticket cycles, secret scan. API/E2E owns the gated real AGY run and both preflights. Confirmed failures by reading the supplied base test logs against unchanged code; do not repeat the live red runs.

### Group Evaluation

| Group | Test files before → after | Answer | Reason |
| --- | --- | --- | --- |
| team-org-definitions | 44 → 44 | Still one feature | Definition authoring, admission and inspection including linked pages; D1 is navigation between those definitions |
| ts-llm | 115 → 115 | Still one feature | Library LLM provider clients and their request, discovery and response adapters; the error belongs to discovery |
| antigravity-runtime | 63 → 63 | Still one feature | AGY backend integration from CLI to observed turns, including Team and image handling |
| others | 59 → 59 | Cross-cutting by design | Only shared live test support changes, not group membership or a test in this group |

## Checks Run

macOS arm64, Node 22.23.1 / pnpm 10.28.2, env -i with PATH, private HOME and TMPDIR. Commands and selections are in each evidence header. Server build and Nuxt preparation already present. No base merge.

| ID | Command / exercises | Commit | Criteria | Result | Evidence under evidence/ and what to look for |
| --- | --- | --- | --- | --- | --- |
| IMP-01 | pnpm -C autobyteus-ts exec vitest run (discovery + others) | 31d9ebd977 | 003 | Pass | IMP-01-core.log, 6 discovery + 4 setup |
| IMP-02 | web test:nuxt (navigation, catalog, settings manager, others) | 31d9ebd977 | 001/002 | Pass | IMP-02-web.log, 33/33; navigation 3, catalog 2, manager 10. Apollo fixture warnings, encoded row fragments omitted. |
| IMP-03 | server vitest run (three harness units and Team stream clients wait) | 31d9ebd977 | 004–006 | Pass | IMP-03-harness.log, 17+10+2 harness and 4 readiness checks. Reuse 4 readiness checks. For harness units see INV-12 below. |
| IMP-04 | web test:nuxt (runtime and zh-CN glossary and action labels) | 31d9ebd977 | 002 | Pass | IMP-04-locale.log, 7/7 |
| IMP-05 | TypeScript API under server tsconfig.tests.json options, harness as sole root vs be85b9788c | 31d9ebd977 | 005/006 | Fail at IR-001, resolved IMP-17 | [IMP-05-types.log](evidence/IMP-05-types.log), TS2307 at 76:50, 12 → 13; stdin in file. Not the full gate. |
| IMP-06 | pnpm check:test-catalog | 31d9ebd977 | All | Pass | IMP-06-catalog.log, 3771 files, 80 groups |
| IMP-07 | python3 scripts/check_licensing.py | 31d9ebd977 | All | Pass | IMP-07-licensing.log, 10179 files |
| IMP-08 | python3 scripts/check_repository_artifact_hygiene.py | 31d9ebd977 | All | Pass | IMP-08-hygiene.log, 134692 files |
| IMP-09 | web test:nuxt temporary table preview, removed | 31d9ebd977 | 002 | Pass | IMP-09-render.log, four localized DOM readings |
| IMP-10/11/12 | web guard:web-boundary, guard:localization-boundary, audit:localization-literals | 31d9ebd977 | 001/002 | Pass | IMP-10-web-guard.log, IMP-11-locale-guard.log, IMP-12-audit.log: both Passed; zero unresolved (Node module-type warning only) |
| IMP-13 | pnpm check:module-cycles --ticket, target origin/personal = base a76b79f826 | 31d9ebd977 | All | Pass | IMP-13-cycles.log, 0 new pairs, no warnings |
| IMP-14/15 | pnpm -C autobyteus-ts exec tsc --noEmit -p <focused config extends tsconfig.json>, discovery file | 31d9ebd977 / a76b79f826 archived source | 003 | **Fail, unchanged** | IMP-14-discovery-types.log and IMP-15-discovery-base.log, both TS2322 success and timeout mocks, no 503 case typing error. Ad hoc check, not a gate; FU-003 dropped in SR-003. |

### IR-002 — current D5 and remaining checks

Same environment for IMP-16–23. No base merge. **Reuse:** the patch check in IMP-16 establishes that only ticket documentation and Case 44 differ from the code used for INV-11/12/13; those are the designer's results on 31d9ebd977 plus that patch, not new implementation runs. The harness unit results supersede the corresponding portion of IMP-03. No build inputs changed.

| ID | Command / exercises | Commit | Criteria | Result | Evidence under evidence/ and what to look for |
| --- | --- | --- | --- | --- | --- |
| IMP-16 | git diff vs 31d9ebd977, cmp to D5 replacement | 8e95a57274 | 005/006 | Pass | IMP-16-parity.log, Exact patch match, 30210b4d19 |
| IMP-17 | IMP-05 TypeScript diagnostics probe again, server tests options | 8e95a57274 | 005/006 | Pass | IMP-17-binding-types.log, HEAD harness diagnostics: 12, no TS2307. Control resolution of the now-removed bare import from test-support still fails as expected. |
| INV-11/12 | Reused preflight and ticket probe; server secret-management/others units | 31d9ebd977 + D5 patch | 005/006 | Pass (investigation) | INV-11-preflight-helper.log and INV-12-sharing-node-and-units-helper.log: 16 preflight rows per vault source, serper missing vs configured. 33 outer cases in INV-12, including 17/10/2 harness units. LM Studio reports LOCAL_MODEL_UNAVAILABLE in both (valid status); no provider execution. |
| INV-13 | Reused server type gate, production and tests | 31d9ebd977 + D5 patch | 004–006 | Pass | INV-13-server-typecheck-helper.log, production 0, tests 712 at baseline |
| IMP-18 | pnpm -C autobyteus-ts exec tsc --noEmit -p tsconfig.build.json | 8e95a57274 | 003 | Pass | IMP-18-core-types.log, Exit: 0. Core has no typecheck script. |
| IMP-19 | pnpm check:test-catalog | 8e95a57274 | All | Pass | IMP-19-catalog.log, 3771 files, 80 groups |
| IMP-20/21 | python3 scripts/check_licensing.py and python3 scripts/check_repository_artifact_hygiene.py | 8e95a57274 | All | Pass | IMP-20-licensing.log, IMP-21-hygiene.log, 10179 / 134713 files |
| IMP-22 | pnpm check:module-cycles --ticket, target origin/personal = base a76b79f826 | 8e95a57274 | All | Pass | IMP-22-cycles.log, 0 new pairs, no warnings |
| IMP-23 | Web node ./scripts/typecheck.mjs (prepared nested worktree) | 8e95a57274 | 001/002 | Fail, environment | IMP-23-web-types.log, Nuxt SIGABRT at heap limit. Missing counts are not a baseline change. |
| IMP-24/25 | Detached worktree outside ancestor workspace; frozen offline install, pnpm -C autobyteus-web typecheck | 8e95a57274 | 001/002 | Pass | IMP-24-standalone-install.log, IMP-25-web-standalone.log: production 0, tests 84 in 34 files at baseline, PASS. Ordinary missing devkit-bin warnings before its build, not a dependency of this gate. |
| IMP-26 | vue-tsc --listFilesOnly in both checkouts; compare generated tsconfig exclusions | 8e95a57274 | 001/002 | Pass | IMP-26-compiler-inputs.log: 5388 vs 5228, including both catalogs and navigation spec in each |

The Nuxt project in the ticket worktree excludes the outer node_modules. It reads 160 extra files, including 82 Nuxt app JS files. The unchanged gate passed with the same commit, compiler and heap in a standalone checkout excluding this repository's node_modules. Same issue as already reported in autobyteus-1001 FU-004 and autobyteus-827 FU-003, not a new product or test failure. No baseline, heap, tsconfig or application changes. For a merge rerun use the standalone setup from IMP-24/25. Temporary checkout removed.

Not run here: API/E2E suites including AGY and probes, broad others coverage, full release or real provider calls. No contract, release, packaging or GraphQL build-input change. Verification was serial, with package preparation limited to one worker. Host load >20 on 10 cores: used narrow units, cheap gates and component preview rather than a full browser stack or desktop instance.

## Frontend Rendered-Result Check

D2 text only, no UX supplement. Inspected ServerSettingsManager's Advanced table, predefined translation lookup, custom and fallback behavior and nearby catalog entries. In the Nuxt component preview (IMP-09), set en and zh-CN and clicked Server Status then All Settings; each row displayed the approved description next to its setting, never the fallback. No text corrections needed. DOM only, not a viewport, wrapping or desktop visual check. No change to layout or interactions.

## Downstream Coverage Still Required

API/E2E to cover AC-004 (all three real AGY cases; the earlier prototype ran only 003 before the turn cleanup). For AC-005/006 judge INV-11/12 with IMP-16, in particular no-selector serper.search missing vs configured on the test-owned sharing node per DEC-003. For AC-007 review unchanged INV-03. Reuse unchanged scoped checks and cover remaining others as applicable. No live provider capability or compaction runs, real vault, release or SDK outputs. Preserve the two unrelated discovery mocks per SR-003.
