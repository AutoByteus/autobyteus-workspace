# Delivery / Release / Deployment Report — autobyteus-830

DR-003 · round 2 · `task_size` Small · `architectural_risk` Low · direct route (code review `N/A — not applicable`).
Final, 2026-12-14. Lead Radar 1.2.2, Proofline 0.3.1 and the application list are released. Round 1 (four releases) is
this file's history (`b8485fcf1b`, under `tickets/done/`).

## Release / Publication / Deployment Scope

REQ-009 / DEC-007. The founder, verbatim, to delivery on 2026-12-14: "Of course release". Lead Radar 1.2.2, Proofline
0.3.1 and one application-list change. No AutoByteus beta and no SDK release (DEC-010). No delivery action touched any
user's node.

## Project Release Guide

- Lead Radar `RELEASE.md` (at `93fdd25`), Proofline `RELEASE.md` (at `bed662f`), AutoByteus `RELEASE.md` (documents
  only).
- Deviations from the guides and why:
  1. No live search or dossier with a real key, before or after publishing (Lead Radar asks for one real Tavily search
     before a release; Proofline's rollout step asks for one dossier and one chat question). No agent holds a real key.
     The design applies DEC-006's reasoning: backends and agents are unchanged; the page is proven by the ui and phone
     e2e on the release file and by AC-010.
  2. Proofline's `--keys <key files>` scan was not run (no agent reads key files); `--tree` was.
  3. Proofline's generated release notes (a changelog link only) were replaced by the ticket's notes plus that link.
  4. Proofline's tests ran on GitHub's runner, not locally (FU-006: they open keychain dialogs here).
- Proposed guide fixes: none new (FU-003 stands).

## Handoff Summary

- Handoff summary artifact: `tickets/done/autobyteus-830-chat-icon/handoff-summary.md`
- Handoff summary status: `Updated`
- Delivery revision record: `delivery-revision-record.md`, current revision `DR-003`.

## Initial Delivery Integration Refresh

- Bootstrap base reference: AutoByteus `b8485fcf1b`; Lead Radar `3725266`; Proofline `4d543c3`.
- Latest tracked remote base checked: AutoByteus `origin/personal` @ `960f5cdd2f`; Lead Radar `origin/main` @
  `3725266` and Proofline `origin/main` @ `4d543c3` (at the merge of the apps).
- Base advanced: AutoByteus `Yes`; Lead Radar `No`; Proofline `No`.
- New base commits integrated into the ticket branch: `Yes` (AutoByteus).
- Checkpoint commit: `Not needed`. Method: `Merge`, `--no-ff`: `7749c0ef9f` (`90f0c0c3df`), then `fb9aeb4416`
  (`960f5cdd2f`, one records commit of another ticket). No conflicts.
- Integration result: `Completed`.
- Rerun plan (validated before: Lead Radar `93fdd25`, Proofline `bed662f`; AutoByteus documents only): cheap
  whole-tree checks (hygiene, licensing, Secret Gate) on each merged state; no hand-resolved file, no ticket test whose
  code the base changed, no incoming test that exercises the ticket's code. Everything else stands: the apps' base did
  not move.
- Post-integration verification result: `Passed`.
- Delivery edits started only after the integrated state was current: `Yes`.
- Handoff state current with the latest tracked remote base: `Yes`.

## Verification

- Evidence judged: `Sufficient`.
- Evidence relied on: `API-REV-004` (95.7%, lowest category 95%), hosted CI, and delivery's release-stage runs
  (`evidence/delivery/round2-release/`).

| Acceptance-Criteria ID | Cases And Files Checked | What You Saw | Judgement |
| --- | --- | --- | --- |
| AC-008 | API-18, API-20, API-21, API-19 mutants; `round2-release/e2e/` | No own top row on desktop, narrow, Full screen, phone and Android 15; `leadTop 15.64`; ui 9/9 and phone 1/1 again on the published file | `Proven` |
| AC-009 | API-22, API-16; `round2-release/journeys/update-live.log` | Row 60.8→48.8, headline 116.8→72.8 on the desktop, 44 and 52 px higher on desktop and phone; "How we measure" and back work | `Proven` |
| AC-010 | `journeys/seed.log`, `update-live.log`, `fresh-live.log`, screenshots; `published-state.txt` | On released stable `v1.5.16`, from the published list: "Update 1.2.2" and "Update 0.3.1"; app IDs, 2 searches, leads, drafts, settings, both configurations and 3 stored keys unchanged; fresh install runs a search; both entries' minimum is `1.5.16-beta.9` | `Proven` |
| AC-005 | API-15, API-18; `lead-radar-pretag.log`; `check` runs | 254 passed / 42 gated; ui 9/9, phone 1/1 | `Proven` |
| AC-001..AC-004 | Rounds 1 to 3; the launcher and SDK are unchanged | — | `Proven` (round 1) |

- More evidence requested: `None`.
- User check needed: `No`.
- Re-verification after later re-integration: `Not needed`.

**Not tested, or accepted risk:**
- A real phone; iOS (this round); the packaged desktop app (its Full-screen Esc note was only emulated, API-20).
- A live search or dossier with a real key (deviation 1).
- The update on AutoByteus `v1.5.17-beta.2`: it was run on stable `v1.5.16`. No application, application-list or
  key-storage server code differs between the two tags.
- Lead Radar's real-node, search-deletion and upgrade e2e (backend unchanged).

## Release Decision

`Released`: Lead Radar 1.2.2, Proofline 0.3.1 and both list entries, on the founder's words "Of course release".

## Docs Sync Result

- Artifact: `docs-sync-report.md`; result `Updated`.
- Docs: the two app README version lines, now on `main` with their releases.

## Ticket State Transition

- Ticket moved to `tickets/done/autobyteus-830-chat-icon`: `Yes`, in the records commit that holds this report.

## Version / Tag / Release Commit

| Repository | What | Commit |
| --- | --- | --- |
| Lead Radar | tag `v1.2.2` | `93fdd25` |
| Proofline | tag `v0.3.1` | `bed662f` |
| autobyteus-applications | both entries (PR #9) | `2e3119b` |

## Repository Finalization

- Ticket branches: `codex/autobyteus-830-top-row` in the three repositories.
- Finalization targets: AutoByteus `origin/personal`; Lead Radar and Proofline `origin/main`.
- Lead Radar `3725266..93fdd25` and Proofline `4d543c3..bed662f`: fast-forwards after the founder's word.
- AutoByteus: documents only; the ticket branch is merged into `personal` right after this report's commit.
- Target advanced after verification: `No` for the apps; AutoByteus by one records commit (integrated).
- User's checkout `/Users/normy/autobyteus_org/autobyteus-workspace-superrepo` (`personal`): fast-forwarded to the merge
  after the push, its uncommitted entries untouched.
- App repositories' main working trees are on other tickets' branches: left untouched.
- Repository finalization status: `Completed`.

## Release / Publication / Deployment

- Held first (DR-002): ticket branches pushed, hosted CI passed (`49240076637`, `49240086193`). Then the founder's word.
- Before the push to `main`: each repository's secret check passed. After it: Lead Radar `check` `49240912029` and
  Proofline `ci` `49240918106` passed.
- An application restart (update to `v1.5.17-beta.2`, 08:13 UTC) stopped one delivery step (a clone of `v1.5.16`) and
  a run monitor; no process was left, and the step was run again.
- **Proofline 0.3.1:** tag on `bed662f`; release workflow `49241141521` passed (08:07 UTC). Downloaded file: checksum
  OK, application folder and `README.md` only, sha256 `e966bbc1712c92ddccebc0fd61656bf756683262574eff30dc224ea10f20b88f`.
- **Lead Radar 1.2.2:** fresh clone of `93fdd25`: `npm ci --include=dev`, typecheck, 254 tests (42 gated), build,
  validate, `package:release` (`COPYFILE_DISABLE=1`), secret check, file names, checksum, tar listing (22 members, no
  AppleDouble). ui 9/9 and phone 1/1 on that file, against the released `v1.5.16` server with Studio's web from the tag.
  Tag and GitHub release; the downloaded asset is byte-identical, sha256
  `609f2f495b5e8f568174a896ccdaf6b54216a469b4510d4186b71fe21a1ab162`.
- **Before the list change:** on released `v1.5.16`, with a test-signed copy of the new list, the update and a fresh
  install passed.
- **Application list:** PR #9, `node --test` 16/16, `check-listing` OK, PR check passed, squash `2e3119b`; "Release the
  listing" `49244661299` passed; published JSON byte-identical to the merged file, signature verifies.
- **After publishing:** update and fresh install from the published list passed (AC-010).

## Release Results

- Applicable: `Yes`. Method: `Project Release Guide`.
- Published artifacts checked: `evidence/delivery/round2-release/published-state.txt`.
- Result: `Completed`. Release notes: `Used`.

| Failed Run And Job | Classification | Log Lines That Show The Cause | Action | Result |
| --- | --- | --- | --- | --- |
| None | — | — | — | — |

## Post-Finalization Cleanup

- Removed: the Lead Radar and Proofline ticket worktrees and their local branches (both merged); delivery's scratch
  `/private/tmp/del830r2`. No process was left.
- The AutoByteus ticket and finalize worktrees and local branches were removed after the last push.
- Remote branches: first recorded here as kept; the Solution Designer's receipt check found that a cleanup gap. Deleted
  on 2026-12-14 (DR-004), each after checking its content is in the target branch:

  | Repository | Branch | Tip | How it is in the target |
  | --- | --- | --- | --- |
  | autobyteus-workspace | `codex/autobyteus-830-top-row` | `a86892c67172d18f9d50e4d464faaebba489d78c` | Ancestor of `personal` |
  | autobyteus-lead-radar | `codex/autobyteus-830-top-row` | `93fdd253eade05c1d53b604469250a5c2645802f` | Equal to `main` |
  | autobyteus-proofline | `codex/autobyteus-830-top-row` | `bed662f83425081f3839920d51eb34a5ce439e0c` | Equal to `main` |
  | autobyteus-applications | `codex/lead-radar-1.2.2-proofline-0.3.1` | `07a1c4a57c9813f3b1ff77dd6be161cf473ba05c` | Squashed as `2e3119b` (PR #9), same tree |
  | autobyteus-applications | `codex/lead-radar-1.2.1` (round 1) | `96f4a24061bc62f53d94906e27ef673987f20833` | Squashed as `e5044dd` (PR #8), same tree |

- Worktrees: none for this ticket in the AutoByteus, Lead Radar or Proofline clones; no local clone of
  autobyteus-applications remains.
- Not delivery's, left alone: the autobyteus-789, -816 and -839 app worktrees.
- Result: `Completed`.

## Release Notes Summary

- Used: `lead-radar-1.2.2-release-notes.md`, `proofline-0.3.1-release-notes.md`. `release-notes.md` (round 1) stands.

## Environment Or Persisted-Data Transition Notes

- No stored data changes. Action required: `None`. Both updates kept all data (AC-010).

## Rollback Criteria

- A fault in either app: publish the next patch version; a user can meanwhile install the previous file over it (no
  schema change). Restoring an old list entry does not downgrade installed copies. Never move a published tag.

## Final Status

- Verification complete: `Yes`
- Repository finalization complete: `Yes`
- Applicable release and rollout complete: `Yes`
- Applicable safe cleanup complete: `Yes` (the AutoByteus worktrees go after the last push)
- Unresolved blocker: `None`
- Successful terminal package eligible for return: `Yes`
- Terminal package sent to the Solution Designer: after the merge is pushed.
