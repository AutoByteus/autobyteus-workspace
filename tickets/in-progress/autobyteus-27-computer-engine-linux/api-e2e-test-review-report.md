# API/E2E Test Review Report — autobyteus-27 / Mac -800 · CRR-009

**Pass.** Four durable test-code commits from the CRR-008 retest were reviewed. Each change follows a real product path and keeps its assertions strict. No findings.

## Review Meta

- Review round: 1 (first proportional test-code review on this ticket). Current revision **CRR-009** in [code-review-revision-record.md](code-review-revision-record.md); source review CRR-008 Pass 10.0 ([code-review-report.md](code-review-report.md)).
- Trigger: /api_e2e_engineer, API-REV-002 Pass after RLY-01…07 passed on attempt 4. W HEAD `3c707db871`. Test commits since CRR-008 (`e7f46ae865`): `320809e0aa`, `d63fe6cdb8`, `d38c2fc624`, `21589b6642`; the rest are documents.
- Context: [requirements](requirements-doc.md) SR-012 (AC-002/003/011), [design](design-spec.md) § SR-036/037 "Real proof", [DEC-038 / SR-039](handoff-evidence-sr039.md), [coverage investigation](api-e2e-coverage-investigation.md) and [execution coverage report](api-e2e-execution-coverage-report.md) "CRR-008 full retest", [API/E2E revision record](api-e2e-revision-record.md) API-REV-002, [progress](api-e2e-test-progress.md) 19:02–21:12 UTC.
- API/E2E result: Pass; final confidence 93.3% (relay/pairing boundary this round).
- Prior unresolved test-review findings: none (first round).
- Testing guideline: W `TESTING.md` with `TEST-CATALOG.md`. The changed files stay in the computers group folder `autobyteus-server-ts/tests/e2e/computers/` (TEST-CATALOG.md:788). No new, moved or renamed file. No conflict found.
- Supported product scenario basis confirmed: **Yes**. RLY-02 is AC-002 plus the design's SR-036 real proof ("at least five times"). RLY-06 is AC-003/011 across a host restart that keeps its address (SD DEC-038/SR-039: the product's host keeps its fixed port). RLY-07 is the Remove outcome (no records, peers, machine or extension folder left).

## Changed Durable Test Scope

| Durable test path | Change | Related UC / AC | Responsibility | Notes |
| --- | --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/computers/computer-engine-relay-keyless-live.e2e.test.ts` RLY-02 | Updated (`320809e0aa`, `d63fe6cdb8`) | UC-003, AC-002; SR-036 real proof | Four throwaway create → paired → destroy repeats, then the kept fifth; records `pairing attempt` lines per creation | Repeats use `{ agentPackages: [packageDir] }`, the valid With AutoByteus shape the product requires; the earlier `{}` was correctly refused with `COMPUTER_ARGUMENT_INVALID`. |
| Same file, RLY-06 | Updated (`d38c2fc624`) | UC-008, AC-003/011 | Host restart keeps the same address; the kept computer relays after it | Asserts `node.url` equals the URL before the restart. |
| Same file, RLY-07 | Updated (`21589b6642`) | UC-005, AC-005 | Waits for the peer removal as well as the records after Remove | The strict `expect(left).toEqual({ records: [], peers: 0, … })` at :420 stays. |
| `autobyteus-server-ts/tests/e2e/computers/helpers/engine-test-node.ts` | Updated (`d38c2fc624`) | — | `start(extra, { samePort })`, opt-in | Passes `port` to `startBuiltTestServer`, which already accepts it (`test-support/live-e2e/test-runtime-bootstrap.mjs:314`). The default (fresh port) is unchanged for every other caller. |

- No durable test file changed: No.

## Proportional Test-Code Checks

| Check | Result | Evidence / notes |
| --- | --- | --- |
| Scenario grouping and names | Pass | Changes stay inside their RLY cases. The comments cite SR-036/037, DEC-038/SR-039 and the source lines that explain each wait. |
| Assertions prove requirements | Pass | RLY-02: each repeat must be `ok` (in-loop `expect`) and destroyed. The pairing-attempt lines are kept as evidence, which fits the design's pass rule ("every creation pairs; any miss is shown with its reason"). RLY-06: equality of the restarted address plus the existing stage replies. RLY-07: unchanged strict end-state assertion. |
| Helper reuse | Pass | `samePort` extends the existing `EngineTestNode.start` and reuses the bootstrap's `port` option, so no second start path exists. |
| Isolation and determinism | Pass | Throwaway IDs are added to `createdIds` before their destroy, so a mid-loop failure still reaches the cleanup. The RLY-07 wait follows the real fire-and-forget order (`computer-manager.ts:368–381`, `computer-composition.ts:98`). The wait is bounded at 30 s, and its `.catch` only defers to the strict assertion, which reports the full `left`. If the fixed port is unavailable, the start fails loudly rather than silently using another port. |
| Large file coherence | Pass | One file covers the paired, relayed computer journey (RLY-01…07). |
| No stale/duplicate/disabled tests | Pass | `repeats.every(...)` after the evidence write repeats the in-loop `expect`. It adds a JSON dump on failure and is harmless; not a finding. |
| Agrees with coverage and evidence | Pass | Coverage report "CRR-008 full retest" and attempt-4 evidence (`/home/ryan-ai/hdd_drive/ab27/harness/logs-13/rly-final-evidence/`: RLY-06 three stages replied, RLY-07 `left` empty, no host Docker calls). |
| Scenario established independently | Pass | AC-002/003/005/011 and the SD's DEC-038 diagnosis. The test caller does not establish them. |
| Real trigger and steps | Pass | The real `create_computer` and `destroy_computer` tools on the built server, a real guest and the relay. The restart is SIGTERM followed by a start on the product's own fixed address, not an artificial port change. Remove goes through the real Settings action. |

## Findings

None.

## Follow-ups

- Added by this review: None. FU-27-12 (a kept computer keeps its host's first-pairing address, which goes stale if the host's address changes) was raised by API/E2E and sent to the SD. It is outside this test change.

## Latest Authoritative Result

- Result: **Pass**
- Changed durable test paths reviewed: `autobyteus-server-ts/tests/e2e/computers/computer-engine-relay-keyless-live.e2e.test.ts`, `autobyteus-server-ts/tests/e2e/computers/helpers/engine-test-node.ts`
- Unresolved finding IDs: none
- Recommended recipient: /delivery_engineer
- Notes: Read only; nothing rerun (the diff and the attempt-4 evidence suffice). Mac parity check is still required before merge (shared pairing path). F27-IMAGE / F27-SUPERVISION records are unchanged by this round.

Unproven on real Linux: writable folder under /mnt or /media.
Unproven on real Linux: folder under /opt.
Unproven on real Linux: folder under /tmp.
Unproven on real Linux: final-source linux-x64 release-pipeline server package and published Docker image.
Unproven on real Linux: packaged Linux desktop app (Electron).
Unproven on real Linux: SDK 0.4.1 metadata and unused mobile UI changes.
