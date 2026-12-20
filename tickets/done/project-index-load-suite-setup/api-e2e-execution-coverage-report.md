# autobyteus-146 · API/E2E execution · 2026-12-20
API-REV-001 · codex/project-index-load-suite-setup · Small / Low. Base 02ef7b30b0, product 94c0af45f6, reviewed I=fc9c737e44. No integration. S and F as in api-e2e-coverage-investigation.md. Linux arm64, Node 22.23.5, offline pnpm 10.28.2. Evidence in evidence/; API-01.log includes harness. Commands in case logs, one suite at a time in private namespaces and scratch directories.
## Cases
| ID | Trace | Command / scope on I unless noted | Result | Evidence / notes |
| --- | --- | --- | --- | --- |
| API-01 Reused | AC-001–005 | Compare 02ef7b30b0, 94c0af45f6, I; reuse implementation-handoff IMP-00–13 | Pass in scope | API-01.log: only F, no delta since product outside ticket. IMP-02/05 base fails and fixed smoke passes; IMP-06 expected failure only; IMP-07 full size passes; IMP-04 scope, IMP-08/11 baseline, IMP-09 cycles, IMP-12/13 guards passed. |
| API-01 exception | Project | IMP-10 architecture | Fail outside scope | IMP-10-architecture.excerpt.log: 85 passed; only NAS-80 missing, same base assertion (827 B). No projects failure. |
| API-02 | AC-001/005 | Gate absent, F | Expected skip | API-02.log: 1 skipped, no report generated or leftover folder. No QR-001 outcome from this invocation. |
| API-03 | AC-002 | Private read-only F overlay, beforeAll throws before mkdtemp | Expected exit 1 | API-03.log: single injected error only, no teardown failure. Git blob restored. |
| API-04 | AC-003 | Full gated F on I alone, one worker, defaults, TEST_STATUS_LOAD_OUT | Pass 1/1 | API-04.log raw summary, invocation, cleanup and recomputation; API-04-timings.json: median first 1601 ms vs list 1472 ms, refresh max 27 ms. |
| API-05 | AC-005, project | corepack pnpm check:module-cycles --ticket | Pass | API-05.log: target 02ef7b30b0, base 02ef7b30b0, 76/220/254 pairs, none new/removed, no finding. |

## Acceptance-Criteria Proof
All five critical. Evidence files under evidence/. No waiver, user-only requirement or evidence decision.
| Criterion | Status | Cases and observations |
| --- | --- | --- |
| AC-001 · UC-001 · REQ-001 | Proven | API-01: IMP-02-base.excerpt.log at 4 × 50 shows the pre-composition getter and teardown errors. Same invocation in IMP-05-suite.excerpt.log passes, IMP-05-timings.json 1 ready/3 needsUpdate, median list/first 12/15 ms (50 ms floor applies), max refresh 2 ms. IMP-04-scope.log: no stale imports/calls. API-02.log keeps the default skip separate. |
| AC-002 · UC-001 · REQ-002 | Proven | IMP-06-suite.excerpt.log: restored getter call in scratch triggers only the composition error (same mutated reset used twice), no absent-index TypeError. API-03.log: even before folder creation only the injected failure remains. Original suite Git blob 66a66cce7e738d5e787b9c8aaa2759e25f8a219c verified after both perturbations. |
| AC-003 · UC-002 · REQ-003/004 | Proven | API-04.log and API-04-timings.json: gated at defaults on actual container, one worker alone. JSON audit recomputes median and max from rounded samples. IMP-07-suite.excerpt.log and IMP-07-timings.json provide a second observation. Both satisfy the approved relative comparison and unchanged state and refresh assertions. |
| AC-004 · UC-003 · REQ-004 | Proven by diff | API-01.log compares the 1,000 ms and 300 ms constants, strict non-container first-load and cross-host max-refresh assertions and original states formula. IMP-04-scope.log and CRR-001 C-2: a list read precedes first poll on both hosts, repeats only in a container. FU-001: Mac host timing still to be measured, not claimed here. |
| AC-005 · All | Proven | API-01.log: only F +43/−11, no production or post-implementation changes outside ticket. IMP-08-typecheck.excerpt.log: server production 0, tests 845 errors in 274 files at baseline. IMP-11-typecheck.excerpt.log web baseline 85 in 35. |

## Timing report for the Project Task Manager · QR-001
Both runs: Linux arm64 container, 10 CPUs, Node v22.23.5. Real 20 Projects × 1,000 Tasks, 17 ready and 3 needsUpdate after edits. Three interleaved pairs and ten refreshes. Times below in ms; samples rounded in JSON, assertions use raw times.
| Run | Seed | Projects list | First loads | Median list → first | Ratio | Allowed / margin | Refresh median / max | Load average (1/5/15 min), before → after |
| --- | ---: | --- | --- | --- | ---: | --- | --- | --- |
| IMP-07 | 69,806 | 1056, 1015, 1440 | 1297, 1234, 1298 | 1056 → 1297 | 1.228 | 1320 / 23 | 22 / 27 | 3.34/2.96/2.88 → 3.05/2.92/2.86 |
| API-04 | 66,200 | 1472, 1322, 1574 | 1601, 1669, 1432 | 1472 → 1601 | 1.088 | 1840 / 239 | 25 / 27 | 3.88/3.84/3.45 → 3.98/3.86/3.46 |

DEC-004: median first ≤ max(median list × 1.25, median list + 50 ms). API-04 pair ratios 1.088, 1.262, 0.910. The second alone exceeds 1.25; the test compares medians, not individual pairs. The median first load exceeded the list by 129 ms here; passing the approved allowance does not prove literal parity. IMP-07 had just 23 ms headroom. Keep FU-003 for the owner, with both JSON files; neither run estimates a reliable failure rate. Non-container budget remains strictly below 1,000 ms; every refresh below 300 ms on both hosts by rule, measured only on the container.

## Additional question and limits
See q2-gated-suite-check.md and evidence/Q2-list-base-this-suite.log. Collection finds the broken test without executing beforeAll. The proposed approach is to run an affected flag-only suite with its gate enabled at the smallest documented workload; it is not a new rule here. No TESTING.md or gate script edit. Send Q2 and follow-ups.md with timings via Delivery and Solution Designer. Desktop-host timing remains FU-001; wording approval FU-002; tolerance and noise FU-003.

## Confidence and broader validation
| Category | Repository / final | Evidence and limits |
| --- | --- | --- |
| Acceptance | 100% | Direct proof of all five, including AC-004 by its specified diff check. |
| Changed boundary | 100% | Real Vitest setup, teardown, host detection, comparison and JSON reporting. |
| Integration realism | 100% | Actual Project store, Task service and vector index; intentional deterministic embedding stand-in. No provider behavior changed. |
| Environment, identity and data | 95% | Full real backlog in isolated data directory. One container host, no Mac measurement. |
| Error, lifecycle and recovery | 100% | Base reproduction, missing-index and missing-root controls, guarded cleanup and normal restart measurements. |
| Desktop / user surface | N/A | Only a gated test changed; no UI behavior. |
| Durable regressions | 95% | Default skip verified; enabled suite covers full-size comparison, refresh and states. Timing variability and narrowest margin remain FU-003. |

Mean **98.33%** (590/6). Broader validation **Not Required**: the changed behavior is inside this test's hooks and measurement, exercised at full size. Application workflows cannot establish hook failure semantics. Additional runs on the same host do not substitute for the Mac follow-up.

## Durable coverage, cleanup and current result
Only updated path: autobyteus-server-ts/tests/integration/projects/project-task-index-status-load.integration.test.ts (IR-002, CRR-001). No additional API/E2E durable edits, test deletions, migration, production fallback or build-input changes. Additional test review: Not Required — direct low-risk route after standing reviews.
Private mounts expired. No leftover fixture directories; removed owned scratch homes, runner caches, SQLite data, temporary copy and raw logs after saving excerpts and the timing JSON. No user nodes, data or external services. Build outputs excluded.
**Pass** in scope. No blocked criteria or outstanding evidence requests. Delivery next; carry both timing JSON files, Q2 and all follow-ups.
