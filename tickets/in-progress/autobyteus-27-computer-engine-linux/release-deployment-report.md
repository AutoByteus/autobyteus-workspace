# Delivery / Release / Deployment Report: autobyteus-27

## Release / Publication / Deployment Scope

None. No release was requested and none is authorized.

## Project Release Guide

- Release guide path and revision: `RELEASE.md` as integrated at `65525fdc41` (from `origin/personal` `81bc988980`).
- Deviations from the guide and why: none. The Secret Gate has not been run by delivery because nothing was pushed; it is required before the first push of W's ticket branch and again on the merged state.
- Proposed guide fixes: none.

## Handoff Summary

- Handoff summary artifact: [handoff-summary.md](handoff-summary.md)
- Handoff summary status: `Updated`
- Delivery revision record: [delivery-revision-record.md](delivery-revision-record.md)
- Current delivery revision ID: `DR-002`

## Initial Delivery Integration Refresh

- Bootstrap base reference: `origin/personal`; validated state contained `0de9c32a7c`.
- Latest tracked remote base reference checked: `81bc988980` (fetched again after the merge; unchanged).
- Base advanced since bootstrap or previous refresh: `Yes` (DR-001: 92 commits; DR-002: 33 commits)
- New base commits integrated into the ticket branch: `Yes`
- Local checkpoint commit result: `Not needed` (no uncommitted tracked changes)
- Integration method: `Merge`
- Integration result: `Completed`. DR-001 `f5f9e4695e`; DR-002 `65525fdc41`, no conflicts. Head before the DR-002 merge: `8f9848eb46`.
- Delivery edits started only after integrated state was current: `Yes`
- Handoff state current with latest tracked remote base: `Yes`

Environment for both rounds: `env -i`, private HOME, TMPDIR and caches under `/home/ryan-ai/hdd_drive/ab27/delivery`, Node 22.23.2, pnpm 10.28.2. Logs are copies in `evidence/DR-001/` and `evidence/DR-002/`.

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

- Evidence judged: `Insufficient` for finalization. 11 of 13 acceptance criteria are proven on the Linux x64 host (live runs, plus unit and component tests for platform-independent parts); AC-006 is partial and AC-008 is outside the approved scope. QR-001 is failed and QR-003 partial.
- Evidence relied on: API-REV-003 (Acceptance-Criteria Proof and Cases), `evidence/API-linux/RLY/rly-sr040-*`, `evidence/API-linux/API-15/`, the cited unit tests, the audit runs above, and the DR-001 spot checks of API-11l, API-08c and API-15.

| Acceptance-Criteria ID | Cases And Files Checked | What You Saw | Judgement |
| --- | --- | --- | --- |
| AC-001 | API-11l, API-08c CEL-02; API-15 R1/R2 | Install to installed and ready (about 87 s); corrupted pin gives Failed with the SHA-256 reason (DR-001 check) | `Proven`. Engine files came from a verified local folder. |
| AC-002 | API-08c CEL-03; `rly-sr040-evidence/RLY-01…04.json`, `rly-sr040-vitest.txt` | 7/7 cases; five create/destroy cycles with AutoByteus all ok; native turn and delegated file returned through the relay | `Proven` for the success paths. CMP provider paths not run (keyless); a forced engine-start failure not produced live. |
| AC-003 | RLY-04/05 results; API-11l | Seven surfaces scanned, no key found; no container, peer or record left; Read folder unwritable for guest root | `Proven` |
| AC-004 | API-08c, API-14d (unchanged) | Stopped machine after the last computer; kept state intact | `Proven` |
| AC-005 | `extension-manager.test.ts:509`; `computer-kept.test.ts:302`; `ExtensionDialogs.spec.ts`; API-15 R7; RLY-07 | Failed Remove deletes nothing; Off leaves kept computers stopped; Cancel removes nothing; Remove names the kept computer | `Proven` |
| AC-006 | CEL-01; API-05/06; the requirements' evidence method | Refusals live; missing tools and lost KVM access only through the scripted host; the isolated missing-tool environment was not run | `Not Proven` (partial); no `DEC-*` accepts it |
| AC-007 | API-11k/11l (unchanged) | All five 808 checks, refusals, capacity | `Proven`, with the unproven locations below |
| AC-008 | DEC-006 | Approval covers linux-x64 only | Not in approved scope |
| AC-009 | API-07a/b (unchanged) | v4 listing, platforms, licences, pins | `Proven` |
| AC-010 | API-14d SKL-05; `sharedFoldersStore.spec.ts`; `EngineRestartDialog.spec.ts` | Later kept at the store; card Confirm restarts and names what closes; Cancel restarts nothing | `Proven` |
| AC-011 | API-14d SKL-06…12; `RLY-06.json`; `computer-kept.test.ts:142/250/293`; `computer-engine.test.ts:57`; `computer-manager.test.ts:394` | Relayed turns in all three stages on the same node; idle stop, delete with engine off, lost folder and leftover sweep asserted | `Proven`. A changed host address is outside it (DEC-038, FU-27-12). |
| AC-012 | API-14d SKL-11; `ExtensionCard.spec.ts`; `ExtensionDialogs.spec.ts`; `managedComputersStore.spec.ts` | Real upgrade keeps disk and computers; the engine's Update opens its own card; Confirm updates, Cancel starts nothing | `Proven` |
| AC-013 | API-15 R1–R7 | Card states, dialog and package page, en and zh-CN | `Proven` (R4 under DEC-036), in headless Chrome, not the desktop app |
| QR-001 | API-08b/08c; DEC-040 | 34,254 and 31,929 ms from a stopped engine; limit 30,000 | **Failed; decision `Needs user`** |
| QR-002, QR-004 | API-07b, API-11k/11l (unchanged) | Download size and warm start within limits | `Proven` |
| QR-003 | API-11c/d, API-11k, API-08c CEL-02 | 86.7 and 87.7 s with cached inputs; download time never measured | `Not Proven` (partial); no `DEC-*` accepts it |

- Two wording notes on API-REV-003, neither changes a judgement. The scorecard says API-15 ran in a "real isolated app"; its case row says headless Chrome (DEC-016), and the desktop app stays unproven (residual line). The RLY-06 text says "up to ~92 s past the node's own restart"; `elapsedMs` counts from the start of the sampling, before the first ready, so the sample after the restart was taken less than 92 s after it.
- More evidence requested: none from API/E2E directly. The Solution Designer is asked for the QR-001 decision and for a decision on AC-006 and QR-003 (accept by `DEC-*`, or send back for more evidence).
- User check needed: `No` (the DEC-040 question is a decision, not a check).

## Release Decision

- Decision: `No release`
- Decided by: the requirements and execution gate (release only on the founder's word through the Mac PTM, after Mac checks).

## Docs Sync Result

- Docs sync artifact: [docs-sync-report.md](docs-sync-report.md)
- Docs sync result: `Updated` in DR-001 (`remote_collaboration.md`, `computers.md`); `No impact` for the DR-002 base merge.

## Ticket State Transition

- Ticket moved to `tickets/done/`: `No` (finalization blocked)

## Version / Tag / Release Commit

None.

## Repository Finalization

- Bootstrap context source: investigation notes and execution gate.
- Ticket branch: `design/autobyteus-27-computer-engine-linux` (W); `feat/autobyteus-27-computer-engine-linux` (E)
- Ticket branch commit result: local merges and delivery records committed; not pushed.
- Finalization target: W `origin/personal`; E `origin/main`.
- Merge into target / push: not done.
- User's checkout of the target branch: `Not updated:` nothing was merged.
- Repository finalization status: `Blocked`
- Blocker: QR-001 undecided; no founder authorization; Mac parity check pending; AC-006 and QR-003 without a disposition.

## Release / Publication / Deployment

- Applicable: `No`
- Release notes handoff result: `Not required` this round.

## Post-Finalization Cleanup

- Not started; worktrees and branches are kept. W also holds two untracked build outputs, `autobyteus-application-backend-sdk/dist/` and `autobyteus-application-sdk-contracts/dist/`.

## Escalation / Reroute

- Classification: `Unclear` (open requirement decision, two criteria without a disposition, missing authorization).
- Recommended recipient: `/solution_designer`
- Why final handoff could not complete: see Verification and Repository Finalization.

## Release Notes Summary

- Release notes artifact: [release-notes.md](release-notes.md) (draft, unchanged in DR-002). Linux appears to users only once the package 1.0.0 and the catalog are published.
- Release notes status: `Updated`

## Environment Or Persisted-Data Transition Notes

- Approved persisted-data decision: no released legacy data; only the exact unreleased 770 record is disposable.
- Delivery action required: `None`

## Rollback Criteria

Nothing is merged or released. W's head before delivery was `c8ebfb5982`.

## Required residual lines

Unproven on real Linux: writable folder under /mnt or /media.
Unproven on real Linux: folder under /opt.
Unproven on real Linux: folder under /tmp.
Unproven on real Linux: final-source linux-x64 release-pipeline server package and published Docker image.
Unproven on real Linux: packaged Linux desktop app (Electron).
Unproven on real Linux: SDK 0.4.1 metadata and unused mobile UI changes.

## Final Status

- Verification complete: `No`
- Repository finalization complete: `No`
- Applicable release/deployment/rollout complete or not required: `Yes` (none applicable)
- Applicable safe cleanup complete or not required: `No` (not started)
- Unresolved blocker: QR-001 undecided (DEC-040); AC-006 and QR-003 without a disposition; merge/release unauthorized; Mac parity pending.
- Successful terminal package eligible for return: `No`
