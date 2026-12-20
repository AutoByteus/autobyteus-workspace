# API/E2E execution · autobyteus-143 · Round 32
2026-12-20 · API-REV-002 · codex/dead-exports-sweep-2a · Small / Low. I=36b7702df1, product 863d1a9a0f, base 1b4121f8d3. No integration. S=autobyteus-server-ts. Linux arm64, Node 22.23.5, offline pnpm 10.28.2, private loopback, disposable HOME, TMPDIR and SQLite mounts. Exact harness in evidence/API-01.log; run commands and observations in each log under evidence/. See api-e2e-coverage-investigation.md.
CRR-002 (8450287fd1) changes only review records and follow-ups. No non-ticket changes since I; all API-REV-001 cases and evidence (e6869952a1) retained without rerunning.

## Cases
| ID | Trace | Command / scope on I unless noted | Result | Evidence / notes |
| --- | --- | --- | --- | --- |
| API-01 Reused | AC-001–003 | Reconcile IMP-00–13 (implementation-handoff commands), SD-01 paths and I | Pass in scope | API-01.log: no post-863d1a9a0f delta outside ticket; partition 88+10=98 distinct. Setup probe lacked NET_ADMIN; user namespace restored private loopback before tests. IMP-02 clean clone passed after dirty checkout refusal. IMP-03–07: 29 declarations, JS, local forms, 9 flags, 894 tests pass (87 files, 1 gated); IMP-10–13 typechecks, catalog, license, hygiene, secrets, web guards pass. |
| API-01 exceptions | Project | IMP-08/09 | Fail outside scope | Optional unused locals: 0 touched, same 55 unrelated diagnostics (FU-002); architecture 85 pass, only NAS-80 missing on both trees (827 B). FU-001: 16 subfolder flags outside root-file scan. |
| API-02 | AC-003 supplement | Project index load gate on, 4 × 50 | Fail, exit 1 | API-02.log: out of scope (CRR-002, urgent FU-003); reset:33 calls composition-only getter before initialization; afterAll:83 reads absent fake.index. No task seed, restart or timings. |
| API-03 | AC-003 | Ten IMP-00 API/WS files | Pass 82/82 | API-03.log: Status stream, communication, file responses and limits, restart, server contract and change tracking. |
| API-02b | AC-003 origin | Same opt-in case with base 1b4121f8d3 sources/tests | Fail on base, exit 1 | API-02b.log: out of scope (CRR-002, urgent FU-003); empty base diff inside private namespace; identical errors and frames. Getter introduced by 6107590026 before base. |
| API-04 | AC-003 | Team MCP lifecycle | Pass 1/1 | API-04.log: Rejected stop, accepted shutdown, route restoration with fresh state twice. |
| API-05 | AC-003 | MCP list arguments E2E | Pass 2/2 | API-05.log: Actual JSON-RPC endpoint: list vs JSON text, malformed values refused for two tools. |
| API-06 | AC-003 | Built integrations GraphQL E2E | Pass 5/5 | API-06.log: Empty, coded refusals, folder import and removal through both pages with files kept. |
| API-07 | AC-001 | Clean scratch clone --ticket, target b7bcceb1e8, base 1b4121f8d3 | Pass | API-07.log: totals 76/220/254, zero new/removed, no finding. |

## Acceptance-Criteria Proof
All three critical; no waiver, user-only check, evidence decision or deferred in-scope behavior. Evidence paths relative to evidence/.
| Criterion | Status | Cases, artifacts and observation |
| --- | --- | --- |
| AC-001 · UC-001 · REQ-001/003 | Proven | API-01: IMP-04-removals.log anchored checks: 59 local exactly once and none exported, 7 deleted names absent from S/src + S/tests. IMP-06-flags.log: only nine E6 values used locally and asserted in tests in three root scans. IMP-08-unused.log: no local left unused in touched files. API-07.log: 76/220/254, no new pair or review finding. |
| AC-002 · UC-002 · REQ-002 | Proven | API-01: IMP-05-js.log per-source comparison vs 1b4121f8d3 (ESNext, ES2022, comments removed): 17 identical, remaining 12 differ by exactly 20 export keywords and five dead statements (three functions + two constants). IMP-03-build.excerpt.log: declaration emit clean for 29/29 and server ready. API-04–06 exercise registry turnover, MCP dispatch and built GraphQL integration without relying on a removed export. |
| AC-003 · UC-002 · REQ-002/003 | Proven | API-01.log partition of SD-01-test-files.txt (98 distinct); IMP-03-build.excerpt.log Brief Studio packed, IMP-04-removals.log only authorized test delta, IMP-07-consumers.excerpt.log 894 passed including all four Brief Studio and four derivation cases, one existing project load gate. API-03.log remaining ten pass 82/82. Total ordinary invocation: 976 passed, 1 gated across 98 paths at --maxWorkers=2. IMP-10/11 typechecks: 0 production; server tests 845 errors in 274 files, web 85 in 35, both at baseline. CRR-002 confirms the default selection satisfies AC-003; the separate opt-in API-02/02b (FU-003) fails before the workload on both trees. No load or timing result. |

## Failure-origin decision · CRR-002
API-02/02b · expected: fixture can create its own services, seed, restart and poll; observed: exit 1 during beforeAll, then afterAll. Reproduce in API-01.log final harness with API-02.log command (RUN_PROJECT_INDEX_STATUS_LOAD=1 TEST_STATUS_LOAD_PROJECTS=4 TEST_STATUS_LOAD_TASKS=50, no live env). API-02b.log supplies base setup, empty base diff and identical frames. The fixture at tests/integration/projects/project-task-index-status-load.integration.test.ts:50 calls reset (:33, fc2be1fc89), which asks getProjectTaskService() for an instance before composition. That getter has thrown at src/projects/services/project-task-service.ts:471 since 6107590026, already in base. Initialization ends before fake exists, so :83 also throws. No task count affects that path. Unlike tests/unit/projects/project-task-index-status.test.ts:22, the load fixture does not establish a fresh owner. No change to either failing file; the imported app-config-provider loses only a type export.
**Pre-existing, unrelated, out of scope** (code-review-report.md CRR-002; follow-ups.md FU-003, urgent). The ordinary run skips the benchmark through its existing gate. The fixture still fails when explicitly enabled. No assertion weakened and no fix claimed.

## Confidence and broader validation
| Category | Repository / final | Basis |
| --- | --- | --- |
| Acceptance | 100% | Direct structural checks and full ordinary 98-path selection; CRR-002 establishes that the separately enabled benchmark is not an acceptance requirement. |
| Changed boundary | 100% | Exact emit, grep and declaration proof plus unchanged consumer runs at the actual entries. |
| Integration realism | 100% | Real HTTP/WS, JSON-RPC, actual worker, imported application and built server GraphQL. No need for external account state to test these paths. |
| Environment / identity / data | 95% | Disposable files, SQLite and launch credentials on isolated loopback. Synthetic credentials do not demonstrate external account behavior, which is unchanged. |
| Failures and lifecycle | 100% | HTTP refusals, workspace restart, rejected team stop and repeated MCP session restoration directly exercised. |
| Browser / desktop | N/A | No user-facing contract or rendered output change. |
| Durable regressions | 100% | No product path for removed predicate; real derivation vectors, blank input refusal and lifecycle coverage remain. FU-003 concerns an unrelated benchmark. |

Mean **99.17%** (595/6). Broader validation **Not Required**: API-02b localized the gap to test setup before project work. A browser, provider or different host cannot initialize this fixture. Actual service and external HTTP checks already cover the changed surface.

## Coverage, cleanup and current result
Only durable update: IR-001 S/tests/unit/agent-tools/mcp/agent-tool-mcp-run-session-id.test.ts (reviewed CRR-001). No API/E2E source or test edits. No compatibility path, persisted change, fresh-start build input or desktop journey. API-02 uses the existing fake embedding model fixture but failed before creating it. Local HTTP clients, synthetic data and test-owned credentials; no live provider or real user nodes/data.
Private namespaces exited; removed owned scratch HOME, databases, temp files including failed fixture leftovers, clone and raw logs after preserving excerpts. No change to unrelated tracked files or staged build output.
**Pass in scope**. All three criteria proven. FU-003 and NAS-80 remain separate failures. No evidence decision needed. Additional test review: Not Required — direct low-risk route after standing architecture and implementation reviews. Next: Delivery Engineer.
