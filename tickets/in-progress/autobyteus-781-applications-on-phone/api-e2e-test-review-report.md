# API/E2E Test Review Report — autobyteus-781 Applications on the phone

## Review Meta

- Review Round: 1
- Trigger: API/E2E round 1 (API-REV-001) passed; the API/E2E engineer asked for a proportional review of the changed durable test code at `a909bf252c`
- Requirements Doc Reviewed As Context: `requirements-doc.md` (AC-001..AC-011, TR-014), at `a909bf252c`. Uncommitted working-tree edits by another role were not reviewed.
- Investigation Notes Reviewed As Context: `investigation-notes.md`, only as cited
- Solution Revision Record Reviewed As Context: `solution-revision-record.md` (SR-014)
- Design Spec Reviewed As Context: `design-spec.md` (DS-001..DS-009, AR-005, AR-014)
- Supplemental Task Artifacts Reviewed As Context: UI/UX spec `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/applications-on-phone-781/ui-ux-spec.md` (UXJ-008 iPad split, the link sheet's copy)
- Architecture Review Revision Record Reviewed As Context: ARCH-REV-003
- Implementation Revision Record Reviewed As Context: IR-001, IR-002
- Original Code Review Report: `code-review-report.md` (CRR-002, Pass)
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-003`
- Coverage Investigation: `api-e2e-coverage-investigation.md`
- Execution Coverage Report: `api-e2e-execution-coverage-report.md`
- API/E2E Revision Record Reviewed As Context: `api-e2e-revision-record.md` (API-REV-001)
- Delivery Revision Record Reviewed As Context: N/A
- API/E2E Result: Pass
- Final Validation Confidence: 95%; every category is at 95% or more
- Prior unresolved test-review findings rechecked: none, as this is the first test review
- Project testing guideline applied: root `TESTING.md`, as the coverage investigation records. It has no conflicts. Its "Temporary ticket-owned automation does not require a new global package command" covers the ticket's evidence scripts.
- Supported Product Scenario Basis Confirmed: `Yes`. Each case enters through the scenario the approved AC names: a person on a paired phone, the owner on the computer, or a node restart.

## Changed Durable Test Scope

| Durable Test Path | Change | Related Use Case / Requirement | Coherent Test Responsibility | Notes |
| --- | --- | --- | --- | --- |
| `autobyteus-web/tests/e2e/mobile-applications-781-cases.mjs` | Added | AC-001..AC-003, AC-006..AC-011; UC-002..UC-006, UC-010..UC-012; DS-008; AR-014; UXJ-008 | Applications on the phone's production bundle, on its own node (`apps781`), as MSP-781-1..8 | One coherent surface (744 lines). It also exports `importPhoneProbeApplications` for the native runs. |
| `autobyteus-web/tests/e2e/mobile-shell-probe.mjs` | Updated | — | It runs the new module after the 738 cases, lists MSP-781 in its header, and `redact` hides `pp.device_…` passes | A 10-line change, in the probe's existing pattern |
| `autobyteus-ios/AutoByteusMobileUITests/ApplicationsRealNodeUITests.swift` | Added | AC-001, AC-002, AC-006, AC-007, AC-008 in the real WKWebView | The real iOS app against a real isolated node: list, open, start and reload, page query, socket and notification, the outside link handed to Safari | Gated on `AUTOBYTEUS_781_REAL_NODE_*` and skipped without them, as the 574 real-node tests are. `project.yml` picks it up through the folder glob. |

- No durable test file changed: `No`
- Evidence only, not reviewed as durable code: `evidence/api-e2e/native-apps-node.mjs`, `ios-run.sh`, `android-step.mjs`

## Proportional Test-Code Checks

| Check | Result | Evidence / Notes |
| --- | --- | --- |
| Scenario grouping and names make intent clear | Pass | The module header maps each MSP-781 case to its ACs and UC/DS IDs. Every `assert` message names the AC or decision it proves. The Swift tests' names and doc comments state their AC. |
| Assertions prove approved requirements instead of incidental implementation details | Pass | They assert what a person sees: copy, screen state, rows and chips. They also assert what the node does: the running feed, owner reads of the saved model and setting, the old pass answering 401 after a restart and 403 `REMOTE_ACCESS_DEVICE_REVOKED` after removal, and link hits on the recorder. The pass's presence in the frame URL, and no Authorization header on any frame request, prove AC-002 directly. Two reads of Pinia internals (`nodeRestarts`, `keptApplicationIds`) and one `$router.push('/applications')` are extra observations next to the visible-behavior assertions, not the proof. |
| Fixtures, setup, helpers, and data builders reuse meaningful repetition | Pass | The module reuses `buildConfigurationProbePackage` (the server fixture), the probe's `serverAt`, `runCase`, `waitFor`, `redact` and `ownerSocketUrl`, and the real frontend SDK. Local helpers (`openRow`, `appFrame`, `frameFacts`, `toApplications`, `shownScreen`) remove repetition across the 8 cases. `importPhoneProbeApplications` is shared with the native runs. |
| Test isolation and determinism are appropriate for the exercised boundary | Pass | The module has its own node, browser context and link recorder, all removed in `finally`. Waits are condition-based (`waitFor`, `waitState`). The fixed sleeps follow product constants the comments name (3 s quiet time, 500 ms Open guard) or settle a viewport. Expected browser errors are recorded only inside named windows (`expectErrors`), and r8 had 0 unknown errors. The MSP-781-8 layout wait after its one failure in API-03 waits on the box, not on time. Case order is fixed and documented, with MSP-781-7 last because it removes the phone. |
| Large files remain coherent and navigable rather than mixing unrelated scenarios | Pass | One surface with a header table of applications and cases, sections per case, and helpers first |
| No stale, duplicated, disabled-without-reason, or compatibility-only tests remain | Pass | Nothing disabled. The Swift skip is the documented real-node gate. The cases do not repeat the server e2e cases (OA-01, OA-02) at the same boundary; they go through the phone's bundle. |
| Added, updated, and removed coverage agrees with the coverage investigation and execution evidence | Pass | `MSP-781/r8/msp781-r8-cases.json`: 8/8 Pass, 59 browser errors all with a stated cause, 0 unknown. API-03 ran the whole probe (142 Pass). API-10 and API-12 ran the iOS tests (4/4, 3/3). A scan of the evidence for a full `pp.device_<32 hex>.<mac>` pass found none. |
| Test callers and fixtures exercise an independently established supported scenario rather than proving one by themselves | Pass | Each case's scenario is an approved AC or UC. The test applications (Probe, Second, Model, Key) are set up only to give each AC its precondition: stopped, running, missing model, missing required key. |
| Each test enters through its scenario's real trigger and follows the real actor's or event's steps, without a setup real use does not produce | Pass | The phone pairs through the pairing link and the Pair button, then taps rows, ←, ⋮ and buttons inside the frame. The owner acts through the node's REST API, as the computer does. Restarts are real stops and starts of the node, and removal is the owner's DELETE. iOS pairs through the app's `autobyteus://` link with the system's Open prompt. |

## Findings

None.

Two observations, neither a finding:
- `ApplicationsRealNodeUITests.swift` names its node starter as `tickets/…/evidence/api-e2e/native-apps-node.mjs`, a script whose own header says "Temporary". The 574 real-node tests keep their starter in `autobyteus-web/tests/e2e/`. TESTING.md allows ticket-owned automation, and done tickets keep their evidence scripts (RELEASE.md runs one from `tickets/done`), so the gated test stays runnable. If the team wants the starter treated as durable, moving it next to `native-video-node.mjs` is a small later step.
- MSP-781-7 accepts two endings for TR-014: the pairing screen by itself, or after ← and the node sheet's Check. This matches the existing removed-phone path, and API/E2E recorded it for the Solution Designer as FU-781-06.

## Follow-ups

- Follow-ups this review added: None. FU-781-06 was added by API/E2E.

## Latest Authoritative Result

- Result: `Pass`
- Changed durable test paths reviewed:
  - `autobyteus-web/tests/e2e/mobile-applications-781-cases.mjs`
  - `autobyteus-web/tests/e2e/mobile-shell-probe.mjs`
  - `autobyteus-ios/AutoByteusMobileUITests/ApplicationsRealNodeUITests.swift`
- Unresolved finding IDs: none
- Recommended Recipient: `/delivery_engineer`
- Notes:
  - I reviewed the committed code at `a909bf252c` and reran nothing; the recorded runs settle every assertion.
  - The working tree holds another role's uncommitted `requirements-doc.md` and `solution-revision-record.md` edits and an untracked `release-instructions.md`. I neither reviewed nor touched them.
