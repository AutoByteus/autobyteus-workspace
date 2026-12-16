# Execution coverage · autobyteus-122 / Round 23
2026-12-15 · API-REV-001 · Small / Low, reviewed by DEC-005. Initial round, no merge. Base bc38f3d7e6, review 42ecbd99f0. See api-e2e-coverage-investigation.md and api-e2e-test-progress.md. Evidence: /home/autobyteus/workspace/.codex/worktrees/run-lifecycle-event-subject/tickets/in-progress/run-lifecycle-event-subject/evidence. S = autobyteus-server-ts. I = Linux arm64 Node 22.23.5, pnpm 10.28.2 (web 10.28.1) offline Corepack, env -i with isolated HOME/TMPDIR and private loopback. Worktree root unless noted; reused commands per implementation-handoff.md Checks Run.

## Cases
| ID | Criteria | Steps and environment | Result | Evidence / observations |
|---|---|---|---|---|
| API-01 | AC-001–004 | Reused I, IMP-02/04a–12 in IR-001. git diff 0d8dcabe35 HEAD outside this ticket empty. | Pass | IMP-02 25/25 before, IMP-04a–d built server and bundle, IMP-05 81/81 including 3 Brief Studio, IMP-06 9/9. IMP-07/08 production errors 0 and tests at baseline, IMP-09a–c 3655 catalogued, licensing/hygiene clean. IMP-10 one source, two tests, no reverse import, JS identical; IMP-11 exact plus negative control. IMP-12 clean through 6d2c0acc4e. |
| API-02 | AC-002/003 | I, S: iso timeout 35s node --input-type=module < probe; full temporary harness API-02-observer.log. | Pass | Four PASS lines, two subjects × two endings. Each attached → working → waiting → failed or terminated; exact subject and ID on all 16 events, working count 1→0, RUN_STARTED then RUN_FAILED or terminal transition, all unsubscribed. |
| API-03 | AC-001/004 | I, pnpm check:module-cycles --ticket, web guard:web-boundary, guard:localization-boundary, audit:localization-literals per API-03-gates.log. | Pass | Target origin/personal = base bc38f3d7e6, candidate 42ecbd99f0. 85→84/224/258, 0 new, only application-orchestration ↔ runtime-management gone. Review: no finding. Three web exits 0; module-type warning performance only. |

## Acceptance-Criteria Proof
| Critical criterion | Result | Cases and evidence |
|---|---|---|
| AC-001 | Proven | API-01 IMP-10-proof.log: only base match, empty reverse grep on candidate, eight application files still consume runtime-management. API-03-gates.log shows the one direct pair removed, no new pair and no group finding. Transitive reach through credential-proxy and api is outside this cut. |
| AC-002 | Proven | API-01 IMP-11-types.log: exact binding/event equality passes at line 4, narrower agent-only control yields the sole TS2322 at 5:7. IMP-10-proof.log: base, candidate and built output match at 11 bytes, private phase retained, one production file only. API-02-observer.log: both routes preserve subject and run ID for each phase. |
| AC-003 | Proven | API-01 IMP-02-before.excerpt.log on f98de4c797 with base event and IMP-05-affected.excerpt.log on 0d8dcabe35: same two named cases pass, 2 agent and 23 team tests in each run. API-02 independently checks every phase including both terminal alternatives through the gateway. |
| AC-004 | Proven | API-01 IMP-07-server.log production 0, tests 848 errors in 275 files at baseline. IMP-04a–d: server prerequisites, devkit, offline relink, explicit Brief Studio importable package. IMP-05 lists eight files: 25 producer, 27 host/binding, 26 architecture and 3 built Brief Studio passes including GraphQL and REST/WS projections, 81 total. Missing bundle from SD-01 avoided, not skipped. IMP-06 nine additional tests. IMP-08-web.log 0 production; test baseline 85/35. |

## Confidence and broader validation
| Category | Repository | Final | Basis and remaining risk |
|---|---:|---:|---|
| Requirements and criteria | 100% | 100% | All four directly proved with before/after, negative and built-bundle evidence. |
| Changed boundary | 100% | 100% | Exact union, unchanged emitted JS and actual producers, gateway and queued observer exercised together. |
| Integration and mock gap | 95% | 95% | Real app package and transport integration. API-02 injects active runs and captures persistence/ingress boundaries in memory; no live inference. |
| Environment, identity and fixtures | 95% | 95% | Isolated worktree build, synthetic bindings with distinct IDs. No production accounts. |
| Failure, edge, lifecycle and recovery | 95% | 95% | Both failure and termination, duplicate running suppression, unsubscribe, stops and deletion. No new recovery path or change to restoration. |
| Browser / shell | N/A | N/A | No user-surface change. |
| Durable regressions | 95% | 95% | New subject assertions on ATTACHED; all-phase and equality probes are temporary, not permanent synchronization checks. |
| Arithmetic mean | 96.67% | 96.67% | Six applicable categories. |

**Broader validation: Not Required** beyond the repository integrations and direct probe. The binding selects the subscription; the observer consumes phase, time and failure text, not the event subject. A live provider, browser or desktop would not improve the type equality or listener proof. No outstanding environment issue or plan deviation.

## Durable coverage, compatibility and cleanup
Implementation updated two paths in f98de4c797, independently reviewed in CRR-001:
- autobyteus-server-ts/tests/unit/agent-execution/agent-runs/agent-run-lifecycle-observation.test.ts
- autobyteus-server-ts/tests/unit/agent-team-execution/teams/team-run-service.test.ts

No added or removed tests, no API/E2E source changes; no further proportional test review required. In-memory event only. Persisted data not affected; no migration, legacy, shim, fallback or dual path. Probe processes exited, subscriptions disposed, scratch tree /tmp/api122-c1MuWnVV removed including wrappers and caches after recording. No user nodes, keys, real data or staged dist outputs.

## Latest authoritative result
**Pass · 96.67%.** AC-001–004 proven; no blocked, accepted-unverified or user-only checks. FU-001 remains a nonurgent vocabulary ownership follow-up for Solution Designer. Recheck incoming readers during integration. Ready for Delivery under DEC-005 (no release).
