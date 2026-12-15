# Implementation Handoff — autobyteus-27 / Mac -800 · Linux x64

**IR-007 · 2026-12-14 · Ready for targeted source review of CR27-003 and C2.** SR-037: a pair without a grant no longer learns why the offered addresses failed. W source commit `f7b6777596`. No real run of SR-036 or SR-037 yet. This handoff authorizes no live execution, merge or release.

## Upstream Artifact Package

- Review applicability: independent architecture review selected (High risk). [ARCH-REV-010 Pass](design-review-report.md), [record](architecture-review-revision-record.md), no open findings. Next: source review.
- [Requirements](requirements-doc.md): approved SR-012 (AC-002). Unchanged.
- [Investigation](investigation-notes.md); [solution history](solution-revision-record.md) SR-036, SR-037.
- [Design](design-spec.md) § SR-036, "SR-037 revision for CRR-007" (with its walk and tests), on SR-027, SR-019 and SR-013.
- Trigger: [CRR-007 Fail](code-review-report.md), CR27-003 (High) and C2.
- Supplements: [SR-037 review handoff](handoff-architecture-sr037.md), [base integration](handoff-base-integration-2026-12-14.md), [execution gate](handoff-execution-gate.md), [follow-ups](follow-ups.md).

## Current Implementation Summary

- Implementation cycle: Rework. Revision record: [implementation-revision-record.md](implementation-revision-record.md), current **IR-007**.
- Related: SR-036, SR-037; ARCH-REV-009/010; CRR-007; API-REV-001 and later API/E2E progress rows. Delivery: N/A.
- Triggering findings: CR27-003, C2.

**IR-007 (this delta), `peer-pairing.ts` and its test only:**

1. `receivePair`, no offered address answers: the **grant form** answers with `addresses` and the joined reasons (as in IR-006); the **request-ID form** answers the fixed 409 from before SR-036, `{code: "PAIR_ADDRESS_UNREACHABLE", message: "This node reaches the asking node at none of the addresses it gave."}`, with no `addresses`, no reasons and nothing logged. Probe, timeout, order and grant use are unchanged.
2. The asking side accepts a peer's entry `code` only when it is one of the known error codes (a complete record the compiler checks). An unknown code drops the whole `addresses` field; `refusedCode` and the message stay. The cast is gone.

**Standing from IR-006 (unchanged):** per-address reasons to a grant holder; `refusedCode` and validated `addresses` on the asking side; computer pairing retries `PAIR_ADDRESS_UNREACHABLE` (3 attempts, 2 s apart, same grant, a warning per failed attempt); the kept start passes its cancel signal.

**Standing from IR-001…005:** the Computer Engine extension's Mac and Linux x64 builds, W docs and test adapters ([revision record](implementation-revision-record.md)).

| Repository | Branch and base | State |
| --- | --- | --- |
| W `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux` | `design/autobyteus-27-computer-engine-linux`, contains `origin/personal` `0de9c32a7c` (merged by the Solution Designer after IR-006) | Source and test `f7b6777596` on `3df6e4fab7`. Ticket documents and `evidence/IR-007/` in the following commit. Not pushed. |
| E `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-extensions` | `feat/autobyteus-27-computer-engine-linux` | Not touched. Head `b837020`. |

## Routing Classification (Mandatory)

- Task size: **Medium** (package). This round alone is Small.
- Architecture risk: **High**.
- Design reference: design § "Task size and architectural risk" and § SR-036 "Classification".
- Classification: **Confirmed**. One source file (+17/−5), deciding what an unauthenticated route answers.
- Selected route: **Code Review** (targeted), then the API/E2E retest under the execution gate.
- Lightweight self-review for the direct route: Not Applicable.
- New design impact or escalation trigger: None.

## Reviewed Behavior Implementation Trace

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-003, UC-008 (computers With AutoByteus) | Retry and reasons (AC-002) | `ComputerPairing.pair` (grant form) → `receivePair` | Unchanged by IR-007; computer tests pass. |
| Own-node pairing with a grant (preserved) | Same attempt; per-address reasons | `receivePair`, grant branch, with or without `caller` | Unit: the 409 lists each address. |
| Request-ID pairing, or anyone posting one | Answer as before SR-036 (CR27-003) | `receivePair` :310–314 | Unit: strict equality with the fixed body, direct and private-network caller; nothing saved, no pending request. The asking node gets `refusedCode` only. |
| Invalid or another node's grant (preserved) | 403 before any probe | `receivePair` grant check | Unit: 403 and no address asked. |
| A peer's malformed `addresses` | Dropped, never thrown | `refusalDetails`, `isErrorCode` | Unit: unknown code (also `constructor`) drops the list and keeps code and message. |
| UC-001, 002, 004, 005, 006, 007, 009 | Unchanged by IR-007 | Computer Engine and computers modules | No code of these paths changed. |

- Changes stayed within the requirements doc's Scope Guardrail: **Yes**.

## Key Files Or Areas

All in W `autobyteus-server-ts/`:

- `src/remote-collaboration/pairing/peer-pairing.ts`: `ERROR_CODES` beside `FAILURE_REASONS`, `isErrorCode`, `isSentFailure`, the two-form answer in `receivePair`.
- `tests/unit/remote-collaboration/remote-collaboration/peer-pairing.test.ts`: both forms on the same addresses, invalid grant, unknown codes, and the request-ID ask in the contract §2 case.
- IR-006 files, unchanged here: `remote-collaboration-settings-error.ts`, `computer-pairing.ts`, `computer-kept.ts` and their tests.

## Important Assumptions

- A grant holder is trusted with what this node saw at the addresses it offered (design: the owner made the grant for exactly that node).
- The peer's `addresses` is accepted all or nothing; CRR-007 accepted that reading. `address` strings still have no length limit; the design gives none.

## Known Risks

- **Root cause of the RLY-02 miss is still unknown.**
- A request-ID asker sees only the fixed text, as before SR-036, so it gets no diagnosis.
- The answer's timing on the request-ID form still differs between a quick and a slow probe (recorded as FU-27-07).
- The computer's node image must be rebuilt from the implemented W for reasons to appear.
- The Mac parity check before merge stays in force: the pairing path is shared.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: correction of a security consequence on an existing shared path.
- Reviewed root-cause classification: `receivePair` has two entry forms with different trust and the design traced them as one.
- Reviewed refactor decision: **No Refactor Needed**.
- Implementation matched the reviewed assessment: **Yes** (one explicit decision in `receivePair`).
- If challenged, routed as Design Impact: N/A.
- Notes: `receivePair` is the only received-message handler that returns probe results.

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: **None**. The fixed request-ID answer is the designed behavior, not a fallback for old peers.
- Legacy old behavior retained in scope: **No**.
- Dead code in the touched files and modules removed: **Yes** (none left).
- Dead code found elsewhere, added to `follow-ups.md`: None.
- Shared structures remain tight: **Yes**.
- Shared design guidance reapplied: **Yes**.
- Deviations from a design principle in IR-007: **None**.
- Size guardrails: **Yes**. `peer-pairing.ts` has 491 non-blank lines (479 before); 22 changed lines.
- Notes: `peer-pairing.ts` is 9 lines under 500; the next addition needs a split.

## Persisted Data Transition Check (When Applicable)

- IR-007: **Not Affected**.
- The standing decision for the engine's setup stamp is unchanged from IR-005.

## Environment Or Dependency Notes

- The [execution gate](handoff-execution-gate.md) and later SD evidence decisions control any live run.
- **FU-27-02 no longer reproduces:** the server typecheck passes on the merged base (IMP-32). The Solution Designer may close it.
- Dependencies were already installed for the merged base (installed lockfile equals the repository's).
- All scratch was in `/home/ryan-ai/hdd_drive/ab27/ir007` (about 18 MB), now removed.
- For IMP-31 and IMP-38 I put the four source files this ticket changes back to the base for the run, then restored them from the commit.
- `autobyteus-web/test-results/` (API/E2E screenshots) makes the module-cycle check refuse; IMP-35 hid that folder from its dirtiness test with a per-process git setting. Nothing was moved or configured.
- **Docs for delivery sync** (not edited): `autobyteus-server-ts/docs/modules/remote_collaboration.md` (the 409 answer now lists reasons to a grant holder only) and `docs/modules/computers.md` (computer pairing retries). No node admission rule changes.

## Test Impact Plan

Written 2026-12-14 before the IR-007 code change, from [TEST-CATALOG.md](../../../TEST-CATALOG.md) (on this branch since the base merge).

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `remote-collaboration` | The changed file is `src/remote-collaboration/pairing/peer-pairing.ts`. | 3: the request-ID form's miss answer and the accepted `addresses` shape change. |
| `computers` | A computer pairs through this path (grant form; reads `refusedCode`). | — |
| `others` | Every ticket. | — |

Unaffected areas: every other group. One server pairing answer and its input check change; no route, admission rule, GraphQL schema, web, Electron, runtime or stored data changes.

| Name Or Owner | Command | Tests Found |
| --- | --- | --- |
| `receivePair`, `PeerPairing`, `PAIR_ADDRESS_UNREACHABLE`, `/rest/remote/pair`, `refusedCode` | `rg` over server `tests/` and `src/`, and web sources | unit: `peer-pairing`, `pairing-settings-resolver`, `computer-pairing`, `computer-kept`, `computer-manager`, `private-network-gate` (its own stand-in route); e2e: `pairing-requests-real-servers`, `node-access-model` (group `node-access`). No web reader of `refusedCode`. |

| Test Path Or Case | Group | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| `peer-pairing.test.ts`: same unreachable addresses on both forms | `remote-collaboration` | Add | CR27-003 | Grant form lists reasons; request-ID form equals the fixed body exactly. |
| `peer-pairing.test.ts`: invalid grant | `remote-collaboration` | Add | CR27-003 | 403 and nothing probed. |
| `peer-pairing.test.ts`: unknown entry code | `remote-collaboration` | Add | C2 | `addresses` dropped, `refusedCode` kept. |
| `peer-pairing.test.ts`: existing SR-036 cases | `remote-collaboration` | Still Valid | AC-002 | The per-address cases use the grant form. |
| `computers` server tests | `computers` | Still Valid | UC-003/008 | Computers pair with a grant; they read `refusedCode` only. |
| `pairing-requests-real-servers`, `node-access-model` (e2e) | `remote-collaboration`, `node-access` | Still Valid (read, not run) | preserved refusals | Neither asserts a miss answer; the grant check still precedes the probe. |
| Web tests of the picked groups | `computers`, `remote-collaboration` | Still Valid (not run) | — | No web change, and the web reads neither field. |
| `local-network-mdns` | `remote-collaboration` | Still Valid (gated off) | — | Uses real multicast; no changed code. |
| `others` harnesses (`conversation-order`, `native-input-history`) | `others` | Still Valid (run) | — | Always-run group. Both fail on the base too (FU-27-09, FU-27-10). |
| `native-video-node` web probe | `others` | Still Valid (not run) | — | Phone video case module; no web change. |

- Selected to run: IMP-28…IMP-38.

## Checks Run

Linux x64, Node 22.23.2, `env -i`, private HOME and `TMPDIR` under `ab27/ir007`. Evidence in [evidence/IR-007](evidence/IR-007). Commit `f7b6777596` unless the row says otherwise.

| Check ID | Command Or Steps | Commit Tested | Code It Exercises | Behavior / Criteria IDs | Result | Evidence File | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-28 | `peer-pairing.test.ts` with the new cases, before the source change | `3df6e4fab7` + new test | `peer-pairing.ts` as reviewed in CRR-007 | CR27-003, C2 | **Fail, as intended** | [log](evidence/IR-007/IMP-28-new-tests-old-source.log) | `Tests  4 failed \| 33 passed (37)` |
| IMP-29 | `vitest run` on the 102 server unit and integration files of `computers`, `remote-collaboration`, `others`, plus `node-route-permissions` | `f7b6777596` | pairing, computers, boundaries | AC-002, UC-003/008 | **Fail** on one timeout (FU-27-08); all else passes | [log](evidence/IR-007/IMP-29-picked-groups-server.log) | `Tests  1 failed \| 760 passed \| 1 skipped (762)` |
| IMP-30 | The timed-out file alone | `f7b6777596` | that file | preserved | **Fail**, 2 timeouts | [log](evidence/IR-007/IMP-30-run-binding-file-alone.log) | `Tests  2 failed \| 5 passed (7)` |
| IMP-31 | The same file on the base's server source | base source | that file | base check | **Fail**, 4 timeouts | [log](evidence/IR-007/IMP-31-run-binding-file-base-source.log) | `Tests  4 failed \| 3 passed (7)` |
| IMP-32 | `pnpm -C autobyteus-server-ts typecheck` | `f7b6777596` | server graph | DESIGN typecheck gate | **Pass** | [log](evidence/IR-007/IMP-32-server-typecheck.log) | `production errors: 0; test-file errors: 848` |
| IMP-33 | `pnpm -C autobyteus-web typecheck` | `f7b6777596` | web graph | TESTING: both typechecks | **Pass** | [log](evidence/IR-007/IMP-33-web-typecheck.log) | `production errors: 0; test-file errors: 85` |
| IMP-34 | test catalog, module cycles, licensing, hygiene | `f7b6777596` | repository | gates | catalog, licensing, hygiene **Pass**; module cycles **refused** (untracked screenshots) | [log](evidence/IR-007/IMP-34-repository-gates.log) | `check:test-catalog: 3598 test files in 65 groups` |
| IMP-35 | module cycles, ticket scope | `f7b6777596` | import graph | AR27-011 | **Pass** | [log](evidence/IR-007/IMP-35-module-cycles.log) | `result: no new reciprocal folder pair (exit 0)` |
| IMP-36 | `node --test` script tests; `web-nuxt` and `autobyteus-ts` files of `others` | `f7b6777596` | repository checks | every ticket | **Pass** | [log](evidence/IR-007/IMP-36-others-scripts-web-core.log) | `# pass 116`, `Tests  18 passed (18)`, `Tests  4 passed (4)` |
| IMP-37 | `pnpm test:conversation-order`, `pnpm test:native-input-history` | `f7b6777596` | conversation view | every ticket | **Fail** (FU-27-09, FU-27-10) | [excerpt](evidence/IR-007/IMP-37-others-harnesses.log) | `Tests  6 failed \| 79 passed (85)`, `Failed to resolve import` |
| IMP-38 | The same two on the base's source | base source | conversation view | base check | **Fail**, the same | [excerpt](evidence/IR-007/IMP-38-harnesses-base-source.log) | the same six cases and import error |

- IMP-35 review items: two, both the one planned edge `computers` → `remote-collaboration/domain`. Disposition: accept (design, AR27-011).
- IMP-29/30: the timed-out file uses a fake pairing and temporary computers, so none of the ticket's changed lines run; which cases cross 5 s varies.
- "Base source": the four server source files this ticket changes put back to `origin/personal` `0de9c32a7c`; no other source, web or harness file differs from it.
- **Base merged this round: Yes** (by the Solution Designer). Merged `0de9c32a7c` (`6386abf894`); validated before it: `ba5ed1d174`. Where the two sides meet: (1) whole-tree checks: IMP-32…35; (2) hand-resolved files: `peer-pairing.test.ts` (IMP-29), the computers application live e2e (gated, left to API/E2E); (3) this ticket's tests near the base's `shared-folders.ts` change: IMP-29; (4) incoming tests on the code this ticket changes: the two picked feature groups, IMP-29. The rest stands on the Solution Designer's merged-tree run (`test:unit`, 10804 passed, [note](handoff-base-integration-2026-12-14.md)). IR-006's IMP-20/21 (retry and signal controls) stand: that code did not change.
- Not run, and why: server e2e and all real runs (API/E2E owns them); node image rebuild and the real RLY-02 proof; the web tests of the picked groups (no web change); the `native-video-node` probe; Mac parity check (before merge).

## Frontend Rendered-Result Check (When Applicable)

Not Applicable: server only.

## Downstream Coverage Hints / Suggested Scenarios

- Rebuild the node images from the implemented W first.
- Create a computer With AutoByteus at least five times (RLY-02 repeated), recording attempts and every logged reason (`pairing attempt` in the host node log). Then RLY-03…07 and programme item 5.
- A cheap real check of CR27-003: a raw `POST /rest/remote/pair` with a `requestId` and an unreachable address returns only the fixed code and message.
- `pairing-requests-real-servers` and `node-access-model` e2e still apply to the changed route; they were not run here.

## API / E2E / Executable Coverage Investigation And Execution Still Required

API/E2E owns live fixtures, execution and acceptance evidence, under the [gate](handoff-execution-gate.md). Unit results do not prove real pairing from inside a computer, real probe reasons or timing.

Carry these exact lines into every milestone, ticket, handoff and release report:

Unproven on real Linux: writable folder under /mnt or /media.
Unproven on real Linux: folder under /opt.
Unproven on real Linux: folder under /tmp.
Unproven on real Linux: final-source linux-x64 release-pipeline server package and published Docker image.
Unproven on real Linux: packaged Linux desktop app (Electron).
Unproven on real Linux: SDK 0.4.1 metadata and unused mobile UI changes.
