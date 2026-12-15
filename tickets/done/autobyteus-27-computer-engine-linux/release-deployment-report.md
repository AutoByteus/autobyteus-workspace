# Delivery / Release / Deployment Report: autobyteus-27

## Release / Publication / Deployment Scope

None. The founder authorized finalization only (DEC-042); no release, tag or catalog change.

## Project Release Guide

- Release guide path and revision: `RELEASE.md` as integrated at `a853e7a533` (from `origin/personal` `6e736a7a8a`). E has no guide of its own; W's guide ("AutoByteus Extensions") and E's README apply.
- Deviations from the guide and why: none from `RELEASE.md`. One from the requirements (Constraints): the merge runs on the founder's direct word to the Solution Designer (DEC-042), not through the Mac PTM, and without a Mac parity check first. The Project Task Manager was told before the merge; its hold arrived after the workspace push, and it lifted the hold after the Mac check (Repository Finalization).
- Proposed guide fixes: none.

## Handoff Summary

- Handoff summary artifact: [handoff-summary.md](handoff-summary.md)
- Handoff summary status: `Updated`
- Delivery revision record: [delivery-revision-record.md](delivery-revision-record.md)
- Current delivery revision ID: `DR-004`

## Initial Delivery Integration Refresh

- Bootstrap base reference: `origin/personal`; validated state contained `0de9c32a7c`.
- Latest tracked remote base reference checked: `6e736a7a8a`.
- Base advanced since bootstrap or previous refresh: `Yes` (DR-001: 92 commits; DR-002: 33; DR-003: 26)
- New base commits integrated into the ticket branch: `Yes`
- Local checkpoint commit result: `Not needed` (no uncommitted tracked changes)
- Integration method: `Merge`
- Integration result: `Completed`. DR-001 `f5f9e4695e`; DR-002 `65525fdc41`; DR-003 `a853e7a533`, no conflicts. Head before the DR-003 merge: `be8169b1d0`.
- Delivery edits started only after integrated state was current: `Yes`
- Handoff state current with latest tracked remote base: `Yes`

Environment for both rounds: `env -i`, private HOME, TMPDIR and caches under `/home/ryan-ai/hdd_drive/ab27/delivery`, Node 22.23.2, pnpm 10.28.2. Logs are copies in `evidence/DR-001/`, `evidence/DR-002/` and `evidence/DR-003/`.

### DR-003 rerun plan and results (on `a853e7a533`)

The new base is two private-network and runtime-install test files and the `1.5.17-beta.6` version bump.

| Group | Command | Result |
| --- | --- | --- |
| 1 Cheap gates | server and web `typecheck`; `check:test-catalog` (3618 files); `check_licensing.py`; `check_repository_artifact_hygiene.py`; `check:module-cycles` | All PASS; typechecks at baseline, no new reciprocal folder pair ([logs](evidence/DR-003/)) |
| 2 Hand-resolved files | none | — |
| 3 Ticket tests the base reaches | none | — |
| 4 Incoming tests reaching ticket code | none | — |

Everything below and API-REV-003 stands.

### DR-002 rerun plan and results (on `65525fdc41`)

| Group | Command | Result |
| --- | --- | --- |
| 1 Cheap gates | `pnpm -C autobyteus-server-ts typecheck` | PASS: production 0; tests 848 in 275 files = baseline ([log](evidence/DR-002/typecheck-server.log)) |
| 1 | `pnpm -C autobyteus-web typecheck` | PASS: production 0; tests 85 in 35 files = baseline ([log](evidence/DR-002/typecheck-web.log)) |
| 1 | `pnpm check:test-catalog` | PASS, 3618 files ([log](evidence/DR-002/catalog.log)) |
| 1 | `python3 scripts/check_licensing.py`; `python3 scripts/check_repository_artifact_hygiene.py` | PASS; PASS ([licensing](evidence/DR-002/licensing.log), [hygiene](evidence/DR-002/hygiene.log)) |
| 1 | `pnpm check:module-cycles` (strict; base `81bc988980`, head `65525fdc41`) | exit 0, no new reciprocal folder pair ([log](evidence/DR-002/cycles.log)) |
| 2 Hand-resolved files | none | — |
| 3 Ticket tests the base reaches | none | The computers, extensions and remote-collaboration code and the computers unit tests import nothing from `autobyteus-ts`; the web code is untouched by the base |
| 4 Incoming tests reaching ticket code | none | — |

- Not needed: `codegen:check` (no GraphQL or generated change in the new base) and a dependency install (no manifest or lockfile change).
- Stands: the DR-001 results (below) and API-REV-003. The live relay suite ran on `dc9a0fcbaf`; the new base's changes (native agent memory and prompt rendering in `autobyteus-ts`, a Memory Sync folder exclusion, a type-only change in `node-visibility.ts`) do not meet the ticket's pairing or computer code.
- Module-cycles review notes (2, same edge at depths 2 and 3): `computers -> remote-collaboration/domain` from `computer-pairing.ts`. Disposition: one of the two edges planned and accepted by architecture review (AR27-011) and confirmed by code review.
- Audit runs, outside the rerun plan: the cited tests that had no kept log. Five web specs, 40 of 40 ([log](evidence/DR-002/web-cited-specs.log)); `tests/unit/extensions/extension-manager.test.ts`, 36 of 36 ([log](evidence/DR-002/extension-manager.log)).
- Scratch: `ab27/delivery` removed after the logs were copied. No live start, VM, Docker or download.
- Post-integration verification result: `Passed`

### DR-001 results that still stand (on `f5f9e4695e`)

- Cheap gates passed, including `pnpm -C autobyteus-web codegen:check` ([log](evidence/DR-001/codegen.log)).
- `tests/unit/computers`: 12 files, 158 tests passed ([log](evidence/DR-001/unit-computers.log)).
- Delivery mistake in DR-001, corrected there: the first offline `pnpm install` picked a new private store, began rebuilding W's `node_modules` and failed. Rerun with `--store-dir /home/ryan-ai/hdd_drive/.pnpm-store`: exit 0.

## Verification

- Evidence judged: `Sufficient`. 11 of 13 acceptance criteria are proven on the Linux x64 host (live runs, plus unit and component tests for platform-independent parts). AC-006 is an accepted risk (DEC-041) and AC-008 is outside the approved scope. QR-001 is accepted as measured by the founder (DEC-040), QR-003 under DEC-041.
- Evidence relied on: API-REV-003 as updated at `e92fc21348`, `evidence/API-linux/RLY/rly-sr040-*`, `evidence/API-linux/API-15/`, the cited unit tests, the DR-002 audit runs and the DR-001 spot checks of API-11l, API-08c and API-15.
- API-REV-003 still reads `Fail` pending DEC-040: it was written before the founder's decision of 2026-12-15. That was its only remaining item.
- Mac check, as reported by the Project Task Manager (delivery did not see its evidence): the Mac PTM checked the four shared files in `a7a92da758` and the extensions package at `b837020e`, 86/86 on the Mac.

| Acceptance-Criteria ID | Cases And Files Checked | What You Saw | Judgement |
| --- | --- | --- | --- |
| AC-001 | API-11l, API-08c CEL-02; API-15 R1/R2 | Install to installed and ready (about 87 s); corrupted pin gives Failed with the SHA-256 reason (DR-001 check) | `Proven`. Engine files came from a verified local folder. |
| AC-002 | API-08c CEL-03; `rly-sr040-evidence/RLY-01…04.json`, `rly-sr040-vitest.txt` | 7/7 cases; five create/destroy cycles with AutoByteus all ok; native turn and delegated file returned through the relay | `Proven` for the success paths. CMP provider paths not run (keyless); a forced engine-start failure not produced live. |
| AC-003 | RLY-04/05 results; API-11l | Seven surfaces scanned, no key found; no container, peer or record left; Read folder unwritable for guest root | `Proven` |
| AC-004 | API-08c, API-14d (unchanged) | Stopped machine after the last computer; kept state intact | `Proven` |
| AC-005 | `extension-manager.test.ts:509`; `computer-kept.test.ts:302`; `ExtensionDialogs.spec.ts`; API-15 R7; RLY-07 | Failed Remove deletes nothing; Off leaves kept computers stopped; Cancel removes nothing; Remove names the kept computer | `Proven` |
| AC-006 | CEL-01; API-05/06; DEC-041 | Refusals live; missing tools and lost KVM access only through the scripted host | `Accepted unverified risk` (DEC-041): the real probe's negative outcomes not run on a real host |
| AC-007 | API-11k/11l (unchanged) | All five 808 checks, refusals, capacity | `Proven`, with the unproven locations below |
| AC-008 | DEC-006, DEC-042 | Approval covers linux-x64 only | Not in this merge; the Mac tests arm64 in a VM |
| AC-009 | API-07a/b (unchanged) | v4 listing, platforms, licences, pins | `Proven` |
| AC-010 | API-14d SKL-05; `sharedFoldersStore.spec.ts`; `EngineRestartDialog.spec.ts` | Later kept at the store; card Confirm restarts and names what closes; Cancel restarts nothing | `Proven` |
| AC-011 | API-14d SKL-06…12; `RLY-06.json`; `computer-kept.test.ts:142/250/293`; `computer-engine.test.ts:57`; `computer-manager.test.ts:394` | Relayed turns in all three stages on the same node; idle stop, delete with engine off, lost folder and leftover sweep asserted | `Proven`. A changed host address is outside it (DEC-038, FU-27-12). |
| AC-012 | API-14d SKL-11; `ExtensionCard.spec.ts`; `ExtensionDialogs.spec.ts`; `managedComputersStore.spec.ts` | Real upgrade keeps disk and computers; the engine's Update opens its own card; Confirm updates, Cancel starts nothing | `Proven` |
| AC-013 | API-15 R1–R7 | Card states, dialog and package page, en and zh-CN | `Proven` (R4 under DEC-036), in headless Chrome, not the desktop app |
| QR-001 | API-08b/08c; DEC-040 | 34,254 and 31,929 ms from a stopped engine; limit 30,000; 5.6 s with the engine running | Missed as measured; **accepted by the founder** (DEC-040) |
| QR-002, QR-004 | API-07b, API-11k/11l (unchanged) | Download size and warm start within limits | `Proven` |
| QR-003 | API-11c/d, API-11k, API-08c CEL-02; DEC-041 | 86.7 and 87.7 s with cached inputs; 963.7 MB to download | `Accepted unverified risk` (DEC-041): no timed Install over a real connection |

- User check needed: `No`.

## Release Decision

- Decision: `No release`
- Decided by: the founder authorized finalization only (DEC-042); no release was asked for.

## Docs Sync Result

- Docs sync artifact: [docs-sync-report.md](docs-sync-report.md)
- Docs sync result: `Updated` in DR-001 (`remote_collaboration.md`, `computers.md`); `No impact` for the DR-002 and DR-003 base merges.

## Ticket State Transition

- Ticket moved to `tickets/done/`: `Yes`, `tickets/done/autobyteus-27-computer-engine-linux/`

## Version / Tag / Release Commit

None.

## Repository Finalization

- Bootstrap context source: investigation notes and execution gate.
- Authorization: DEC-042, founder, 2026-12-15, relayed by the Solution Designer; then the Project Task Manager's `GO`.
- Ticket branches, pushed after the Secret Gate passed: W `design/autobyteus-27-computer-engine-linux` `734c770887` (175 commits scanned); E `feat/autobyteus-27-computer-engine-linux` `b837020e3c` (5 commits, gitleaks 8.30.1 with W's `.gitleaks.toml`).
- W into `origin/personal`: merge `a7a92da758b251394c1a8a24314f2884db2c5ca7` (parents `6e736a7a8a`, `734c770887`), pushed 2026-12-15T03:26:22Z.
- Sequence, for the record: delivery told the Project Task Manager, then merged and pushed W at once without waiting. Its hold (Task constraint 5: Mac checks before the merge) arrived after that push. Nothing was reverted or force-pushed; E and all further pushes waited.
- `GO` from the Project Task Manager after the Mac check: the W merge stays; merge E; no release freeze.
- E into `origin/main`: merge `79126723dc07a0b046d60f6c78016b5c2664f30b` (parents `c279b6a`, `b837020`), tree equal to the ticket branch head, gitleaks passed, pushed 2026-12-15T03:30:34Z.
- Workflows: GitHub showed no run for either merge commit.
- Records: this records-only commit follows on `personal`, after the Secret Gate.
- User's checkout of `personal` (`/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-workspace`): updated by `--ff-only` from `de78c96233` to `a7a92da758`, untracked files unchanged; updated again after this records commit is pushed. There is no separate user checkout of E.
- Repository finalization status: `Completed`

## Release / Publication / Deployment

- Applicable: `No`
- Release notes handoff result: `Not required` this round.

## Post-Finalization Cleanup

- Ticket scratch `/home/ryan-ai/hdd_drive/ab27` (5.3 GB, including delivery's and API/E2E's): removed, on the Project Task Manager's request. No mount, process or VM was using it. The curated evidence is in the ticket; raw harness logs and test homes went with the scratch.
- E clone: on `main` `79126723dc`; merged local branches `feat/…` and `finalize/…` deleted.
- W worktree and its merged local branches `design/…` and `finalize/…`: removed after this records commit is pushed; the result is in the terminal message.
- Kept on purpose: the unmerged backup branches from before the rebases, W `backup/autobyteus-27-pre-808` `2e77051eda`, E `backup/autobyteus-27-pre-808` `4230519ac9` and `backup/autobyteus-27-pre-792-A2` `93885237a9`. The E ones exist only in that clone (`autobyteus-worktrees/autobyteus-27-extensions`, 2 MB), so the clone stays.
- Kept: the remote ticket branches in both repositories, as earlier tickets' are.

## Release Notes Summary

- Release notes artifact: [release-notes.md](release-notes.md). Its Linux bullets are true only once the `computer-engine` package 1.0.0 and the catalog are published: a release that takes this ticket's notes earlier should leave the Linux section out. The pairing bullets apply to any app release with this merge.
- Release notes status: `Updated`

## Environment Or Persisted-Data Transition Notes

- Approved persisted-data decision: no released legacy data; only the exact unreleased 770 record is disposable.
- Delivery action required: `None`

## Rollback Criteria

Fix forward, or revert the merge commit (W `a7a92da758`, E `79126723dc`) against its first parent in a reviewed change. No data conversion, tag or published artifact is involved.

## Required residual lines

Unproven on real Linux: writable folder under /mnt or /media.
Unproven on real Linux: folder under /opt.
Unproven on real Linux: folder under /tmp.
Unproven on real Linux: final-source linux-x64 release-pipeline server package and published Docker image.
Unproven on real Linux: packaged Linux desktop app (Electron).
Unproven on real Linux: SDK 0.4.1 metadata and unused mobile UI changes.

## Final Status

- Verification complete: `Yes`
- Repository finalization complete: `Yes`
- Applicable release/deployment/rollout complete or not required: `Yes` (none applicable)
- Applicable safe cleanup complete or not required: `Yes`, once the W worktree is removed after this push (terminal message)
- Unresolved blocker: none. Open outside this merge: AC-008 (linux-arm64), tested by the Mac in a VM.
- Successful terminal package eligible for return: `Yes`, after the steps above
