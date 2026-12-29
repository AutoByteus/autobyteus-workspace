# Code Review Report — autobyteus-152 `dead-exports-sweep-4` (Round 35)

## Review Round Meta

- **Review entry point:** `Implementation Review`, round 1, `CRR-001`. Prior result: N/A.
- **Review scope:** `Full Review` of `7c1708ef9f..f6f5405ba5` outside `tickets/`: 28 files, +193/−234 (source 20 files, +33/−94). Head `a99b29d0c8` adds only ticket documents.
- **Reviewed as context:** requirements doc and design spec (SR-003, figures SR-004), investigation notes (E1–E16), design review report (ARCH-REV-002, Pass), implementation handoff and record (IR-001), evidence SD-01 to SD-06 and IMP-01 to IMP-15.
- **Base:** `origin/personal` is 2 commits further (`4e280e8809`): SDK package versions and one document, no file of this change.
- **API/E2E and delivery inputs:** N/A.

## Routing Classification Review

- **Small / Low, confirmed.** The source files only lose code that nothing in production uses. No stored data, contract, build input or folder pair changes.
- **Route:** Implementation Review, by the user's standing rule for this round.

## Use Cases And Behavior Basis

Behavior-basis status: `Confirmed`. No new or contradicted behavior.

| UC | Status | Evidence in the code |
| --- | --- | --- |
| UC-001 | Confirmed | Each removed name has no user left in `src`, tests, docs or scripts. The hits that stay have a reader or a reason (E9), and I agree with each |
| UC-002 | Confirmed | The three definition services read only `id`, `definition`, `issue` and `location` of a store entry. The reloader uses 1000 and 3000 ms and its own folder check, which were its defaults; no production caller passed other values |
| UC-003 | Confirmed | The two removed listeners only settled the removed promise. The `ready` listener that schedules the catch-up and the `error` listener that marks the watch unavailable stay, in the same order, so an `error` event still has a handler. The delay is the same 300 ms |
| UC-004 | Confirmed | All four callers of `parseOrgMd` pass the path, so the first message is unchanged. `code` and `name` stay, and the client still gets the code (`agent-org-definition.ts:121`) |

## Supported Product Scenario Gate

`Pass`. No finding rests on a scenario.

### Candidate Finding And Mechanism Gate

| ID | Observation | Contract | Reality Check | Evidence | Disposition | Reason |
| --- | --- | --- | --- | --- | --- | --- |
| C-1 | The implementer's extra commit `51170bb4f2` in three test files | Principle 17 | N/A, structural | Diff read | Reject | The removal is right. See "Two Questions" |
| C-2 | Fixture parameters that always get the same literal, and a partial fake | Principle 17 | N/A, structural | `teamId`, `team`, the processors test | Reject | Not dead code. See "Two Questions" |
| C-3 | Production options that only tests set: `createWatcher`, the watcher's `createParentFolderWatch`, `logger` | DESIGN.md rule 11, DEC-005 | N/A, structural | Constructors read | Reject | They stand for the operating system's events and the console, which a test cannot produce reliably. Decided in the approved requirements |
| C-4 | No unit test fails when `close()` no longer sets `closed` | REQ-003 | N/A, structural | My fault run, on the change and on the base | Reject | The base's test misses it too, so no check was lost. Closing also raises each entry's generation, which stops late events by itself |
| C-5 | The reloader's unit test now reads the real disk under a fake clock | REQ-003 | N/A, structural | Ten runs of both suites under CPU load | Reject | All ten passed |

## Structural / Design Checks

| Check | Cat. | Result | Evidence |
| --- | --- | --- | --- |
| Runtime correctness | 1 | Pass | Table above; emitted JavaScript differs only as AC-002 says (IMP-02) |
| Supplemental artifacts | 1 | Pass | The source part is SD-01 unmodified |
| Data contract; persisted data | 2 | N/A | Nothing stored or exchanged changes |
| Reusable structures; shape tightness | 2 | Pass | The store entry and the source paths lose fields nobody read |
| Spines; off-spine concerns | 3 | Pass | Same path: watcher, reloader, store, services |
| Design health; ownership; reuse; coordination; duplication | 4 | Pass | One service method for a full reload is left. The reloader is still the store's only writer. Two copies of the folder-name rule are FU-002 |
| Empty indirection; Authoritative Boundary Rule | 4 | Pass | A pass-through (`getDefinition`) and an option that was only forwarded are gone |
| Dependency graph; visible dependencies | 5 | Pass | IMP-03: 75/217/248, 0 new pairs, no finding |
| Interface clarity | 6 | Pass | `parseOrgMd` requires the path it always got; the option types show only what can be set |
| Separation, placement, layout | 7 | Pass | No file moves; every source file only shrinks |
| Naming | 8 | Pass | `SETTLE_QUIET_MS`, `SETTLE_CAP_MS` and `isRootPresent` lose "default", which no longer applied |
| Patch-on-patch | 9 | Pass | None |
| Test clarity, reuse, stale tests | 11 | Pass | See "Tests" |
| Test plan: tests outside the picked groups | 11 | Pass | None. All 8 changed tests are in the picked groups |
| Test plan: added, moved or renamed tests | 11 | Pass | None |
| Test plan: catalog and group evaluation | 11 | Pass | No entry needed; the catalog check passes (IMP-15). I agree with the three "still one feature" answers |
| API/E2E readiness | 11 | Pass | The affected suites ran on the merged tree |

**Source file size audit:** no changed source file is over 500 lines or grows. The largest is the watcher at about 400.

## Tests

- **They now check more than before.** The reloader's tests used to set their own times, so nothing checked the times production uses. Now they do. "Has a definition" is `toBeTruthy()`, so a missing entry cannot pass by accident, and the cases where the entry itself is gone say so.
- **The cap case proves the cap.** Before, its last read applied everything by itself and hid a missing cap.
- **The integration suite still proves real file events.** It waits for the watches chokidar really opens, and fails if there are none.
- **My runs at the head:**
  - the 8 changed files: 85 passed, 2 skipped (cases that root skips);
  - the reloader and watcher suites ten times under CPU load: 38 passed each time.
- **Faults I put in on purpose, each caught by a unit test:** no cap; the follow-up read five times later; the 300 ms catch-up halved. The one that was not caught is C-4.

## Legacy And Cleanup

| Check | Result | Notes |
| --- | --- | --- |
| No compatibility mechanism | Pass | None |
| No old behavior retained | Pass | None |
| Dead code removed in touched files | Pass | I read the whole diff, searched every removed name, and checked the remaining scan hits against E9. No comment or document names a removed member |

**Docs impact:** none. **Additional material premises:** None.

## Two Questions From The Implementer

1. **The extra test-only commit is right.** Five defaults that no call replaced are "options with only one value still in use", and the fake's `onError` was stored and never read. The values are unchanged, and the files are ones this ticket already edits.
2. **What was kept may stay.** `teamId("org", "t")` and `team("T")` take required values that name the fixture where it is used; there is no unused option behind them. The processors test's fake fills in the interface its service asks for, and some cases do not reach every method.

## Review Scorecard

| # | Category | Score | Open findings |
| --- | --- | --- | --- |
| 1 | Runtime Correctness And Behavioral Fidelity | 10 | – |
| 2 | Data Contract And Data-Model Tightness | 10 | – |
| 3 | Data-Flow Spine Clarity And Preservation | 10 | – |
| 4 | Ownership Clarity And Boundary Encapsulation | 10 | – |
| 5 | Dependency Graph And Direction | 10 | – |
| 6 | API / Interface / Query / Command Clarity | 10 | – |
| 7 | Separation Of Concerns And File Placement | 10 | – |
| 8 | Naming Quality And Local Readability | 10 | – |
| 9 | No Backward-Compatibility / No Legacy Retention | 10 | – |
| 10 | Cleanup Completeness | 10 | – |
| 11 | Tests And API/E2E Readiness | 10 | – |

Overall 10/10.

## Findings

None.

## Follow-ups

- Added: None. FU-001 to FU-004 stand. FU-003 (a refused new AgentOrg leaves a folder behind) is a real bug, but it is on `personal` and in a file this change does not touch.

## Classification And Recipient

- N/A (Pass). `/api_e2e_engineer` (primary), `/implementation_engineer` (informational).

## Residual Risks

- Four cases skip when run as root and were not repeated as another user on this base.
- The live GitHub import suite was not run; this change does not edit it.

## Latest Authoritative Result

- **Review decision:** `Pass` (CRR-001)
- **Entry point:** Implementation Review
- **Supported Product Scenario Gate:** Pass
- **Material-Premise Gate:** Pass
- **Score:** 10/10, every category 10
- **Recipient:** `/api_e2e_engineer`
