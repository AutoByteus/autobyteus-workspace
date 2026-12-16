# API/E2E Test Review Report — autobyteus-853

## Review Meta

- Review Round: 1
- Trigger: `/api_e2e_engineer` API-REV-002 Pass (96.7%), requesting proportional test-code review of W `577003baa6`
- Requirements Doc Reviewed As Context: `requirements-doc.md` (through SR-008; REQ-001–021, AC-001–021)
- Investigation Notes Reviewed As Context: `investigation-notes.md`
- Solution Revision Record Reviewed As Context: `solution-revision-record.md`
- Design Spec Reviewed As Context: `design-spec.md`
- Supplemental Task Artifacts Reviewed As Context: `data-contract.md` (C-3, C-4, C-5), the UI spec revision 3 with DEC-014
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md`
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md` (IR-001–003)
- Original Code Review Report: `code-review-report.md` (latest CRR-004, Pass)
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-005`
- Coverage Investigation: `api-e2e-coverage-investigation.md`
- Execution Coverage Report: `api-e2e-execution-coverage-report.md`
- API/E2E Revision Record Reviewed As Context: `api-e2e-revision-record.md` (API-REV-001, API-REV-002)
- API/E2E Result: Pass
- Final Validation Confidence: 96.7% (API/E2E's)
- Prior unresolved test-review findings rechecked: None (first test review)
- Project testing guideline(s) applied: W `TESTING.md` and `TEST-CATALOG.md` (the `extensions` group). No conflicts.
- Supported Product Scenario Basis Confirmed: `Yes`

Product code reviewed by CRR-001–004: W `835a3afe3a`, X `58bf77b`, R `b017a89`.

## Changed Durable Test Scope

| Durable Test Path | Change | Related Use Case / Requirement | Coherent Test Responsibility | Notes |
| --- | --- | --- | --- | --- |
| `autobyteus-server-ts/tests/real-release/voice-input-extension.real-release.test.ts` | Updated | UC-001/003/005/007/008; AC-001, AC-002, AC-005, AC-011; REQ-001, REQ-007; 848 N-1/N-2 | Opt-in real release through the signed catalog and the real Extension Manager, behind the node access gate. Install leaves Voice Input unconfigured (`provider: null`, nothing prepared, N-1 false); a phone may not choose a provider (403); built-in is prepared to 0.4.0; dictation at 48 kHz (owner) and 16 kHz (phone); then a loopback endpoint that is ready, refuses mid-dictation (one POST, `ACTION_FAILED` "refused the key", N-1 false), hangs past the real 30 s freshness (N-1 false within 5 s, `unreachable`) and recovers; Remove → N-1 false | Gated by `AUTOBYTEUS_VOICE_INPUT_REAL_E2E`; candidate runtime via `AUTOBYTEUS_TEST_VOICE_INPUT_MANIFEST_URL`; `vi.stubEnv` / `unstubAllEnvs` replace raw `process.env` writes |
| `autobyteus-web/tests/e2e/extensions/extensions-page-probe.mjs` | Updated | UC-003, UC-009, UC-014-adjacent desk; AC-001, AC-002, AC-003, AC-005, AC-007; SR-004 (`statusInPage`) | Browser probe on a real node: Install → Not ready with no provider (R2); choosing Built-in alone does not download, Use built-in → Ready, runtime 0.4.0 shown, no duplicate card status, language saved (R3); Test dictation (R4); zh page and phone width (R7); Update 2.0.0→2.0.1 keeps settings and one `serve-http` worker (U1); a broken 2.0.2 install leaves 2.0.1 dictating (U2); a key refused mid-dictation shows the toast, keeps the draft, sends one upload, and the settings keep the URL with `key-refused` (E1) | U2's failure is now an overriding `install` hook instead of a runtime pin (2.0.0 prepares at selection, not install, so a missing runtime no longer fails Install) |

- No durable test file changed: `No`

## Proportional Test-Code Checks

| Check | Result | Evidence / Notes |
| --- | --- | --- |
| Scenario grouping and names make intent clear | Pass | the real-release test is named for its three parts; the probe cases R2, R3 and E1 are retitled for 2.0.0's flow |
| Assertions prove approved requirements instead of incidental implementation details | Pass | They assert the approved outcomes: provider null after Install (REQ-001); phone 403 on `setProvider`; `ACTION_FAILED` with the cause's message and exactly one upload, with no fallback to the prepared model (AC-005, REQ-007); N-1 following status within the node's 5 s bound; the draft kept; the selection alone not downloading (UI spec); the card status hidden while the page is open (SR-004) |
| Fixtures, setup, helpers reuse meaningful repetition | Pass | `action`/`settings`/`availability`/`waitForProvider` in the real-release test; `nodeSettings` moved up and shared in the probe; `packVoiceVariant({failInstall})` |
| Test isolation and determinism | Pass | Temporary roots, a throwaway catalog key, loopback endpoints closed in `finally` (`closeAllConnections` for the hanging mode), env stubs restored. The 31 s waits use the real freshness interval on purpose (the comment says so); there is no race in the mode switch, since it happens before the request |
| Large files coherent and navigable | Pass | each file stays one surface: the real release through the node, and the page probe |
| No stale, duplicated, disabled or compatibility-only tests | Pass | the 1.0.0 assumptions are removed: Ready on install, the "Preparing the speech model" phase, `#facts` 0.3.2, `RUNTIME_VERSION` pinning, the `serve` worker match. The header lines "about 2 GB" are still a fair bound for a 1.8 GB download plus clips: not stale |
| Coverage agrees with the investigation and evidence | Pass | `API-04-signed.log:10-13`: the real-release test passed (163 s) against a signed development catalog and the candidate manifest. `API-06-page.log`: R1–R8, U1, U2 and E1 all `Pass`. `check:test-catalog`: OK (both files are in the `extensions` group's folders) |
| Callers exercise an independently established supported scenario | Pass | each scenario comes from the requirements (UC-001/003/005/013, AC-005, REQ-019); the loopback endpoints only stand in for the standard API's documented answers (C-3) |
| Real trigger and real steps | Pass | Install through the Extension Manager; the provider chosen through the action route as owner, or through the packaged page; dictation through `/rest/voice-input/transcribe` with real credentials, and in the browser via the project composer's microphone; Update through the catalog. The forced install failure is a packaged candidate whose hook throws, the same effect a broken release has |

**Proportional notes (not findings):**
- `expect(answer.statusCode, answer.body)` lost its message argument, and the transcript `console.info` was removed. Failure output now shows less, but speech text no longer reaches logs; that is a reasonable choice.
- `node --check` passes on the probe; `http` and `sleep` are defined.

## Findings

None.

## Follow-ups

- Follow-ups this review added: None.

## Latest Authoritative Result

- Result: `Pass`
- Changed durable test paths reviewed:
  - `autobyteus-server-ts/tests/real-release/voice-input-extension.real-release.test.ts`
  - `autobyteus-web/tests/e2e/extensions/extensions-page-probe.mjs`
- Unresolved finding IDs: None
- Recommended Recipient: `/delivery_engineer`
- Notes:
  - No releases are authorized by this review.
  - SR-008 items stay with Delivery:
    - verify the AC-017 destination policy;
    - deliver beta REQ-021/AC-021 in order;
    - DEC-015: choose the version from the current tags and the Apple state, not the default helper.
  - Accepted residual: the Windows file ACL (DEC-013).
