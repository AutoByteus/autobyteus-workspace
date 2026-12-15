# Coverage investigation · autobyteus-116 / Task 98 Round 20
2026-12-15 · SR-001/002, E1–8, ARCH-REV-001, IR-001, CRR-001. Small / Low, both reviews passed per DEC-004. Review tip 0d1609a824 vs 4e0cf3e49e. git diff --name-only d6d2fe57b6 HEAD -- ':!tickets' empty: reuse implementation results with headers and observed totals; no base merge.

## Boundary and supported scenarios
S = autobyteus-server-ts. UC-001 changes the private parameter type of failureOf and removes the import from agent-package-definitions. UC-002 preserves rejection of current Team/Org package load errors via admission scan or requireAvailable; a last good definition remains usable. UC-003 preserves the defensive default. Per E5 and DEC-003, no store writer emits an entry missing both issue and definition. Prove the default by source and emitted JS identity, not a contrived runtime call. Keep FU-001 separate. No runtime, storage, schema, compatibility or UI change.

## Discovery and environment
Root AGENTS.md, TESTING.md (server E2E, clean environment, case selection, cheap gates and fresh start), S/AGENTS.md and TEST-CATALOG.md. No closer testing guide. Root and S/package.json, S/vitest.config.ts (serialized forks, setup isolation, Prisma reset and test launch credentials). Use IMP-02 prepared tree. Run pnpm -C autobyteus-server-ts exec vitest run <paths> --no-watch --reporter=verbose --maxWorkers=1 under env -i with resolved scratch HOME, TMPDIR, disposable offline Corepack cache and private loopback. Suites exercise the in-process schema with test-owned package data and fake GitHub, no live provider, credentials or user node. Remove scratch data. No fresh-build trigger: private type and comment only, no new imports, contract package, generated files or operations changed. No whole-suite, device or live-provider rationale.

## Planned cases and durable coverage
| Case | UC / requirements / criteria | Method and validity |
|---|---|---|
| API-01 | UC-001/003 REQ-001/002 AC-001/003 | Reused IMP-08 scope, grep, exact body and comment-free emit, check issue-code subset. Verify only approved edits |
| API-02 | UC-002 REQ-002/003 AC-002/004 | Reused IMP-02–04. Still Valid: six named unit suites (admission, tolerant Team, Org roundtrip, issue projection, problems, Studio API) and helper users (unreadable root, avatar, Org-owned Team integration). Separate counts; tracked imports additional |
| API-03 | UC-002 REQ-002/003 AC-004 | Existing E2E agent-packages-graphql, agent-team-definitions-graphql and github-private-repository-graphql Still Valid for package lifecycle, Team/Org creation and fake private repository. SD-01 has same code but aggregate totals only. Run these three for missing case evidence, reconcile exact named files with IMP-03 |
| API-04 | All REQ-003 AC-004 | Reused IMP-05/06/07a–c baseline types, catalog, licensing and hygiene |
| API-05 | UC-001 REQ-001/003 AC-001 | Review-tip ticket cycle check and three web guards |

No durable edits per DEC-003. The tenth source reference is a helper, not a test. No stale tests, unresolved ambiguity or new follow-up.
