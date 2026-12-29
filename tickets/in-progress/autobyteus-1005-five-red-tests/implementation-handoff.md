# Implementation Handoff — autobyteus-1005

**IR-001 · Design Impact · D5 blocked, not ready for API/E2E.** Source commit `31d9ebd977` on `codex/autobyteus-1005-five-red-tests`; target `origin/personal` at `a76b79f826`. Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1005-five-red-tests`. All ticket links below are local to `tickets/in-progress/autobyteus-1005-five-red-tests/`.

## Upstream Artifact Package

- [Requirements](requirements-doc.md) SR-001 approved; [investigation](investigation-notes.md), [solution history](solution-revision-record.md), [design](design-spec.md) SR-002 Ready; [handoff](handoff-solution-designer.md). No behavior-defining supplements.
- [Prototype](evidence/INV-prototype.patch) used for D4/D5. Direct implementation, no architecture review selected; design review report and revision record N/A. No rework trigger.

## Current Implementation Summary

Initial baseline [IR-001](implementation-revision-record.md). Solution SR-001/SR-002. ARCH-REV, CRR, API-REV, DR and prior finding IDs: N/A. Changes limited to six mapped files (+36/−29); no SDK output committed.

**IMP-F01 (D5, UC-005/006).** The prototype adds a bare import of `repository_prisma` in `test-support/live-e2e/live-e2e-harness.ts:76`. Server Vitest resolves it (IMP-03; INV-07/09). TypeScript 5.9.3 under the server test options does not: **TS2307; 13 diagnostics instead of 12**, reproduced by IMP-05. The dependency is installed under `autobyteus-server-ts` (package.json:62), not at the shared harness or repository root. The same resolution probe succeeds from `src/server-runtime.ts` in the server. Server test baseline line 2 allows 12; the gate rejects growth. This is a new issue, not one of the baseline 12.

Please revise D5's dependency placement and file scope to allow a typed binding from the package owning Prisma. The existing server helper `tests/helpers/migrated-test-database.ts` copies/restores another database, not the dedicated run lifecycle; both direct harness callers are server tests. No cast, diagnostic suppression, baseline change, node_modules path, loader trick, alternate vault source or ambient database URL used. The required behavior does not change.

## Routing Classification

- `task_size=Small`, `architectural_risk=Low` per design § Task Size And Architectural Risk. Scope confirmed: tests, test support and four strings; no product logic or contract change. The material issue is compile-time dependency placement, not a production or data transition. Reconfirm after revision.
- Route: Solution Designer, **Design Impact** IMP-F01. Direct-route self-review performed, **not passed**. Do not send this revision for acceptance.

## Reviewed Behavior Implementation Trace / Key Files

| UC / AC | Path and outcome |
| --- | --- |
| 001 | Web pages/__tests__/team-org-definitions/org-definition-navigation.spec.ts:110–114: Tools after Members, same full array comparison on each return. 3/3. |
| 002 | Web localization/messages/{en,zh-CN}/serverSettingDescriptions.ts → ServerSettingsManager.vue:232–235. Both keys in server order, English identical and Chinese from SR-002. Unchanged catalog checks 2/2; rendered text inspected. |
| 003 | Core tests/unit/llm/openai-compatible-endpoint-discovery.test.ts:124–134: return real Response(503) with private diagnostic text. One rejected probe checked for exact status message and absence of the diagnostic. 6/6. |
| 004 | Server tests/e2e/runtime/antigravity-runtime/agy-context-files-live.e2e.test.ts:96–132,232–240: both connections wait for CONNECTED. Send via Team, read only alpha's stream from memberStreamPath. Direct runs still use their own streams. All file, color, marker and turn checks kept. Live rerun pending. |
| 005 | test-support/live-e2e/live-e2e-harness.ts:1227–1254,1368–1374 checks database location once, binds it before the vault, shuts it down after vault reset. Type resolution blocked (IMP-F01). |
| 006 | Same existing vault selector, no alternate key path; sharing-node probe pending on repaired code. |
| 007 | context-file-storage-runtime untouched. INV-03 already 4/4 on a76b79f826; not rerun here. |

Scope Guardrail respected: Yes. Existing red evidence confirmed from INV-01/02/04/05, captured on the same baseline code; no repeat of the failing live turns.

## Design Health, Compatibility and Persisted Data

- Bug Fix / Local Implementation Defect / No Refactor Needed for the five behaviors. Execution matched the diagnosis, but **not** the assumption that D5's direct import works at this path. Escalated as Design Impact. Project DESIGN.md rules 1, 4, 5, 11 and server startup order apply.
- No compatibility or old path retained. Removed obsolete per-agent filtering from the local turn helper (all three calls now receive single-agent frames), and the unused private runtimeRoot field (only read by a void expression; the actual local root remains in open). No other dead code identified. No new shared shape or size pressure: both production text catalogs <60 lines, largest delta 30, the existing large test harness shrank a line. Shared principles reapplied; no deliberate deviation.
- Not Affected per design § Persisted Data / State Transition Decision. No migration, old-shape reader or storage change. Uses only the run database already migrated by the test server.
- Risks: IMP-F01; FU-001/002 stand. FU-003 is the unrelated baseline type issue in two other test mocks, reproduced on a76b79f826. The real AGY suite uses CLI quota and may add conversations; no provider credentials or real vault needed for implementation.

## Test Impact Plan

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
- Other network/access, integrations, migrations, server lifecycle, extensions, release/build, mobile, desktop, other library and SDK groups: no server composition, package, client, contract, persisted data or deploy change. Only the test worker opens its own database. No other harness callers. No new workspace-package import: repository_prisma is an existing external server dependency.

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
| IMP-03 | server vitest run (three harness units and Team stream clients wait) | 31d9ebd977 | 004–006 | Pass | IMP-03-harness.log, 17+10+2 harness and 4 readiness checks. Does not exercise actual live open. |
| IMP-04 | web test:nuxt (runtime and zh-CN glossary and action labels) | 31d9ebd977 | 002 | Pass | IMP-04-locale.log, 7/7 |
| IMP-05 | TypeScript API under server tsconfig.tests.json options, harness as sole root vs be85b9788c | 31d9ebd977 | 005/006 | **Fail** | [IMP-05-types.log](evidence/IMP-05-types.log), TS2307 at 76:50, 12 → 13; stdin in file. Not the full gate. |
| IMP-06 | pnpm check:test-catalog | 31d9ebd977 | All | Pass | IMP-06-catalog.log, 3771 files, 80 groups |
| IMP-07 | python3 scripts/check_licensing.py | 31d9ebd977 | All | Pass | IMP-07-licensing.log, 10179 files |
| IMP-08 | python3 scripts/check_repository_artifact_hygiene.py | 31d9ebd977 | All | Pass | IMP-08-hygiene.log, 134692 files |
| IMP-09 | web test:nuxt temporary table preview, removed | 31d9ebd977 | 002 | Pass | IMP-09-render.log, four localized DOM readings |
| IMP-10/11/12 | web guard:web-boundary, guard:localization-boundary, audit:localization-literals | 31d9ebd977 | 001/002 | Pass | IMP-10-web-guard.log, IMP-11-locale-guard.log, IMP-12-audit.log: both Passed; zero unresolved (Node module-type warning only) |
| IMP-13 | pnpm check:module-cycles --ticket, target origin/personal = base a76b79f826 | 31d9ebd977 | All | Pass | IMP-13-cycles.log, 0 new pairs, no warnings |
| IMP-14/15 | pnpm -C autobyteus-ts exec tsc --noEmit -p <focused config extends tsconfig.json>, discovery file | 31d9ebd977 / a76b79f826 archived source | 003 | **Fail, unchanged** | IMP-14-discovery-types.log and IMP-15-discovery-base.log, both TS2322 success and timeout mocks, no 503 error. FU-003. |

Not run: full web and server typechecks (include builds), full core compile and browser probe. Host load 28–55 on 10 cores, above TESTING.md's threshold of 20; ran narrow checks instead and stopped at the D5 design blocker. Core has no package typecheck script. Run remaining gates after design recovery. No release, SDK, contract or GraphQL build-input change. Remaining others, live and E2E checks are not signed off here.

## Frontend Rendered-Result Check

D2 text only, no UX supplement. Inspected ServerSettingsManager's Advanced table, predefined translation lookup, custom and fallback behavior and nearby catalog entries. In the Nuxt component preview (IMP-09), set en and zh-CN and clicked Server Status then All Settings; each row displayed the approved description next to its setting, never the fallback. No text corrections needed. DOM only, not a viewport, wrapping or desktop visual check. No change to layout or interactions.

## Downstream Coverage Still Required

After design recovery: recheck the corrected binding, typechecks and gates. API/E2E to cover AC-004 (all three real AGY cases), AC-005 (isolated no-selector preflight including serper.search), and AC-006 (test-owned sharing node, invented keys only per DEC-003, see probes/); assess reuse of AC-007. No live provider capability or compaction runs, no release. Reuse unchanged scoped checks above.
