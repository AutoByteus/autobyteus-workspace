# API/E2E Test Review Report

## Review Meta

- Review Round: 2 (round 1, CRR-004, reviewed API/E2E's cases). Round 2 reviews IR-003, a test-only Local Fix delivery asked for in DR-002 (commit `893fd31d9c`, on delivery's `eda8b29c13`).
- Trigger: API/E2E round 2 (API-REV-002, commit `1dd884ba3f`) Pass on IR-002. The durable test changes are from `befbfcd154` (round 1) and `1dd884ba3f` (R-001).
- Requirements / Investigation / Solution Revision Record / Design Spec: read as context (SR-002)
- Architecture Review Revision Record: read only; it is untracked
- Implementation Revision Record: IR-001, IR-002
- Original Code Review Report: `code-review-report.md` (CRR-003 Pass)
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-005` (round 1: CRR-004)
- Coverage Investigation / Execution Coverage Report / API/E2E Revision Record: read (API-REV-001 Fail, API-REV-002 Pass)
- API/E2E Result: Pass (round 2)
- Final Validation Confidence: 95%
- Prior unresolved test-review findings rechecked: none (first test review)
- Project testing guideline(s) applied: TESTING.md: owned temp stacks, synthetic pictures only (plain coloured shapes, never a person), the fake GitHub as in `package-personal-settings.e2e.test.ts`. No conflicts.
- Supported Product Scenario Basis Confirmed: `Yes`

## Changed Durable Test Scope

| Durable Test Path | Change | Related Requirement | Responsibility | Notes |
| --- | --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/agent-definitions/definition-avatars-github.e2e.test.ts` | Added | AC-001…003, AC-006 | AV-01: import gives each kind's address and the route's exact bytes and type. AV-02: the user's picture wins across an update; the update replaces (same size and archive time), removes and ignores pictures, with one log line each; a reset shows the package's | It uses the real GitHub import and update pipeline over a fake GitHub serving tar revisions (`portable: true`, whole-second times). Its `vi.mock` only memoizes `buildGraphqlSchema`, as the existing personal-settings e2e does; no behavior is replaced |
| `autobyteus-web/tests/e2e/definition-avatars-probe.mjs` | Updated: D-002, D-003, P-002, P-003, R-001 | AC-001, AC-003, AC-005, AC-006; CR-001; C-2 and C-3 | The editors' save rules; the held phone failure cases; the rendered replace-and-update on an open desktop and phone | R-001 replaces in place with the same size and whole-second time and asserts: a new version, the route's bytes, the desktop's drawn new version, and the phone's new object URL from one fetch with the header |
| `autobyteus-web/tests/e2e/mobile-definition-avatar-cases.mjs` + `mobile-shell-probe.mjs` | Added, registered | REQ-004, DEC-006 (a peer) | MSP-121: a real peer row whose definition ID this node also has with a picture still shows the fallback, on phone and desktop | — |

## Proportional Test-Code Checks

| Check | Result | Notes |
| --- | --- | --- |
| Names make intent clear | Pass | Each case's header names its ACs |
| Assertions prove requirements | Pass | They prove the exact bytes, the new version for the same size and time (red on IR-001: API-021), one fetch with `Bearer`, and fallbacks by state, not by markup. P-002 and P-003 assert only the fallback and recovery after a reload, so they do not lock in C-3's limitation |
| Fixtures reuse | Pass | Real PNG, WebP and JPEG builders with genuine signatures; the existing fake-GitHub pattern |
| Isolation and determinism | Pass | Owned stacks; the pinned time makes AV-02 deterministic (10/10); an unpinned copy ran only temporarily |
| Coherent files | Pass | — |
| No stale tests | Pass | — |
| Coverage agrees with the evidence | Pass | API-001…022 |
| Supported scenarios | Pass | GitHub updates by archive; the editors; a real peer node |
| Real triggers | Pass | UI uploads and saves; the real import and update mutations; the phone's real rows |

## Findings

None.

Notes: none needing action. The minor `nuxt dev` dependency re-optimization reload is a dev-server artifact (API/E2E's note).

## Follow-ups

None added. FU-001 (on the base) and FU-002 (the shared ETag) are in `follow-ups.md`.

## Round 2 (CRR-005): IR-003, the stored Org container's integration case

- **Change:** `autobyteus-server-ts/tests/integration/agent-org-execution/org-container-stored.integration.test.ts`, case F-1. It pinned each Team-unit member of `ownTreeOf` as exactly `{ address, agentRunId[, leaving] }`. S-4 adds `definitionId`, so the case (and so the whole integration suite) failed. The expected members now carry the fixture's real definition IDs, the leaving member's too.
- **Intent kept:** `leaving` is still tagged, and the `rows(true)`/`rows(false)` checks of the row showing only while the unit runs are untouched. The case now also pins S-4 for a leaving member.
- **Evidence (IMP-005):** the whole integration suite went from 1 failed and 533 passed (only this case) to 534 passed in 93 files, with the skipped ones as before. No other integration test reads `ownTreeOf` or `rowsOf`.
- **Re-run by me:** the file, 9/9 passed.
- **API/E2E rerun:** not needed. The change is test-only, and S-4's behavior was already proven by API/E2E's e2e run trees.
- **Review gap I own:** CRR-001 re-ran unit suites only. When a shared record shape changes (S-4), the integration tests that pin that shape exactly should be grepped too.
- **Result:** Pass.

## Latest Authoritative Result

- Result: `Pass` (round 2, CRR-005)
- Round 1 result: `Pass` (CRR-004)
- Changed durable test paths reviewed:
  - `definition-avatars-github.e2e.test.ts`;
  - `definition-avatars-probe.mjs` (D-002, D-003, P-002, P-003, R-001);
  - `mobile-definition-avatar-cases.mjs` and its registration.
- Unresolved finding IDs: None
- Recommended Recipient: `/delivery_engineer`
