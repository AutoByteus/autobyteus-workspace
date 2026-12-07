# API/E2E Test Review Report

## Review Meta

- Review Round: 1 (proportional test-code review after API/E2E round 2 passed)
- Trigger: API/E2E engineer, round 2 Pass. Branch `codex/autobyteus-749-api-e2e-r1` @ `4a21b7f3ae`, validated commit `48f3c1124e`.
- Requirements Doc Reviewed As Context: `requirements-doc.md` (REQ-001…REQ-008, AC-001…AC-007)
- Investigation Notes Reviewed As Context: as cited by the coverage investigation
- Solution Revision Record Reviewed As Context: `solution-revision-record.md` (through SR-010)
- Design Spec Reviewed As Context: `design-spec.md` (Link Opening Rules, SR-010)
- Supplemental Task Artifacts Reviewed As Context: N/A
- Architecture Review Revision Record Reviewed As Context: through ARCH-REV-006
- Implementation Revision Record Reviewed As Context: IR-001…IR-004
- Original Code Review Report: `code-review-report.md` (latest source pass CRR-006)
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-007`
- Coverage Investigation: `api-e2e-coverage-investigation.md`
- Execution Coverage Report: `api-e2e-execution-coverage-report.md` ("Durable Coverage Changed In The Codebase")
- API/E2E Revision Record Reviewed As Context: `api-e2e-revision-record.md` (API-REV-001, round 2)
- Delivery Revision Record Reviewed As Context: N/A
- API/E2E Result: Pass (W-03…W-05, API-10…12, API-20…24, API-30, API-40). W-06 stopped by the founder's decision (FU-749-07).
- Final Validation Confidence: 95%
- Prior unresolved test-review findings rechecked: none
- Project testing guideline(s) applied, and conflicts or discrepancies: TESTING.md (clean-environment runs, test-owned data, no founder data, the probe conventions). No conflict. FU-749-08 (narrow TESTING.md line 190's phone-probe rule) is recorded by API/E2E.
- Supported Product Scenario Basis Confirmed: `Yes`

## Changed Durable Test Scope

| Durable Test Path | Change | Related Scenario / Requirement | Coherent Test Responsibility | Notes |
| --- | --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/applications/application-owner-actions-and-link-trust.e2e.test.ts` | Added (LT-03 in round 2) | OA-01 (REQ-008, AC-007); LT-01…03 (REQ-007, T, SR-010) | Owner-only actions and link trust through the built server | A phone credential obtained by real pairing; GraphQL import, reload and removal. LT-03: a two-application linked folder, one app's folder deleted, reload. API/E2E's mutation check (forget disabled → LT-01 and LT-03 fail) shows the test can fail. |
| `autobyteus-web/tests/e2e/application-header-and-links-probe.mjs` | Added | HL-01…15 (REQ-001…REQ-007, AC-001…AC-006) | Header and links in a real browser against a real node | A probe-owned node, Nuxt, link-target server and Chromium. Hand-posted bad addresses, released-SDK app, focus checks (HL-09). |
| `autobyteus-web/tests/e2e/application-links-desktop-probe.mjs` | Added | DL-01…06 (AC-001 header, AC-003, AC-004, AC-006) | Links in the packaged desktop app | `shell.openExternal` recorded in the test-owned app process (AC-003's seam). The main-process scheme check and the URL-free log are asserted. Full screen is not driven (DEC-005). |
| `autobyteus-web/tests/e2e/application-full-mode-probe.mjs` | Updated; FM-05/FM-10 bar assertions removed | 732 AC-001…AC-011 under REQ-001/REQ-002 | 732 full-mode behavior on the 749 header | The removals follow the design's Removal Plan: "Back to AutoByteus", "Exit full screen" and the one-line bar became document full screen with focus back on ⋯, and the strip tile and drawer row ⋯. |
| `application-configuration-probe.mjs`, `application-setup-without-default-runtime-probe.mjs`, `workspace-responsive-probe.mjs` | Updated | Configure through the row ⋯; workspace responsive app section | Same responsibilities as before | The setup probe's AC-031 "room for the row" now uses the sticky row's highest reachable top. That corrects the probe's geometry; it does not weaken it. |
| `autobyteus-web/package.json` (2 `test:e2e:*` scripts) | Updated | API-10, API-40 | Script entries only | — |
| `autobyteus-application-devkit/tests/autobyteus-installation.test.mjs`, `tests/autobyteus-cli-engine.test.mjs`, `tests/helpers/cli-without-standard-locations.mjs` (and `src` in `d9e09e49d8`) | Updated / Added | FU-749-05 baseline fix (PM decision via the Solution Designer) | Installation lookup isolated from the machine's own install | The default lookup order stays pinned. The `src` change is a narrow optional `standardLocations` input with the default unchanged; it is coherent and proportionate. |

- No durable test file changed: `No`

## Proportional Test-Code Checks

| Check | Result | Evidence / Notes |
| --- | --- | --- |
| Scenario grouping and names make intent clear | Pass | Case IDs (OA, LT, HL, DL, FM) carry their requirement in the header comments and assertion messages |
| Assertions prove approved requirements instead of incidental implementation details | Pass | Observable results: HTTP status and code, the trust-table rows, tabs opened, link-target hits, OS-opener records, focus targets, log lines without addresses |
| Fixtures, setup, helpers, and data builders reuse meaningful repetition | Pass | `listing-harness`, `build-package.mjs`, shared probe helpers (`openControls`, `clickInPage`, `cancelOnce`) |
| Test isolation and determinism are appropriate for the exercised boundary | Pass | Probe-owned nodes, data roots and servers; scratch HOME. The server E2E cases run in order on one built server (LT-02 uses LT-01's re-import), which is documented and acceptable for this boundary. Timing waits (3 s quiet, 500 ms guard) follow the specified rules. |
| Large files remain coherent and navigable | Pass | The 640-line header probe is one surface (header and links), in case order |
| No stale, duplicated, disabled-without-reason, or compatibility-only tests remain | Pass | The bar's selectors and assertions were removed from all four 732 probes. Removed-control counts are asserted as 0. |
| Added, updated, and removed coverage agrees with the coverage investigation and execution evidence | Pass | It matches the report's "Durable Coverage Changed In The Codebase" table |
| Test callers and fixtures exercise an independently established supported scenario | Pass | Each case maps to REQ/AC or SR-010. The hand-posted L events model the design's misbehaving-page threat. |
| Each test enters through its scenario's real trigger and follows the real steps | Pass | Real pairing, GraphQL mutations, real clicks in the page and on AutoByteus's own controls. Two stated exceptions are environment limits: Full screen is left through `document.exitFullscreen()` because headless Chromium ignores a CDP Esc (A-01/A-02, the same `fullscreenchange`), and in-frame desktop clicks go through CDP routing (P6). |

## Findings

None.

Non-blocking notes:
- The CR-001 path (entering the shown app again while it is shown) is covered by the web unit spec, not the browser probe. HL-05 starts its new visit by leaving the app and coming back. This is acceptable.
- HL-04 records `activationLaterCdpArtifact` without asserting it, by design (P6).

## Follow-ups

- Follow-ups this review added: None. FU-749-07 and FU-749-08 were recorded by API/E2E.

## Latest Authoritative Result

- Result: `Pass`
- Changed durable test paths reviewed: all those in the table above
- Unresolved finding IDs: none
- Recommended Recipient: `/delivery_engineer`
- Notes: the reviewed source chain ends at CRR-006 (IR-004). The accepted risk is AC-001's desktop Full screen part (DEC-005, FU-749-04).
