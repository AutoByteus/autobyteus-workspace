# Delivery / Release / Deployment Report: autobyteus-98

## Release / Publication / Deployment Scope

Finalization into `personal`, then an AutoByteus beta, then the application SDK packages (planned 0.7.1). No stable release.

## Project Release Guide

- Release guide path and revision: `RELEASE.md` at `origin/personal` `2aeb7975b7` (the ticket does not change it).
- Deviations from the guide: the ticket branch is named `codex/autobyteus-98-configure-switches-running`.
- Proposed guide fixes: none.

## Handoff Summary

- Handoff summary artifact: `handoff-summary.md`, `Updated`.
- Delivery revision record: `delivery-revision-record.md`, current revision `DR-001`.

## Initial Delivery Integration Refresh

- Bootstrap base reference: `origin/personal`.
- Latest tracked remote base checked: `2aeb7975b7` (fetched 2026-12-27).
- Base advanced since the previous refresh: `No`.
- New base commits integrated: `No`. Method: `Already current`. Local checkpoint commit: `Not needed`.
- Rerun plan: `Not needed — already current`. API/E2E ran its last round on the merged state.
- Delivery edits started only after the integrated state was current: `Yes`.

## Verification

- Evidence judged: `Sufficient`.
- Evidence relied on: the Acceptance-Criteria Proof of `api-e2e-execution-coverage-report.md` (all 20 current criteria `Proven`, confidence 94%), and the files below, under `evidence/`, opened by delivery. `AC-007`, `AC-018` and `AC-019` are withdrawn.

| Acceptance-Criteria ID | Cases And Files Checked | What You Saw | Judgement |
| --- | --- | --- | --- |
| AC-001 | `R3-API-20-61-journey-result.json` (API-20, API-42) | Open chat names the new model without a reload; same conversation answered by it, with the hand-over | Proven |
| AC-002 | `R3-API-56-57-switch-e2e.txt` (SV-07), API-42 | A Save for one member switches only that member | Proven |
| AC-003 | `R4-API-59-live-codex-claude.json`; API-21 | Real Codex and Claude Code at work: stopped, gone on by itself, same and other runtime (7/7) | Proven |
| AC-004 | API-23 checks | Pick, then Save, then pick again: Configure and chats agree each time | Proven |
| AC-005 | API-24 check | A folder change switches and restarts nothing | Proven |
| AC-006 | SV-13; `R3-API-57-refused-conversation.txt` | The conversation that can't be stopped is named with its reason, the others switch | Proven |
| AC-008 | `R3-API-30-36-49-live-codex-claude.json`; `R4-API-39-upgrade.json` | A conversation at rest or unspoken is answered on the new model | Proven |
| AC-009 | `R3-API-45-released-sdk-result.json` (7/7); API-38 | The released SDK's chat goes on; the backend is told of no end | Proven |
| AC-010 | API-20 (English, Chinese); phone probes API-26, API-66; `R3-API-65-old-sentence-gone.txt` | The new sentence and Save messages; the old sentence matches 6 lines on base, 0 on head | Proven |
| AC-011 | API-25 check | Reset switches the conversation back | Proven |
| AC-012 | API-23, API-42 checks; SV-06 | A pick is saved and followed by the other conversation; for a team, that member only | Proven |
| AC-013 | SW-02, SW-05 in the switch file (24/24) | A refused pick, or one while the agent works, changes and stops nothing | Proven |
| AC-014 | API-20, API-23b, API-42 checks | Work given by the application shows live in the open chat | Proven |
| AC-015 | API-27 checks | After a failed answer, chat open before or after: header and next answer on the new model | Proven |
| AC-016 | `R3-API-30-36-49-live-codex-claude.json`; `R4-API-39-upgrade.json` (11/11) | Unspoken conversations: no lost-session line, no hand-over; nothing switches by itself after the update | Proven |
| AC-017 | API-23b; `R3-API-45-released-sdk-result.json` | This SDK reconnects at once; the released one from the next message, the stated exception | Proven |
| AC-020 | `R4-API-59-live-codex-claude.json` (Team checks); SV-12 | The working member is stopped and goes on, the resting one gets no message, another's turn runs on | Proven (roles in pairs) |
| AC-021 | `R3-API-32-43-live-codex.json`; `R3-API-30-36-49-…json`; API-28; SV-08 | A background command ends, the agent goes on and is told | Proven |
| AC-022 | API-61 check | A pick stops, switches and continues the same agent's working conversation | Proven |
| AC-023 | `R3-API-22-journey-result.json` (7/7) | Stays on the saved launch, stopped; Configure names it; the next message shows the reason | Proven |

- Screenshots viewed: the continued turn with "Agent runtime changed", the could-not-start message in Configure and chat, a member's chat, the released SDK's chat, and the phone and failure messages in English and Chinese. They match the requirements.
- Superseded failures: earlier runs (`API-39-upgrade-run-1/3/4`, `R3-API-32-43`, `R3-API-43-44-…first-run`) hold failed checks that pass in the later rounds cited above.
- More evidence requested: `None`. User check needed: `No`.

## Release Decision

- Decision: `Beta`, then the application SDK. No stable.
- Decided by: the user, 2026-12-27, in the Solution Designer's conversation: "We need to release ba new beta for this ticket write in the requirement. And send a message to delivery engineer"; also his standing rule of 2026-12-24 and the requirements' Delivery Conditions (`55978a7f3f`).
- **Waiver:** the user, 2026-12-27: "And also waive for codex". The three Codex rows of the release smoke check are waived **for this beta only**: the account has no usage left until 2027-01-02 23:33. Every other row must pass. The release notes name it as a known gap.

## Docs Sync Result

- `docs-sync-report.md`: `Updated` (`agent_team_execution.md`).

## Ticket State Transition

- Moved to `tickets/done/configure-switches-running-98`: `Yes`.

## Repository Finalization

- Ticket branch: `codex/autobyteus-98-configure-switches-running`.
- Ticket branch first push (`b5aefadf81`): `Completed`; Secret Gate `PASS` over 109 commits.
- Finalization target: `origin`, `personal`.
- Merge into target: `finalize/configure-switches-running-98` from `origin/personal` `2aeb7975b7`, merge `d3f1fb284c` (second parent `c7ce2b6f87`, the ticket tip; same tree). Secret Gate `PASS` (111 commits).
- Target advanced after verification: `No`.
- Push target branch: `Completed` (`2aeb7975b7..d3f1fb284c`).
- User's checkout (`/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-workspace`): `Updated to d3f1fb284c`, fast-forward only; later record commits are taken in the same way.
- Repository finalization status: `Completed`.

## Release / Publication / Deployment

- Applicable: `Yes`. Method: `Project Release Guide`.
- SDK dry run before the merge (`release-application-sdk.yml`, run `52151394157` on the ticket branch, `b5aefadf81`): `success` (`Publish to npm` skipped, as for a branch).
- Beta and SDK: in progress; recorded in a later commit.
- Build-only release run: not required (no workflow, Dockerfile, package manifest, script or packaging change).

## Environment Or Persisted-Data Transition Notes

- Approved persisted-data decision: nothing is migrated and no new record is stored (SR-016). Upgrade proven by `R4-API-39-upgrade.json`.
- Delivery action required: `None`.

## Verification Checks

- Secret Gate over `origin/personal..HEAD`: `PASS`.
- Pre-tag checks on the merged tree (`d3f1fb284c`): licensing `PASS`; artifact hygiene `PASS`; Secret Gate `v1.5.22-beta.1..HEAD` `PASS` (145 commits); desktop signing readiness `PASS`; extensions catalog and applications listing keys equal the repository keys, both fixed releases hold their files, the catalog lists `voice-input`; Grok usage headroom `ok` before the smoke check.
- No private application's name in added lines, commit messages or file names. Commit identities on the branch are neutral.

## Rollback Criteria

- A Save stops or switches a conversation it should not, loses a conversation, or stored conversations no longer read: install the previous beta (`v1.5.22-beta.1`) and fix forward with a new version. Published tags are not moved.

## Final Status

- Verification complete: `Yes`
- Repository finalization complete: `Yes`
- Release complete: `No`
- Terminal package sent to the Solution Designer: `No`
