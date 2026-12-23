# Delivery / Release / Deployment Report

## Release / Publication / Deployment Scope

autobyteus-910: finalize into `personal`, then one beta release (`v1.5.20-beta.10`). No stable release, no
deployment.

## Project Release Guide

- Release guide path and revision: `RELEASE.md`, last changed in `a8485b2853` (2026-12-20), read on the merged state.
- Deviations from the guide and why: none.
- Proposed guide fixes, and whether the user agreed: none for `RELEASE.md`. For `TESTING.md` Rule 9, see
  `docs-sync-report.md`; not agreed yet, not edited.

## Handoff Summary

- Handoff summary artifact: `handoff-summary.md`
- Handoff summary status: `Updated`
- Delivery revision record: `delivery-revision-record.md`
- Current delivery revision ID: `DR-002`

## Initial Delivery Integration Refresh

- Bootstrap base reference: `origin/personal` at `2adb47d78c`
- Latest tracked remote base reference checked: `origin/personal` at `e19bc82c07` (fetched 2026-12-22)
- Base advanced since bootstrap or previous refresh: `Yes` (autobyteus-512, autobyteus-912)
- New base commits integrated into the ticket branch: `Yes`
- Local checkpoint commit result: `Not needed` (the reviewed candidate `5cf0193aab` was committed)
- Integration method: `Merge` (`bc9c5d22d6`)
- Integration result: `Completed`, no conflicts. The one non-ticket file changed on both sides, `GLOSSARY.md`, merged
  by itself in different paragraphs.
- Rerun plan for the integrated base commits (on `bc9c5d22d6`):
  - Group 1, cheap whole-tree checks:
    - `pnpm -C autobyteus-server-ts typecheck`: production errors 0; test-file errors 773 in 265 files (the baseline).
    - `pnpm -C autobyteus-web typecheck`: production errors 0; test-file errors 85 in 35 files (the baseline).
    - `python3 scripts/check_licensing.py`: exit 0.
    - `python3 scripts/check_repository_artifact_hygiene.py`: exit 0.
    - `pnpm check:test-catalog`: 3694 test files in 65 groups, OK.
    - `pnpm check:module-cycles`: exit 0, no new reciprocal folder pair.
  - Group 2, files resolved by hand: none.
  - Group 3, ticket tests whose data the base changed: `team-stream-clients-wait-for-connected.test.ts` (the base
    added E2E files) passed; `app-font-size-fixed-px-audit.integration.test.ts` (the base changed two web
    components), 2 of 2 passed.
  - Group 4, incoming tests that exercise changed code: server `tests/architecture`,
    `computer-tool-contract.test.ts`, `agent-tool-loader.test.ts`, `platform-completeness.test.ts`. With the group 3
    server file: 19 files passed, 2 failed (104 tests passed, 1 failed, 5 skipped). The two failures are the recorded
    base ones: `node-access-boundaries.test.ts`, `[ 'NAS-86' ]` (FU-910-06), and `server-package-contents.test.ts`,
    `expected null to be +0` on a built server (FU-910-12).
  - Everything else stands.
- Post-integration verification result: `Passed`
- Delivery edits started only after integrated state was current: `Yes`
- Handoff state current with latest tracked remote base: `Yes`

## Verification

- Evidence judged: `Sufficient`
- Evidence relied on: the execution report's proof table and cases, its final confidence 93% (below the 95% default;
  no category under 90%), the implementation's checks (`IMP-19`: 25 files, 284 tests passed; `API-05`: 10 passed, 78
  skipped behind live gates), and the rerun plan above.

| Acceptance-Criteria ID | Cases And Files Checked | What You Saw | Judgement |
| --- | --- | --- | --- |
| AC-001 (critical) | API-01, 02, 04, 14, 16: `MKC-01`, `02`, `04`, `05`, `07` | Real engine: files kept, `stillSignedIn` true after stop, after use by another run and after a node restart; `keptAfterStop` and `keptAfterRestart` true with the sign-in 202 ms and 0 ms before. With the fix switched off both are false | `Proven` |
| AC-002 (critical) | API-02: `MKC-02` | Stop by ID ok and listed stopped; again by ID and by name ok; the next command starts it | `Proven` |
| AC-003 (critical) | API-03: `MKC-03` | `COMPUTER_IN_USE` during a command, which ends with exit 0; the stop then succeeds; the user's Stop during a command cuts it (137) | `Proven` |
| AC-004 to AC-007 | R-01 (`IMP-19`), API-05, API-01 | 284 computer tests pass, with the refusal and limit cases | `Proven` |
| AC-008 | R-01, API-07, API-11 (`API-11-3-tab-stopped.png`) | After the agent's `stop_computer` the Computers tab shows the named computer "Stopped" with Start and no Temporary tag. Chinese texts were seen with stubbed data only | `Proven` |
| AC-009 | R-01, API-06 | Existing tests pass; a temporary computer behaves as before | `Proven` |
| AC-010, AC-012 | R-01 | The repaired files pass; the stream check passed again on the merged state | `Proven` |
| AC-011 | R-01, rerun plan | Red for NAS-86 alone, as approved | `Proven` (NAS-86 stays open, DEC-014) |
| AC-013 | R-01, `IMP-13-settings-sheet-default.png` and `-extra-large.png`, rerun plan | Default looks as before; at the largest App font size the menu's text is larger and the sheet scrolls, nothing truncated | `Proven` |

- More evidence requested: none
- User check needed: `No`
- Accepted unverified risk by an evidence decision: none requested or recorded.

## Release Decision

- Decision: `Beta`
- Decided by: Ryan, "Do you know that for this ticket we need a beta release?" (DEC-016, relayed by the Solution
  Designer). No stable release.

## Docs Sync Result

- Docs sync artifact: `docs-sync-report.md`
- Docs sync result: `Updated`
- Docs updated: `autobyteus-server-ts/docs/modules/computers.md`

## Ticket State Transition

- Ticket moved to `tickets/done/<ticket-name>`: `Yes`
- Archived ticket path: `tickets/done/autobyteus-910-agent-kept-computers/`

## Version / Tag / Release Commit

- Version: `1.5.20-beta.10` (the next unused beta), by `scripts/desktop-release.sh beta --no-push`.
- Release commit `08e2a74b86` on `personal`; it changes only the version in `autobyteus-web/package.json` (the
  released migration order did not change).
- Annotated tag `v1.5.20-beta.10` (`ac2d2cf48e`), pointing to `08e2a74b86`, pushed 2026-12-22 15:49 UTC.
- Release tickets since `v1.5.20-beta.9`: autobyteus-910 and autobyteus-912. Neither has a "What you need to do"
  section.

## Repository Finalization

- Bootstrap context source: `investigation-notes.md` and the code reviewer's handoff
- Ticket branch: `codex/autobyteus-910-agent-kept-computers`
- Ticket branch commit result: `86bc976c97` (delivery records, ticket archived)
- Ticket branch push result: pushed after the Secret Gate passed (44 commits); deleted after the release
- Finalization target remote: `origin`
- Finalization target branch: `personal`
- Target advanced after verification / acceptance: `No`
- Delivery-owned edits protected before re-integration: `Not needed`
- Re-integration before final merge result: `Not needed`
- Target branch update result: `finalize/autobyteus-910-agent-kept-computers` from `origin/personal` `e19bc82c07`
- Merge into target result: `4c59bbfbab` (`--no-ff`, second parent `86bc976c97`, tree identical to the ticket tip);
  Secret Gate (45 commits), licensing and hygiene passed on it
- Push target branch result: `e19bc82c07..4c59bbfbab`, then the release commit `4c59bbfbab..08e2a74b86`
- User's checkout of the target branch (`/Users/normy/autobyteus_org/autobyteus-workspace-superrepo`): fast-forwarded
  after the commit that holds this text was pushed; the terminal message states the result
- Repository finalization status: `Completed`

## Release / Publication / Deployment

- Applicable: `Yes`
- Method: `Project Release Guide`
- Method reference / command: `RELEASE.md`, "Cutting The Release"
- Pipelines triggered and their results (all on `v1.5.20-beta.10`):

| Workflow | Run | Result | Finished (UTC) |
| --- | --- | --- | --- |
| Android APK Release | `51100760767` | success | 15:57 |
| Server Docker Release | `51100760981` | success | 16:01 |
| Desktop Release | `51100760809` | success | 16:45 |
| iOS App Store Connect Release | `51100760737` | success on attempt 2 | 16:57 |

| Failed Run And Job | Classification | Log Lines That Show The Cause | Action | Result |
| --- | --- | --- | --- | --- |
| iOS `51100760737`, "Archive And Upload To App Store Connect", attempt 1 (cancelled after 15 minutes) | `Platform` | Job annotation: "The job was not acquired by Runner of type hosted even after multiple attempts". No runner took it, so nothing ran or uploaded | `gh run rerun 51100760737 --failed` | Passed: `UPLOAD SUCCEEDED with no errors`, `1.5.20-beta.10` |

- Published artifacts checked against what the release should produce:
  - GitHub pre-release with 30 files, the same set as beta.9 (27 plus the WSL description and two parts).
  - All four `latest*.yml` name `1.5.20-beta.10` and are newer than the six server package files.
  - WSL archive: each part's size and SHA-256 and those of the rejoined archive (2,804,117,168 bytes) match
    `autobyteus-wsl-1.5.20-beta.10-x64.json`, read from the published files.
  - Docker Hub: `autobyteus/autobyteus-server:1.5.20-beta.10` and `:beta` have the same digest (`sha256:a577f7fe498a…`,
    amd64 and arm64); `:latest` did not move.
  - GitHub "Latest" stays on the stable `v1.5.19`.
  - iOS: uploaded to App Store Connect / TestFlight.
- Release/publication/deployment result: `Completed`
- Release notes handoff result: `Not required` (a beta publishes generated notes)

## Checks Before Tagging

On the merged state `4c59bbfbab`:

- Release login: `ryan-zheng-teki`, admin. `check-release-trust.mjs`: passed (witness `v1.5.20-beta.9`, run
  `51039640181`).
- `check_licensing.py` and `check_repository_artifact_hygiene.py`: passed.
- `check_secrets.sh v1.5.20-beta.9..HEAD`: passed, 67 commits.
- Grok headroom before the live checks: at most 80% used, reset time present, no partial failure. After: the same, and
  on-demand use did not increase.
- `pnpm install --frozen-lockfile --offline` and the server `prebuild`: passed.
- `python3 scripts/release_smoke.py`: `PASS`.

```text
claude      new run + restore, linked workspace           PASS
claude      brand-new team member                         PASS
claude      different same-named skill                    PASS
codex       new run + restore, linked workspace           PASS
codex       brand-new team member                         PASS
codex       different same-named skill                    PASS
grok        new run + restore, linked workspace (2.0.25)  PASS
grok        brand-new team member (2.0.25)                PASS
grok        different same-named skill (2.0.25)           PASS
Grok 1.x    real CLI + local model, tool call (1.0.116)   PASS
Grok 2.x    real CLI + local model, tool call (2.0.25)    PASS
antigravity brand-new run, linked workspace               PASS
antigravity brand-new team member, linked workspace       PASS
autobyteus  brand-new run, linked workspace               PASS
autobyteus  brand-new team member, linked workspace       PASS

commit    4c59bbfbabd2d773f3720528fb18b071ddd76e7b
models    {"claude": "haiku", "codex": "gpt-5.6-luna", "grok": "grok-4.7"}
```

- Separate signed-in Grok 2.x check: passed, one test, version 2.0.25 (instruction marker present, one successful
  `list_available_agents`, turn completed, recorded tokens equal to the turn total, no model call count).
- Extensions catalog check: built-in key equals the repository's; `catalog` release has the list and signature, with
  `voice-input`.
- Applications listing check: built-in key equals the repository's; `listing` release has both files; the built node
  printed `status: verified entries: 2`.

## Environment Or Persisted-Data Transition Notes

- Approved persisted-data decision: no change of shape; existing computers stay as they are.
- Delivery action required: `None`

## Rollback Criteria

Revert the merge on `personal` and cut a new beta. The change holds no app-data migration, so rolling back is
possible; a named computer an agent created stays in the user's list as one of his own.

## Release Notes Summary

- Release notes artifact created before verification / acceptance: created before finalization
- Release notes status: `Updated`. A beta publishes generated notes (the guide); `release-notes.md` holds the
  user-facing text and the limits for the next stable release. No "What you need to do" section: nothing has to be done
  to keep anything working.

## Post-Finalization Cleanup

- Dedicated ticket worktree path: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-910-agent-kept-computers`
- Worktree cleanup result: `Completed`
- Worktree prune result: `Completed`
- Local ticket branch cleanup result: `Completed` (ticket and finalize branches)
- Remote branch cleanup result: `Completed`; `ls-remote` shows no branch for this ticket

## Note For The Owner

This repository is public, and the ticket folder now published describes and probes an unfixed gap: a paired phone's
credential can redirect a stored provider key (`phone-credential-secrets.md`, `evidence/IMP-15-*`, FU-910-06, already
marked urgent). It was published as the other ticket records are, as autobyteus-781's finding on the same credential
was. If such findings should stay out of the public repository, that is a rule for the project's guide to state.

## Final Status

- Verification complete: `Yes`
- Repository finalization complete: `Yes`
- Applicable release/deployment/rollout complete or not required: `Yes`
- Applicable safe cleanup complete or not required: `Yes`
- Unresolved blocker: `None`
- Successful terminal package eligible for return: `Yes`
- Terminal package sent to the Solution Designer: sent after this commit
