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
- Relevant Implementation Revision IDs: IR-001
- Code Review Revision Record: [code-review-revision-record.md](code-review-revision-record.md)
- Current Code Review Revision ID: CRR-001
- Current Review Round: 1
- Review Scope: `Full Review`
- Review Scope Evidence (round >1): N/A
- Trigger: implementation handoff of IR-001
- Prior Review Round Reviewed: None
- Latest Authoritative Round: 1
- API/E2E, delivery and failure-origin fields: N/A

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: confirmed. The change replaces agent history, adds a stored column and changes two strict stream contracts

## Review Scope

- Changed implementation and behavior reviewed: `git diff 16a4ea661c..391f5440c9` (75 files, +909/−440). Nothing outside `tickets/` changed up to HEAD `851c7582d7`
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
| C-1 | Tests for S-1 build their schema from fixed migration lists without the new column | S-1 | The new Prisma column | 15 tests fail; they no longer protect the upgrade | [CRR-001 checks](evidence/CRR-001-checks.txt) D | Promote | This ticket | CR-002 |
| C-2 | A doc sentence still describes the removed target check | S-2 | The change edits this section | The doc contradicts itself | `agent_memory_design.md:205-206` against `:215-220` | Promote | This ticket | CR-001 |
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
| Fixtures and helpers | 11 | Fail | Two specs and one shared helper hold a schema list without the new migration | CR-002 |
| No stale tests | 11 | Fail | 15 failing tests | CR-002 |
| Tests changed outside the picked groups | 11 | Pass | None. But the plan marks the affected migration specs `Still Valid` and they were not run | CR-002 |
| Added tests' folder and name | 11 | Pass | IMP-15; placement reviewed in the diff | - |
| Catalog entries and check | 11 | Pass | No new group needed; IMP-15 | - |
| API/E2E readiness | 11 | Fail | The migration group is red because of this change | CR-002 |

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

| Item / Path | Type | Evidence | Why | Required Action |
| --- | --- | --- | --- | --- |
| `autobyteus-ts/docs/agent_memory_design.md:205-206`, "instead of the target" | Stale doc text | CR-001 | Describes a removed check | Reword |

## Docs-Impact Verdict

- Docs impact: `Yes`
- Why: CR-001. The other docs changed here match the code
- Files or areas likely affected: `autobyteus-ts/docs/agent_memory_design.md`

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
| 10 | Cleanup Completeness | 9.5 | CR-001 |
| 11 | Tests And API/E2E Readiness | 8 | CR-002 |

Overall: 9.8. Category 11 is below the 9.2 bar.

## Findings

### CR-002 — The new column breaks 15 existing migration tests

- Severity and category: `Medium`, category 11. Candidate C-1, scenario S-1
- Protects: UC-006, AC-010 (existing usage records survive the upgrade)
- Problem: these tests build their database from a fixed list of Prisma migrations that stops at `20261009120000_token_meter_context_readings`. The current Prisma client also writes `compacted_since_latest_prompt`, so they fail with "The column … does not exist in the current database". The product is not affected, because startup applies every Prisma migration first. While they are red, they can't catch a real upgrade defect
- Where the list is:
  - `autobyteus-server-ts/tests/app-data-migrations/token-usage-run-records-v1/token-usage-run-records-v1-app-data-migration.test.ts:19-30` (4 failures)
  - `autobyteus-server-ts/tests/app-data-migrations/token-usage-run-records-v1/token-usage-run-records-v1-source-token-decoding.test.ts:18-29` (1 failure)
  - `autobyteus-server-ts/tests/helpers/org-family-migration-fixtures.ts:40` (8 failures in `agent-org-history-candidate-safety.test.ts`, 2 in `agent-org-token-batch-boundaries.integration.test.ts`)
- Why it was missed: the handoff's search found these files, but the Test Impact Plan marked them `Still Valid` and no recorded check ran them
- Required action: add `20261219120000_token_usage_compacted_since_latest_prompt` to the three lists. Correct the plan's decision for these files. Run `tests/app-data-migrations` and record it; only the seven registration-order failures of F-003 may remain. Temporary copies with this one addition passed (checks D and E)
- Classification and owner: `Local Fix`, implementation

### CR-001 — A doc sentence still names the removed target check

- Severity and category: `Low`, category 10. Candidate C-2
- Protects: REQ-001's documented rule
- Problem: `autobyteus-ts/docs/agent_memory_design.md:205-206` says that for `no_recent` "acceptance checks the input budget instead of the target". Acceptance no longer checks the target for any plan, as the same section says at lines 215-220
- Required action: say that acceptance checks the input budget
- Classification and owner: `Local Fix`, implementation, in the same round. It would not fail the review alone

## Follow-ups

- Follow-ups this review added: F-003 (urgent: eight server tests that already fail on the base commit)

## Classification

`Local Fix`, implementation-owned.

## Recommended Recipient

`/implementation_engineer`. The fix returns through code review before API/E2E.

## Residual Risks

- AC-008 latency, reload, restart and real reconnect are not yet shown in the running app
- 52 integration tests in `application-backend` and `file-explorer` could not run here, because Brief Studio and the worker and watcher entrypoints are not built in this worktree. None of their errors names this change. API/E2E should run them after a build
- The rest of `autobyteus-ts`, the remaining web specs, and e2e were not run in this review

## Latest Authoritative Result

- Review Decision: `Fail`
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 9.8/10; category 10 at 9.5 (CR-001), category 11 at 8 (CR-002)
- Failure Origin: N/A
- Recommended Recipient: `/implementation_engineer`
- Notes: no product defect found. Checks this review ran: [CRR-001 checks](evidence/CRR-001-checks.txt)
