# Delivery / Release / Deployment Report — small-followups-654 (autobyteus-654)

## Release / Publication / Deployment Scope

- Ticket `small-followups-654` (Project Task `autobyteus-654`), `task_size: Large`, `architectural_risk: High`, reviewed route (source review CRR-002 Pass 9.5/10 and CRR-005 Pass, API/E2E API-REV-001 … 004 at 93%, test-code review CRR-008 Pass).
- Scope: the base refreshes, docs sync, verification from evidence, finalization onto `personal`, the archive and cleanup. No release.
- Delivery rounds: round 1 held the package for the founder's decision DEC-002 (the Nodes row layout; decided 2026-11-30: the compact row) and for the removal of the decision switch and the unchosen layout; round 2 found one duplicate phone-probe case ID after the base refresh (`Local Fix`, `MSP-124` → `MSP-654-1`, IR-004, reviewed as CRR-007/CRR-008); round 3 (this one) completed.

## Project Release Guide

- Release guide path and revision: `RELEASE.md` at `origin/personal` @ `393eb49593`.
- Deviations from the guide and why: `None`. The guide's "audit, do not redo" rule held: delivery opened the execution report and the evidence it names and did not rerun the whole unit, E2E or phone-probe suites, the fresh-clone desktop build or the live-gated cases that API/E2E ran.
- Proposed guide fixes: `None`.

## Handoff Summary

- Handoff summary artifact: `tickets/done/small-followups-654/handoff-summary.md`
- Handoff summary status: `Updated`
- Delivery revision record: `tickets/done/small-followups-654/delivery-revision-record.md`
- Current delivery revision ID: `DR-001`
- Notes: the ticket documents are archived under `tickets/done/small-followups-654/`; paths in earlier documents that say `tickets/in-progress/small-followups-654/` mean this folder.

## Initial Delivery Integration Refresh

- Bootstrap base reference: `origin/personal` @ `0fdf69b620`
- Latest tracked remote base reference checked: round 1 `445f5f2c9f` (40 commits ahead), round 2 `393eb49593` (74 commits ahead), round 3 `393eb49593` again (unchanged), and again before the push (below).
- Base advanced since bootstrap: `Yes`
- New base commits integrated into the ticket branch: `Yes`, 74 commits, merged once as `e751b8b6bc`. Files changed by both sides: `autobyteus-server-ts/src/runtime-management/claude/client/claude-sdk-client.ts` (this ticket's L6 removes `getSessionMessages`; the base adds the `Monitor` and `TaskStop` tool names: disjoint hunks), its unit test, and `autobyteus-web/tests/e2e/mobile-shell-probe.mjs`. The merge was textually clean, but the two files that define a probe case each added the case ID `MSP-124` (this ticket's H4 and autobyteus-674's person pictures), which git could not show; the probe's own guard spec caught it (round 2, `DEL-01`).
- autobyteus-546 Round B check (the removed GraphQL fields `restoreAgentRun` and `agentRunCollaborationMemberProjection`): no test in the merged tree calls them, and `getSessionMessages` is called only by the SDK's own function in `tests/helpers/claude-session-messages.ts`. The code reviewer checked the merge as an exact union of both sides for every file either side changes (CRR-007).
- Local checkpoint commit result: `Completed` (`3e2f2c2517`, the architecture reviewer's two files)
- Integration method: `Merge` (`e751b8b6bc`)
- Integration result: `Completed`
- Post-integration executable checks rerun: `Yes` (`evidence/DEL-post-integration/`, HEAD `87052bc3b1`):

| Check | Result |
| --- | --- |
| `pnpm install --frozen-lockfile` | exit 0 (`DEL-03`) |
| `pnpm -C autobyteus-web codegen:check` | `autobyteus-web/generated/graphql.ts is current.` (`DEL-03`) |
| `pnpm -C autobyteus-server-ts typecheck` | `production errors: 0; test-file errors: 971 in 298 files (baseline 971 in 298 files)`, PASS (`DEL-03`) |
| `pnpm -C autobyteus-web typecheck` | `... 85 in 35 files (baseline 85 in 35 files)`, PASS (`DEL-03`) |
| The three web guards (`guard:web-boundary`, `guard:localization-boundary`, `audit:localization-literals`) | `Passed`; zero unresolved (`DEL-03`) |
| The phone probe's case-ID guard `mobile-shell-case-ids.spec.ts` | `Tests 4 passed (4)` (it failed on the unfixed merge, `DEL-01`) (`DEL-04`) |
| Server rebuild, then RF-01 (K1, a real agent turn on the built server, `RUN_READ_FILE_E2E=1`, `env -i`, a real-path `HOME`) | `Tests 1 passed (1)`; the receipt equals API/E2E's (5460000 bytes, 60000 lines, 2097147-byte parts, CRLF kept) (`DEL-04`) |
| The node-files E2E (J1's route) | `Tests 6 passed (6)` (`DEL-04`) |
| Targeted unit areas: autobyteus-ts file tools and input processors; server run-history, api, node-files, Claude backend, agent-memory, runtime-management and architecture; web Team recovery, status, background tasks, nodes, progress, markdown and the probe's guard spec | `109 passed`; `213 files, 1544 passed`; `55 files, 525 passed` (`DEL-05`) |
| `python3 scripts/check_repository_artifact_hygiene.py`, `python3 scripts/check_licensing.py` | PASS; consistent (107422 tracked files, after the archive move) |

- Post-integration verification result: `Passed`. API/E2E ran the phone probe cases on the merged branch (API-REV-004: MSP-119, MSP-120, MSP-654-1 Pass; 60 H4 specs), which I did not repeat. The whole unit, E2E and probe suites were not rerun by delivery.
- Delivery edits started only after the integrated state was current: `Yes`.
- Handoff state current with latest tracked remote base: `Yes` (the fetch before the push is in Repository Finalization).

## Verification

- Evidence judged: `Sufficient`, with two named exceptions (REQ-D and REQ-L9, below), neither covered by a `DEC-*` decision.
- Evidence relied on: `api-e2e-execution-coverage-report.md` (API-REV-004 header and API-01 … API-15), its Acceptance-Criteria Proof and the files they name (`evidence/API/`, `evidence/IMP-*`); final confidence 93%, no category below 92%; source reviews CRR-002 and CRR-005, test-code reviews CRR-004 … CRR-008; the integrated-state reruns above. Mocked or emulated: runtimes are scripted (the LM Studio stand-in, the scripted AGY CLI), nodes invented on built servers; no real provider. Not tested: H2's real commit window and H3 end to end (spec-proven only: the requirement's stated method); the live-gated cases (MSP-98, -106, -107, RRB-3 and the live Claude integration suites, FU-006), which this ticket's changes do not need; signing, notarization and the other operating systems for the desktop build.
- Accepted unverified risks (a `DEC-*` evidence decision): `None`. DEC-001 … DEC-004 are product decisions, not evidence decisions. The two named exceptions below are therefore not accepted risks; they are reported so the Solution Designer decides.

| Requirement | Cases And Files Checked | What You Saw | Judgement |
| --- | --- | --- | --- |
| REQ-K1 (critical) | `API/API-01-read-file-rf-01.log`, `API-01-RF-01.json`; `DEL-04` rerun; IMP-11 | the whole read refused with "is 5.2 MiB (5460000 bytes), too large to read whole. Read it in parts …"; three parts of 2097147, 2097179 and 1674722 bytes; lines 1 … 60000 once, in order; `"1: first\r\n2: second\r\n"`; my rerun's receipt has the same sizes and keys | Proven |
| REQ-I1 (critical) | `API/API-02-runtime-switch.log`, `runtime-switch-evidence.json`; IMP-13 | `RSW-02 Pass`; `prefaceSent: true`; one "Agent runtime changed" row and no preface row live and after the reload | Proven |
| REQ-H4 (critical) | `API/API-15-h4-on-merge.log`, `API-15-h4-specs.log`; `IMP-10`; API-04 | MSP-119, MSP-120, MSP-654-1 `Pass` on the merged branch; 60 specs pass; the wait spec "waits through a long turn every 10 s with no notice"; the earlier real-server run `holdMs 40000, readsDuringTurn 5, failuresDuringTurn 0, noticeDuringTurn 0` | Proven |
| REQ-H2, REQ-H3 (critical) | `IMP-10-h2-h4-team-recovery.log` | the H2 specs (one retry after the recovery's end, none when no recovery, the message within one tick when exhausted, after 30 s, and for any other refusal) and the H3 specs (a snapshot the view rejects, one that cannot be parsed, a wrong phase: each `reopen_required`; any other invalid message is dropped); each with a failing control | Proven by its stated method (spec); not driven end to end |
| REQ-J1 | `API/API-07-node-files.log` and its control; `API-03-04-msp-39-124/`; `DEL-04` rerun | `Tests 6 passed`; the control with the base's version form `expected 304 to be 200`; `inPlaceSameSizeSameSecond shownMs {desktop: 558, phone-live: 557}`, one read each | Proven |
| REQ-P | `API/API-13-nodes-probe/` and its JSON; `API-14`; IMP-26 | the compact row: NP-P at 800 `"name actions" "server server" "offer offer" "collab collab"`, at 2560 `"name name collab actions" "server offer offer offer"`; 12 × `sideways: false, ok: true`; the Nodes probe 14/14; the screenshot shows the switch and the delete icon together at the right end; no `nodeRowLayout`, `nr-columns` or `nr-compact` left | Proven |
| REQ-L9 | `API/API-05-whole-phone-probe.log`, `API-06-sdv-03.log`; IMP-20 | the whole probe 116/119 Pass; MSP-17, -58, -65 (the stopped Org) Pass, the desktop SDV-03 Pass; MSP-82 and MSP-87 Fail (FU-003: a product defect); MSP-105 Fail once, passes alone (FU-007) | Partly: met as the design allows ("a product defect too large for this Task becomes a follow-up, named"); not a `DEC-*` |
| REQ-D | `evidence/IMP-12-d-pt-e2e-017-under-load.log`; `code-review-report.md` C-06 | instrumented; not reproduced in 6 runs (5 under a load average of 340–450); the cause is unknown; the wait stays | `Not Proven` (the requirement asks for the cause found and fixed); no decision accepts it; recorded as FU-009 |
| REQ-A, B, C, E, I2, I3, K2, K3, L1, L2, L3, L4, L5, L6, L7, L8, L10, L11, M, Q | the implementation's IMP-01 … IMP-27, API-05 … API-10, `API/API-08-*` | each item's specs, probes, guards, literal audit and searches as listed in the implementation handoff's Item Status table; the whole phone probe, a fresh-clone desktop build (`build exit 0`, `[terminal-runtime] ok: node-pty spawn probe`), the whole server E2E (576 passed once the J1 test was rewritten) | Proven (by the implementation's and API/E2E's evidence; not individually reopened) |

- More evidence requested: `None`. REQ-D cannot be strengthened without a failure to read.
- User check needed: `No`.
- Re-verification after later re-integration: `Not needed` (the target did not advance after `e751b8b6bc`).

## Release Decision

- Decision: `No release`
- Decided by: no release was asked for in the request or after, and RELEASE.md's default is no release. A release is available; `release-notes.md` holds the notes.

## Docs Sync Result

- Docs sync artifact: `tickets/done/small-followups-654/docs-sync-report.md`
- Docs sync result: `Updated`
- Docs updated: the ticket's own `run_history.md` (L6); at delivery server `remote_access.md` (the ETag), `autobyteus-ts` `tool_schema_and_configuration.md` (K1), web `agent_execution_architecture.md` (H2–H4, L2), `settings.md` (P), `content_rendering.md` (L8), `remote_access.md` (L7), server `run_events.md` and `run_history.md` (I1). `DESIGN.md`, `TESTING.md`, `RELEASE.md`: no change.

## Ticket State Transition

- Ticket moved to `tickets/done/small-followups-654`: `Yes`
- Archived ticket path: `tickets/done/small-followups-654/`

## Version / Tag / Release Commit

- None (no release).

## Repository Finalization

- Bootstrap context source: `RELEASE.md` Finalization Target (`origin/personal`) and the ticket's recorded bootstrap
- Ticket branch: `codex/small-followups-654`
- Secret Gate before the first push: `scripts/check_secrets.sh origin/personal..codex/small-followups-654` PASS (74 commits). Artifact hygiene PASS (107422 tracked files, after the archive move); licensing PASS; no Windows-hostile character in this ticket's file names (`find` over the archived folder empty).
- Ticket branch commit result: `3613296e6e` (docs sync, delivery records, FU-009, evidence, archive), on top of the reviewed state `87052bc3b1` (merge `e751b8b6bc`)
- Ticket branch push result: pushed `origin/codex/small-followups-654` (new branch)
- Finalization target remote / branch: `origin` / `personal`
- Target advanced after verification / acceptance: `No` (`393eb49593` at every fetch before the push)
- Delivery-owned edits protected before re-integration: `Not needed`
- Re-integration before final merge result: `Not needed`
- Target branch update result: `finalize/small-followups-654` created from `origin/personal` @ `393eb49593` in the ticket worktree (RELEASE.md Finalization Target)
- Merge into target result: `--no-ff` merge `40d4e0c4e3`; its tree equals the ticket branch's `3613296e6e` (`git diff --stat codex/small-followups-654 HEAD` empty). Secret Gate on the merged state: PASS (75 commits)
- Push target branch result: `393eb49593..40d4e0c4e3  HEAD -> personal`
- User's checkout of the target branch (`/Users/normy/autobyteus_org/autobyteus-workspace-superrepo`): fast-forwarded with `git merge --ff-only origin/personal` after this record commit's push when it is on `personal` with no local commits; the result is in the terminal message.
- Repository finalization status: `Completed`

## Release / Publication / Deployment

- Applicable: `No`
- Release/publication/deployment result: `Not required`
- Release notes handoff result: `Not required` (notes ready for the next release: `release-notes.md`)

## Post-Finalization Cleanup

- Dedicated ticket worktree path: `/Users/normy/autobyteus_org/autobyteus-worktrees/small-followups-654`
- Plan, run after the record commit's push: `git worktree remove --force` (only untracked build output `*/dist/` remains), `git worktree prune`, delete the local branches `codex/small-followups-654` and `finalize/small-followups-654`.
- Remote branch: `Not required` (the repository keeps pushed `codex/*` branches).

## Environment Or Persisted-Data Transition Notes

- Approved persisted-data decision: no new stored field or migration. I1 reads older stored traces without changing them (the replay leaves out a stored native hand-over preface); the I1 ingest change only stops writing that notice.
- Delivery action required: `None`.

## Verification Checks

- Secret Gate on the ticket commits (74) and on the merged state (75): PASS. `python3 scripts/check_repository_artifact_hygiene.py` and `python3 scripts/check_licensing.py`: PASS.

## Rollback Criteria

- Revert the merge on `personal`. Nothing is stored in a new shape, so nothing needs converting. After the revert a native runtime switch again stores the hand-over preface as a second notice, and files are served with the older ETag.

## Final Status

- Verification complete (from the evidence): `Yes`
- Repository finalization complete: `Yes` (`40d4e0c4e3` on `personal`; this record commit follows it)
- Applicable release/deployment/rollout complete or not required: `Yes` (not required)
- Applicable safe cleanup complete or not required: run after this record's push (Post-Finalization Cleanup); the result is in the terminal message
- Unresolved blocker: `None` for delivery; REQ-D (FU-009) and the partly met REQ-L9 are the Solution Designer's to judge
- Successful terminal package eligible for return: `Yes`
- Terminal package sent to the Solution Designer: by `send_message_to` after the record commit's push
