# Code Review Report

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: [requirements-doc.md](requirements-doc.md), SR-006
- Investigation Notes Reviewed As Context: [investigation-notes.md](investigation-notes.md)
- Solution Revision Record Reviewed As Context: [solution-revision-record.md](solution-revision-record.md)
- Design Spec Reviewed As Context: [design-spec.md](design-spec.md), SR-005
- Supplemental Task Artifacts Reviewed As Context: [probes](probes/README.md) (reproductions only)
- Relevant Solution Revision IDs: SR-001…SR-006. SR-006 arrived during the review; it adds only a beta release (REQ-009) and changes no software behavior
- Design Review Report Reviewed As Context: [design-review-report.md](design-review-report.md)
- Architecture Review Revision Record Reviewed As Context: [architecture-review-revision-record.md](architecture-review-revision-record.md)
- Relevant Architecture Review Revision IDs: ARCH-REV-003 (`Pass`)
- Implementation Handoff Reviewed As Context: [implementation-handoff.md](implementation-handoff.md)
- Implementation Revision Record Reviewed As Context: [implementation-revision-record.md](implementation-revision-record.md)
- Relevant Implementation Revision IDs: IR-001, IR-002
- Code Review Revision Record: [code-review-revision-record.md](code-review-revision-record.md)
- Current Code Review Revision ID: CRR-002
- Current Review Round: 2
- Review Scope: `Targeted Delta Review`
- Review Scope Evidence (round >1): `git diff e4590f0c33..edbaad53b8` outside `tickets/` is commit `631b7989f7` only: the three schema lists of CR-002 and the doc paragraph of CR-001. No production source changed, so the other checks are carried from CRR-001
- Trigger: implementation handoff of IR-002
- Prior Review Round Reviewed: 1 (CRR-001, `Fail`)
- Latest Authoritative Round: 2
- API/E2E, delivery and failure-origin fields: N/A

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: confirmed. The change replaces agent history, adds a stored column and changes two strict stream contracts

## Review Scope

- Changed implementation and behavior reviewed: `git diff 16a4ea661c..391f5440c9` (75 files, +909/−440). Round 2 adds `631b7989f7` (tests and docs)
- Files / areas reviewed: native compaction, server token usage (event, fold, record, migration, GraphQL), both stream contracts, web store, reconnect reads and panel, changed tests and docs
- Explicit exclusions: running-app latency (AC-008), offscreen/reload, real reconnect and restart, fresh build: API/E2E. Beta release (REQ-009): delivery

## Use Cases And Behavior Basis

- Approved requirements basis understood: Yes
- Design spec's use cases and production paths verified against the implementation: Yes
- Design review report and round confirmed: ARCH-REV-003
- Behavior-basis status: `Confirmed`
- Changed or newly discovered behavior, if any: None
- Remaining material ambiguity, if any: None

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Or Newly Discovered Evidence |
| --- | --- | --- | --- |
| UC-001 | Confirmed | Planner unchanged → `working-context-compaction-output-validator.ts`: `normal` and `partial` fail only when `after >= before`; `no_recent` keeps the input-budget check → committer | - |
| UC-002 | Confirmed | `compaction-threshold-gate.ts`: `min(observed + ceil(0.10·T), input budget)` → coordinator outcome with `nextAttempt` → `pending-compaction-executor.ts` text names the next attempt | - |
| UC-003 | Confirmed | Hard limit is checked first; the held text and user retry are unchanged | - |
| UC-004 | Confirmed | `tokenUsageMeterStore.ts` keeps separate seen-sets for run and Team; `revision` orders summaries; TPS counts the first delivery only | - |
| UC-005 | Confirmed | The roll-up takes its own record's flag; a standalone read repeats when asked again while running | - |
| UC-006 | Confirmed | `compaction-completed-observation.ts` → fold after the digest check → only revision, `persistedAt`, digests and the flag change. The added event gets its `occurredAt` at delivery (`agent-run.ts:527`), so the Team/Org adapter accepts it. An applied reading clears the flag | - |
| UC-007 | Confirmed | Three snapshot paths → `tokenUsageReconnectRead.ts` → requested projections. A Team total that fails its first read stays `null`, not zero, and is read again | - |
| UC-008 | Confirmed | `reason` comes only from `CompactionSummaryValidationError`, whose texts are fixed | - |
| UC-009 | Confirmed | Release step, owned by delivery; no code | - |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related Use-Case / Contract IDs | Kind | Actor / Initiator | Goal Or Event | Entry Surface / Event | Shape | Forward Path / Lifecycle | Expected Outcome | Independent Evidence | Validity | Review Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S-1 | UC-006, AC-010 | Operational | User who updates from a version with the old usage ledger | Keep usage history after an update | Server startup | Normal | Prisma migrations (`server-runtime.ts:112`) → app-data consolidation (`:186`) writes the current record | Old usage is converted | Released migrations in the registry | Supported Normal Scenario | Use |
| S-2 | REQ-001 docs | Contract | Maintainer | Docs describe current behavior | `agent_memory_design.md` | Normal | Edited by this change | One consistent rule | Category 10 rule | Supported Normal Scenario | Use |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation | Scenario | Independent Trigger | Path / Consequence | Evidence | Disposition | Scope | Reason / Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-1 | Tests for S-1 build their schema from fixed migration lists without the new column | S-1 | The new Prisma column | 15 tests failed in round 1 | [CRR-001 checks](evidence/CRR-001-checks.txt) D | Promote | This ticket | CR-002, resolved |
| C-2 | A doc sentence described the removed target check | S-2 | The change edits this section | The doc contradicted itself | `agent_memory_design.md:205-206` against `:215-220` | Promote | This ticket | CR-001, resolved |
| C-3 | The consolidation could hit the missing column in production | S-1 | Startup | All Prisma migrations run before app-data migrations | `server-runtime.ts:112`, `:186` | Reject | - | Not reachable; only the tests' schema is old |
| C-4 | `before` adds per-unit ceilings, `after` is one ceiling | UC-001 | - | Off by about one token per unit | Validator and planner | Reject | - | No material consequence |
| C-5 | A very small window can exceed the input budget after a `normal` result | UC-001 | - | Existing size refusal handles it | ARCH-REV-003 | Reject | - | Already judged upstream |
| C-6 | Eight other server tests fail | - | - | Same files on the base commit | Checks D and F | Promote | Follow-up | F-003, urgent |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness | 1 | Pass | Use-case table | - |
| Behavior-defining supplements | 1 | N/A | None exist | - |
| Data contract followed | 2 | Pass | One owner of the fact: the usage record. Same field through record, summary, GraphQL and web | - |
| Persisted-data decision followed | 2 | Pass | One additive column with a default; readiness checks it; no dual read | - |
| Reusable owned structures | 2 | Pass | - | - |
| Shared-structure tightness | 2 | Pass | Retry data only on the failed outcome; unused episode fields and DTO aliases removed | - |
| Data-flow spine preserved | 3 | Pass | Enrichment → persistence → lifecycle order kept | - |
| Off-spine concern clarity | 3 | Pass | Reconnect reads in their own service | - |
| Task design health assessment | 4 | Pass | Page-owned mark replaced by the server fact | - |
| Ownership boundaries | 4 | Pass | No second owner of the note, retry size or revision | - |
| Existing capability reuse | 4 | Pass | - | - |
| Repeated coordination ownership | 4 | Pass | One reconnect reader for three stream services | - |
| No unjustified duplication | 4 | Pass | - | - |
| Empty indirection | 4 | Pass | - | - |
| Authoritative Boundary Rule | 4 | Pass | - | - |
| Dependency graph | 5 | Pass | [IMP-16](evidence/IMP-16-cycles.txt): 0 new reciprocal pairs. One new edge, `agent-execution/events → runtime-management` (enum only), accepted in ARCH-REV-003 | - |
| Visible dependencies | 5 | Pass | The read subject is passed in | - |
| Interface clarity | 6 | Pass | - | - |
| Separation of concerns | 7 | Pass | - | - |
| File placement | 7 | Pass | - | - |
| Layout | 7 | Pass | - | - |
| Naming | 8 | Pass | `compactedSinceLatestPrompt` is used throughout | - |
| Patch-on-patch complexity | 9 | Pass | - | - |
| Test scenarios and assertions | 11 | Pass | Changed specs enter through the real paths | - |
| Fixtures and helpers | 11 | Pass | All three schema lists include the new migration (`631b7989f7`). The two other tests that name the previous migration need no change | - |
| No stale tests | 11 | Pass | The 15 tests pass with unchanged assertions ([IMP-17](evidence/IMP-17-migrations.txt)) | - |
| Tests changed outside the picked groups | 11 | Pass | None. The plan now marks the affected specs `Needs Update` | - |
| Added tests' folder and name | 11 | Pass | IMP-15; placement reviewed in the diff | - |
| Catalog entries and check | 11 | Pass | No new group needed; IMP-15 | - |
| API/E2E readiness | 11 | Pass | Only F-003's seven registration-order cases remain red in `tests/app-data-migrations` | - |

## Source File Size And Structure Audit

| Source File | Before | After | `>500` | `>220` Delta | SoC / Placement | Classification | Required Action |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `tokenUsageMeterStore.ts` | 459 | 478 | Pass | Pass (167 changed) | Pass | - | - |
| `TokenUsageMeterPanel.vue` | 455 | 444 | Pass | Pass | Pass | - | - |
| `TeamStreamingService.ts` | 447 | 449 | Pass | Pass | Pass | - | - |
| `agentOrgStreamingService.ts` | 431 | 433 | Pass | Pass | Pass | - | - |
| `memory-manager-compaction-coordinator.ts` | 387 | 396 | Pass | Pass | Pass | - | - |
| `agent-run-token-usage.ts` | 387 | 389 | Pass | Pass | Pass | - | - |
| `agentStatusHandler.ts` | 305 | 298 | Pass | Pass | Pass | - | - |
| `token-usage-stats.ts` | 295 | 298 | Pass | Pass | Pass | - | - |
| `working-context-compaction-output-validator.ts` | 259 | 251 | Pass | Pass | Pass | - | - |
| `token-usage-run-fold.ts` | 221 | 229 | Pass | Pass | Pass | - | - |
| `token-usage-run-record-state.ts` | 198 | 207 | Pass | Pass | Pass | - | - |
| `pending-compaction-executor.ts` | 159 | 170 | Pass | Pass | Pass | - | - |
| `compaction-threshold-gate.ts` | 88 | 82 | Pass | Pass | Pass | - | - |
| `compaction-completed-observation.ts` | 0 | 32 | Pass | Pass | Pass | - | - |
| `tokenUsageReconnectRead.ts` | 0 | 29 | Pass | Pass | Pass | - | - |
| Other changed source files | - | +1 to +9 each | Pass | Pass | Pass | - | - |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms | Pass | - |
| No legacy old-behavior retention | Pass | The page mark, the target rejection and the old codes are gone |
| Dead code removed in touched files | Pass | Name and unused-export searches found none |

## Dead / Obsolete / Legacy Items Requiring Removal

None.

## Docs-Impact Verdict

- Docs impact: `No`
- Why: the docs this change edits match the code; CR-001 is corrected
- Files or areas likely affected: None

## Additional Material Premise Validation

| Premise ID | Current Status | Changed Evidence / Reason |
| --- | --- | --- |
| MP-001 | Confirmed | - |

New or reclassified premises: None.

## Review Scorecard (Mandatory)

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Runtime Correctness And Behavioral Fidelity | 10 | - |
| 2 | Data Contract And Data-Model Tightness | 10 | - |
| 3 | Data-Flow Spine Clarity And Preservation | 10 | - |
| 4 | Ownership Clarity And Boundary Encapsulation | 10 | - |
| 5 | Dependency Graph And Direction | 10 | - |
| 6 | API / Interface / Query / Command Clarity | 10 | - |
| 7 | Separation Of Concerns And File Placement | 10 | - |
| 8 | Naming Quality And Local Readability | 10 | - |
| 9 | No Backward-Compatibility / No Legacy Retention | 10 | - |
| 10 | Cleanup Completeness | 10 | - |
| 11 | Tests And API/E2E Readiness | 10 | - |

Overall: 10. Categories 1 to 9 are carried from CRR-001; 10 and 11 were rescored after CR-001 and CR-002 were verified as resolved.

## Findings

None open. CR-001 and CR-002 are resolved; see CRR-002 in the [revision record](code-review-revision-record.md).

## Follow-ups

- Follow-ups this review added: F-003 (urgent: eight server tests that already fail on the base commit; sent by the Solution Designer)

## Classification

N/A (`Pass`)

## Recommended Recipient

`/api_e2e_engineer`, with an informational note to `/implementation_engineer`

## Residual Risks

- AC-008 latency, reload, restart and real reconnect are not yet shown in the running app
- 52 integration tests in `application-backend` and `file-explorer` could not run here, because Brief Studio and the worker and watcher entrypoints are not built in this worktree. None of their errors names this change. API/E2E should run them after a build
- The rest of `autobyteus-ts`, the remaining web specs, and e2e were not run in this review

## Latest Authoritative Result

- Review Decision: `Pass`
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 10/10; no category below 10
- Failure Origin: N/A
- Recommended Recipient: `/api_e2e_engineer`
- Notes: no open findings. Round 2 ran no tests: IMP-17 and IMP-18 cover the delta. Checks from round 1: [CRR-001 checks](evidence/CRR-001-checks.txt)
