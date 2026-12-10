# Solution Revision Record: Computers for applications (autobyteus-752)

## Revision Index

| Revision ID | Phase | Trigger / Report / Round | Finding IDs | Prior Status | Current Status | Affected Behavior / Requirement IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Requirements | Initial coherent baseline | N/A | N/A | Approved (the founder, 2026-12-08) | BEH-001–006, REQ-001–014 | Approved; DEC-001–005, DEC-007, DEC-008 decided |
| SR-002 | Design | Architecture design after approval | N/A | N/A | Failed ARCH-REV-001 (9.3) | REQ-001–014, QR-001–004 | Design spec with data contract, prototype, spines per use case and ownership validation; Large / High |
| SR-003 | Design | ARCH-REV-001 round 1 Fail | AR-001, AR-002, AR-003, AR-004 | Needs Revision | Passed ARCH-REV-002 (9.9); approved; superseded by SR-004 | REQ-006, REQ-010, QR-002, QR-004 | Lifecycle rule for removal while starting; `list()` error contract; close-code placement; names and wiring |
| SR-004 | Requirements + Design | Base refresh to 098398976e (autobyteus-80), implementation's Design Impact IMP-13 | IMP-13 | Approved (SR-003) | Failed ARCH-REV-003 (9.8, AR-006) | REQ-001, REQ-006, REQ-010, AC-012, DEC-010 | Run deletion removes the binding's computers before its ownership rows go |
| SR-005 | Design | ARCH-REV-003 round 3 Fail | AR-006 | Needs Revision | Passed ARCH-REV-004 (10); in implementation; extended by SR-006 | REQ-001, REQ-010, DEC-004, DEC-010 | Record-write check refuses a `create` whose run has ended (`COMPUTER_RUN_ENDED`); listing through the serialized tail |
| SR-006 | Requirements (evidence only) + Design | Skill update (design path: use cases with status, owners under fixed headings, overlap passes, planned dependency graph), the founder: "Read it and follow your new skill" | Module cycle (self-found); `isRunActive` premise | Approved (SR-005) | Passed ARCH-REV-005 (9.9); AR-007/AR-008 text fixed; released to implementation | UC-007, UC-010–UC-013 | `ApplicationComputerRemoval` port in orchestration; premise per runtime kind; design cases |

## Revision Entries

### SR-001 — Requirements baseline: the computer as an application platform service

- Phase and classification: Requirements, Initial Baseline
- Trigger: Project Task autobyteus-752 (the founder's GO through the PM), investigation 2026-12-08
- Triggering finding IDs: N/A
- Prior status: N/A
- Current status: requirements Ready for Approval; no design yet
- IDs affected: BEH-001–006, UC-001–009, REQ-001–014, AC-001–011, SCN-001–009, QR-001–005, DEC-001–007
- Scenario basis: SCN-001–009 proposed; SCN-003 is an explicit security edge
- Why recorded: first baseline for the founder's approval (the Task requires it before design and building)
- Canonical sections: `requirements-doc.md` (all), `investigation-notes.md` (all)
- Supplemental artifacts: None
- Product design evidence: N/A
- Intended behavior changed: N/A (baseline)
- Approval impact: pending the founder; DEC-001–004 need his answer; DEC-006 is asked at delivery
- Supplement versions: None
- Design/review basis: none yet
- Classification: N/A before design
- Handoff: none (approval first)
- Downstream impact: none yet
- Refined before approval (the founder, 2026-12-08): DEC-005 a very small demo application is built in this ticket
  (REQ-014); DEC-001 no standalone computers, a clear "needs Studio" answer instead (REQ-013, AC-009, SCN-008),
  follow-up FU-752-01.
- Remaining gaps: ASM-001 (application runs get the computer tools) is verified in architecture
- Next action: founder approval → architecture design → classification → handoff rules

### SR-002 — Design: the computer service for applications

- Phase and classification: Design, Initial Baseline
- Trigger: the founder's approval of SR-001 and his instruction (2026-12-08): "please do the design and send creates data
  flow spine for each use case afterwards validate that validates the ownership as well ... after it passes you can send
  for review"
- Current status: design `Ready` for architecture review; the founder's design approval is still required before building
  (Task)
- Contents: data contract C1–C5 validated per use case and by a prototype with the real computer image and noVNC;
  spines DS-001–DS-010; Spine Validation Per Use Case (timer spines included); Ownership Validation O-1–O-16 (two
  overlaps found and removed: close codes, record projection)
- Changes found by validation: the start sweep must start after the application side subscribes (DS-009); the screen
  view is a separate SDK entry (bundle size); the page WebSocket base comes from the agent-communication URL
- Intended behavior changed: No
- Classification: Large / High (new public contracts, security boundary, lifecycle change)
- Follow-ups: FU-752-03 added (pre-existing start-sweep race)
- Next action: architecture review per the handoff rules; on pass, the founder's design approval, then implementation

### SR-003 — Design revision after ARCH-REV-001 (round 1, Fail 9.3)

- Phase and classification: Design, Design Impact (AR-001 High, AR-002 Medium, AR-003 Low, AR-004 Low); intended behavior
  unchanged, so the founder's requirements approval stands
- AR-001: the lifecycle rule now lives in `ComputerManager`, stated in the design's Data Contract (Identities,
  relationships, invariants): `ready` only as a compare-and-set from `starting`, announced in the same serialized step;
  a removal claim `starting | ready → removing` that makes one owner of each removal; `removed` announced iff the
  claimed state was `ready` (the persisted state is the only record of it, at runtime and at the start sweep); Stop,
  package removal and backend remove remove a `starting` computer at once, no event, folders kept; the in-flight
  `create` ends `COMPUTER_REMOVED_WHILE_STARTING` with no second removal; the failed-start clean-up (`start_failed`) is
  never announced. Required unit tests listed in the Change Sequence step 7.
- AR-002: C4 defines what `list()` throws: `COMPUTERS_NEED_STUDIO` for the standalone 409, `COMPUTERS_UNAVAILABLE` for
  anything else (an older AutoByteus gives a CORS network failure); the screen view ends `connection-failed`. SDK test
  added. Goes into the iframe-contract doc.
- AR-003: shared close codes move to `src/api/websocket/computer-desktop-closes.ts`.
- AR-004: one name `desktopOf` → `ApplicationComputerDesktop`; `registerApplicationPageWebsocketRoutes` receives the
  shared `DesktopViewers` and the service; log label `application-computer-desktop`.
- Spine validation and ownership validation updated (new walk row for a `starting` computer; O-8).
- Next action: architecture review round 2
- ARCH-REV-002 (round 2): Pass 9.9. AR-005 (Low, text): Change Scope and the escalation trigger now name
  `COMPUTER_REMOVED_WHILE_STARTING` as the one additive exception to the 739 tool contract. Next: founder approval of
  the design, then implementation.
- Design approval (2026-12-08): the founder: "if architecture reviewer approves, then it's approval." Change Scope now
  states that the project rule files are not changed. Next: implementation (`handoff-implementation.md`).
- Follow-up sent early (2026-12-08): FU-752-04 (urgent: `application-sdk:verify-packed` fails with pnpm@latest 12.26.0
  under corepack 0.34.0) went to `/project_task_manager` at once. Its "Sent" column in `follow-ups.md` is set when
  API/E2E's round is committed, so its uncommitted edit is not touched.
- 2026-12-09, base moved (PM): origin/personal 098398976e carries autobyteus-80, v1.5.16-beta.2 and SDK 0.1.3. The
  npm plan (DEC-006) is now "the next AutoByteus beta carrying 752, then SDK 0.1.4"; the version is set in the SDK
  release step (RELEASE.md), not on the ticket branch. Delivery asked to refresh the base (test merge: conflicts in
  `build-studio-server.ts` and `tests/architecture/application-framework-boundaries.test.ts`) and re-run the SDK,
  contract, architecture and run-control checks. DEC-009 (sample licence) is with the founder.

### SR-004 — Run deletion (base refresh, IMP-13), 2026-12-09

- Trigger: the base refresh merged autobyteus-80 (merge commit 45a8905c9a). Its `agentExecution.delete` →
  `deleteRunBinding` deletes the binding's run lookup rows, from which 752 derives a computer's application. After a
  delete, the run's computers kept running with no owner. The page could not see them, the backend could not remove
  them, Stop did not remove them, no `computerRemoved` was sent, and they counted toward the limit of 4 for up to
  30 minutes. Implementation confirmed it with a probe on the merged tree (`evidence/implementation/IMP-13-*`).
- Requirements delta (approved by the Solution Designer within DEC-004 / REQ-001, founder informed):
  - REQ-010 adds run deletion;
  - REQ-006 adds one unreported case;
  - AC-012 and DEC-010 (option a) are new.
- Design:
  - DS-011 and O-17;
  - the invariant "a binding's lookup rows are deleted only after its computers are removed";
  - `removeBindingComputers` with the new internal reason `run_deleted`;
  - one new step in `deleteRunBinding` (after the run removal, before `deleteBindingLookups`; any failure rejects the
    delete, and a repeated delete finishes it);
  - the walk row, the required tests (the IMP-13 probe promoted), docs and a risk line.
- Not changed: the public contract (C1–C5); `run_deleted` is internal and never reaches an application.
- Classification: still Large / High. The change is a lifecycle change across 80's delete and 752's ownership, so
  architecture review round 3 checks it.
- Lesson for DESIGN.md (proposed to the founder, PRL-8): a design that derives ownership from another subsystem's
  store names every path that deletes from that store, and is re-checked when the base brings a new one.

### SR-005: Design revision after ARCH-REV-003 (round 3, Fail 9.8), 2026-12-09

- AR-006 (Medium): a `create` that was already running, but had not yet written its record, could escape Stop and run
  deletion and then start with no owner. Ending a run does not stop a tool call that is already running.
- Choice: option (a), recommended by the reviewer. In the serialized step that writes the record, `ComputerManager`
  refuses a caller whose run is no longer active, with `COMPUTER_RUN_ENDED`. `isRunActive` is injected by the
  composition root. `listComputers` reads through the serialized tail, so a remover that waited for the run's end sees
  every record that passed the check.
  - One owner and one rule close the window for every remover.
  - Intended behavior is unchanged: this keeps what DEC-004 and DEC-010 promise, so no renewed approval is needed.
  - Option (b), accepting the window, was not taken because it would weaken DEC-010.
- The 739 tool contract gets its second additive exception, `COMPUTER_RUN_ENDED`, which applies to every caller.
- Changed in the design:
  - the lifecycle rule (record write; listing; `isRunActive`, including team members);
  - the walk rows "UC-007 / UC-006 with a `starting` computer" and "UC-007 run deleted";
  - Change Scope and the escalation trigger;
  - the file mapping (manager, refusal, composition);
  - the step 7 tests;
  - the Risks.
- Lesson: the same kind as L11. A rule for a state change must cover the moments before the record exists. A tool
  call is not stopped by ending its run.
- ARCH-REV-004 (round 4): Pass 10/10; AR-001–AR-006 resolved. Approved by the founder's standing rule (a Pass is the
  design approval). Residual notes for implementation: confirm that team member runs are covered by `hasActiveRun`
  (`flat-team-agent-execution-handle.ts:212`); if not, return to design. A failed termination in `endBinding` is
  80's existing behavior, recorded as FU-752-07. Released to implementation (`handoff-implementation.md`, "SR-004/SR-005").
- 2026-12-09, after the skill update ("attach each secondary spine to the step it carries out"): the design's spine
  inventory gains the column "Attached At", and the return/event and bounded local spines name their attach point
  (DS-003, DS-004, DS-009, DS-010). This is a documentation change only: no owner, flow or behavior changes, so the
  review and the approval stand.
- 2026-12-09: DEC-009 was decided by the founder as (b): the demo `applications/computer-desk` is AGPL-3.0-only ("Demo app
  of course agpl"). Its `license` field becomes `AGPL-3.0-only` and its own LICENSE file is deleted; LICENSING.md and
  `check_licensing.py` are unchanged. Implementation applies it in its current round (the worktree is in its hands).
- 2026-12-09: DEC-006 was decided by the Solution Designer on the founder's delegation ("You decide release you are
  solution designer"). After the merge, delivery releases the next AutoByteus beta carrying 752, under RELEASE.md's
  beta checks, and then SDK 0.1.4 (`application-sdk:version 0.1.4`, the compatibility row, tag `application-sdk-v0.1.4`,
  the registry check).
- 2026-12-09, PM conditions for the DEC-006 releases (passed to delivery):
  - before tagging, send `/project_task_manager` the `origin/personal` head to cut from and wait for its go, so the cut
    does not collide with the Marketing team's cut on node 8001;
  - no node update by the team;
  - report each publication (the beta, then SDK 0.1.4) to the PM.

### SR-006 — Design-path alignment after the skill update, 2026-12-09

- Trigger: the solution-designer skill was updated (use cases first with status; owners described under fixed headings;
  overlap check in passes; planned dependency graph naming files and modules; attached secondary spines; design cases).
  The founder: "Read it and follow your new skill".
- Requirements (evidence only, no approval needed):
  - use-case statuses were added;
  - UC-010 (agent tools: Changed), UC-011 (Studio Computers tab: Passing through), UC-012 (80's run delete:
    Changed) and UC-013 (sweeps: Changed) were added.
- Design:
  - new sections: Use Cases And Production Paths; Ownership Map under fixed headings with lines; Ownership Overlap
    Check pass 2; Dependency Rules as a file and module graph with a contracts table and Principle 13 wiring;
    Structural Triggers; Reuse check; Kept files; Design Walk.
- Two findings of my own walk:
  1. **A module cycle** (Principle 11, break 1). `application-orchestration` imported `application-computers` (run
     control, catalog transition, 80's host service), and `application-computers` imports `application-orchestration`.
     The cause was an interface declared beside its implementer. The fix is the `ApplicationComputerRemoval` port in
     `application-orchestration/domain/`, which the services implement; orchestration no longer imports
     application-computers. ARCH-REV-004 had checked file level only.
  2. **The `isRunActive` premise** (design case 22). The record-write guard rests on "the run leaves the activation
     registry before its termination call resolves". The lines read so far support it, but no runtime kind has been
     shown. Implementation proves it per runtime kind, or the work returns to design.
- Design cases in `docs/design-cases.md`: AR-001 was added to Case 5, AR-006 to Case 10, the premise check to Case 22,
  and a new Case 45 (an interface declared beside its implementer). This replaces proposal PRL-8.
- Classification: still Large / High. Next: architecture review round 5, then implementation includes the port.
- ARCH-REV-005 (round 5): Pass at 9.9, with two Low findings fixed in the text:
  - AR-007: the remaining module cycles through a third module are recorded with their pre-existing closing edges, the
    walk and triggers now say "direct cycle removed", and the closing edges are follow-up FU-752-08;
  - AR-008: the `isRunActive` premise is now shown through `finishPublishedAgentRunTermination`, so one test is needed
    and no per-runtime proof.
  Case 22's note is updated, and the work is released to implementation.
- 2026-12-09, release hold: the pre-tag release smoke could not run Codex (usage limit until 2026-12-10 09:49). RELEASE.md
  allows a tag only after a passing run, or with the user's own waiver. Decision by the Solution Designer, under the
  founder's release delegation: (B) wait and rerun after the reset, then tag v1.5.16-beta.3 and SDK 0.1.4. A waiver is
  the user's under RELEASE.md, and was not taken for him. Reasons: beta.2 changed the run lifecycle and also shipped
  without a Codex check, and the last Codex pass was beta.1. The founder can still waive (option A) if he wants the beta
  tonight.
  - Added risk with (B): the rerun is Grok's third smoke run in 24 hours (about two fit in its free quota). A refusal is
    handled as a wait for Grok's rolling window, and only the founder can waive. Delivery's wait is a timer in its
    session, so the PM was asked to message delivery after 09:50.
- 2026-12-09, the release hold ended: the founder waived the check directly to delivery ("Waive for grok", then "Yesss
  skip both", Codex and Grok, for v1.5.16-beta.3). (B) is withdrawn. v1.5.16-beta.3 is tagged (release commit
  67b8e7e0bf), and SDK 0.1.4 follows when the beta is complete. The PM was told by delivery; no 09:50 message is needed.
