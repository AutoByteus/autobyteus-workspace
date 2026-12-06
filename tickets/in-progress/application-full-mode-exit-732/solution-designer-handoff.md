# Solution Designer Handoff: autobyteus-732 (SR-003)

- Result: `Architecture Design Complete`
- Package: `application-full-mode-exit-732`; Task autobyteus-732, Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`), for the founder
- Classification: `task_size=Large`, `architectural_risk=High`, so it goes to independent architecture review
- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/application-full-mode-exit-732`
  - branch `codex/autobyteus-732-application-full-mode-exit`;
  - base `origin/personal` @ `0ce9abfd1c` (on 2026-12-05 `origin/personal` was 1 commit ahead, in none of the design's areas);
  - finalization target `origin/personal`.
  - No product code changed. The ticket documents are not committed.

## Original request and goals

- The founder (2026-12-04): enter an application, exit it at any time with an obvious way back to AutoByteus, leave it RUNNING (its jobs continue), and enter again, finding it as left.
- Added by the founder in the conversation:
  - a simplified application page;
  - the app's own runs out of his run list;
  - short application folders, in this ticket.

## Approval basis

- Requirements: `requirements-doc.md` at SR-002 (Approved).
  - The founder settled his decisions by approving the Product Team design (rounds 3 and 4).
  - The Solution Designer approved the requirements within that direction.
- UI/UX (normative): `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/application-full-mode-exit-732/ui-ux-spec.md` and `visual-references/` VIS-001…VIS-025 (design repository `personal` @ `b8408807`).
- Design: the founder saw the data contract and the folder move, and delegated the decision (2026-12-05: "you decide…"). The corrections after that (design-spec, marked SR-003) are the Solution Designer's under that delegation.

## Documents

- `requirements-doc.md`: intended behavior, REQ-001…REQ-013, AC-001…AC-011, decisions DEC-001…DEC-017.
- `investigation-notes.md`: evidence. Reproduction R1/R2; architecture rows A-01…A-20.
- `design-spec.md`: the design. Data contract A–K, migration plan, spines DS-001…DS-011, ownership, file mapping, sequence, risks.
- `solution-revision-record.md`: SR-001…SR-003.
- `follow-ups.md`: FU-732-01 (auto-start after restart; not sent yet, sent when the ticket leaves the team).
- Evidence: `evidence/repro/` (R1, R2; the probe to start from); `evidence/data-contract/` (read-only inventory of the founder's data).

## What to look at first (highest risk)

1. **The kept page:** one iframe per entered app, rendered in the layout's `<main>` and only hidden. The hidden-iframe premise in Electron (ASM-001) is proven by the probe.
2. **Stop and its hold:**
   - one gate in `ApplicationEngineLauncher.ensureReady`;
   - dispatch checks the stop mark before an attempt;
   - startup and reentry keep a stopped app held;
   - Enter and Stop are serialized per app.
3. **The folder migration:** a rename plus an A row, then a folder-prefix rewrite of run references. `runtime/` keeps everything, because the SDK gives the app backend that folder. Earlier writers of `workspaceRootPath` are re-run by follow-up definitions.
4. **One owner of "working":** the run observer, fed by new `WORKING` and `WAITING` phases of the run lifecycle observation. It serves Agent activity, the count and "ended while working".
5. **One visibility owner** for the agent list, the team list and Workspaces, and the delete refusal.

## Constraints that still apply

- Never touch the founder's running Lead Radar searches or his nodes.
- No release.
- No rule-file change without his yes.
- Do not edit the applications (Lead Radar, Proofline).
- DESIGN.md and TESTING.md apply: one heavy run at a time; no wait loops; `env -i` with an allowlist; test data only; never run the migration on real data or a copy of it. Use a detached worktree or a test data root for probes.
- Plain words for the founder.

## Open risks

- ASM-001 (Electron hidden iframe).
- Classification of the 11 earlier migrations (done against code in implementation).
- App backends that stored absolute paths of `runtime/` files: none in the founder's data (A-02); in-repo apps are checked in implementation.

## Route

- Handoff rule applied: "Architecture Design Complete with task_size=Large or architectural_risk=High" → `/architecture_reviewer`.
- Sent 2026-12-05 with `send_message_to` to `/architecture_reviewer` (run `architecture_reviewer_60a2b9a340d146faa604b9f62ca34e99`): delivered.

## Round 2 (SR-004, 2026-12-05)

- Input: ARCH-REV-001 (Fail, Design Impact), `design-review-report.md`, findings AR-001…AR-010.
- The resolutions are in `design-spec.md`, every change marked **(SR-004)**, and listed in `solution-revision-record.md` SR-004.
- New evidence: `investigation-notes.md` A-21…A-23.
- Requirements and classification unchanged (`Large` / `High`).
- Route: revised package → `/architecture_reviewer`, review round 2.
- Sent 2026-12-05 with `send_message_to` to `/architecture_reviewer` (run `architecture_reviewer_60a2b9a340d146faa604b9f62ca34e99`): delivered.

## Round 3 (SR-005, 2026-12-05)

- Input: ARCH-REV-002 (Fail, Design Impact, 9.6), findings AR-011…AR-013.
- Resolutions are marked **(SR-005)** in `design-spec.md` and listed in `solution-revision-record.md` SR-005. Requirements and classification are unchanged.
- Route: revised package → `/architecture_reviewer`, review round 3.
- Sent 2026-12-05 with `send_message_to` to `/architecture_reviewer` (run `architecture_reviewer_60a2b9a340d146faa604b9f62ca34e99`): delivered.
- Architecture review round 3: Pass (ARCH-REV-003, 10/10). The reviewer handed off to `/implementation_engineer`.

## SR-006 (2026-12-05): devkit `config` on a fresh data dir

- Raised by the implementation engineer as Design Impact.
- Decided in `design-spec.md` (marked **(SR-006)**): `config` is ready when the runner says so, or when no app folder lacks an A row. Otherwise it refuses once.
- Sent to `/architecture_reviewer` for a narrow re-review; the decision was also sent to the implementation engineer.
- ARCH-REV-004 (SR-006 delta): Pass, 9.9; AR-014 folded into migration step 0.
- SR-007 (2026-12-05): single-run stop routed through the host (`applicationRunOf`); `STOPPING` removed. Sent to the implementation engineer and to `/architecture_reviewer` (narrow re-review).
- ARCH-REV-005 (SR-007 delta): Pass, 10/10. Design case added to `docs/design-cases.md` Case 2 (uncommitted, in the worktree; the implementation engineer commits it with the ticket).
- SR-008 (2026-12-05): run lookup kept for the binding record's lifetime (option A). Sent to the implementation engineer and to `/architecture_reviewer` (narrow re-review).
- ARCH-REV-006 (SR-008 delta): Pass, 10/10.
- SR-009 (2026-12-05): code review CR-001/CR-003/CR-004 decided; sent to the implementation engineer.
- ARCH-REV-007 (SR-009 delta): Pass, 10/10.
- SR-010 (2026-12-06): AF-001 decided (app input records the run title). Sent to the implementation engineer and to `/architecture_reviewer` (narrow).
- ARCH-REV-008 (SR-010 delta): Pass, 9.9; AR-015 stated in the design.
- Urgent follow-ups FU-732-04 and FU-732-05 (from API/E2E round 2) were sent to `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`) on 2026-12-06. Their rows arrive in `follow-ups.md` with API/E2E's round-2 commit; their Sent column is to be filled with "project_task_manager, 2026-12-06" once the rows are on the branch. FU-732-01 and FU-732-03 are sent with the final result.
- PM reply (2026-12-06): FU-732-04 and FU-732-05 are filed as D10 and D11 of autobyteus-725 (one-ticket rule). Correction for FU-732-05: a local pre-release check failure (corepack 0.34.0) plus a floating-version risk, not a shown release failure; the GitHub verify run of 2026-12-04 passed with pnpm 12.26.0. API/E2E was asked to put the home and the corrected wording into the two rows before its round-2 commit. To verify at the final result.
- SR-011 (2026-12-06): AF-002 decided (apps with platform state separated from A rows). Sent to the implementation engineer and to `/architecture_reviewer` (narrow).
- ARCH-REV-009 (SR-011 delta): Pass, 10/10.
