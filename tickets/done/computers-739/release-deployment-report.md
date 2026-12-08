# Delivery / Release / Deployment Report: Computers (autobyteus-739)

`task_size`: Large. `architectural_risk`: High. Route: reviewed (architecture, source, API/E2E, test-code).

## Release / Publication / Deployment Scope

- Published: the desktop base image `autobyteus/chrome-vnc` 1.5.0 and 1.5.0-zh (DEC-008).
- Merged: this ticket into `personal`.
- Not released: no AutoByteus version, tag, desktop, server or phone release.

## Project Release Guide

- Workspace `RELEASE.md` (`origin/personal` `74c8df2408`); browser-docker `RELEASE.md` (`main` `186fbd6`).
- Deviations: the Server Docker build-only run ran once, after the pin, not also before it.
- Proposed guide fixes: None.

## Handoff Summary

- `handoff-summary.md` (Updated). Delivery revision record `delivery-revision-record.md`, current `DR-003`.

## Initial Delivery Integration Refresh

- Bootstrap base: `origin/personal` `7bba46634d`.
- Latest tracked base: `origin/personal` `74c8df2408`, unchanged since implementation merged it (`3a662cec26`).
- Integration method: `Already current`. Rerun plan: `Not needed — already current` (the merge's own plan: IR-002/003,
  IMP-16..19, API-REV-002).
- Round 1 was blocked on two merge conflicts (DR-001), resolved by implementation.
- "Merge after the stable v1.5.15 tag": met (`v1.5.15` at `9ab48cc582`).

## Verification

- Evidence judged: `Sufficient`.
- Evidence relied on: API-REV-002 (95%, no category below 95%), the implementation checks, and delivery's step 11
  checks on the pinned image (below).

| AC | Cases And Files Checked | What I Saw | Judgement |
| --- | --- | --- | --- |
| AC-001 | IMP-14, IMP-18; my own search for old names | No unclassified "sandbox" hit; old tool names only in history | Proven |
| AC-002 | `plain-computer-live/PLC-01.json`, run 6 `DSK-01`, `DSK-07`; `delivery-plain-computer/` | `node: null`, no AutoByteus process or credential; in the packaged app a plain computer was ready from the pinned published image | Proven |
| AC-003 | `IMP-09-computer-live.log`, run 6 `DSK-06.json` | CMP-01..08 pass, CMP-01 without the Codex turn; peer `{computer: true, provider: null}` | Proven; Codex paid turn: Accepted Risk (DEC-012) |
| AC-004 | run 6 `DSK-02`, `03`, `05`, `06`; `PLC-03`, `04`; CMP-04; CMP-07 round 2 | View leaves `lastUsedAt`, Control moves it; a watched computer goes; fifth and another run refused; removed at start | Proven |
| AC-005 | `PLC-02.json` | `timedOut: true`, `exitCode: null`; the timed-out sleep is gone, the earlier background job runs | Proven |
| AC-006 | `API-L08`, round 2 `CP-02`, `CP-06`, `DSK-04`; `delivery-plain-computer/step11-*` | Open computer connects the tile; View typing does not reach the browser, Control typing does | Proven |
| AC-009 | `IMP-12`, `IMP-13`; browser-docker pre- and post-publish checks | With the switch `--no-sandbox`, without it Chromium's own sandbox, on the published images, both architectures | Proven |
| AC-010 | `migration-live/MIG-01.json` | Sandbox leftovers gone, results under `computers/`, key renamed, second start unchanged | Proven |
| AC-011 | `DSK-07.json`; PR #12 | A real agent used the skill through a sign-in handoff; PR open and mergeable | Proven |
| AC-012 | `data-contract.md` §8 | Matches the built behavior | Proven |

- Not tested: signing and notarization; one paid Codex turn (DEC-012); a computer with AutoByteus from a **published**
  server image of this code, which exists only after a product release (proven on locally built node images).
- User check needed: `No`.

## Base Image Publication (DEC-008)

- Authority: the founder, 2026-12-08, relayed by the PM and the Solution Designer: "Of course publish immediately is
  there a doubt". His yes covers publishing the image. Shipping with Chromium's `--no-sandbox` warning bar is the
  Solution Designer's decision, not his approval; the PM has told him about the bar (FU-739-07).
- browser-docker `main` fast-forwarded to `186fbd6`; release record `3a9e3e4`
  (`tickets/done/chromium-no-sandbox-switch/`).
- Before and after publishing: all required checks passed, both variants, both architectures, plus a run with the new
  switch and no extra privilege.

| Tags | Index digest | linux/amd64 | linux/arm64 |
| --- | --- | --- | --- |
| `1.5.0`, `latest` | `sha256:665ba198007c7d93d33e2ba61918413f7abf10a611bfcb78aef0a96b7ee66247` | `sha256:06d9bb0a69be1d7a6bbdc0b74c04d4909ec5c19c1324cd0849b56613e8cfee60` | `sha256:2151a6e78ea88bc55c95d04f83f969eba2e02a64c8fce7eb9c65b656ef86c58e` |
| `1.5.0-zh`, `zh` | `sha256:4cc0144fb34687a3ac4760f037886628efbdc75114a1f45bf2246dcb2233f39f` | `sha256:acda33f66f0356179ee66aa4fab13c0883332648dadb674e90d5330fa8bb9b55` | `sha256:10c3aa0beb6a5c3d0b55cf964a278e10bf73af44a6205d433a5050b33c22cdbf` |

## The Pin And Its Checks (design step 11)

Commit `bef09e1362`: `system-level.json` level 2 → 3 with both digests and the new input hash; the
`Dockerfile.monorepo` default.

| Check | Result |
| --- | --- |
| `node scripts/server-package/check-system-level.mjs` | PASS, level 3 |
| `python3 -m unittest discover -s scripts/tests` | 278 tests, OK (3 skipped) |
| `pnpm -C autobyteus-server-ts test:starter` | 49 of 49 |
| `vitest run tests/unit/computers tests/architecture/server-package-contents.test.ts` | 33 of 33 |
| Server Docker build-only run 48008276273 (the server image rebuilt on the new base) | PASS, amd64 and arm64; no tag or release upload |
| Fresh-start macOS ARM64 desktop build (throwaway, unsigned) | PASS; packaged pin equals the source |
| Plain computer in that app (`probes/delivery-plain-computer-recheck.mjs`) | PASS, `evidence/delivery-plain-computer/` |

The first probe run (`evidence/delivery-plain-computer-run1/`) reported Fail only because it matched
`COMPUTER_NOT_FOUND` in the tool's own description, returned by `search_tools`; the check now ignores that sentence.

Earlier delivery checks: `pnpm release:test --ref codex/computers-739` (run 47974144615, `f6944a5e8e`) built all five
desktop targets and published nothing.

## Release Decision

- Decision: `No release` (product). The founder's later word (Task constraint, DEC-008).

## Docs Sync Result

- `docs-sync-report.md`: `Updated`. The pin needs no doc change.

## Ticket State Transition

- Moved to `tickets/done/computers-739/`: `Yes`.

## Repository Finalization

- Bootstrap context: base `origin/personal`, branch `codex/computers-739`.
- Ticket branch: committed and pushed at `7bc645e138`.
- Finalization target: `origin` `personal`. It did not move after verification (`74c8df2408`).
- Merge: `--no-ff` `c1e41c79a4`, from a `finalize/computers-739` worktree; its tree equals the ticket branch's. Secret
  gate on the merged state: PASS. Pushed 2026-12-08.
- User's checkout `/Users/normy/autobyteus_org/autobyteus-workspace-superrepo`: updated with `--ff-only` to
  `c1e41c79a4` (then to this record commit); the 48 uncommitted entries there are untouched.
- browser-docker: `main` `3a9e3e4`. The user's checkout `/Users/normy/autobyteus_org/browser_docker` is on
  `codex/python313-supervisor-compatibility`, not `main`: not updated.
- Skills PR #12: open, not merged.

## Post-Finalization Cleanup

- Removed: the workspace ticket worktree and `codex/computers-739` (local and remote); the browser-docker ticket
  worktree and `codex/chromium-no-sandbox-switch` (local and remote); the test images
  `autobyteus-local/chrome-vnc:739-default`, `:739-zh`, `autobyteus-local/autobyteus-server:739`, `:739-r2`, delivery's
  throwaway builds and pulled images; delivery's temporary files. No computer container is left.
- Kept: the skills worktree `autobyteus-skills-worktrees/autobyteus-computers-739` while PR #12 is open.

## Environment Or Persisted-Data Transition Notes

- Approved decision: migration required (DEC-004 A), `20261207_sandboxes_to_computers`.
- Delivery action: none now; the next release records the migration ID. Its notes say going back is not supported.

## Rollback Criteria

- While unreleased: revert the merge on `personal`. The published image tags stay; a fix goes out as 1.5.1.

## Open For The Founder

- Skills PR https://github.com/AutoByteus/autobyteus-skills/pull/12: open, his to merge before the release that ships
  this.
- FU-739-07 (the warning bar) if he wants it hidden: a new image version, 1.5.1.

## Final Status

- Verification complete: `Yes`. Repository finalization: `Yes`. Base image publication: `Completed`. Product release:
  `Not required`. Cleanup: `Completed`. Unresolved blocker: `None`.
- Successful terminal package eligible: `Yes`. Sent to the Solution Designer: after this record was pushed.
