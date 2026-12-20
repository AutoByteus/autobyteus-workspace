# Implementation handoff · autobyteus-146 · project-index-load-suite-setup

## Test Impact Plan

At `31574e7414` (base `02ef7b30b0` outside this ticket), before test edits. S = `autobyteus-server-ts`. [IMP-00](evidence/IMP-00-impact.log) records the catalog pick and caller searches across layers, including gated suites.

- **Update** the single `projects` integration suite `tests/integration/projects/project-task-index-status-load.integration.test.ts`. UC-001 / AC-001: run its flag-only gate alone with 4 Projects × 50 Tasks on base and implementation. UC-001 / AC-002: restore the throwing getter in scratch, check for no secondary teardown error, verify the restored test hash. UC-002 / AC-003: one worker alone at 20 × 1,000 with JSON timings, host load, three list/read pairs, reported allowance and floor, states and refreshes. UC-003 / AC-004: diff the unchanged desktop, states and refresh assertions; desktop timing belongs to the Mac team (FU-001).
- **Keep** all other Projects tests and the five existing E2E clients of the release helper. No shared fixture, getter, container detection, API, model, UI, persisted format or product behavior changes. No other test names this gate, timing output or stale reset call. No other group has a changed dependency; no new tests, removals, catalog move, live gate or production caller. Keep the existing skip when the flag is absent.
- **Keep** the `others` architecture checks and project gates; AC-005 includes the server baseline and exact changed-path check. Wider executable validation belongs to API/E2E. No release, rule or packaging change. Scratch data only, no external nodes, one heavy job at a time.

## IR-001 · Design Impact DI-001 · no test change yet

- `codex/project-index-load-suite-setup` on `origin/personal` at `02ef7b30b0`. [Requirements](requirements-doc.md) SR-001 approved, [design](design-spec.md) SR-002, [history](solution-revision-record.md), [investigation](investigation-notes.md), [solution handoff](solution-handoff.md) at `1041f1362c`. [Review](design-review-report.md) ARCH-REV-001 Pass 10/10 at `31574e7414` ([history](architecture-review-revision-record.md)). [Implementation history](implementation-revision-record.md). CRR, API-REV and DR N/A.
- **Small / Low unchanged**: one test file, no production changes. Data Not Affected. Frontend Not Applicable (no rendered change). Rule 12 not triggered. No base merge.
- **DI-001 · removal plan.** Principle 17 requires removing dead code in a touched file. Both the base and the mandated exact [SD-12 patch](evidence/SD-12-final-trial.diff) leave two unused accumulators in this suite. [IMP-03](evidence/IMP-03-seeded.log) shows every reference: `seeded.projects` and `seeded.tasks` only read themselves to increment; neither affects the measurement, a guard, an assertion, the UI or JSON. The local object never escapes. The result uses `PROJECTS` and `TASKS` directly and observes only `seeded.ms`.
- **Decision requested from Solution Designer:** permit removing the two counters in this same test and commit, e.g. keep `const seeded = { ms: 0 };` and delete the two update statements, or clarify an intended consumer. No changes to backlog generation, assertions, QR-001, budgets, or output. The current Change Scope requires SD-12 exactly; no unapproved edit made. The [Q2 proposal](q2-gated-suite-check.md) and [FU-001/002](follow-ups.md) remain with their designated owners.
- The existing suite description in `S/docs/modules/embeddings.md:206–207` only names the 1 s budget. Delivery should check it against the test-only scope at docs sync. No documentation outside this ticket changed.

## Checks run

| ID · commit | Command / scope | Result and evidence |
| --- | --- | --- |
| IMP-00 · 31574e7414 | Catalog and tracked cross-layer searches | [Scope](evidence/IMP-00-impact.log): only this test has the stale reset and load gate. |
| IMP-01 · 31574e7414 | Frozen install without scripts; S Prisma generate, prepare:shared, test:integration:prepare | [Ready](evidence/IMP-01-setup.excerpt.log): four exits 0. No build output staged. |
| IMP-02 · 31574e7414, base code 02ef7b30b0 | AC-001 · base at 4 × 50, gated, alone with one worker | [Reproduced](evidence/IMP-02-base.excerpt.log): setup throws the composition error; teardown throws reading 'index'. Removed this run's leftover folder only. |
| IMP-03 · 31574e7414 | Base vs exact SD-12 applied under scratch, grep and TypeScript syntax tree | [DI-001](evidence/IMP-03-seeded.log): both copies have only five references to `seeded`, two unused totals. |

Linux arm64, Node 22.23.5, pnpm 10.28.2; `iso` means an empty inherited environment with isolated HOME/TMPDIR and loopback-only network. No production service, user data or external model. Implementation and remaining checks (change, mutation, full timings, diff, typechecks and gates) await resolution of DI-001. Independent code review required by DEC-006 before merge.
