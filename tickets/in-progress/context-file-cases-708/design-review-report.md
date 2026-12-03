# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `/Users/normy/autobyteus_org/autobyteus-worktrees/context-file-cases-708/tickets/in-progress/context-file-cases-708/requirements-doc.md` ("Round 2": REQ-R2-1…6, AC-R2-1…6)
- Upstream Investigation Notes: `/Users/normy/autobyteus_org/autobyteus-worktrees/context-file-cases-708/tickets/in-progress/context-file-cases-708/investigation-notes.md`
- Upstream Solution Revision Record: `/Users/normy/autobyteus_org/autobyteus-worktrees/context-file-cases-708/tickets/in-progress/context-file-cases-708/solution-revision-record.md` (SR-002, SR-003, SR-004, SR-005)
- Reviewed Design Spec: `/Users/normy/autobyteus_org/autobyteus-worktrees/context-file-cases-708/tickets/in-progress/context-file-cases-708/design-spec.md`, "Round 2", "Round 2 revision after ARCH-REV-001 (SR-004)" and "Round 2 revision after ARCH-REV-002 (SR-005)"
- Supplemental Task Artifacts Reviewed: `round-2-proposal.md` (a), revised; the IMP-04 evidence
- Relevant Solution Revision IDs: SR-002, SR-003, SR-004, SR-005
- Architecture Review Revision Record: `/Users/normy/autobyteus_org/autobyteus-worktrees/context-file-cases-708/tickets/in-progress/context-file-cases-708/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-003`
- Current Review Round: 3
- Trigger: the Solution Designer's revision SR-005, 2026-12-03
- Prior Review Round Reviewed: 2 (`ARCH-REV-002`, Fail: AR-007)
- Latest Authoritative Round: 3
- Current-State Evidence Basis: branch `codex/context-file-cases-708` at `e56d372ecc` (SR-005). Rounds 1 and 2's evidence still holds; `runner.ts:171-191` (`classifyRecoveryAction`) re-read for SR-005. Opened in round 2:
  - `app-data-migration-runner.ts:45,128-178` (`inFlight` is set before `runDefinitionWithRecordLock` and cleared after the record completes; `isCurrentlyRunning` is read at `:137` and `:175`);
  - the migration definitions (41 `requiredOnStartup = true`; 20 `STARTUP_ONLY`, the rest `ANYTIME`);
  - `api/graphql/types/app-data-migrations.ts:111-115` (`runMigration` is reached only through GraphQL, after the server serves);
  - `server-runtime.ts:172-180` (`runPending` before serving);
  - `tests/unit/app-data-migrations/app-data-migration-runner.test.ts:161,275,368` (`staleRunningMs`);
  - `delegated-run-own-attachment-links/attachment-link-conversion.ts:26-44` (the two owner folders and targets);
  - `agent-org-units-own-runs-v1/org-path-rewrite.ts:11-12,118-120` (an Org Team unit moves to `agent_teams/<runId>/`, an agent unit to `agents/<runId>/`; member folders are `agent_teams/*/*`).

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Classification rationale reviewed: a runner change, a new migration that rewrites stored traces, synthetic multi-migration fixtures, and an audit. It changes stored user data and the start-up order.
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: None.

## Upstream Behavior And Production-Path Basis Confirmation

- Overall Basis Status: `Confirmed`.
- Approved requirements / intended behavior understood: Yes (REQ-R2-1…6). The founder's text now reads "on a restart, an interrupted conversion is finished first, before any later conversion runs".
- Relevant existing behavior and evidence confirmed: Yes (IMP-04).
- Scope guardrail confirmed: Yes. Released migrations stay sealed; no project rule files; nothing merges before the founder's word.
- Approved change, preserved behavior, and outside scope understood: Yes.
- Every prospective blocking `Design Impact` finding is traceable: `Yes`. None remains.
- Remaining material ambiguity: None. MP-001 is decided.
- Statements about existing code the design relies on:
  - **MP-001: "one live server process per data root".** The desktop starts no second server on the same data (`electronApplication.ts:463-464`). Studio's `runPending` runs before serving (`server-runtime.ts:172-180`). The standalone host takes its own `appDataDir` (`start-standalone-application-host.ts:125,165`). Two hand-started servers on one root are declared unsupported, and the guideline's module doc gets the sentence. Accepted.
  - **R2-a: "a `RUNNING` record that this process is not running (`inFlight` has no entry) … runs it again at once".** `inFlight` is set before the record lock and cleared after the record completes (`runner.ts:120-131`). Under MP-001 a `RUNNING` record with no `inFlight` entry was left by a gone process. Confirmed.
  - **R2-a (final, SR-005): `inFlight` is the one owner of "is it running".**
    - `runDefinitionWithRecordLock` reruns a `RUNNING` record with no `inFlight` entry.
    - `classifyRecoveryAction` gives `RUNNING` with `inFlight` → `NONE`. Without it, a `RUNNING` record gets today's answer for `FAILED`/`NOT_RUN` (`runner.ts:178-190`: `ANYTIME` → `MANUAL_RETRY`; `STARTUP_ONLY` with `requiredOnStartup` → `RESTART_TO_RETRY`).
    - The window, its constant, its option and its time check are removed, and the tests that pinned them are rewritten or deleted.
    - Confirmed. AR-007 is resolved.
  - **AR-003 table:** K1 and K3 member folders are `agent_teams/*/*` (`org-path-rewrite.ts:118-120`). A 29 Team unit becomes `agent_teams/<runId>/` and an agent unit `agents/<runId>/` (`:11-12`), so an Org agent unit falls under K2. The targets are `20261119`'s two forms (`attachment-link-conversion.ts:41-44`). Confirmed.

| Behavior ID | Kind | Design Alignment With Approved Intent | Approved Trigger / Contract And Current-State Evidence | Target Outcome / Path / Spine Coherence | Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-R2-1 (an interrupted migration finishes first; `FAILED` holds back only itself) | System | Pass | Pass (MP-001 decided) | Pass (`inFlight` the one owner; resume first, in order) | Confirmed | — |
| REQ-R2-2 (repair) | System | Pass | Pass | Pass (frozen; K1–K3; unprovable listed) | Confirmed | — |
| REQ-R2-3 (untouched installs byte-identical) | Preserved | Pass | Pass | Pass (hashed scope named) | Confirmed | — |
| REQ-R2-4 (audit) | System | Pass | Pass | Pass (selection rule, S and P sets; the pair table is built and run in implementation) | Confirmed | — |
| REQ-R2-5 (id last; order test) | Contract | Pass | Pass | Pass | Confirmed | — |
| REQ-R2-6 (release notes) | User | Pass | Pass | Pass | Confirmed | — |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose And Scope Are Clear? | Linked To Relevant Core Artifacts? | Internally Complete? | Consistent With Related Core Artifacts? | Status And Approval Applicability Are Clear? | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `round-2-proposal.md` (a) | Pass | Pass | Pass | Pass ("finished first, before any later conversion"; no "the review decides") | Pass | — |
| IMP-04 evidence | Pass | Pass | Pass | Pass | Pass | — |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment present | Pass | SR-002 | — |
| Root cause explicit and evidence-backed | Pass | IMP-04 | — |
| Refactor decision explicit | Pass | Runner rule plus a frozen repair; released migrations sealed | — |
| Supported by concrete design sections | Pass | SR-004: R2-a, R2-b, K1–K3, the audit rule | — |

## Data Contract Verdict

| Record / Message | Each Field Has A Meaning, A Writer And A Reader? | Identities, Relationships And Lifecycle Are Explicit? | Each In-Scope Flow Walked Through It, With An Example Per Case? | Checked Against Existing Data And Real Dependencies It Relies On? | The Layers Above Follow It Without Mappings, Recomputed Facts Or Second Copies? | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| Stored trace locator, old member form → current form | Pass | Pass (folder plus file; the old team id is not authority) | Pass (K1, K2, K3; cross-member and multi-match cases) | Pass (`20261119` forms; 29 folder moves) | Pass | Pass |
| Migration record | Pass (no new field) | Pass | Pass | Pass | Pass | Pass |
| Repair status | Pass (`scannedCount`, `migratedCount`, `SKIPPED` details; `SUCCEEDED_WITH_WARNINGS` when unprovable) | Pass | Pass | Pass | Pass | Pass |

## Spine Inventory Verdict

| Spine ID | Scope | Readable? | Narrative Clear? | Facade Vs Owner? | Naming? | One Owner Per Node, In Order? | Off-Spine Off Main Line? | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Start-up → `runPending` → per definition: done → skip; `RUNNING` without `inFlight` → run now; `FAILED`/`NOT_RUN` → run → later definitions | Primary | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| Repair: scan → match the old member form → prove by folder and file (K1–K3) → current locator → backup → rewrite → verify → remove backup → status | Primary | Pass | Pass | Pass | Pass | Pass | Pass | Pass |

## Boundary Encapsulation Verdict

| Boundary / Owner | Entry Point Clear? | Internals Stay Internal? | Bypass Controlled? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| The runner contract | Pass | Pass | Pass | Pass | — |
| The sealed migration area | Pass | Pass (frozen copies; no current imports) | Pass | Pass | — |

## Dependency Direction / Forbidden Shortcut Verdict

`Pass`. The repair imports only frozen copies and its own folder; serving over HTTP is the E2E proof only. Principle 16: `Pass`.

## Interface Boundary Verdict

| Interface | Subject Clear? | Singular? | Identity Explicit? | Generic Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `runPending` / `runMigration` statuses | Pass | Pass | Pass | Low | Pass |

Empty indirection check: `N/A`.

## Existing Capability / Subsystem Reuse Verdict

| Need | Checked? | Decision Sound? | New Piece Justified? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Owner proof | Pass | Pass (`20261119`'s folder plus file, `20260926`'s address forms for a Team tree) | N/A | Pass | — |
| Current-locator validation | Pass | Pass (frozen) | N/A | Pass | — |

## Subsystem / Capability-Area Allocation Verdict

`Pass`.

## Reusable Owned Structures Verdict

`Pass`.

## Shared Structure Tightness Verdict

`Pass`. Derived consumers: `N/A`. Vocabulary: `Pass`.

## File Responsibility Mapping Verdict

`Pass`.

## Subsystem / Folder / File Placement Verdict

`Pass`.

## Removal / Decommission Completeness Verdict

| Item / Area | Redundant Piece Named? | Replacement Owner Clear? | Removal Scope Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| The 15-minute stale window (`DEFAULT_STALE_RUNNING_MS`, the `staleRunningMs` option, `isCurrentlyRunning`'s time test, and the unit tests that set it) | Pass (SR-005) | Pass (`inFlight`) | Pass (`runner.test.ts:161,275,368` rewritten or deleted; new specs) | Pass | AR-007 resolved |

## Legacy / Backward-Compatibility Verdict

| Area | Compatibility Wrapper / Dual-Path / Legacy Retention Exists? | Clean-Cut Removal Is Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- |
| Old member locators | No: a registered migration converts them | Pass | Pass | — |

## Persisted-Data Transition Verdict (When Applicable)

| Area / Stored Subject | Approved Decision | Evidence Sufficient? | Choice Proportionate? | Migration Safety Is Complete? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Trace locators left old by the defect | Migration Required (the repair; the 677 backup rule; the founder at merge) | Pass | Pass | Pass (frozen; last; idempotent by matching; per-file backup, verify, remove; unprovable kept and listed) | Pass | — |

## Change / Refactor Safety Verdict

| Area | Sequence Is Realistic? | Temporary Seams Are Explicit? | Cleanup / Removal Is Explicit? | Verdict |
| --- | --- | --- | --- | --- |
| Runner, then repair, then the audit table and its late runs | Pass | Pass | Pass | Pass |

## Example Adequacy Verdict

| Topic / Area | Example Was Needed? | Example Is Present And Clear? | Bad / Avoided Shape Is Explained When Helpful? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Owner kinds | Yes | Pass (K1–K3) | Pass (the old team id is not authority) | Pass | — |
| Crash and restart | Yes | Pass | N/A | Pass | — |
| Audit | Yes | Pass (the rule, S and P sets; the known pair) | N/A | Pass | — |

## Material Premise Validation (Only When Needed)

### `MP-001` — Two live processes run app-data migrations on one data root at the same time

- Round 1: `Unclear`; it drove AR-001.
- Round 2: decided by the Solution Designer as the supported model (SR-004), with evidence: desktop 284; Docker one container per volume; the standalone host's own `appDataDir`; `runPending` before serving. Two hand-started servers on one root are declared unsupported.
- Reachability: `Not Reachable` in the supported product. It drives no machinery. It is why the stale window was removed (AR-007).

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass`

## Findings

None open. AR-001…AR-006 were resolved in ARCH-REV-002 and AR-007 in ARCH-REV-003 (see the revision record).

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Behavior Basis And Product Reality | 10 | — |
| 2 | Data Contract And Persisted-Data Transition | 10 | — |
| 3 | Data-Flow Spine Inventory and Clarity | 10 | — |
| 4 | Ownership Clarity and Boundary Encapsulation | 10 | — |
| 5 | API / Interface / Query / Command Clarity | 10 | — |
| 6 | Shared-Structure / Data-Model Tightness and Reusable Owned Structures | 10 | — |
| 7 | Separation of Concerns and File Placement | 10 | — |
| 8 | No Backward-Compatibility / No Legacy Retention | 10 | — |
| 9 | Cleanup Completeness | 10 | — |
| 10 | Design Actionability | 10 | — |

Overall: 10 / 10.

## Classification

None (Pass).

## Recommended Recipient

Implementation Engineer (`/implementation_engineer`); the Solution Designer is informed.

## Residual Risks

- **The 677 backup rule on a retry:** an interrupted repair's retry recognizes already-converted locators, and never restores a leftover backup over a current file.
- **The audit's pair table is built in implementation from the stated rule.** Code review checks that every non-prerequisite pair the rule selects has a late-run result.
- **`FAILED` holds back only itself:** a future predecessor that fails and is retried after a reshape can still skip data. The audit rule, recorded as a design case, is the guard for authors.

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass` (MP-001 decided: one live server process per data root)
- Score: overall 10 / 10; no category below 9.
- Notes:
  - The runner resumes an interrupted migration first, in order, with `inFlight` as the one owner of "is it running", and the stale window is removed.
  - The repair migration is frozen, proves each owner by folder and file (K1–K3), converts provable old member locators, lists the unprovable ones, and follows the 677 backup rule.
  - The audit selects its pairs by a stated rule.
  - Untouched installs are hashed over the user files.
  - The founder decides at merge time.
