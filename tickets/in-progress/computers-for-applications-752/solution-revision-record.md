# Solution Revision Record: Computers for applications (autobyteus-752)

## Revision Index

| Revision ID | Phase | Trigger / Report / Round | Finding IDs | Prior Status | Current Status | Affected Behavior / Requirement IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Requirements | Initial coherent baseline | N/A | N/A | Approved (the founder, 2026-12-08) | BEH-001–006, REQ-001–014 | Approved; DEC-001–005, DEC-007, DEC-008 decided |
| SR-002 | Design | Architecture design after approval | N/A | N/A | Failed ARCH-REV-001 (9.3) | REQ-001–014, QR-001–004 | Design spec with data contract, prototype, spines per use case and ownership validation; Large / High |
| SR-003 | Design | ARCH-REV-001 round 1 Fail | AR-001, AR-002, AR-003, AR-004 | Needs Revision | Passed ARCH-REV-002 (9.9); approved; in implementation | REQ-006, REQ-010, QR-002, QR-004 | Lifecycle rule for removal while starting; `list()` error contract; close-code placement; names and wiring |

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
