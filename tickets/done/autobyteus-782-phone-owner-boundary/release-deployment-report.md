# Delivery / Release / Deployment Report

## Release / Publication / Deployment Scope

autobyteus-782: finalize into `personal`, then one beta release, `v1.5.21-beta.1`. No stable release, no deployment.

## Project Release Guide

- Release guide path and revision: `RELEASE.md` at `origin/personal`, read on the merged state `c1ff364228`.
- Deviations from the guide and why: one. The "What you need to do" text was put above the beta's generated notes
  after the Desktop, Android and Server Docker releases had succeeded and the 30 assets were complete, while the iOS
  upload was still waiting for a runner. The guide says after all four. Desktops with beta updates on were already being
  offered the version, so the instruction to update every node belonged there at once; no pending job writes release
  notes.
- Proposed guide fixes (not applied, not put to the user): in "Beta notes with a user action", step 3, add the section
  once the desktop's updater files are published, without waiting for the iOS upload, which can wait long for a runner.

## Handoff Summary

- Handoff summary artifact: `handoff-summary.md`
- Handoff summary status: `Updated`
- Delivery revision record: `delivery-revision-record.md`
- Current delivery revision ID: `DR-003`

## Initial Delivery Integration Refresh

- Base checked first: `origin/personal` `9705dc1c2d` (one commit of release records, autobyteus-928), merged as
  `89bf757247`; nothing to rerun.
- Base checked before finalization: `origin/personal` `805db5c193` (autobyteus-153, test repairs; 2026-12-23)
- Base advanced since the previous refresh: `Yes`
- Local checkpoint commit result: `Not needed`
- Integration method: `Merge` (`2ce1b0aa25`)
- Integration result: `Completed`; no file changed on both sides
- Rerun plan for the integrated base commits (on `2ce1b0aa25`):
  - Group 1, cheap whole-tree checks: server build; server and web `typecheck` (production errors 0; test-file errors
    at the baselines, 773 and 85); `check_licensing.py`; `check_repository_artifact_hygiene.py`;
    `pnpm check:test-catalog` (3719 files, OK); `pnpm check:module-cycles` (no new reciprocal folder pair; its three
    review items are the ones recorded in the implementation handoff, IMP-07 and IMP-14, and accepted in code review).
  - Group 2, files resolved by hand: none.
  - Group 3, this ticket's tests whose harness the base changed (the shared test setup and the test server's
    bootstrap): all of the ticket's server test files.
  - Group 4, incoming tests that exercise changed code: `tests/architecture` and
    `node-vocabulary-stored-names-startup.e2e.test.ts`.
  - Result of groups 3 and 4, one run: 38 files passed, 1 skipped (the gated Docker suite); 227 tests passed, 9 skipped.
  - The Docker suite runs in containers built from the branch's image and was not rerun; its results stand.
- Post-integration verification result: `Passed`
- Delivery edits started only after integrated state was current: `Yes`
- Handoff state current with latest tracked remote base: `Yes`

## Verification

- Evidence judged: `Sufficient`
- Evidence relied on: the execution report's proof table and cases, final confidence 95% (no category under 90%), and
  the implementation's rows it reuses (R-01).

| Acceptance-Criteria ID | Cases And Files Checked | What You Saw | Judgement |
| --- | --- | --- | --- |
| AC-001, AC-003, AC-004 | API-02: `API-02-linux-server-tests.log` | The phone list suites pass on Linux (236 of 237; the one failure lacks a script folder in the image and passes with it, 5 of 5) | `Proven` |
| AC-002 | API-02; `IMP-01-base-failing-tests.log` | `phone-owner-boundary` passes (NAS-86, 94 to 96); the same file fails on the base | `Proven` |
| AC-005 | API-05, 06, 09: journey JSON, `API-09-live-cases.txt`, `IMP-16-phone-refusals.log`, screenshots | 258 answers, no GraphQL error, the only refusal is the `.env` file the agent named; live cases 1423 and 1348 answers with no refusal by code; the 403s in IMP-16 run 2 are revoked devices | `Proven` |
| AC-006, AC-007 | API-03, API-13: Docker suite logs | NAS-96 passes; 104 requests for the node's own files refused; without the rule it leaks; round 2: 6 of 6 | `Proven` |
| AC-008, AC-009, AC-010 | API-02, 03, 05 | Content folders open; owner as before; `node-access-boundaries` passes | `Proven` |
| AC-011, AC-012 | API-04: `API-03-docker-suite.log` | The four NAS-98 cases pass on Docker nodes | `Proven` on Docker; WSL node `Accepted Risk (DEC-008)` |

- More evidence requested: none
- User check needed: `No`
- Accepted unverified risk: AC-011 and AC-012 on a running WSL node (DEC-008).
- Re-verification after later re-integration: not needed; `origin/personal` did not move between the last integration
  and the merge.

## Release Decision

- Decision: `Beta`
- Decided by: Ryan, 2026-12-23: "So just release the beta." (DEC-006, relayed by the Solution Designer). A stable release
  is not approved.
- On the merge: Ryan, the same day, on whether merging ahead of a release is a problem: "I don't think that's a problem
  …" (his full words are in DEC-006).

## Docs Sync Result

- Docs sync artifact: `docs-sync-report.md`
- Docs sync result: `Updated`
- Docs updated: `autobyteus-web/docs/file_explorer.md`

## Ticket State Transition

- Ticket moved to `tickets/done/<ticket-name>`: `Yes`
- Archived ticket path: `tickets/done/autobyteus-782-phone-owner-boundary/`

## Version / Tag / Release Commit

- Version `1.5.21-beta.1`; release commit `9e4924fa17` (only `autobyteus-web/package.json`); annotated tag
  `v1.5.21-beta.1` (`7a831b5dc5`).

## Repository Finalization

- Bootstrap context source: `investigation-notes.md`; finalization target per `RELEASE.md`.
- Ticket branch: `codex/autobyteus-782-phone-owner-boundary`
- Ticket branch commit result: `Completed` (`e74ece1b94`, ticket moved to `tickets/done`)
- Ticket branch push result: not pushed, so that nothing of it was public before the fix was on `personal`
- Finalization target remote and branch: `origin`, `personal`
- Target advanced after verification: `No` (still `805db5c193` at the merge)
- Delivery-owned edits protected before re-integration: `Not needed`
- Re-integration before final merge result: `Not needed`
- Secret Gate: passed on the ticket range (39 commits) and on the merged state (40 commits)
- Merge into target result: `Completed`, `c1ff364228` (`--no-ff`, parents `805db5c193` and `e74ece1b94`; its tree is the
  ticket tip's)
- Push target branch result: `Completed` (`805db5c193..c1ff364228`; then the release commit, `..9e4924fa17`, and the tag)
- User's checkout of the target branch: `/Users/normy/autobyteus_org/autobyteus-workspace-superrepo`: `Updated to 989c02b4ef` from
  `9705dc1c2d` by fast-forward, its 53 uncommitted entries unchanged; updated again after this record's push
- Repository finalization status: `Completed`

## Release / Publication / Deployment

- Applicable: `Yes`
- Method: `Project Release Guide` (`scripts/desktop-release.sh beta --branch finalize/... --no-push`, then branch and tag
  pushed)

### Checks before tagging, on `c1ff364228`

| Check | Result |
| --- | --- |
| Release login | `ryan-zheng-teki`, admin |
| `check-release-trust.mjs` | Passed; witness `v1.5.20`, run 51281197928, signing code `2be8978256` |
| Licensing and repository hygiene | Passed |
| Secret Gate, `v1.5.20..HEAD` | Passed, 61 commits |
| Extensions catalog | Built-in key matches; release holds the catalog and signature; lists `computer-engine`, `private-network-own-vpn`, `private-network-tailscale`, `voice-input` |
| Applications listing | Built-in key matches; release holds the listing and signature; built node: `status: verified`, 2 entries |
| Grok usage, before and after | Within the limit; reset time present, no partial failure; on-demand use did not increase |
| `release_smoke.py` | Passed (below) |
| Separate signed-in Grok 2.x turn | Passed, Grok 2.0.25: 1 test; instruction marker present, one `list_available_agents`, turn completed, recorded tokens equal the turn total; no model call count |

```
Release smoke check
runtime     scenario                                      result  reason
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

commit    c1ff364228edd5ad6e243e9f9523f98b69d1939f
models    {"claude": "haiku", "codex": "gpt-5.6-luna", "grok": "grok-4.7"}
duration  live 122s, antigravity 22s, autobyteus 9s, grok-versions 351s
result    PASS
```

### Pipelines of the tag (`9e4924fa17`)

| Workflow | Run | Result |
| --- | --- | --- |
| Desktop Release | 51372088151 | success, first attempt |
| Android APK Release | 51372088157 | success, first attempt |
| Server Docker Release | 51372088176 | success, first attempt |
| iOS App Store Connect Release | 51372088326 | success on attempt 4 (17:55 UTC); TestFlight 1.5.21, build 424, `UPLOAD SUCCEEDED with no errors` |

| Failed Run And Job | Classification | Log Line That Shows The Cause | Action | Result |
| --- | --- | --- | --- | --- |
| iOS, attempt 1, "Build And Test iOS App" (job 158721574419) | `Platform` | "The job was not acquired by Runner of type hosted even after multiple attempts"; 0 steps ran | Rerun failed jobs | Passed in attempt 2 |
| iOS, attempt 2, "Archive And Upload To App Store Connect" (job 158768311328) | `Platform` | the same; 0 steps ran | Rerun failed jobs | Not acquired again |
| iOS, attempt 3, the same job (158782913968) | `Platform` | the same; 0 steps ran | Rerun failed jobs | Passed in attempt 4 |

The guide names "The job was not acquired by Runner" as a platform fault. No step of ours ran in any of the three
failed jobs, so they are not read as "a second identical failure is ours".

- Published artifacts checked: 30 assets, the same set as `v1.5.20-beta.10`; marked pre-release, not draft; the four
  `latest*.yml` (16:24:48 UTC) are newer than the six server package files (15:53) and name `1.5.21-beta.1`; the WSL
  parts and the rejoined archive (2,807,777,947 bytes) match the sizes and SHA-256 in the `.json`; Docker
  `1.5.21-beta.1` and `:beta` are one digest (`sha256:ede77da510c4…`, amd64 and arm64); `:latest` and GitHub "Latest"
  stay on `v1.5.20`.
- Release notes: the "Security" and "What you need to do" text is above the generated notes and was read back. Tickets
  whose sections were used: autobyteus-782. The release's other ticket, autobyteus-153, has none.
- Release/publication/deployment result: `Completed`
- Release notes handoff result: `Used`

## Post-Finalization Cleanup

- Dedicated ticket worktree path: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-782-phone-owner-boundary`
- Worktree cleanup result: `Completed`
- Worktree prune result: `Completed`
- Local ticket branch cleanup result: `Completed` (the `codex/` and `finalize/` branches, both contained in `origin/personal`); the
  detached record worktree and the temporary folder are removed after this record is pushed
- Remote branch cleanup result: `Not required`; the ticket branch was never pushed.

## Environment Or Persisted-Data Transition Notes

- Approved persisted-data decision: no migration, no stored data change.
- Delivery action required: `None`

## Release Notes Summary

- Release notes artifact created before verification / acceptance: created before finalization
- Release notes status: `Updated`, with a "What you need to do" section. As the release request asks, they say what
  users notice and what was not checked, and do not describe how the gaps could be used.

## Rollback Criteria

A phone screen that stops working because its request is refused. Fix forward: add the operation to the phone list and
release the next beta. There is no data change, so reverting the merge and releasing again is also possible.

## Final Status

- Verification complete: `Yes`
- Repository finalization complete: `Yes`
- Applicable release/deployment/rollout complete or not required: `Yes`
- Applicable safe cleanup complete or not required: `Yes`
- Unresolved blocker: `None`
- Successful terminal package eligible for return: `Yes`
- Terminal package sent to the Solution Designer: after this record is pushed
