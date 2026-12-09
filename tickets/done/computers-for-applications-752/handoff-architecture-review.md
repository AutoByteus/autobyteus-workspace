# Handoff: architecture review, autobyteus-752 "Computers for applications" (SR-002)

- From: Solution Designer, 2026-12-08
- To: `/architecture_reviewer` (rule: Architecture Design Complete, task_size=Large, architectural_risk=High)
- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/computers-for-applications-752`
- Branch: `codex/computers-for-applications-752`, base `origin/personal` `7d7e6b621d` (no code changed yet)
- Ticket folder: `tickets/in-progress/computers-for-applications-752/`

## Package

| File | What |
| --- | --- |
| `requirements-doc.md` | Approved by the founder 2026-12-08 (SR-001): REQ-001–014, AC-001–011, QR-001–004, DEC-001–008 |
| `investigation-notes.md` | Evidence, including "Architecture Investigation Findings" and "Prototype" |
| `design-spec.md` | SR-002: data contract C1–C5 and its validation, spines DS-001–DS-010, **Spine Validation Per Use Case**, **Ownership Validation O-1–O-16**, file mapping, sequence |
| `solution-revision-record.md` | SR-001, SR-002 |
| `follow-ups.md` | FU-752-01–03 |
| `prototype/` | The page contract with the real `autobyteus/chrome-vnc:1.5.0` and noVNC in an opaque-origin page (`run.log`, `server.log`) |

## What the founder asked for this round

"Do the design and create the data flow spine for each use case, then validate it, validate the ownership as well;
make sure that we have really good ownership, no overlapping of ownership … after it passes you can send for review."
The two sections he asked for are in `design-spec.md`: *Spine Validation Per Use Case* (timer spines included: idle
sweep and start sweep) and *Ownership Validation* (two overlaps found and removed: O-12 close codes, O-13 record
projection).

## Classification

- Large: four packages, a new server area, page routes, engine path, compositions, a demo application.
- High: new public SDK contracts and events, a new security boundary (a page reaching a computer's screen; a backend
  removing computers), lifecycle change (Stop and package removal remove computers; the start sweep now starts after the
  application side subscribes), node-access route change.

## Points that most need an independent look

1. Ownership of "which application a computer belongs to" is derived (`createdByRunId` → run lookup) in one place
   (`StudioApplicationComputerService.ownerOf`), never stored (O-4); the lookup's "no row" as the explicit "user's own
   computer" answer (Task Design Health Assessment, *Behavior by absence*).
2. No bootstrap change: the SDK derives the page's computer URLs from `backendBaseUrl` and
   `agentCommunicationWebSocketBaseUrl` (C3), because pages built with SDK ≤ 0.1.2 reject any new bootstrap key (QR-002).
3. The manager announces `ready`/`removed(reason)` to a listener the runtime subscribes; `computers` never depends on
   applications; the start sweep moves behind the subscription (DS-009, DS-010).
4. Two screen routes for one capability: gates compared (O-5).
5. Removal reasons and where each is produced (DS-004); `application_removed` produces no event.

## After the review

The Task requires the founder's approval of the design before anything is built. On **Pass**, report to the Solution
Designer (run this handoff came from); do not start implementation. On **Fail**, report the findings to the Solution
Designer as usual.

## Round 2 (SR-003), 2026-12-08

ARCH-REV-001 failed at 9.3 with AR-001–AR-004. All four are addressed in `design-spec.md` (SR-003); the summary per
finding is in `solution-revision-record.md` SR-003. Where to look:

- AR-001: Data Contract → "Identities, relationships, invariants" (the lifecycle rule), Ownership Validation O-8, Spine
  Validation (row "UC-007 / UC-006 with a `starting` computer"), Final File Responsibility Mapping (`computer-manager.ts`,
  `computer-refusal.ts`), Change Sequence step 7 (required tests), Terminology (removal reasons), Risks.
- AR-002: C4 "What `list()` throws", C3 (null agent-communication base), step 7 (SDK test).
- AR-003: O-12, Removal plan, file mapping (`src/api/websocket/computer-desktop-closes.ts`).
- AR-004: DS-002, Interface Boundary Mapping (`desktopOf` → `ApplicationComputerDesktop`), file mapping row for
  `api/websocket/index.ts` (shared `DesktopViewers`, log label `application-computer-desktop`).

Same as before: on Pass, report to the Solution Designer; the founder approves the design before building.

## Round 3 (SR-004), 2026-12-09: run deletion

The base refresh merged autobyteus-80 into the branch (merge commit 45a8905c9a, `origin/personal` 098398976e). 80's
`agentExecution.delete` → `ApplicationOrchestrationHostService.deleteRunBinding` deletes the binding's run lookup rows.
752 derives a computer's application from exactly those rows, so after a delete the run's computers ran on with no
owner. Implementation confirmed this with a probe: `evidence/implementation/IMP-13-*`.

The fix is decided as DEC-010 (a): the delete removes the binding's computers first. This is a requirements delta
within DEC-004 / REQ-001, approved by me, and the founder is informed. Where to look:

- requirements-doc.md: REQ-006 (one more unreported case), REQ-010, AC-012, DEC-010.
- design-spec.md:
  - "Identities, relationships, invariants": the new invariant "a binding's lookup rows are deleted only after its
    computers are removed";
  - DS-011 (inventory and narrative), the walk row "UC-007 run deleted", O-17;
  - Interface Boundary Mapping: `removeBindingComputers`;
  - Terminology: `run_deleted`, internal;
  - file mapping: `application-orchestration-host-service.ts`, both services, `computer-lifecycle.ts`;
  - step 7: required tests and docs; Risks.
- solution-revision-record.md: SR-004.

Points for an independent look:

1. Placement of the step: after the run removal succeeded, before `deleteBindingLookups`. If a removal fails, the
   delete rejects and keeps the rows and the binding; a repeated delete finishes, using 80's own partial-delete rule.
2. O-17: 80's delete stays the one owner of its order; the service decides which computers; the lookup store learns
   nothing about computers.
3. No event for `run_deleted`. The public contract C1–C5 is unchanged.
4. Wiring: the service is built before the orchestration services (`build-application-platform-runtime.ts:110`), as
   for run control.

The public contract is unchanged. Implementation's merge state and its rerun on 45a8905c9a are in its message; the
source review waits for this round. On Pass, report to the Solution Designer (the founder's standing rule: a Pass is
the design approval). I then release the revision to implementation.

## Round 4 (SR-005), 2026-12-09: AR-006

AR-006 is resolved with your option (a): one owner, one rule.

- The rule: in the serialized step that writes the record, `ComputerManager.create` refuses a caller whose run has
  ended, with `COMPUTER_RUN_ENDED`, and writes nothing.
- `isRunActive` is injected by the composition root:
  - agent runs through `AgentRunManager.hasActiveRun`;
  - a team member run only while its team run is active (implementation verifies where member runs are registered).
- `listComputers` reads through the serialized tail. So a remover that lists after the run's end sees every record
  whose check passed before that end.

Where to look in `design-spec.md`:

- the lifecycle rule (bullets "Record write", "Listing sees every write", "`isRunActive`");
- the walk rows "UC-007 / UC-006 with a `starting` computer" and "UC-007 run deleted";
- the Change Scope and escalation trigger, which name the two additive exceptions to the 739 tool contract;
- the file mapping (manager, `computer-refusal.ts`, `computer-composition.ts`);
- the step 7 tests: hold a `create` before its record write, then delete or Stop; a team member; an unaffected active
  run; a record written before the end is found;
- the Risks: run activity is checked only at the record write; a check at every `update` was rejected.

The summary is SR-005 in `solution-revision-record.md`. Intended behavior is unchanged, so this keeps what DEC-004 and
DEC-010 promise. On Pass, report to the Solution Designer.

## Round 5 (SR-006), 2026-12-09: design-path alignment

The skill update asked for a stricter design path, and the founder asked me to follow it. I re-walked the design. Two
findings are my own, and a review of them is needed before implementation builds them:

1. **A module cycle.** `application-orchestration` imported `application-computers`: run control, catalog transition
   and 80's host service used `ApplicationComputerService`. `application-computers` imports `application-orchestration`:
   the lookup store, ingress, startup gate and binding store. ARCH-REV-004's madge run was file-level.
   - The fix is the asker-owned port `ApplicationComputerRemoval` in
     `application-orchestration/domain/application-computer-removal.ts`. `ApplicationComputerService` extends it.
   - The orchestration side imports only the port, and the edge `application-orchestration/** → application-computers/**`
     is forbidden.
   - Please check the module graph, not only files.
2. **The `isRunActive` premise** (design case 22): the run leaves the activation registry before its termination call
   resolves, on every runtime kind. The lines read so far are cited, and implementation must prove it per runtime kind or
   return to design. Please judge whether that is enough, or whether the design must name each runtime's order now.

Also new, recording only (no behavior change):
- UC statuses and UC-010–UC-013 in the requirements;
- in `design-spec.md`: Use Cases And Production Paths, the Ownership Map under fixed headings, Ownership Overlap Check
  pass 2, the Dependency Rules table with contracts and Principle 13 wiring, Structural Triggers, the Reuse check, Kept
  files and the Design Walk;
- this ticket's design cases in `docs/design-cases.md` (Cases 5, 10 and 22, and new Case 45).

On Pass, report to the Solution Designer.
