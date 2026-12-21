# autobyteus-147 · API-REV-001 · Documentation verification
2026-12-21 · Initial validation after CRR-001, no prior round or integration. Small / Low, reviewed under standing rule. Successful route: Delivery. Additional test review: Not Required — direct low-risk route.
Plan: api-e2e-coverage-investigation.md; history: api-e2e-revision-record.md; timeline: api-e2e-test-progress.md.
Evidence: /home/autobyteus/workspace/.codex/worktrees/embeddings-doc-load-budget/tickets/in-progress/embeddings-doc-load-budget/evidence/
Linux arm64, Git and Python, codex/embeddings-doc-load-budget at 7b2085831a (doc d072f808b5), base 150b52b217. No live application.
## Cases
| ID | Trace | Check | Result and evidence |
| --- | --- | --- | --- |
| API-01 | UC-001 REQ-001 AC-001 | Read committed doc vs merged suite; reuse IMP-01 (same inputs). | Pass. API-01.log: lines 206–210 vs 32–46, 111–125, 139–145, identical test blob across four revisions. |
| API-02 | UC-001 AC-002 | Diff committed trees; compare whole module to approved substitution in base. | Pass. API-02.log: +4 −1, one bullet only outside ticket. |
| API-03 | AC-002 | Compare executable inputs; apply repository guards (commands in log). | Pass. API-03.log: server and web typechecks reused from autobyteus-145 IMP-05/11 on identical code, both at baseline; cycles, catalog, licensing, artifact hygiene, web and localization guards exit 0. |

## Acceptance-Criteria Proof
| Criterion | Critical | Cases | Result |
| --- | --- | --- | --- |
| AC-001 | Yes | API-01 | Proven. Gate RUN_PROJECT_INDEX_STATUS_LOAD=1; defaults 20 Projects × 1,000 Tasks. Non-container first poll after restart strictly < 1,000 ms. Container: one list/poll pair then two more on separate restarts; median first poll ≤ max(1.25 × median list, median list + 50 ms). “Under” excludes equality; “up to” permits it. The maximum of ten later refreshes must be < 300 ms outside the conditional, so every refresh on either host must meet it. The bullet correctly says “each” without listing the sample count. |
| AC-002 | Yes | API-02/03 | Proven. Only embeddings.md:206–210 outside the ticket, exact replacement of SR-003's first block with its second; first line shared. No QR-001 or fixture state assertion in the bullet. No source, test, rule or other doc edits. |

API-03: ticket mode, target/base origin/personal 150b52b217, candidate 7b2085831a, pairs 76/220/254, none new, no finding. Node's module-type warning on the unchanged migrationScopes.ts is a parser performance notice, not an audit finding. No typecheck rerun: only ticket records and one Markdown bullet differ from ff1d4e7a52 (prior evidence in tickets/done/dead-exports-sweep-2b/evidence/). No plan deviations.

## Validation confidence scorecard
| Category | Repository | Final | Basis and remaining uncertainty |
| --- | --- | --- | --- |
| Requirements | 100% | 100% | API-01/02 verify every comparison and exact scope. No current gap. |
| Changed boundary | 100% | 100% | Actual committed Markdown and test, not a reconstruction. Future changes require a fresh comparison. |
| Integration realism | N/A | N/A | No runtime boundary changed. |
| Environment and fixtures | N/A | N/A | The text describes both branches, independent of host timing. |
| Failure and recovery | N/A | N/A | No executable path changed. |
| User surface | 100% | 100% | API-01 reads the actual list with adjacent bullets; no browser or shell behavior. |
| Durable regressions | N/A | N/A | No behavioral change. The existing suite owns the thresholds; pinning prose as a test is outside scope. |

Mean 300/3 = **100%** at both stages for documentation fidelity only. All critical criteria proven, none below 90%, 95% target met. No claim about measured latency.

## Broader validation, scope and cleanup
Not Required (none). The exact text and test assertions are the evidence. No benchmark, application, browser or live API run. No durable test changes, mocks, compatibility behavior or persisted-data transition. No user nodes or real data. Local offline parser metadata was stale; resolved from frozen lock entries in scratch. Temporary web dependency link and scratch parser directory removed. No outstanding checks.

## Latest authoritative result
**Pass** · API-REV-001 · /delivery_engineer. No evidence decisions or user-only checks. No new follow-up. If autobyteus-146 FU-003 later changes 1.25, update doc and suite together.
