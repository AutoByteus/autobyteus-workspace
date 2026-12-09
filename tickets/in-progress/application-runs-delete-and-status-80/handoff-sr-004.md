# Handoff SR-004 — Architecture Design Complete, revised after ARCH-REV-001 (autobyteus-80)

- From: Solution Designer, 2026-12-09
- To: Architecture Reviewer (handoff rule: task_size Large / architectural_risk High)
- Task: autobyteus-80 in Project `project_f34a9537-07d7-449a-b78f-16368f1aa619` (assigned by `/project_task_manager`)
- Supersedes: `handoff-sr-003.md`. Answers `design-review-report.md` ARCH-REV-001 (AR-001…AR-005).

## Workspaces

Unchanged from `handoff-sr-003.md`: platform `/home/autobyteus/workspace/autobyteus-80` (branch `autobyteus-80-application-run-lifecycle`, target `personal`); Lead Radar `/home/autobyteus/workspace/autobyteus-lead-radar-80` (branch `autobyteus-80-delete-searches`, target `main`; its `node_modules` symlink is never committed).

## Package (folder `/home/autobyteus/workspace/autobyteus-80/tickets/in-progress/application-runs-delete-and-status-80/`)

- `requirements-doc.md`: Approved at SR-004. AC-006, AC-014 and SCN-010 are reworded to match preserved behavior; no intended behavior changed.
- `investigation-notes.md`: adds a fourth pass (AR-002 path and the classification of indirect readers; AR-003 recovery facts; AR-004). The inventory now lists SD-02 and the spines file (AR-005).
- `design-spec.md`: Ready, SR-004. It now has the mandatory Use Cases, Ownership Overlap Check and Design Walk sections, and carries the full deletion design.
- `use-case-spines.md`: SR-004, restructured to the updated design principles:
  - use cases with status (§3);
  - area (§4.1);
  - owner descriptions (§4.2);
  - existing-owner search (§4.3);
  - overlap check in passes (§4.4);
  - full change inventory with Keep (§6);
  - the walk (§7.1);
  - the self-check (§8);
  - review answers (§9).
- `solution-revision-record.md`: SR-001…SR-004.

## Answers to the findings

- **AR-001:** SR-002's deletion design is in the spec again, adjusted only where SR-003 and SR-004 changed it. Covered:
  - contract;
  - identities and invariants;
  - order and per-step idempotence;
  - examples and the validation walk;
  - interfaces and files;
  - the `RUN_OWNED_BY_APPLICATION` refusal;
  - Lead Radar's order;
  - developer guide content;
  - tradeoffs, risks and guidance.
- **AR-002:** `RunningAgents` owns the rule "an application's run is not running for the node's collaboration".
  - It adds `isOutsideCollaboration`, and `statusesOf` leaves app runs out.
  - This covers cross-run `deliverUnrelated` and the peer receiver (through `rootOf`), the listing and the running-run recorder.
  - The router (before a direct post) and the busy-run recorder ask it and own no rule.
  - Indirect readers through `TeamRunService`, `CollaborationRootResolver` and `placeOf` are classified in the investigation's fourth pass.
  - Before/after tests replace UNK-003.
  - Preserved: a message to an app team's team run ID still gets `TARGET_IS_TEAM_RUN`, as today.
- **AR-003:** DS-012 now includes binding recovery at startup. The invariant: the Application profile is attached in the platform build, before `recoverAfterListen`, in both hosts. Each host gets a restart test (an ATTACHED binding stays ATTACHED, and its run has the Application profile).
- **AR-004:** another app's binding ID is unknown in the caller's database, so the call resolves with nothing changed. This is stated in the Data Contract and in AC-006.
- **AR-005:** the inventory rows are added.

## Also changed, beyond the findings (please check these)

1. The overlap check found SR-002's host liveness check (`ApplicationExecutionScope.isLive`) to be a second owner of "a run must not be live to be deleted".
   - The history catalogs already refuse a live run (`agent-run-history-catalog-service.ts:275` `releaseForHistory`; `team-run-history-catalog-service.ts:137,183` `withInactiveHistoryMutation`).
   - After the merge those checks see app runs, so `isLive` is dropped. The removal's refusal becomes `delete`'s rejection.
2. The self-check I ran at the user's request (`use-case-spines.md` §8):
   - one admission owner;
   - `executionProfileKind` stamped once by the manager;
   - the supervisor builds every run service, and the platform receives `ApplicationRunAccess`;
   - no per-kind manager API;
   - split spines DS-021 and DS-022;
   - the publication-instance deviation recorded;
   - the removal list completed.

## Classification

task_size `Large`, architectural_risk `High` (unchanged).

## Not done

Nothing of the merge was built or run. The walk is a code reading; each step names the test that proves it in implementation.

## Release order (delivery only)

DEC-004 decided (user delegated it, 2026-12-09): platform merge → AutoByteus beta → SDK 0.1.3 on npm → Lead Radar merged on `main`; no Lead Radar release. The beta and the npm publish are each confirmed with the user right before they happen.
