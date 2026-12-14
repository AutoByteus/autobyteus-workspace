# Implementation Handoff — autobyteus-27 / Mac -800 · Linux x64

**IR-006 · 2026-12-14 · Ready for independent source review.** SR-036 (DI-27-pair): pairing a computer's node now retries a transient miss and says why each address failed. W source commit `ba5ed1d174751c56c3a90f2bacd1be52e4f89029`. No real run of the retry yet. This handoff authorizes no live execution, merge or release.

## Upstream Artifact Package

- Review applicability: independent architecture review selected (High risk). [ARCH-REV-009 Pass](design-review-report.md), [record](architecture-review-revision-record.md). AR27-012 (Low) is fixed in design (`323ac4ec8c`). The next step is source review.
- [Requirements](requirements-doc.md): approved SR-012 (AC-002: a computer With AutoByteus starts paired). Unchanged.
- [Investigation](investigation-notes.md) L49–L51; [solution history](solution-revision-record.md) SR-036.
- [Design](design-spec.md) § SR-036, "Revision for ARCH-REV-008", on SR-027, SR-019 and SR-013.
- Supplements: [SR-036 review handoff](handoff-architecture-sr036.md), [DEC-034](handoff-evidence-sr034.md), [DEC-035](handoff-evidence-sr035.md), [execution gate](handoff-execution-gate.md), [follow-ups](follow-ups.md).
- Trigger: API-13 RLY-02 failed once with `PAIR_ADDRESS_UNREACHABLE` ([progress](api-e2e-test-progress.md)). The cause of that single miss is **not established**.
- The design review, architecture record and both code-review documents have uncommitted changes in W by their owners. I did not commit them.

## Current Implementation Summary

- Implementation cycle: Rework. Revision record: [implementation-revision-record.md](implementation-revision-record.md), current **IR-006**.
- Related: SR-036; ARCH-REV-008/009; prior source review CRR-006 (IR-005, Pass); API-REV-001 and later API/E2E progress rows. Delivery: N/A.
- Triggering findings: DI-27-pair; AR27-009, AR27-010, AR27-011 (design findings, built as revised).

**IR-006 (this delta), server only:**

1. **Answering node** (`PeerPairing.receivePair`): each offered address that does not answer as the asking node now yields a `PairAddressFailure {address, code, reason?, message ≤300}`. The 409 `PAIR_ADDRESS_UNREACHABLE` carries `addresses`, and its message joins their messages. Probe count, order and 5 s timeout are unchanged.
2. **Asking node** (`refusalOf`): `PEER_PAIRING_REFUSED` details gain `refusedCode` and `addresses`. The other node's input is validated and cut, never thrown on. Code and message are as before.
3. **Computer pairing** (`ComputerPairing.pair(session, peerName, signal?)`): retries only when `refusedCode` is `PAIR_ADDRESS_UNREACHABLE`: at most 3 attempts, 2 s apart, same grant. Each failed attempt is logged as a warning. The final `COMPUTER_START_FAILED` carries the reasons.
4. **Kept start** (`computer-kept.ts`): passes its `signal`, so Stop, Remove or Off ends the pause at once. The temporary start has no signal, as designed.

**Standing implementation (IR-001…005, unchanged here):** the Computer Engine extension has Mac and Linux x64 builds (QEMU/KVM, 9p, host check, program update, guest Docker readiness), plus the W docs and test adapters. See IR-001…005 in the [revision record](implementation-revision-record.md). The extension's server file is the one CRR-006 reviewed (`server/index.mjs` SHA-256 `a9144f0176ee5de6d9682e219f68cd20b204e199d740ec48cff201f4baf307e4`). The extensions branch head is `b837020`, a test-only commit by API/E2E after IR-005.

| Repository | Branch and base | State |
| --- | --- | --- |
| W `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux` | `design/autobyteus-27-computer-engine-linux`, merge base `de78c96233` with `origin/personal` (`0de9c32a7c`, not merged this round) | Source and tests `ba5ed1d174` on `8e471b5504`. Ticket documents and `evidence/IR-006/` in the following commit. Not pushed. |
| E `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-extensions` | `feat/autobyteus-27-computer-engine-linux` | Not touched. Head `b837020`. |

## Routing Classification (Mandatory)

- Task size: **Medium** (package). SR-036 alone is Small.
- Architecture risk: **High**.
- Design reference: design § "Task size and architectural risk" and § SR-036 "Classification".
- Classification: **Confirmed**. Four source files (+118/−23), one of them a one-argument change, on the pairing path shared by all platforms and by user pairing.
- Selected route: **Code Review**, then API/E2E under the existing execution gate.
- Lightweight self-review for the direct route: Not Applicable.
- New design impact or escalation trigger: None.

## Reviewed Behavior Implementation Trace

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-003 (temporary computer With AutoByteus) | A transient miss no longer fails the start; a lasting one says why (AC-002) | temporary start → `ComputerPairing.pair` → `PeerPairing.pair` → `receivePair` | Unit: 2nd attempt pairs; 3 misses fail with reasons and leave nothing behind. No signal: the retry runs to its bound, then the existing removed-while-starting handling applies (unchanged code). |
| UC-008 (kept computer With AutoByteus) | Same, and Stop during the retry ends the start | `computer-kept.ts` → `pair(session, name, signal)` | Unit: Stop during the pause ends at once, with no further attempt and the existing aborted outcome. |
| User and private-network pairing (preserved) | Same single attempt, same code and message | `PeerPairing.pair`, `receivePair` with `caller` | Unit: the 409 lists each address, including the relay-unavailable row. GraphQL extensions gain `refusedCode` and `addresses`. |
| Other refusals (preserved) | No retry, same error | `computer-pairing.ts` | Unit: invalid grant, key conflict, identity mismatch and transport error to the computer's node are tried once. |
| UC-001, 002, 004, 005, 006, 007, 009 | Unchanged by IR-006 | Computer Engine and computers modules as of IR-005 | No code of these paths changed. Real-Linux results are in the API/E2E documents and are not restated here. |

- Changes stayed within the requirements doc's Scope Guardrail: **Yes**.

## Key Files Or Areas

All in W `autobyteus-server-ts/`:

- `src/remote-collaboration/domain/remote-collaboration-settings-error.ts`: `PairAddressFailure`; `refusedCode?`, `addresses?` on the details type.
- `src/remote-collaboration/pairing/peer-pairing.ts`: `addressFailure`, `probeFailure`, `noAddressAnswered`, `answeringAddress` (now `{address, failures}`), `refusalDetails` and its limits (16 entries, 300-character message, 64-character code).
- `src/computers/computer-pairing.ts`: the retry loop, the abortable `sleep`, the warning log, the final message.
- `src/computers/computer-kept.ts`: line 333, one argument.
- `tests/unit/computers/{computer-pairing,computer-kept,computer-manager}.test.ts`, `computer-manager-harness.ts`, `tests/unit/remote-collaboration/{peer-pairing,pairing-settings-resolver}.test.ts`.

## Important Assumptions

- Sequential reuse of one unconsumed grant is valid: a 409 does not consume it (confirmed in ARCH-REV-008; the retry is unit-checked with the same grant).
- Interpretations of design Change 2, for review:
  - The peer's `addresses` is accepted **all or nothing**: one bad entry drops the whole list; the code and message stay.
  - Only `message` is cut. A peer's `address` and `code` strings have no length limit, because the design gives none.
  - A peer's entry `code` is typed as the error-code union but only checked to be a string.
- Failures that are not retried are logged once too ("Each failed attempt is logged").

## Known Risks

- **Root cause unknown.** The retry covers a transient miss and records reasons. A lasting fault still fails, after up to two more attempts.
- Reasons appear only when the answering node runs this code, so the computer's node image must be rebuilt from the implemented W. With an older image there is no `addresses`; the retry still applies, because the old answer already has the code.
- Added time before a failed start: two 2 s pauses plus two more attempts (about 14 s when probes time out at 5 s; each send keeps its 20 s bound).
- A temporary computer removed during the retries finishes them first (design walk).
- The Mac parity check before merge stays in force: the pairing path is shared.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: behavior change on an existing shared path (bounded resilience and diagnostics).
- Reviewed root-cause classification: the single miss is unexplained. The established gaps are one probe per address with the reason discarded, the code dropped by the asking side, and no retry.
- Reviewed refactor decision: **No Refactor Needed** (SR-036 keeps the owners; no new probe, timeout or order).
- Implementation matched the reviewed assessment: **Yes**.
- If challenged, routed as Design Impact: N/A.
- Notes: the probe owner reports the failure; the computer pairing owner decides the retry. The only new import edges are the two the design lists (AR27-011).

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: **None**. The new fields are optional data on an existing error.
- Legacy old behavior retained in scope: **No**.
- Dead code in the touched files and modules removed: **Yes** (none left by this change).
- Dead code found elsewhere, added to `follow-ups.md`: None.
- Shared structures remain tight: **Yes** (one closed failure type, existing codes and reasons only).
- Shared design guidance reapplied: **Yes**.
- Deviations from a design principle in IR-006: **None**. The approved Principle 15 exception for the extension's single server module (design § File responsibility) is unaffected.
- Size guardrails: **Yes**. Non-blank lines: `peer-pairing.ts` 479, `computer-kept.ts` 378 (count unchanged), `computer-pairing.ts` 202, settings error 60. No file takes more than 220 changed lines.
- Notes: `peer-pairing.ts` is close to 500; the next addition there needs a split.

## Persisted Data Transition Check (When Applicable)

- IR-006: **Not Affected**. Nothing written or read changes shape; the new fields travel in one error answer.
- The standing decision for the engine's setup stamp (Directly Usable — No Migration; Discard or Rebuild only for absent setup or exact 770) is unchanged from IR-005.

## Environment Or Dependency Notes

- The [execution gate](handoff-execution-gate.md) and later SD evidence decisions control any live run.
- **FU-27-02 open:** the server typecheck fails on this branch until the frontend SDK is built (IMP-23).
- **Scratch deviation, mine:** the first runs (IMP-20, 21, 23, 24, 26) used the user's HOME and `TMPDIR=/tmp`, and I first put logs, source backups and a `pnpm` wrapper under `/tmp/ab27-sr036.*`. That breaks the gate's "no deliberate files" rule for `/tmp`. I moved them to `/home/ryan-ai/hdd_drive/ab27/ir006` and ran IMP-22, 25 and 27 with private scratch there. Both folders are removed. No host settings changed.
- Build output: I built the frontend SDK for IMP-23 run 2 and removed its `dist` afterwards. The untracked SDK `dist` folders and `autobyteus-web/test-results/` in W are not from this round.
- **Docs for delivery sync** (not edited: the design limits this change to four files and tests): `autobyteus-server-ts/docs/modules/remote_collaboration.md` (about lines 74–82; the 409 now lists per-address reasons) and `docs/modules/computers.md` (about lines 188–196; computer pairing now retries). No node admission rule changes.
- `origin/personal` has since added a test catalog (`TEST-CATALOG.md`); this branch does not have it yet.

## Test Impact Plan

N/A — no test catalog on this branch. Plan: design § SR-036 "Tests" plus a name and owner search. I did not record the plan before changing code; this is written afterwards.

| Name Or Owner | Command | Tests Found |
| --- | --- | --- |
| `answeringAddress`, `refusalOf`, `PAIR_ADDRESS_UNREACHABLE`, `PEER_PAIRING_REFUSED`, `pairing.pair(` | `rg` over the repository, without `tickets/`, `dist/`, `node_modules/` | unit: `peer-pairing`, `pairing-settings-resolver`, `computer-pairing`, `computer-kept`, `computer-manager` (+harness), `node-identity-hold-back`; e2e: `pairing-requests-real-servers`, `peer-host-refused`. Hits in other files are local helpers with the same name. |
| `ComputerPairing`, `PeerPairing`, `RemoteCollaborationSettingsError` | `rg -l` over server tests and web | also `peer-connector`, `peer-directory`, `node-route-permissions`. |
| Computer pairing fakes | `rg -n pairing` on the integration test | `run-binding-deletion-computers`. |

| Test Path Or Case | Group | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| `peer-pairing.test.ts` | — | Needs Update + Add | AC-002 | Every source-table row, truncation, peer-input validation. |
| `computer-pairing.test.ts` | — | Add | UC-003/008 | Retry with the same grant, three misses, no-retry refusals, aborts. |
| `computer-kept.test.ts` | — | Needs Update + Add | UC-008 | Signal argument; Stop during the pause. |
| `computer-manager.test.ts`, harness | — | Add | UC-003 | Temporary computer runs to the bound, nothing left behind. |
| `pairing-settings-resolver.test.ts` | — | Add | AR27-010 | Extensions carry the new fields. |
| `pairing-requests-real-servers`, `peer-host-refused` (e2e) | — | Still Valid (read, not run) | preserved refusals | They compare code and message only, or use a partial match. |

- Selected to run: IMP-20…IMP-27.

## Checks Run

Linux x64, Node 22.23.2, `env -i`. Evidence in [evidence/IR-006](evidence/IR-006); each file's header gives its scratch setup.

| Check ID | Command Or Steps | Commit Tested | Code It Exercises | Behavior / Criteria IDs | Result | Evidence File | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-20 | New tests against the old four source files | tests as committed minus one later assertion; sources `8e471b5504` | the changed paths | shows the tests see the change | **Fail, as intended** | [log](evidence/IR-006/IMP-20-negative-control.log) | `22 failed \| 92 passed (114)` |
| IMP-21 | Stop test with `computer-kept.ts` not passing the signal | `ba5ed1d174` + that temporary edit | kept cancellation | AR27-009 | **Fail, as intended** | [log](evidence/IR-006/IMP-21-stop-signal-mutation.log) | `Test timed out in 15000ms` |
| IMP-22 | `vitest run tests/unit/computers tests/unit/remote-collaboration` + 3 architecture boundary tests | `ba5ed1d174` | computers, remote collaboration, boundaries | UC-003, UC-008, AC-002 | **Pass** | [log](evidence/IR-006/IMP-22-affected-tests.log) | `Test Files  47 passed (47)`, `Tests  458 passed (458)` |
| IMP-23 | `pnpm -C autobyteus-server-ts typecheck`, then again with the frontend SDK built | `ba5ed1d174` | server and test graph | DESIGN typecheck gate | **Fail** as the gate stands (FU-27-02); **Pass** with the SDK built | [log](evidence/IR-006/IMP-23-server-typecheck.log) | run 1 `production errors: 1`; run 2 `production errors: 0; test-file errors: 848 in 275 files (baseline 848` |
| IMP-24 | `pnpm -C autobyteus-web typecheck` | `ba5ed1d174` | web graph | unchanged web | **Pass** | [log](evidence/IR-006/IMP-24-web-typecheck.log) | `production errors: 0; test-file errors: 85` |
| IMP-25 | `node scripts/module-cycles/check.mjs --ticket`, in a clean shared clone | `ba5ed1d174` | import graph | AR27-011 | **Pass** | [log](evidence/IR-006/IMP-25-module-cycles.log) | `result: no new reciprocal folder pair (exit 0)` |
| IMP-26 | `check_licensing.py`, `check_repository_artifact_hygiene.py` | `ba5ed1d174` | tracked files | repository gates | **Pass** | [log](evidence/IR-006/IMP-26-licensing-hygiene.log) | `Repository artifact hygiene check passed.` |
| IMP-27 | `vitest run tests/integration/application-computers tests/unit/node-access`, then the one failing file again | `ba5ed1d174` | other search hits | preserved | First run **Fail** (64 passed, 1 timeout); that file alone **Pass** 7/7 | [log](evidence/IR-006/IMP-27-integration-and-node-access.log) | first run `Test timed out in 5000ms`; rerun `Tests  7 passed (7)` |

- IMP-25 review items: two, both the one planned edge `computers` → `remote-collaboration/domain`, inside a folder group that was already cyclic. Disposition: accept (design, AR27-011).
- IMP-27 timeout: the cases in that file take 3.8–4.9 s with scratch on the HDD, at the edge of the 5 s default. The failed case runs none of the changed lines.
- Base merged this round: **No**.
- Not run, and why: server E2E and all real runs (API/E2E owns them; no live authority here); image rebuild and the real RLY-02 proof; Mac parity check (before merge); full server and web suites.

## Frontend Rendered-Result Check (When Applicable)

Not Applicable: server only. The web client receives two more error extensions and ignores unknown keys (design, checked in ARCH-REV-009).

## Downstream Coverage Hints / Suggested Scenarios

- Rebuild the node images from the implemented W first, so the answering side reports reasons.
- In one run, create a computer With AutoByteus at least five times (RLY-02 repeated). Record attempts per creation and every logged reason: search the host node log for `pairing attempt`.
- Then RLY-03…07 and programme item 5. Pass means every creation pairs, and any miss is shown with its reason (design § SR-036 "Real proof").
- A real check of the failure text: a computer whose node cannot reach the host at any address should show `COMPUTER_START_FAILED` with one reason per address, after three logged attempts.

## API / E2E / Executable Coverage Investigation And Execution Still Required

API/E2E owns live fixtures, execution and acceptance evidence, under the [gate](handoff-execution-gate.md). Unit results do not prove real pairing from inside a computer, real probe reasons or timing. The paired-computer cases RLY-02…07 and item 5's With AutoByteus parts were held for this change.

Carry these exact lines into every milestone, ticket, handoff and release report:

Unproven on real Linux: writable folder under /mnt or /media.
Unproven on real Linux: folder under /opt.
Unproven on real Linux: folder under /tmp.
Unproven on real Linux: final-source linux-x64 release-pipeline server package and published Docker image.
Unproven on real Linux: packaged Linux desktop app (Electron).
Unproven on real Linux: SDK 0.4.1 metadata and unused mobile UI changes.
