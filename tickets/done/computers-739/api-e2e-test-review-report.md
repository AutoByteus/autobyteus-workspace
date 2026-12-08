# API/E2E Test Review Report: Computers (autobyteus-739)

## Round 2 (CRR-005), after the base merge, API-REV-002

- Trigger: `/api_e2e_engineer` API-REV-002 **Pass** (HEAD `ffa3b05565`, product code = merge `3a662cec26`; documents `0fb5f89499`).
- Changed durable test: `autobyteus-server-ts/tests/e2e/computers/computer-desktop-live.e2e.test.ts`, DSK-06 (Updated, +8/−3). It now asserts the merge's meeting point, which the implementation reasoned only from code: the computer's peer record is `{ computer: true, provider: null }` (736's routed provider beside 739's mark). It is read through the real GraphQL `peerNodes` right after the real `create_computer({autobyteus})` pairing, and recorded in the evidence. The header line is updated to match.
- Checks: one focused assertion on an approved contract (data-contract §3.3; the merged `peer-pairing.ts:218`); real trigger and no setup; observed live in run 6 (`DSK-06.json`: `"provider": null`). No stale, disabled or compatibility-only code.
- Result: **Pass**, with no findings.

## Review Meta

- Review Round: 1
- Trigger: `/api_e2e_engineer` API-REV-001 **Pass** (code tested `e180c02607`; documents and evidence `5f3beb7fad`)
- Requirements / design / supplements reviewed as context: `requirements-doc.md` (SR-009), `design-spec.md`, `data-contract.md` (§2, §2.1, §3.1)
- Original Code Review Report: `code-review-report.md` (CRR-001 Pass)
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-002`
- Coverage Investigation / Execution Coverage Report / API/E2E Revision Record: `api-e2e-coverage-investigation.md`, `api-e2e-execution-coverage-report.md`, `api-e2e-revision-record.md` (API-REV-001)
- API/E2E Result: Pass; Final Validation Confidence: 95%, no category below 95% (reported)
- Prior unresolved test-review findings rechecked: none
- Project testing guidelines applied: `TESTING.md` § Computers (test-owned host; the manager in-process with the locally built base before it is published; exact-name cleanup), § Gates, § Clean environment, § Node credentials, § Data, § Test vault. No conflicts.
- Supported Product Scenario Basis Confirmed: `Yes` (SCN-001, SCN-003, SCN-004; AC-004, AC-006, data-contract §2.1)
- Correction to my CRR-001 handoff: I listed "another run's computer answers 4404" as a check. data-contract §2.1 says the owning run is not checked. API/E2E rightly tested the contract instead: another run's list is empty (DSK-01), and unknown or removed computers answer 4404 (DSK-04).

## Changed Durable Test Scope

| Durable Test Path | Change | Related | Responsibility | Notes |
| --- | --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/computers/computer-desktop-live.e2e.test.ts` | Added (577 lines) | AC-004, AC-006, REQ-005, REQ-007, REQ-012, data-contract §2/§2.1, DS-004..DS-006, DS-009 | A computer's screen route and lifetime through the node's real routes, with real Docker and real tools | Gated on `RUN_COMPUTER_LIVE_E2E=1`, the local base image, the AGY fixture; DSK-06/07 also need the vault and the node image or skills |

- No durable test file changed: `No`. The packaged-app probe `probes/api-e2e-packaged-app-computers.mjs` is a ticket probe, so it is evidence, not reviewed here.

## Proportional Test-Code Checks

| Check | Result | Evidence / Notes |
| --- | --- | --- |
| Scenario grouping and names | Pass | The header maps DSK-01..07 to AC and SCN IDs; each `it` names its outcome; order dependence (DSK-02/03 reuse DSK-01's computer) is stated and guarded (`expect(computerA, "DSK-01 created the computer")`) |
| Assertions prove requirements | Pass | DSK-02: View keystrokes leave Chromium's tabs and `lastUsedAt` unchanged, while Control opens the typed address (read through CDP inside) and moves `lastUsedAt` (AC-004 "only watching does not", AC-006 "View sends no input"). DSK-03: a watched computer goes, with close 4502; a typed one outlives the idle window and goes within 240 s after typing stops. DSK-04: phone 403/4403, unknown and removed 4404, fifth viewer 4429 (§2.1). DSK-05: exactly four ready and `COMPUTER_LIMIT_REACHED` with nothing created. DSK-06: a delegated run of over 150 s keeps the computer, which is removed after the run (DS-009). DSK-07: sign-in by the user's Control typing, secret reported, computer destroyed |
| Fixtures and helpers reuse | Pass | `callTool`, `turn`, `evaluatorRun`, `listFor`, `streamUrl`, `tabUrls`, a small RFB 3.8 client used by every screen case; the host from the shared `startStudioE2eRuntimeServer` |
| Isolation and determinism | Pass | Own HOME, data root and fixtures; exact-name failsafe removal (`created` set; TESTING.md § Computers); value-free evidence. Real-time cases use bounds matched to the 2-minute idle time and the 60 s sweep (DSK-03: removed in under 240 s; DSK-06: `workedS > 150` guards a model that does fewer steps) |
| Large file coherent | Pass | One surface (the screen route and lifetime) |
| No stale, disabled or compatibility-only tests | Pass | `it.runIf` only for vault- or image-dependent cases, with the reason in the header |
| Coverage agrees with the investigation and evidence | Pass | run5 log, DSK-0x JSON summaries |
| Callers exercise established scenarios | Pass | Each case reproduces an approved AC or contract clause; none establishes behavior by itself |
| Real trigger, no setup real use does not produce | Pass | Computers come from the real tools (scripted AGY `CALL_TOOL:`, or a real Claude agent in DSK-07), screens over the real gated route, the phone from a real pairing exchange, use from real RFB input. The test seams are the two TESTING.md-sanctioned substitutions (the local base via `plainComputerImage`, a 2-minute idle time), `configureNodeIdentityCapability(true)` as the other in-process suites do, and a TCP forwarder so the node's advertised `AUTOBYTEUS_SERVER_HOST` is reachable, as on a real node |

Optional, not a finding: DSK-07 records `firstTurnAsksToSignIn` in its evidence but does not assert it. The skill's step "ask the user to sign in" is part of SCN-001, and a `/sign/i` check on the first answer would hold it. The flow is still proven, because the secret is behind the user's typed password.

## Findings

None.

## Follow-ups

- Follow-ups this review added: None. (API/E2E's FU-739-06 is recorded by API/E2E.)

## Latest Authoritative Result

- Result: `Pass` (round 2, CRR-005)
- Changed durable test paths reviewed: `autobyteus-server-ts/tests/e2e/computers/computer-desktop-live.e2e.test.ts` (round 1: added; round 2: DSK-06 updated)
- Unresolved finding IDs: none
- Recommended Recipient: `/delivery_engineer`
- Notes: the release gate (DEC-008, step 11) and `pnpm release:test` are delivery's; the doc lines from CRR-001's Docs-Impact Verdict go to delivery's sync.
