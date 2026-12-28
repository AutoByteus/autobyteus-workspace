# API/E2E Test Review Report: autobyteus-986

**Result: Fail, for one source defect. The test code itself passes.** On the iPhone, scrolling the application's page with the finger on the computer's picture makes the next tap do nothing, for example on **Take over** (CR-005).

## Review Meta

- Review Round: 1
- Trigger: API/E2E round 2, `Pass` (API-REV-002)
- Requirements Doc Reviewed As Context: `requirements-doc.md`
- Investigation Notes Reviewed As Context: not needed for this review
- Solution Revision Record Reviewed As Context: by revision ID, SR-004
- Design Spec Reviewed As Context: `design-spec.md`, UC-001, 002, 006 and DS-005
- Supplemental Task Artifacts Reviewed As Context: `follow-ups.md`
- Architecture Review Revision Record Reviewed As Context: by revision ID, ARCH-REV-002
- Implementation Revision Record Reviewed As Context: by revision ID, IR-002
- Original Code Review Report: `code-review-report.md` (CRR-003, Pass)
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-004`
- Coverage Investigation: `api-e2e-coverage-investigation.md`
- Execution Coverage Report: `api-e2e-execution-coverage-report.md`
- API/E2E Revision Record Reviewed As Context: `api-e2e-revision-record.md`, API-REV-001 and 002
- Delivery Revision Record Reviewed As Context: N/A
- API/E2E Result: `Pass`
- Final Validation Confidence: 95%
- Prior unresolved test-review findings rechecked: none; first test review
- Project testing guideline(s) applied: `TESTING.md`, `TEST-CATALOG.md`; no conflict
- Supported Product Scenario Basis Confirmed: `Yes`

## Changed Durable Test Scope

Changed in `d35971a1e2`; API/E2E changed none in round 2. `MSP-986-11`, in the same file, is the implementer's and was reviewed in CRR-003.

| Durable Test Path | Change | Related Use Case / Requirement | Coherent Test Responsibility | Notes |
| --- | --- | --- | --- | --- |
| `autobyteus-web/tests/e2e/phone/mobile-applications-986-cases.mjs`, `MSP-986-9` | Added | UC-009, AC-009 | A page of the earlier SDK works on the phone | |
| same, `MSP-986-10` | Added | UC-011, AC-012 | The phone's Computers view | |
| same, `MSP-986-7` | Updated | AC-008, AC-010 | Streams at once; no page pass or typed text in a log | |
| `autobyteus-web/tests/e2e/phone/fixtures/application-sdk-0.7.1/` | Added | UC-009, AC-009 | The published SDK 0.7.1 and a small page using it | 168 KB |

- No durable test file changed: `No`

## Proportional Test-Code Checks

| Check | Result | Evidence / Notes |
| --- | --- | --- |
| Scenario grouping and names make intent clear | Pass | The file's header states each case with its criteria |
| Assertions prove approved requirements instead of incidental implementation details | Pass | They read what the computer received and what the phone shows |
| Fixtures, setup, helpers, and data builders reuse meaningful repetition | Pass | The recorded screen is reused for the node's desktop; `configureAgent` and `toRunList` serve several cases |
| Test isolation and determinism are appropriate for the exercised boundary | Pass | Own node, folder and sockets, all removed at the end; no fixed port. The fixture needs no network |
| Large files remain coherent and navigable | Pass | One subject: computers on the phone |
| No stale, duplicated, disabled-without-reason, or compatibility-only tests remain | Pass | `MSP-986-9` proves an approved requirement about installed applications |
| Coverage agrees with the coverage investigation and execution evidence | Pass | All three gaps named there are closed. IMP-15: 11 of 11 pass |
| Each test passes the reality check and enters through its scenario's real trigger | Pass | Menus, rows and taps. The node log is read at debug level, and the test fails if it holds no computer request, so an empty log cannot pass |
| Test catalog | Pass | I ran `check:test-catalog`: 3757 files in 66 groups, OK |

The two packages in the fixture are the published ones: their sha512 equals npm's for 0.7.1 (checked).

## Findings

| Finding ID | Test Path / Scenario | Evidence | Required Action | Classification / Owner |
| --- | --- | --- | --- | --- |
| CR-005 (`High`) | API-15, UC-002 | `evidence/API-15-r2-ios-lost-tap.log` | Below | `Local Fix`, Implementation Engineer |

### CR-005 — On the iPhone, after a drag that starts on the picture, the next tap on the page is lost

- Severity: `High`, category 1 (runtime correctness). It was held for evidence as C-11 in `code-review-report.md`; API/E2E has now brought the evidence.
- Protects: UC-002 ("he taps **Take over** … the viewer opens"), REQ-004.
- Reality check: the user opens the application's page on his phone, scrolls it with a finger that happens to be on the picture, and taps **Take over**. The picture fills much of a phone's screen. No coincidence.
- Problem: that tap does nothing, also 12 seconds later. A second tap works.
- Origin: the layer this ticket puts over the picture (`autobyteus-application-frontend-sdk/src/computer-screen.ts:71-79`, `showTapLayer`).

  | Page in the iPhone app | Drag on the picture | Tap lost |
  | --- | --- | --- |
  | as shipped | yes | 4 of 4 |
  | as shipped | on the title, or none | 0 of 2 |
  | layer without its click listener | yes | 4 of 4 |
  | layer with `pointer-events:none` | yes | 0 of 4 |

  Android does not do it. Round 1 saw no lost tap on a page of the earlier SDK, which has no layer.
- Why it is this ticket's and not a follow-up: this change introduced it.
- Why not `Low`, as API/E2E rated it: the first tap on the feature's main button fails, on every try, after an ordinary scroll. The user cannot know that he must tap again. The code is also part of the SDK that is published to npm after the beta (DEC-008); a published version cannot be taken back, and applications built with it keep the fault until they are rebuilt.
- What is not known: how the web view loses the tap, and whether a real finger does the same. The simulator runs the same app, and only the layer makes the difference there, so I do not wait for a real phone.
- Required result, in the iPhone app:
  1. After a drag that starts on the picture, the first tap on the page works, for example on **Take over**.
  2. As now: a tap on the picture opens the viewer in View only and nothing reaches the computer (AC-004); a drag on the picture opens nothing and scrolls the page; the desktop and pages without a viewer are unchanged.
- Direction: find the cause in the app first; do not add a listener only because the tap then comes back. Two leads, neither tried as a fix:
  - no tap was lost while the page's document had touch listeners;
  - no layer at all: let the picture take no touches while the host has a viewer, and hear the tap on the SDK's box. Without the layer's touches the page did not scroll in API/E2E's copy, because noVNC's canvas forbids it, so scrolling must be checked.
- Tests: the count of taps after a drag, in the iPhone app, before and after the fix. API/E2E's harness is kept: `evidence/API-06-r2-harness-ios-ui-tests.swift.txt` (`testPWhatEatsTheNextTap`), with its notes in `evidence/API-15-r2-ios-lost-tap.log`. A headless browser does not show this fault, so a durable test can only pin the chosen structure.

**CR-004** (`Low`, `code-review-report.md`) is still open: a keyboard switched to floating closes once. This branch now changes again, so fix it in the same change.

## Follow-ups

- Follow-ups this review added: None

## Latest Authoritative Result

- Result: `Fail`
- Changed durable test paths reviewed: the two in the scope table; no finding on them
- Unresolved finding IDs: CR-005 (`High`), CR-004 (`Low`)
- Recommended Recipient: `/implementation_engineer`
- Notes: the fix returns through source review and API/E2E. The changed test code need not be reviewed again unless it changes.
