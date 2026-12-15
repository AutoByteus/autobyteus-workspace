# Code Review Revision Record

## Revision Index

| Revision ID | Canonical Review Report | Entry Point / Trigger | Prior Result | Current Result | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- |
| CRR-001 | [code-review-report.md](code-review-report.md) | Implementation Review, IR-002 from `/implementation_engineer` | N/A | Fail (9.5/10; category 1 at 7, category 9 at 8) | CR-848-01, CR-848-02 |
| CRR-002 | [code-review-report.md](code-review-report.md) (§ Round 2) | Recheck of IR-003 (`e4c05cb9b7`) from `/implementation_engineer` | Fail | Pass (10/10) | CR-848-01, CR-848-02 resolved |
| CRR-003 | [code-review-report.md](code-review-report.md) (§ Round 3) | IR-004 (`e4c05cb9b7..5f48dfda01`) from `/implementation_engineer` | Pass | Pass (10/10) | none |
| CRR-004 | [api-e2e-test-review-report.md](api-e2e-test-review-report.md) | Test-code review after API-REV-002 Pass from `/api_e2e_engineer` | Pass (source) | Pass (tests) | none |

## Revision Entries

### CRR-001 — First source review (IR-002)

- Canonical review report updated: [code-review-report.md](code-review-report.md)
- Review entry point and round: Implementation Review, round 1
- Review scope: `Full Review` of `fffc6a9fa7..ab5a2774f4` (handoff and evidence `7dc50668fc`)
- Triggering role, report path, and finding or scenario IDs: `/implementation_engineer`, [implementation-handoff.md](implementation-handoff.md)
- Relevant solution revision IDs: SR-001…SR-005
- Relevant architecture-review revision IDs: ARCH-REV-001…ARCH-REV-006
- Relevant implementation revision IDs: IR-001, IR-002
- Relevant API/E2E revision IDs: N/A
- Relevant delivery revision IDs: N/A
- Prior authoritative result: N/A
- Current authoritative result: Fail
- What changed in the review result and why: this is the initial result.
  - UC-001…UC-008 trace correctly through the server routes, the flow, both captures and both apps' lifetimes. Every app end reaches the store once, and no native reply is dropped for a page that waits.
  - **CR-848-01 (Medium, `Local Fix`):** the page's bridge parser maps unknown codes and reasons to known ones, a version fallback that DESIGN.md rule 9 forbids.
  - **CR-848-02 (High, `Requirement Gap`):** a phone-only microphone glyph on the recording button is not approved (REQ-001: "the desktop's own voice button").
  - Required evidence for the fix round: the web typecheck on the final web source, and the corrected iOS hosted size test on a simulator.
- Supported product scenario / material-premise basis changes: none

#### Prior Finding Resolution

None

- New or remaining finding IDs: CR-848-01, CR-848-02
- Material score or classification changes: N/A
- Recommended recipient: `/solution_designer` (CR-848-02); `/implementation_engineer` (CR-848-01 and the required evidence)
- Remaining risks or uncertainty: native device behavior for API/E2E (DEC-006); an iOS audio route change (held for evidence)

### CRR-002 — Recheck of the CRR-001 fixes (IR-003)

- Canonical review report updated: [code-review-report.md](code-review-report.md) (§ Round 2)
- Review entry point and round: Implementation Review, round 2
- Review scope: `Targeted Delta Review` of `e4c05cb9b7`: the parser, its spec and the voice button only
- Triggering role, report path, and finding or scenario IDs: `/implementation_engineer`, [implementation-handoff.md](implementation-handoff.md) (IR-003); CR-848-01, CR-848-02
- Relevant solution revision IDs: DEC-011 (`49677d2906`)
- Relevant architecture-review revision IDs: ARCH-REV-006
- Relevant implementation revision IDs: IR-003
- Relevant API/E2E revision IDs: N/A
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Fail (CRR-001)
- Current authoritative result: Pass
- What changed in the review result and why:
  - The parser rejects unknown bridge values.
  - The voice button is the desktop's own (DEC-011).
  - The required evidence is present: the iOS hosted 10-minute receipt on a simulator (IMP-13), and the web typecheck on the final source (IMP-17).
  - 33 specs pass on the reviewer's run.
- Supported product scenario / material-premise basis changes: none

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-848-01 | Open | Resolved | `e4c05cb9b7` | `parseRecordingMessage` returns `null` for unknown values; `shellBridge.spec.ts` |
| CR-848-02 | Open | Resolved | `49677d2906` (DEC-011), `e4c05cb9b7` | `VoiceInputButton.vue` identical to `98662474cf` |

- New or remaining finding IDs: none
- Material score or classification changes: 9.5 → 10; category 1 at 10, category 9 at 10
- Recommended recipient: `/api_e2e_engineer`; informational notice to `/implementation_engineer`
- Remaining risks or uncertainty:
  - Native device journeys for API/E2E (DEC-006), including the iOS route change (CF-6).
  - FU-001 is outside the ticket.

### CRR-003 — The audio-input seam and input loss (IR-004)

- Canonical review report updated: [code-review-report.md](code-review-report.md) (§ Round 3)
- Review entry point and round: Implementation Review, round 3
- Review scope: `Full Re-Audit` of the native recorders and their wiring (`e4c05cb9b7..5f48dfda01`); web and server unchanged, carried
- Triggering role, report path, and finding or scenario IDs: `/implementation_engineer`, [implementation-handoff.md](implementation-handoff.md) (IR-004); DEC-012, DEC-013, CF-6
- Relevant solution revision IDs: SR-005 (DEC-012, DEC-013)
- Relevant architecture-review revision IDs: ARCH-REV-006
- Relevant implementation revision IDs: IR-004
- Relevant API/E2E revision IDs: N/A
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Pass (CRR-002)
- Current authoritative result: Pass
- What changed in the review result and why:
  - The native recorders take their audio input from the composition, with the device microphone in production and synthetic input only in the test targets (DEC-012, no rule-11 branch).
  - Input loss ends a recording as INTERRUPTED without partial audio (DEC-013).
  - The iOS converter is drained at Stop, so the WAV holds every sample (IMP-22).
  - The native tests pass (IMP-18, IMP-21).
- Supported product scenario / material-premise basis changes: CF-6 (the iOS route change) is decided by DEC-013

#### Prior Finding Resolution

All earlier findings remain resolved.

- New or remaining finding IDs: none
- Material score or classification changes: none (10/10)
- Recommended recipient: `/api_e2e_engineer`; informational notice to `/implementation_engineer`
- Remaining risks or uncertainty: a physical microphone and physical route changes (FU-002, accepted by DEC-012)

### CRR-004 — Test-code review after API/E2E (API-REV-002)

- Canonical review report updated: [api-e2e-test-review-report.md](api-e2e-test-review-report.md)
- Review entry point and round: Successful API/E2E Test-Code Review, round 1
- Review scope: `13a0e373fe`, which adds `tests/e2e/phone/mobile-dictation-cases.mjs` (MSP-848-1) and registers it in `mobile-shell-probe.mjs`
- Triggering role, report path, and finding or scenario IDs: `/api_e2e_engineer`, API-REV-002; MSP-848-1
- Relevant solution revision IDs: DEC-012, DEC-013, DEC-014
- Relevant API/E2E revision IDs: API-REV-001, API-REV-002
- Prior authoritative result: Pass (CRR-003)
- Current authoritative result: Pass
- What changed in the review result and why: the phone composer's 44 px actions, the padding, the gap, the absent microphone in a plain browser, and the draft kept while recording are asserted on the production bundle, with only readiness and the bridge as fixtures.
- Supported product scenario / material-premise basis changes: none

#### Prior Finding Resolution

None open

- New or remaining finding IDs: none
- Recommended recipient: `/delivery_engineer`
- Remaining risks or uncertainty: FU-001 and FU-002 are outside the ticket
