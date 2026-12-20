# Implementation handoff · autobyteus-146 · project-index-load-suite-setup

## Test Impact Plan

At `31574e7414` (base `02ef7b30b0` outside this ticket), before test edits. S = `autobyteus-server-ts`. [IMP-00](evidence/IMP-00-impact.log) records the catalog pick and caller searches across layers, including gated suites.

- **Update** the single `projects` integration suite `tests/integration/projects/project-task-index-status-load.integration.test.ts`. UC-001 / AC-001: run its flag-only gate alone with 4 Projects × 50 Tasks on base and implementation. UC-001 / AC-002: restore the throwing getter in scratch, check for no secondary teardown error, verify the restored test hash. UC-002 / AC-003: one worker alone at 20 × 1,000 with JSON timings, host load, three list/read pairs, reported allowance and floor, states and refreshes. UC-003 / AC-004: diff the unchanged desktop, states and refresh assertions; desktop timing belongs to the Mac team (FU-001).
- **Keep** all other Projects tests and the five existing E2E clients of the release helper. No shared fixture, getter, container detection, API, model, UI, persisted format or product behavior changes. No other test names this gate, timing output or stale reset call. No other group has a changed dependency; no new tests, removals, catalog move, live gate or production caller. Keep the existing skip when the flag is absent.
- **Keep** the `others` architecture checks and project gates; AC-005 includes the server baseline and exact changed-path check. Wider executable validation belongs to API/E2E. No release, rule or packaging change. Scratch data only, no external nodes, one heavy job at a time.

## IR-002 · Ready for independent Code Review

- Branch `codex/project-index-load-suite-setup`, base `origin/personal` at `02ef7b30b0`. [IR-001](implementation-revision-record.md) plan and DI-001 at `451572bb76`. [Requirements](requirements-doc.md) SR-001 and [design](design-spec.md) SR-002 updated by [SR-003](solution-revision-record.md) at `8e1c936660`. [Architecture review](design-review-report.md) ARCH-REV-001/002 Pass 10/10; [re-review](architecture-review-revision-record.md) `978b814f88` resolves DI-001. [Investigation](investigation-notes.md), [solution handoff](solution-handoff.md), [SD-12](evidence/SD-12-final-trial.diff). CRR, API-REV and DR N/A.
- **Small / Low confirmed** per design classification. Single implementation commit `94c0af45f6`: one server integration test, +43/−11. Steps 1–9 exactly, with no production file, other test, rule or package changes. Independent Code Review under DEC-006; direct-route self-review N/A. No further design issue.

### Behavior trace

| Use case | Implementation in the Projects load suite | Proof |
| --- | --- | --- |
| UC-001 · REQ-001/002 | `reset()` uses the existing `releaseComposedProjectTaskService()` instead of looking up an uncomposed service. The suite still creates its own Task and search services. `afterAll` checks that the index and folder exist before shutdown/removal. | IMP-02 (base), IMP-05 (fixed) and IMP-06 (guard mutation). A setup failure is no longer obscured by a missing index. |
| UC-002 · REQ-003/004 | Use the node's `runsInContainer()` fact. On this host, three search starts each pair a whole-backlog `listProjects()` with the first `indexStatus()` + `modelsStatus()` poll. Ten refreshes and the state check remain attached to the first start. The test compares unrounded medians and reports rounded samples, allowances and load averages. | IMP-07, full backlog. No cache or timing override added. |
| UC-003 · REQ-004 | Outside a container, one list read then one first poll, still strictly below 1,000 ms. List and status read from the same real store; no in-process Task cache. Every host still checks ten refreshes below 300 ms and the original states. | IMP-04, diff only for the desktop branch. No desktop host here; FU-001. |

**Scope and health.** The stale fixture assumed the process getter was safe before composition. This test repair reuses the supported release helper, not a fresh process instance or a compatibility fallback. No product refactor or new shared seam. Step 9 removes the two unobserved seeding counters, retaining measured seeding duration and reported sizes. No other dead code found in the edited suite. No deviations, production size pressure or stored-data change (design Data Contract: **Not Affected**); no migration. Rule 12 not triggered. Rendered frontend **Not Applicable**: no UI change.

### AC-003 · Timing report for the Project Task Manager

[Full JSON](evidence/IMP-07-timings.json) · 20 Projects × 1,000 Tasks, Linux arm64 container, 10 CPUs, Node 22.23.5. Gated suite alone with one worker. Seeding 69,806 ms. States: 17 ready, 3 needsUpdate. Load average (1/5/15 min) **3.34/2.96/2.88** before, **3.05/2.92/2.86** after.

| ms | Start 1 | Start 2 | Start 3 | Median |
| --- | ---: | ---: | ---: | ---: |
| Projects list | 1,056 | 1,015 | 1,440 | 1,056 |
| First status load | 1,297 | 1,234 | 1,298 | 1,297 |

First load was **1.228×** the list median. DEC-004 allows the larger of 1.25× the list median and that median + 50 ms: approximately 1,320 ms here, a margin of about 23 ms. Ten refreshes: median 22 ms, maximum 27 ms. This passes but the margin is narrower than in the design trials. This is one container host, not desktop evidence.

## Checks run

| ID · commit | Command / scope | Result and evidence |
| --- | --- | --- |
| IMP-00 · 31574e7414 | Catalog and tracked cross-layer searches | [Scope](evidence/IMP-00-impact.log): only this test has the stale reset and load gate. |
| IMP-01 · 31574e7414 | Frozen install without scripts; S Prisma generate, prepare:shared, test:integration:prepare | [Ready](evidence/IMP-01-setup.excerpt.log): four exits 0. No build output staged. |
| IMP-02 · 31574e7414, base code 02ef7b30b0 | AC-001 · base at 4 × 50, gated, alone with one worker | [Reproduced](evidence/IMP-02-base.excerpt.log): setup throws the composition error; teardown throws reading 'index'. Removed this run's leftover folder only. |
| IMP-03 · 31574e7414 | Base vs exact SD-12 applied under scratch, grep and TypeScript syntax tree | [DI-001](evidence/IMP-03-seeded.log): both copies have only five references to `seeded`, two unused totals. |
| IMP-04 · 94c0af45f6 | AC-001/004/005 · compare base, SD-12 and implementation; AST and grep | [Pass](evidence/IMP-04-scope.log): only step 9 beyond SD-12; no stale calls or counters; desktop, refresh and state checks retained. |
| IMP-05 · 94c0af45f6 | AC-001 · same 4 × 50 gated invocation as IMP-02 | [1 passed](evidence/IMP-05-suite.excerpt.log); [timings](evidence/IMP-05-timings.json): list/first medians 12/15 ms, refresh max 2 ms, seeding 701 ms. |
| IMP-06 · 94c0af45f6 + scratch mutation | AC-002 · restore getter call and imports at 4 × 50 under a read-only private mount | [Expected failure](evidence/IMP-06-suite.excerpt.log): composition error at both reset calls; 0 TypeErrors, no leftover folder. After exit the original blob `66a66cce7e738d5e787b9c8aaa2759e25f8a219c` matches HEAD. |
| IMP-07 · 94c0af45f6 | AC-003 · full gated invocation, no size override | [1 passed](evidence/IMP-07-suite.excerpt.log), [JSON](evidence/IMP-07-timings.json): 1,297 ms median vs ≈1,320 allowed, 17/3 states, 27 ms worst refresh. |
| IMP-08 · 94c0af45f6 | AC-005 · `pnpm -C autobyteus-server-ts typecheck` | [Pass](evidence/IMP-08-typecheck.excerpt.log): production 0, tests at baseline 845 errors in 274 files. |
| IMP-09 · 94c0af45f6 | `pnpm check:module-cycles --ticket` | [Pass](evidence/IMP-09-cycles.log): origin/personal and base 02ef7b30b0, 76/220/254 pairs, 0 new and 0 removed. Review: no finding. |
| IMP-10 · 94c0af45f6 | S Vitest `tests/architecture`, 1 worker | [85 passed, 1 failed](evidence/IMP-10-architecture.excerpt.log): Projects boundaries pass. Only the missing NAS-80 name fails, predating this ticket (autobyteus-827 B). |
| IMP-11 · 94c0af45f6 | `pnpm -C autobyteus-web typecheck` | [Pass](evidence/IMP-11-typecheck.excerpt.log): production and cross-package 0, tests at baseline 85 errors in 35 files. |
| IMP-12 · 94c0af45f6 | Catalog, licensing, artifact hygiene, secrets from base | [Pass](evidence/IMP-12-cheap-gates.log): all four exits 0. |
| IMP-13 · 94c0af45f6 | Web boundary, localization boundary and literal audit | [Pass](evidence/IMP-13-web-guards.log): zero unresolved findings. |

All suite commands, commits, environment and log locations are in the linked evidence. Linux arm64, Node 22.23.5, pnpm 10.28.2, Vitest 4.1.12. `iso` means an empty inherited environment with isolated scratch HOME/TMPDIR, offline Corepack and loopback-only network. No production service, user data or external model. Each gated run used `RUN_PROJECT_INDEX_STATUS_LOAD=1`, a private `TEST_STATUS_LOAD_OUT`, one worker and no concurrent test job. One heavy command at a time. No base merge.

**Downstream:** API/E2E owns its independent pick and broader executable sign-off. Reuse unchanged results. Not run: desktop timing (FU-001), unrelated unit/integration suites, live-provider or E2E jobs, fresh-start packaging, contract and standalone GraphQL checks (no corresponding changes). No release, publish, version or tag. Do not stage build output.

**For delivery via Solution Designer:** relay the timing report above, [follow-ups](follow-ups.md) and [Q2 answer](q2-gated-suite-check.md) to the Project Task Manager with the merge receipt. Collect-only cannot exercise setup. The proposed rule is pending user approval (FU-002); no TESTING.md or gate-script edit. The short description at S/docs/modules/embeddings.md:206–207 only mentions the 1 s budget; check at docs sync against the test-only scope.
