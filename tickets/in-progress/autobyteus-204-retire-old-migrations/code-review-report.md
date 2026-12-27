# Code Review Report

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Ticket folder (all paths below are relative to it unless they name a package): `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-204-retire-old-migrations/tickets/in-progress/autobyteus-204-retire-old-migrations`
- Requirements Doc Reviewed As Context: `requirements-doc.md`
- Investigation Notes Reviewed As Context: `investigation-notes.md`, only as cited by the design and the handoff; not read as a whole
- Solution Revision Record Reviewed As Context: `solution-revision-record.md`
- Design Spec Reviewed As Context: `design-spec.md`
- Supplemental Task Artifacts Reviewed As Context: `solution-handoff.md`, `follow-ups.md`, `release-notes.md`, `evidence/retired-ids-v1.5.14.json`
- Relevant Solution Revision IDs: SR-002, SR-004, SR-005, SR-006
- Design Review Report Reviewed As Context: `design-review-report.md`
- Architecture Review Revision Record Reviewed As Context: not opened (one passed result, in the report)
- Relevant Architecture Review Revision IDs: ARCH-REV-002
- Implementation Handoff Reviewed As Context: `implementation-handoff.md`
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: IR-001
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: CRR-001
- Current Review Round: 1
- Review Scope: `Full Review`
- Review Scope Evidence (round >1): N/A
- Trigger: implementation complete (IR-001)
- Prior Review Round Reviewed: none
- Latest Authoritative Round: 1
- Failure-origin and delivery re-entry fields: N/A

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: confirmed. 627 files, and the startup path of every install.

## Review Scope

- Changed implementation and behavior reviewed: `71303c6224..a7187cde8a` (code and tests final at `d34a4c6e44`): 72 migrations and their frozen layer removed, four waiting states removed, v1.5.14 documented as the oldest version that updates directly, two test repairs.
- Files / areas reviewed: every modified or moved file outside `tickets/` (194: server source, web, scripts, documents, tests) read in the diff. Deleted files were not read one by one; they were checked by script (below).
- Checks run by this review:
  - the 72 retired IDs equal the order file of tag v1.5.14 exactly; the order file at HEAD is the base minus those 72, ten left, same order;
  - a search of every tracked file for the 72 IDs, 39 folder names, removed file names and removed exports;
  - identifiers used at the base and unused at HEAD, over all packages; packages imported at the base and no longer imported;
  - broken links and anchors in documents, base against HEAD: 8 before, 8 after, none new;
  - `node scripts/module-cycles/check.mjs --base 71303c6224`; `pnpm check:test-catalog`; `scripts/check_secrets.sh 71303c6224..HEAD`;
  - `git merge-tree` with `origin/personal`: no conflict (one new commit there, documents only, no new migration).
- Explicit exclusions: no recorded test was run again (no code changed after the runs). The two untracked `*/dist/` folders are build output.

## Use Cases And Behavior Basis

- Approved requirements basis understood: yes (UC-001 to UC-004, REQ-001 to REQ-007, AC-001 to AC-009).
- Design spec's use cases and production paths verified against the implementation: yes (DS-001 to DS-003).
- Design review report and round confirmed: ARCH-REV-002, Pass.
- Behavior-basis status: `Confirmed`
- Changed or newly discovered behavior, if any: none
- Remaining material ambiguity, if any: none

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Or Newly Discovered Supported Behavior Evidence |
| --- | --- | --- | --- |
| UC-001 | Confirmed | `server-runtime.ts:159-195` marks capabilities pending, runs the ten, applies readiness, then rebuilds the run index and builds and listens. The standalone host does the same (`start-standalone-application-host.ts:137-159`). With the gates gone, nothing is served before the migrations have run | |
| UC-002 | Confirmed | The registry holds ten definitions in released order. Readers are unchanged except for the removed gate checks. The runner neither reads nor deletes ledger rows of removed IDs. `token_usage_history` is still held by `20261223_token_usage_earlier_usage_rows`, `application_storage` by `20261204_application_short_folders` | |
| UC-003 | Confirmed | `AppDataMigrationRunner` lists and retries registered definitions only; an unknown ID is refused. New runner case proves both | |
| UC-004 | Confirmed | Documents only: `RELEASE.md` "Oldest Version That Updates Directly", the migration guideline, the release notes. No code deletes or changes older data (REQ-006) | |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related Use-Case / Contract IDs | Kind | Actor / Initiator | Coherent Goal Or Governing Event | Supported Entry Surface / Event | Scenario Shape | Forward Production Path / Lifecycle | Expected Outcome / Consequence | Independent Evidence | Scenario Validity | Review Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S-1 | UC-001 | User | A new user | Starts a new install | App or server start | Normal | Runner on empty data, readiness, listen | All ten succeed, everything works | Requirements, IMP-09 | Supported Normal Scenario | Use |
| S-2 | UC-002 | User | An existing user on v1.5.14 or later | Updates the app | App update and start | Normal | Same; old ledger rows stay | Data stays readable, features work | Requirements | Supported Normal Scenario | Use |
| S-3 | UC-003 | User | An existing user | Retries a migration in Settings | Settings, Migrations | Normal | GraphQL, runner | Only existing migrations listed; others refused | Requirements | Supported Normal Scenario | Use |
| C-1 | Core Principle 17, REQ-001, REQ-003 | Contract | — | Code, comments and documents that only the removed parts needed go with them | — | Normal | — | No leftover | Requirements, skill | Supported Normal Scenario | Use |
| C-2 | Test catalog rule | Contract | — | Each changed test is in a picked group of the Test Impact Plan | — | Normal | — | Plan matches the diff | `TEST-CATALOG.md`, skill | Supported Normal Scenario | Use |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract ID | Reality Check | Forward Path / Lifecycle / Consequence | Evidence | Disposition | Scope, if promoted | Reason / Proportionate Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| CG-1 | `PeerRelayOutcome` `notSent.reason` is written and never read | C-1 | Contract observation, no user journey | This change removed the only code that read it | `peer-relay-client.ts:29,50`; `provider-relay-peer-forwarder.ts:97` | Promote | This ticket | CR-001. Two lines |
| CG-2 | `run_history.md` still describes the removed summary writer | C-1 | Contract observation | A reader looks for a class that is gone | `docs/modules/run_history.md:545-547` | Promote | This ticket | CR-002 |
| CG-3 | Leftovers of removed gate calls in five test files | C-1 | Contract observation | Comments explain a line that is gone; one unused import | See CR-003 | Promote | This ticket | CR-003 |
| CG-4 | A changed test's group is not in the Test Impact Plan | C-2 | Contract observation | The plan says no other group is affected | See CR-004 | Promote | This ticket | CR-004 |
| CG-5 | `ApplicationShortFoldersPredecessorClass` is read by its test only | C-1 | — | Same on the base; the guideline's documented convention | Guideline section 4 | Reject | — | Unchanged here and documented |
| CG-6 | `faithful-upgrade-ledger.ts` has no importer | C-1 | — | `TESTING.md` prescribes it for every test that starts on released data | `TESTING.md:718-726`, IMP-04 | Reject | — | Recorded deviation, its reason holds: the next such test needs it |
| CG-7 | A failed `20260819_token_usage_run_records_v1` is no longer retried | UC-002 | Needs an install whose migration failed; follows from the approved cut | v1.5.21 still offers the retry | Requirements, design review | Reject | — | Approved consequence |
| CG-8 | A newer app shows a general cause for an older node that answers 503 | — | Two versions running together | — | `DESIGN.md` rule 9 | Reject | — | Not supported by the project |
| CG-9 | Methods already uncalled at the base, whose last callers were frozen copies | C-1 | Contract observation | In files this change does not touch | FU-005 | Promote | Follow-up | Outside the touched files |
| CG-10 | Documents that describe `TeamExecutionAddress` | C-1 | Contract observation | Already stale at the base | FU-006 | Promote | Follow-up | Not made untrue by this change |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness of each use case's changed path | 1 | Pass | Table above. The two reworded messages (`token-usage-run-store.ts`, `agent-run-history-catalog-service.ts`) say what failed and no longer name a removed step | |
| Matches approved behavior-defining supplements | 1 | N/A | None | |
| Data contract followed | 2 | Pass | No stored shape changed. On the wire only the removed codes went | |
| Persisted-data decision followed | 2 | Pass | `Not Affected`: no migration and no fallback added | |
| Reusable owned structures | 2 | Pass | None added | |
| Shared structures tight | 2 | Pass | `AppDataCapability` is reduced to its two live values. The unread `reason` is dead code and is scored once, in category 10 | |
| Spines preserved | 3 | Pass | Startup order unchanged in both hosts | |
| Off-spine concerns | 3 | Pass | | |
| Design health assessment preserved | 4 | Pass | Three process-wide flags removed, none added | |
| Ownership boundaries | 4 | Pass | The runner still owns readiness; `app-data-capability-readiness.ts` still applies it | |
| Existing capability reuse | 4 | Pass | | |
| Repeated coordination | 4 | Pass | Fewer callers check a gate | |
| No duplication | 4 | Pass | | |
| Empty indirection | 4 | Pass | | |
| Authoritative Boundary Rule | 4 | Pass | No new bypass | |
| Dependency graph | 5 | Pass | Checker against `71303c6224`: `new reciprocal folder pairs: 0`, 3 gone, server edges at depth 3 2672 to 2499, `exit 0` | |
| Visible dependencies | 5 | Pass | None added | |
| Interface clarity | 6 | Pass | `NodeIdentityService`, the Memory Sync stores and the Project store lose a hidden precondition | |
| Separation of concerns | 7 | Pass | | |
| File placement | 7 | Pass | No file added; two fixtures moved next to their users | |
| Layout judgment | 7 | Pass | | |
| Naming | 8 | Pass | Moved fixture `released-team-run-tree-with-retired-runtime-kinds.json` says what it is | |
| Patch-on-patch control | 9 | Pass | | |
| Test scenarios and assertions clear | 11 | Pass | Shape 12 proves the refusal code and close code, then the opening after the retry; it passed on the base first (IMP-00). The ten kept migrations' assertions are unchanged but for two about removed ones | |
| Fixtures and helpers | 11 | Pass | `ContextFileProcessFixture.send` waits on the member's own stream, as the app reads it; `releasedFormat` leaves the builder's default output identical (IMP-16) | |
| No stale or compatibility-only tests | 11 | Pass | Served-path proof of OC-14 moved to OC-02 on current data, for all three routes | |
| Test Plan: changes outside the picked groups | 11 | Fail | `app-catalog` is missing (CR-004) | Add it |
| Test Plan: placement and names | 11 | Pass | No test added or moved; two renamed suites say what they now prove | |
| Test Plan: catalog | 11 | Pass | `3726 test files in 66 groups … OK` | |
| API/E2E readiness | 11 | Pass | The handoff names what is left: AC-003, AC-007, parts of AC-002, AC-005, AC-006 | |

## Source File Size And Structure Audit

No changed source file has more than 500 non-empty lines, and none grew past a limit: the change is almost only deletions. The two central ones:

| Source File | Before | After | `>500` | `>220` Delta | SoC / Ownership | Placement | Preliminary Classification | Required Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `autobyteus-server-ts/src/app-data-migrations/app-data-migration-registry.ts` | 302 | 126 | Pass | Pass | Pass | Pass | — | None |
| `autobyteus-server-ts/src/config/app-config.ts` | 487 | 480 | Pass | Pass | Pass | Pass | — | None |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | Pass | None added |
| No legacy old-behavior retention in changed scope | Pass | Hard cut, as approved |
| Dead code removed in the touched files and modules | Fail | CR-001, CR-003 |

## Dead / Obsolete / Legacy Items Requiring Removal

| Item / Path | Type | Evidence | Why It Must Be Removed | Required Action |
| --- | --- | --- | --- | --- |
| `notSent.reason`, `autobyteus-server-ts/src/remote-collaboration/channel/peer-relay-client.ts:29,50` | DeadCode | No reader in `src`, tests or web | It suggests a choice that no longer exists | CR-001 |
| Unused `beforeEach` import, `autobyteus-server-ts/tests/unit/memory-sync/memory-sync-local-fixes.test.ts:5` | DeadCode | Its one use was the removed gate call | Leftover of this change | CR-003 |

## Docs-Impact Verdict

- Docs impact: `Yes`
- Why: the documents are part of this change and are complete, except for one paragraph (CR-002).
- Files or areas likely affected: `autobyteus-server-ts/docs/modules/run_history.md`

## Additional Material Premise Validation

### Upstream Design-Review Material-Premise Decisions

None changed.

New or reclassified: `None`

## Review Scorecard (Mandatory)

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Runtime Correctness And Behavioral Fidelity` | 10 | |
| 2 | `Data Contract And Data-Model Tightness` | 10 | |
| 3 | `Data-Flow Spine Clarity And Preservation` | 10 | |
| 4 | `Ownership Clarity And Boundary Encapsulation` | 10 | |
| 5 | `Dependency Graph And Direction` | 10 | |
| 6 | `API / Interface / Query / Command Clarity` | 10 | |
| 7 | `Separation Of Concerns And File Placement` | 10 | |
| 8 | `Naming Quality And Local Readability` | 10 | |
| 9 | `No Backward-Compatibility / No Legacy Retention` | 10 | |
| 10 | `Cleanup Completeness` | 8 | CR-001, CR-002, CR-003 |
| 11 | `Tests And API/E2E Readiness` | 9.5 | CR-004 |

- Pass bar: `9.2` in every category. Category 10 is below it.
- Overall: `9.8`

## Findings

### CR-001: a relay outcome keeps a field that nothing reads any more

- Severity: `Medium`, category 10 (dead code left in a touched file)
- Protects: REQ-003 and Core Principle 17; CG-1
- Problem: `PeerRelayOutcome`'s `notSent` case still carries `reason: "peerNotPaired"` (`autobyteus-server-ts/src/remote-collaboration/channel/peer-relay-client.ts:29`, written at `:50`). On the base the forwarder read it to choose between two texts. This change removed the other value and that choice, so `provider-relay-peer-forwarder.ts:97` now looks at `kind` only. No source or test reads `reason`.
- Required action: remove the field from the type and from the returned value. If the meaning should stay visible, one comment on the `notSent` case is enough. The design's Interface Boundary Mapping (`design-spec.md:180`) says the field keeps only `peerNotPaired`; it gives no reason to keep it, and no behavior depends on it, so record this as a small deviation in the handoff. No design revision is needed.
- Classification and owner: `Local Fix`, implementation

### CR-002: `run_history.md` still describes the removed summary writer

- Severity: `Low`, category 10
- Protects: REQ-001 and Core Principle 17; CG-2
- Problem: `autobyteus-server-ts/docs/modules/run_history.md:545-547` says the AgentOrg catalog "supplies a strict row snapshot to `AgentOrgRunHistorySummaryWriter`" and that a first write is "strictly reread before the catalog adopts it". That class was in the removed frozen layer only; this change removed its other mention (line 20 on the base). Today the catalog core writes the rows through `AgentOrgRunHistoryIndexStore.writeIndex`, which writes atomically and rereads nothing.
- Required action: correct these two sentences to what the catalog core and the index store do. The rest of the paragraph, about `atomicWriteJsonFile`, can stay.
- Classification and owner: `Local Fix`, implementation

### CR-003: leftovers of the removed gate calls in tests

- Severity: `Low`, category 10
- Protects: REQ-003 and Core Principle 17; CG-3
- Problem: four end-to-end tests keep the comment "Memory Sync's stored names are current in this fresh data (autobyteus-290 `memory_sync`)." above a line that is gone, and it names a capability that is gone: `autobyteus-server-ts/tests/e2e/memory-sync/memory-sync-api.e2e.test.ts:100`, `tests/e2e/memory/memory/imported-team-memory-graphql.e2e.test.ts:45`, `memory-collaboration-graphql.e2e.test.ts:112`, `memory-view-graphql.e2e.test.ts:36`. `tests/unit/memory-sync/memory-sync-local-fixes.test.ts:5` still imports `beforeEach`, which only the removed call used.
- Required action: delete the four comments and the import.
- Classification and owner: `Local Fix`, implementation

### CR-004: the Test Impact Plan misses the group `app-catalog`

- Severity: `Low`, category 11
- Protects: the project's test catalog rule; CG-4
- Problem: the change edits `autobyteus-server-ts/tests/unit/application-packages/application-package-root-settings-store.test.ts` (removal of `getAdditionalApplicationPackageRoots`). It belongs to `app-catalog`, which is not among the picked groups, while the plan says every other group is unaffected. The test itself ran and passed in IMP-02.
- Required action: add the group and this test's decision to the plan in `implementation-handoff.md`. No new run is needed for it.
- Classification and owner: `Local Fix`, implementation

## Follow-ups

- Follow-ups this review added: FU-005, FU-006

## Classification

- `Local Fix`

## Recommended Recipient

- `/implementation_engineer`

## Residual Risks

- No current reader is proved against data a released v1.5.14 server wrote (AC-003). This is the most important check left to API/E2E.
- Also left to API/E2E: AC-007 (older data opened once with v1.5.21), AC-002 on the standalone host, AC-006 through GraphQL, AC-005 between peers and in the web app.

## Latest Authoritative Result

- Review Decision: `Fail`
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall `9.8/10`; category 10: `8` (CR-001, CR-002, CR-003); category 11: `9.5` (CR-004)
- Failure Origin (when applicable): N/A
- Recommended Recipient (when applicable): `/implementation_engineer`
- Notes: behavior, structure and dependencies are right. What is left is a few lines of cleanup.
