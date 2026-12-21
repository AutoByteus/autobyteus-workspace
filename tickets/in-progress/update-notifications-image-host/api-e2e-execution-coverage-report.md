# API/E2E validation · autobyteus-149 · API-REV-001
Initial after CRR-001, 2026-12-21. Small / Low, reviewed under standing rule. Base 61c1561f6d, implementation d479bdce43 + 285178c96a, I=65fbb7ff92, no integration. Plan api-e2e-coverage-investigation.md, history api-e2e-revision-record.md, timeline api-e2e-test-progress.md.
Evidence: /home/autobyteus/workspace/.codex/worktrees/update-notifications-image-host/tickets/in-progress/update-notifications-image-host/evidence/
S=autobyteus-server-ts. Linux arm64 AutoByteus image; Node 22.23.5, pnpm 10.28.2, Vitest 4.1.12. All independent cases on I. See API-01.log for reused inputs, API-02.log for policy probe, API-harness.log for isolated suite runner and recorder.
## Cases
| ID | Trace | Check | Result and evidence |
| --- | --- | --- | --- |
| API-01 | All | Compare committed inputs, inspect GraphQL and timing, reuse implementation handoff IMP-00–12. | Pass in scope. API-01.log: three imports, five waits, read-only list and synchronous entry to check. Only two JSDoc lines changed after d479bdce43; IMP-09 verifies identical helper output and corrected import scan. IMP-02 keeps all 22 cases, 149 expectations. IMP-03/04: 12 + 7 + 5×3 passed; 752 fetch targets all loopback. IMP-08: 45 passed. IMP-06/11 typechecks pass, IMP-10/12 guards pass. |
| API-01 controls | AC-004 | IMP-01 base, SD-01/04/05/07 normal base, IMP-05 flip and restore | Expected failures, control met: 12, 3/7, 3; settings also 2/7 failed on earlier control, 0/7 on isolated base despite external attempts. Timing varies; IMP-05 shows npm attempts and restored blob. |
| API-01 exceptions | AC-006 | IMP-07, IMP-09 | Out of scope: optional unused check exits 2, 1,116 diagnostics elsewhere, zero in four files. Architecture 85 passed, only pre-existing NAS-80 missing (827 B). Both tracked-import checks pass after SR-004. |
| API-02 | UC-004 REQ-001 AC-001 | Execute helper with production policy vs marker-free facts, then substitute inverted rule results. | Pass. API-02.log: 4 fresh processes, image temporary flag cannot change pin, embedded flag still controls checks, both rule calls observed per control. |
| API-03 | UC-001 · AC-003 | tests/e2e/update-notifications/update-notifications-live.e2e.test.ts | Pass. API-03.log: 12/12, all 88 fetches to 127.0.0.1. |
| API-04 | UC-002 · AC-003 | tests/e2e/personal-settings/package-personal-settings.e2e.test.ts | Pass. API-04.log: 7/7, all 36 fetches to 127.0.0.1. |
| API-05 | UC-003 · AC-003 | tests/e2e/update-notifications/agent-runtime-update-notifications.e2e.test.ts | Pass. API-05.log: 3/3, all 127 fetches to 127.0.0.1. |
| API-06 | AC-002 scope | corepack pnpm check:module-cycles --ticket | Pass. API-06.log: origin/personal and base 61c1561f6d vs I, 76/220/254, 0 new pairs, no finding. |

## Acceptance-Criteria Proof
| Criterion (all critical) | Cases | Result |
| --- | --- | --- |
| AC-001 · REQ-001 · UC-001–004 | API-01/02/03/04/05 | Proven. One shared helper in S/tests/helpers, three identical factories. Mode user, temporary false; the real desktop flag still changes checks from off to on, never automatic updates. Inverting each supplied rule changed its answer; the original rule exports also retain identity. Same answers as production marker-free non-temporary facts. IMP-08 preserves image policy, schema and resolver checks. No change to the separate schema pin (FU-002) or intentional container test. |
| AC-002 · REQ-002/005 | API-01/05/06 | Proven. Four test files +47, no src edits. IMP-02 subtracts setup changes and recovers original suites byte for byte. All 22 cases ran, no skips. Only the runtime suite adds a wait. API-01.log: client.rows posts AgentRuntimes; the resolver calls list, mapping updateState to updates.state without starting work. All five nextTick calls wait before changing time. |
| AC-003 · REQ-003 | API-03/04/05 | Proven. On image, one file and worker at a time, 12/12, 7/7, 3/3. 88 + 36 + 127 passed-through fetches and 25 + 3 + 3 observed Node TCP peers, exclusively 127.0.0.1. No external route. API-03 captured 24 feed frames and a failed retry retaining read state. API-04 recorded three backed-up files and refusal with AUTO_FAILED. |
| AC-004 · REQ-004 | API-01 | Proven by the retained IMP-05-image-control.excerpt.log. Only mode changed to node. See counts and restored hash above; short-path settings confirmation matched 3 failed / 4 passed (including the slow update pass). Earlier control differed and cleanup reported ENOTEMPTY on image controls; implementation removed leftovers. Do not treat failure count as network-independent. No external control repeated here. |
| AC-005 · REQ-005 | API-01/05 | Proven. IMP-04-ticks.excerpt.log five consecutive 3/3 runs, including API-22 each time; API-05 independent 3/3. All 14 observed scripted --version children (6 Claude, 4 Codex, 4 agy) exited 0, with 20–80 ms elapsed on the suite clock between spawn and close. See API-05.log: jumps between commands, none through one. Claude retained AUTO_FAILED; Codex went from AUTO_WAITING to HANDLED / AUTO_UPDATED at 0.163.0. |
| AC-006 | API-01 | Proven. IMP-06-server.excerpt.log: production 0, tests 840 in 272, baseline gate exit 0. IMP-07-unused.excerpt.log names each touched file with zero diagnostics. Web gate IMP-11 at baseline 85 in 35. |

In API-01.log, runChange marks the operation ended and enters check synchronously. The status becomes checking before awaiting readInstalled. The version read thus precedes leaving CHECKING, even when the previous operation failed. The initial scheduler tick is separate from the five subsequent waits. This is not a wait for sign-in completion; accountState does not drive these outcomes. SD-16 documents the pre-fix race. Elapsed times above are fake-clock observations, not production latency.

## Validation confidence scorecard
| Category | Repository | Final | Evidence, residual uncertainty and possible improvement |
| --- | --- | --- | --- |
| Requirements | 100% | 100% | API-01–06 satisfy the six explicit checks, including controls. No untested criterion. |
| Changed boundary | 100% | 100% | API-02–05 execute all helper users and the tick wait; API-01 traces the actual read. |
| Integration realism | 100% | 100% | API-03–05 use real local GraphQL, scheduler, feed, files and child processes. External responses deliberately scripted; vendor availability is not the subject. |
| Environment and fixtures | 95% | 95% | Real marker, private network, both flag values. API-02 compares with marker-free rule inputs, not a physical desktop. Another OS could add host diversity. |
| Failure and recovery | 95% | 95% | API-01,03–05 cover real base failures, mutation, retry and recovery. Negative settings timing varies; request-level assertions would be more repeatable. |
| Browser or desktop UI | N/A | N/A | No UI or shell change. Desktop flag is exercised server-side. |
| Durable regressions | 95% | 95% | Existing assertions and image policy tests retained. Host and clock observers are temporary. A reusable network guard would detect future leaks even on fast passes (FU-001). |

Mean 585/6 = **97.5%** both stages. All critical criteria proven; none below 90%, 95% target met.

## Broader validation decision
Not Required (none). API-03–05 exercise the actual changed test setup on the failing image, including restart, manual/automatic and failure paths. A live provider or browser run would not execute these mocks. No physical desktop, packaging, unrelated unit sweep (including 827 C) or external service run claimed. SD-11 observes fetch after fixture stubs; the extra TCP observer records connected Node peers, not every syscall. Private network namespaces confine the independent runs.

## Durable coverage, compatibility and cleanup
No additional durable test paths changed by API/E2E. Keep the reviewed shared helper and three suite changes (paths in API-01 and Cases). Test review: Not Required — direct low-risk route after standing reviews. No legacy fallback, compatibility-only coverage or persisted transition. No plan deviations.
Env -i, scratch HOME/TMPDIR, private test data and Vite mounts. GitHub and vendor responses and CLI behavior are suite fixtures; no real user nodes, data or credentials. All jobs exited, no remaining scratch processes, mounts and private namespaces ended. Removed owned scratch root including matrix, recorders, raw receipts and data after retaining relevant excerpts. SDK dist outputs left untouched.

## Latest authoritative result
**Pass · 97.5% · /delivery_engineer.** No gaps, user-only checks, evidence decisions or accepted unverified risks. FU-001–003 remain for triage: general network guard, shared helper adoption and possible real version timeouts. No production timing defect inferred.
