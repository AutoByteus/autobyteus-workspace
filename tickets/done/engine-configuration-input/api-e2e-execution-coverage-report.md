# API/E2E execution · autobyteus-126 / Task 98 Round 25
2026-12-15 · API-REV-001 (api-e2e-revision-record.md), initial result after CRR-001, Small / Low reviewed per DEC-004. No merge. See api-e2e-coverage-investigation.md and api-e2e-test-progress.md. Evidence: /home/autobyteus/workspace/.codex/worktrees/engine-configuration-input/tickets/in-progress/engine-configuration-input/evidence.
I: e8ec00532c, Linux arm64, Node 22.23.5, pnpm 10.28.2 (web 10.28.1), env -i scratch HOME/TMPDIR, offline Corepack, private loopback. S = autobyteus-server-ts. Reuse IR-001 results by command ID from implementation-handoff.md at identical product 37faf47ab8 vs c091362d25.

## Cases
| ID | Criteria | Steps / environment | Result | Evidence and observations |
|---|---|---|---|---|
| API-01 | AC-001–004 | I, confirm prerequisites, compare revisions; reuse IMP-02–12 including clean clone, no trial claims. | Pass | API-01-checks.log: no non-ticket change since 37faf47ab8. IMP-04/05/06 215 unit, 26 integration and 28 architecture passes. IMP-09a–c catalog, licensing and hygiene and IMP-12 secret gate through 04fcaeb90f clear. See proof below. |
| API-02 | AC-003 | I, Vitest integration/application-backend excluding the two files in IMP-05, 1 worker. | Pass | API-02-backends.log: all 35 in 14 files, including REST route identity, WebSocket notifications, worker completion, standalone package confinement and Brief Studio. 29.69s, exit 0. |
| API-03 | AC-003 | I, Vitest application-configuration.e2e.test.ts, real dist/app.js, scratch DB, vault and worker processes, scripted AGY and loopback HTTP sink. JS hashes verified in API-01-checks.log. | Pass | API-03-studio.log: 14/14, 56.44s, exit 0. API-21 read/resolve/save/restart, NOT_DECLARED and separate application's NOT_SET; API-22/24 WebSocket, tool and log redaction; API-26/28 read-only and locked vault. |
| API-04 | AC-001/003 | I, ticket cycle check vs origin/personal and three web checks. | Pass | API-04-gates.log: target/base c091362d25, HEAD e8ec00532c, 82/224/258, 0 new, review clear. Boundary and localization guards and literal audit exit 0; audit has 0 unresolved, Node module-type performance warning only. |

## Acceptance-Criteria Proof
All four critical. Evidence paths relative to evidence/ in this ticket. No skipped or failed tests in the selected runs.

| Criterion | Cases | What to verify | Status |
|---|---|---|---|
| AC-001 | API-01/04 | IMP-10-proof.log: two prior application-platform imports, no current match, five reverse references remain. No new relative edge. API-04-gates.log: only application-engine ↔ application-platform removed at depth 1 (83→82), 224/258 unchanged, zero new pairs and no finding. | Proven |
| AC-002 | API-01 | API-01-checks.log: only handler and launcher changed. IMP-03-integration-prepare.log server build with declarations exit 0. IMP-10-proof.log: platform-free declarations, ESNext transpile and tsc byte matches (4786/8794 bytes). IMP-11a-types.log: two-method type equal to Readonly of old Pick, parameter/return checks, one bad control rejected. IMP-11b-drift.log: wrong secret result rejected at actual service assignment :285, sole TS2322. | Proven |
| AC-003 | API-01/02/03 | IMP-07a-fresh-server.excerpt.log production 0, tests 848 diagnostics/275 files exactly baseline. IMP-04-units.excerpt.log 215/215 including host ID, wrapped value, ignored caller ID and typed refusal. IMP-05-integration.excerpt.log plus API-02-backends.log: 26 + 35 = 61 passes in all 18 files, disjoint inventory confirmed. IMP-06-architecture.excerpt.log 28/28. API-03-studio.log adds 14 real-server cases, including exact dummy value at local service but not in responses, changed values on next read and secret resolvable after restart. | Proven |
| AC-004 | API-01 | IMP-07a-fresh-server.excerpt.log: clean --no-local clone 37faf47ab8, frozen install alone then server typecheck baseline. IMP-07c-fresh-license.log and IMP-07d-fresh-hygiene.log clean. Same clone IMP-07b-fresh-build.log full server build and sanitized bootstrap pass, IMP-08-fresh-web.log web production 0, tests 85/35 baseline, gate exit 0. | Proven |

## Build and scope
- Rule 12 / SR-003: new SDK-contracts type import uses dist built by normal shared prepare steps. Fresh clone proof above, not the worktree install. Devkit bin, ignored-script and Nuxt autoimport warnings did not block any required gate. Desktop packaging, Docker image and build-only release run: **not run, not required (DEC-005)**. No workflow, packaging, GraphQL operations or contract package changed.
- No changes to durable tests (DEC-003). No obsolete tests, compatibility branches, persisted-data transition, migration or client changes. No deviations from the selected plan. Count: 318 passed across 47 files (26 unit, 18 integration, 2 architecture, 1 E2E), including 49 new executions in 15 files. Gate baselines are not zero test diagnostics.

## Confidence
| Category | Repository | Final | Evidence, limits and possible gain |
|---|---|---|---|
| Requirements and acceptance | 100% | 100% | API-01–04 all criteria directly verified. No missing check. |
| Changed boundary | 100% | 100% | API-01 equal ES modules, real assignment rejects drift. API-03 same built JS, actual composition. |
| Integration realism | 95% | 95% | API-02/03 real workers, REST, WS, database and host. Loopback service and scripted AGY avoid providers; a live service would test external behavior only. |
| Environment, identity and fixture fidelity | 95% | 95% | API-01 Linux ARM64 clean build; API-03 isolated applications with dummy values in test-owned vault. No user identity or other platform tested; no platform-dependent change. |
| Failure, lifecycle and recovery | 100% | 100% | API-01–03 typed rejection, cross-app isolation, redaction, saves, restart, locked vault and cleanup. No unresolved in-scope failure path. |
| User surface / browser / shell | N/A | N/A | No rendering, UI interaction or packaging change. |
| Durable regression coverage | 100% | 100% | API-01/03 existing direct assertions and checked composition cover both methods. No duplicate fixture required. |

Repository and final **98.33%** (590/6, mean of applicable scores, minimum 95%). **Broader validation: Not Required** (none). Direct compiler evidence, real worker and built Studio server exercise the changed dependency through both methods. Browser, shell and live providers would not give stronger evidence for a type-only change.

## Cleanup and result
No remaining scratch process; temporary server and worker roots removed by suite teardown. Removed owned /tmp/api126-cW0EPbA3 including HOME, TMPDIR, caches and raw logs. No user nodes, data or credentials used. Brief Studio and four application package dist directories remain untracked and unstaged.
**Pass**. No unresolved case, evidence request, accepted exception, user-only check, follow-up or next-round item. Small / Low; further proportional test review: Not Required — direct low-risk route after standing reviews. Next /delivery_engineer for documentation, integration and finalization; no release.
