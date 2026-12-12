# Handoff: autobyteus-808, Architecture Design Complete (SR-017)

- Package: `autobyteus-808-share-any-folder`; Project Task autobyteus-808 (project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`), requested by `/project_task_manager`, carrying the founder's decisions.
- Classification: `Architecture Design Complete` (round 2, SR-018). Task size `Large`, architectural risk `High` (design-spec.md, "Task Size And Architectural Risk").
- Workspace: worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-share-any-folder`, branch `codex/autobyteus-808-share-any-folder`, base `origin/personal` at `a8d348cd22`; finalization target `personal`. Other repositories this design changes: `/Users/normy/autobyteus_org/autobyteus-extensions` (`computer-engine/`, main at `ac4ed3d`) and `/Users/normy/autobyteus_org/autobyteus-skills` (`autobyteus-computers/SKILL.md`, main at `9473526`); no branch made there yet (implementation makes them).

## Original request

The founder (via the Project Task Manager): share any folder with the Computer Engine's computers through a user-managed list (FR-1…FR-5), plus computers the user manages and keeps, plain or With AutoByteus (FR-6). Full direction and history: requirements-doc.md, "Problem And Desired Outcome", and the Decisions table.

## Approval basis

- Requirements and the UI mock: Approved at SR-016 (2026-12-12) by the Solution Designer under the founder's delegation, after validating the final mock `0ef290c6`. The Product Team closed its design ticket (merged into the design repo's `personal`, `cf2251e8`); its UI/UX spec and screenshots: `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/shared-folders-808/ui-ux-spec.md`, `visual-references/`.
- SR-017 adds evidence-only clarifications within that direction (UC-023, UC-024, DEC-032…DEC-037, REQ-022 wording, QR-003); no renewed approval needed.
- The design: the Task requires the founder's approval; under his standing rule (global memory `founder-rule-architecture-pass-is-design-approval.md`), **the architecture reviewer's Pass is that approval**. After a Pass, work goes to implementation without waiting.

## What to review

`design-spec.md`, contract first (C-A…C-I with the per-UC validation table), then the persisted-data decisions (old `computers.json` discarded, the unreleased stamp set up again), the spines DS-001…DS-017 with DS-L1…L3 and DS-R1/R2, ownership, dependency rules, the file mapping across three repositories, the removals and the design walk.

Points I would look at first:
1. `vmPathOf` (`/host/r…` / `/host/w…`) and C-2 `mountPoint`: an access change gives a new mount point, so it never applies one start late (P-1b, P-2c). Shared with the Linux build (autobyteus-27), told after the Pass.
2. REQ-002 by (dev, ino) across ancestors (probe A-02).
3. Kept computers in `ComputerManager`: the state machine, start vs rebuild by `applied`, the explicit engine-stop rule, the sweeps with an explicit `keep` list, `engineStopping(reason)` (C-H).
4. "Controlled" reuses the desktop's add-by-code path; the server never stores the computer's owner credential.
5. `isApplicationRun` from the application run lookup, built once before the computers (A-13).

## Constraints

DESIGN.md and TESTING.md apply: isolated nodes, test data, no real key from a file or the environment, nothing printed; the Mac is busy (one heavy run at a time, none above load 20); nothing installed on the founder's machines without his word; his running AutoByteus and Docker nodes untouched; no release; public notes never describe autobyteus-782. The final Mac run (release gate) happens with the founder's word.

## Open risks

Listed in design-spec.md "Risks" and the escalation trigger. No accepted untested risk (no evidence decision in this ticket).

## Follow-ups

FU-808-01…03 in `follow-ups.md` (not yet sent; sent when the ticket leaves the team). None new from design.

## Next expected action

Architecture review. On Pass: implementation; the Solution Designer sends the Linux designer the final C-2 and the in-place update steps.

## Route

`get_handoff_rules` (2026-12-12): Large / High matches the first rule → `/architecture_reviewer`. Sent by `send_message_to` with this file and the package attached.

## Round 2: SR-018 (after ARCH-REV-001)

Each finding and what changed (design-spec.md):
- AR-001: a start generation per kept computer, kept in memory (C-B "Start generation"). Every start step checks `starting` and its generation, and Docker calls are checked before and after. A sequence whose generation ended stops what it started and answers `COMPUTER_START_INTERRUPTED`. A new start or Delete of the same computer waits for the previous sequence to settle. `applied` is `null` across a rebuild. Walk rows added.
- AR-002: Delete never starts the engine (DS-011). When the engine runs, it removes the container and volumes now ("not found" accepted). Otherwise they are leftovers of the next engine start. Record and peer go at once; the answer is 204 in every case.
- AR-003: every engine stop only stops kept computers (DS-016). They are forgotten only on `onRemoved`, after a Remove succeeds (DS-016b). C-H's `reason` is withdrawn, and `ExtensionManager` is unchanged.
- AR-004: the `shared-folders.ts → computer-manager.ts` row is replaced by a Forbidden row. `onRemoved`'s contract is owned by `shared-folders.ts`, and C-B is reworded.
- AR-005: DEC-038. The access menu and the Remove dialog name the kept computers that use the folder and say what resets; texts are under Guidance, in en and zh-CN. REQ-020 is kept as approved.
- Implementation notes 1–3 are taken into the design: DS-005 enqueues the stop and awaits it outside the tail; SharedFolders serializes its mutations; Delete accepts "not found".
