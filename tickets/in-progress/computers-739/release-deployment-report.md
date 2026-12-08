# Delivery / Release / Deployment Report: Computers (autobyteus-739)

`task_size`: Large. `architectural_risk`: High. Route: reviewed (architecture, source, API/E2E, test-code).

## Status: Blocked on the founder's word (DR-002)

Everything before the merge is done. The merge into `personal` waits for DEC-008: publishing the desktop base image
`autobyteus/chrome-vnc` 1.5.0 (design Change Sequence step 11). Asked through the Solution Designer.

## Release / Publication / Deployment Scope

- This ticket: merge into `personal`. Before it, publish the base image and pin it (step 11).
- No product release was asked. Nothing has been published, tagged or merged.

## Project Release Guide

- `RELEASE.md` at the repository root (`origin/personal` `74c8df2408`).
- Deviations: the Server Docker build-only run is run once, after the base image pin, not also now: the only
  `autobyteus-server-ts/docker/**` change today is `docker/README.md`, and the pin changes the image itself.
- Proposed guide fixes: None.

## Handoff Summary

- Handoff summary: `handoff-summary.md` (Updated).
- Delivery revision record: `delivery-revision-record.md`, current `DR-002`.

## Initial Delivery Integration Refresh

- Bootstrap base: `origin/personal` `7bba46634d`.
- Latest tracked base checked: `origin/personal` `74c8df2408`.
- Base advanced since the last validated state: `No`. Integration method: `Already current` (implementation merged
  `74c8df2408` in `3a662cec26`; DR-001's conflicts are resolved there).
- Rerun plan: `Not needed — already current`. The merge's own plan ran in IR-002/IR-003 (IMP-16..19) and API-REV-002.
- The condition "merge after the stable v1.5.15 tag" is met: `v1.5.15` is on `origin` at `9ab48cc582`.
- Delivery edits started only after the integrated state was current: `Yes`.

## Verification

- Evidence judged: `Sufficient` for the code on the locally built base image. The published, pinned image does not
  exist yet; a plain computer on it is step 11's own check.
- Evidence relied on: the execution report (API-REV-002, 95%, no category below 95%), IMP checks, round 2 reruns.

| AC | Cases And Files Checked | What I Saw | Judgement |
| --- | --- | --- | --- |
| AC-001 | IMP-14, IMP-18; my own search for old names | No unclassified "sandbox" hit; old tool names only in history | Proven |
| AC-002 | `plain-computer-live/PLC-01.json`, run 6 `DSK-01`, `DSK-07` | `node: null`, no AutoByteus process, no credential-like variable, screen port on loopback; ready in about 3 s | Proven (local base) |
| AC-003 | `IMP-09-computer-live.log`, run 6 `DSK-06.json` | CMP-01..08 pass, CMP-01 without the Codex turn; delegated run worked; peer `{computer: true, provider: null}` | Proven; Codex paid turn: Accepted Risk (DEC-012) |
| AC-004 | run 6 `DSK-02`, `03`, `05`, `06`; `PLC-03`, `04`; CMP-04; CMP-07 round 2 | View leaves `lastUsedAt`, Control moves it; a watched computer goes at 165 s of a 2-minute idle time; fifth and another run refused; removed at start | Proven |
| AC-005 | `PLC-02.json` | `timedOut: true`, `exitCode: null`; the timed-out sleep is gone, the earlier background job runs | Proven |
| AC-006 | `API-L08` JSON and screenshots, round 2 panel probe `CP-02`, `CP-06`, `DSK-04` | In the packaged app View typing did not reach the browser, Control typing did; Open computer connects the tile | Proven |
| AC-009 | `IMP-12` logs, `IMP-13-docker-node-regression.log` | With the switch `--no-sandbox`, without it Chromium's own sandbox (`Seccomp: 2`) | Proven for the built image |
| AC-010 | `migration-live/MIG-01.json` | Container, volume, records file and old folder gone; results under `computers/`; key renamed; second start unchanged | Proven |
| AC-011 | `DSK-07.json`; PR #12 | A real agent used the skill through a sign-in handoff; PR open and mergeable | Proven |
| AC-012 | `data-contract.md` §8 | Matches the built behavior | Proven |

- Not tested: signing and notarization; one paid Codex turn (DEC-012); a plain computer on the published image.
- Seen in the evidence and not settled by requirements or design: Chromium's `--no-sandbox` warning bar in a
  computer's browser (FU-739-07).
- More evidence requested: None. User check needed: `No`.

## Release Decision

- Decision: `No release` (product). The founder's later word (Task constraint).
- Base image publish: **needs the founder's word** (DEC-008, browser-docker `RELEASE.md`).

## Docs Sync Result

- `docs-sync-report.md`: `Updated` (ticket design and data contract; long-lived docs already current).

## Ticket State Transition

- Moved to `tickets/done/`: `No` (waits for the merge).

## Checks Delivery Ran

| Check | Result |
| --- | --- |
| `scripts/check_secrets.sh origin/personal..HEAD` (17 commits, before the first push) | PASS |
| `python3 scripts/check_repository_artifact_hygiene.py`; `python3 scripts/check_licensing.py` | PASS |
| `pnpm release:test --ref codex/computers-739` (run 47974144615, head `f6944a5e8e`) | PASS: macOS ARM64 and Intel, Windows x64, Linux x64 and ARM64 built; publish and Linux signing skipped |
| Server Docker build-only run | Deferred to after the pin (see Project Release Guide) |

## Repository Finalization

- Ticket branch: `codex/computers-739`, pushed at `f6944a5e8e`.
- Finalization target: `origin` `personal`. Merge: not started.
- User's checkout: not touched in this ticket yet.
- Other repositories: browser-docker `codex/chromium-no-sandbox-switch` `186fbd6` (one commit ahead of `origin/main`,
  not pushed); skills PR https://github.com/AutoByteus/autobyteus-skills/pull/12 (open, mergeable).

## Post-Finalization Cleanup

- Not started. Worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/computers-739`; local images
  `autobyteus-local/chrome-vnc:739-default`, `:739-zh`, `autobyteus-local/autobyteus-server:739`, `:739-r2` and the
  probe image are kept for step 11 and removed after it.

## Environment Or Persisted-Data Transition Notes

- Approved decision: migration required (DEC-004 A), `20261207_sandboxes_to_computers`.
- Delivery action: none now; the next release records the migration ID. Its notes say rolling back is not supported.

## Rollback Criteria

- Before the merge: nothing to roll back. After it: revert the merge on `personal` while unreleased.

## Escalation / Reroute

- Classification: waiting for a user decision (DEC-008), not a defect.
- Recommended recipient: `/solution_designer`.

## Final Status

- Verification complete: `Yes` (apart from step 11's check). Repository finalization: `No`. Release: not required.
- Successful terminal package eligible: `No`.
