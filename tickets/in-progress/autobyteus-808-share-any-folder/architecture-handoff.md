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

## Round 3: SR-025 (update-failure recovery; after ARCH-REV-002 Pass)

Trigger: the Linux team's architecture review of the shared contract found AR27-005 and AR27-006 (Design Impact). I confirmed both in 808's own code (`computer-engine/server/index.mjs` at `d2bf61e`, `extension-package-installer.ts` `swapIn`, `extension-manager.ts` `install`). They are 808's, not the Linux build's. The founder's word: nothing goes to the Linux side before 808 merges.

What changed (design-spec.md; decision DEC-043 in requirements-doc.md; SR-025 in solution-revision-record.md):
- C-D, a persisted-data contract change: **the stamp never certifies a program that may already have been replaced.** Before the in-place update's first replacement, it rewrites the stamp with those programs set to `"replacing"`. That value is valid and equals no pin, so the old and new package both read "not set up" and `start` refuses. Every stamp write is atomic (temp file + rename), so a kept machine is never taken for a fresh one. The next `install` keeps the machine and converges. A failure before the marker (a download) leaves the installed version working.
- C-J: core's `swapIn` restores `package.old` when the publish rename fails. If the restore fails too, the item is `notInstalled` and Install converges with the kept machine. A failure to remove `package.old` after a good publish is returned as `leftover`, logged, and is not an Update failure. Install clears `updateFailure`. The steps' title and step 3 no longer promise that the installed version works; `EngineUpdateSteps` drops its `installed` prop (en and zh-CN texts in Guidance).
- DS-015, the file mapping (`extension-package-installer.ts` added), Change Scope and walk rows. The status/start before a retry, the retry after a failed guest step, a torn stamp write, a refused publish, a refused publish plus restore, and a leftover are walked.
- SR-019's size bound for `index.mjs` is raised to 600 effective lines for the marker and the atomic write.

Requirements: REQ-026 and AC-027 stay as approved (nothing deleted; steps shown). DEC-043 corrects my DEC-042 promise, which the code could not keep. No renewed approval; the founder is informed.

Classification: unchanged, Large / High (a persisted-data contract and the core extension lifecycle) → `/architecture_reviewer`.

What to review: whether the marker rule closes AR27-005 for every crash point (host rename, VM start, guest script, stamp write), whether `swapIn`'s restore and leftover outcomes close AR27-006 without new partial states, and whether the texts are true in both outcomes.

State of the rest: implementation and CRR-006 (`4c529d47c2`) are on SR-024. API/E2E defers real-VM and failed-update runs until the SR-025 build passes code review. After the Pass: `/implementation_engineer` builds it (package, core, web), code review, then API/E2E on one committed tree.

## Round 4: SR-027 (extension contract version 4; after delivery DR-003)

Trigger: delivery DR-003 (Blocked, Design Impact). The released apps v1.5.16-beta.6, beta.7 and beta.8 support extension contract `[1, 2, 3]`. They take the `computer-engine` role from 3 and send `start` `{path, writable}` broad roots with no `mountPoint`. A version-3 engine would be available to them, and every start would be refused (`evidence/delivery/published-host.log`, reproduced on all three tags with `evidence/delivery/check-published-host.mjs`). No engine package was ever published. My SR-017 premise ("contract v3 is unreleased, changed in place") had checked only the engine side.

What changed (design-spec.md; DEC-045 in requirements-doc.md; SR-027 in solution-revision-record.md):
- C-2 is extension contract version 4: version 3 plus, for the role, `hostFolders` = the listed folders with `mountPoint`. A new "version boundary" paragraph under C-2 covers:
  - core: `SUPPORTED_CONTRACT_VERSIONS = [1,2,3,4]`, `ROLE_CONTRACT_VERSION["computer-engine"] = 4`;
  - the package: `contractVersion: 4`;
  - the packer: the role from 4;
  - the catalog: 4 when the engine is published, which is not in this ticket;
  - no `mountPoint` fallback, since it would mount the broad roots, against AC-004/005;
  - Linux: 4, told at merge;
  - the stamp and data decisions unchanged: the engine is still unreleased.
- The file mapping (`extension-description.ts`, `extension.json`, the packer, package tests), the Change Scope, three walk rows (released app, this app, a 770 version-3 dev package), and Guidance listing the fixtures, docs and the proof:
  - durable tests in core and the package;
  - the released-host check re-run giving `newerAutoByteus` on all three tags;
  - the real-VM mounts on the final pair.

Requirements: intended behavior is unchanged for this app. Released apps get DESIGN.md rule 9's "Needs a newer AutoByteus". Decided by me; the founder is informed.

Classification: Large / High (an extension contract boundary across released versions) → `/architecture_reviewer`.

What to review: whether version 4 is the right boundary under rule 9's second exception; whether a version-3 `computer-engine` description providing no role is correct for the unpublished 770 packages; and whether the proof set covers released apps, this app and the Linux build.
