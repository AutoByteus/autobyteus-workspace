# Implementation Revision Record: autobyteus-986

The code and `implementation-handoff.md` are authoritative. This record locates each round's delta.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Architecture reviewer, `design-review-report.md`, round 2 (pass) | N/A | `Initial Baseline` | `SR-004`, `ARCH-REV-002` | Implemented; to Code Review |
| IR-002 | Code reviewer, `code-review-report.md`, round 2 (failure origin of API-08) | CR-003, CR-001, CR-002 | `Local Fix` | `SR-004`, `ARCH-REV-002`, `CRR-002`, `API-REV-001` | Fixed; to Code Review |

## Revision Entries

### IR-001 — Initial implementation

- Triggering role, report path, and round: architecture reviewer, `design-review-report.md`, round 2 pass
- Triggering finding IDs: N/A (AR-005, Low, built as the reviewer described)
- Classification: `Initial Baseline`; `Medium`, architectural risk `High`, confirmed
- Prior authoritative result: `N/A`
- Current authoritative result: implemented; implementation checks pass, except checks that are red on the base
- Related solution revision IDs: `SR-004`
- Related architecture-review revision IDs: `ARCH-REV-002`
- Related code-review, API/E2E and delivery revision IDs: `N/A`
- Why this baseline is recorded: first implementation handoff
- Approved behavior or requirement IDs affected: UC-001 to UC-013; AC-001 to AC-013
- Implementation delta: the desktop viewer (rename, target and title, zoom in Control, two fingers, keyboard); the computer-viewer message pair and the SDK's hosted screen; the phone's application host; the two routes opened to a paired phone; tests, documents and the sample application
- Changed files or areas: `5de16f128b..0f588502d2`, 12 commits:
  - `10bf537daf` rename to desktop viewer
  - `0a30bba317` zoom in Control, two fingers, keyboard
  - `21792aa9ac` contracts, SDK, sample application
  - `57f5124819` phone application host
  - `d533436050` server phone routes
  - `34497268c3` documents
  - `146347aac6` fixes found by the probe: inline picture size, page errors on a cancelled gesture, removed phone
  - `380f4c5fea` phone probe MSP-986-1 to 7
  - `36076961e7`, `a30e67829a` title translated in the template; removed-phone shell test
  - `a249b63ada` viewer types moved within contracts
  - `0f588502d2` probe case MSP-986-8 (landscape)
- Local validation and result: IMP-01 to IMP-12 in the handoff's Checks Run
- Next recipient or routing: Code Review (`get_handoff_rules`, High risk)
- Remaining limitations or risks: no run in the phone apps, with a real computer, from outside the home, with an old-SDK page or in desktop Studio; CFA-10 live suite not run. See the handoff.

### IR-002 — Local Fix: the keyboard stays open while the picture is touched

- Triggering role, report path, and round: code reviewer, `code-review-report.md`, round 2 (CRR-002), the failure origin of API/E2E round 1 (`api-e2e-execution-coverage-report.md`)
- Triggering finding IDs: `CR-003` (High, API-08), `CR-001`, `CR-002` (Low)
- Classification: `Local Fix`; `Medium`, architectural risk `High`, confirmed. No design change
- Prior authoritative result: IR-001 passed source review (CRR-001) and failed API/E2E on the Android app (API-REV-001)
- Current authoritative result: fixed; implementation checks pass
- Related solution revision IDs: `SR-004`
- Related architecture-review revision IDs: `ARCH-REV-002`
- Related code-review revision IDs: `CRR-001`, `CRR-002`
- Related API/E2E revision IDs: `API-REV-001`
- Related delivery revision IDs: `N/A`
- Approved behavior or requirement IDs affected: UC-004, UC-005; AC-002; DS-005
- Implementation delta:
  - CR-003: `useVncSession.setScreenTakesFocus` sets noVNC's `focusOnClick` for the running and every later stream; the viewer turns it off on the keyboard field's focus and on again on blur, or when the field goes.
  - CR-003, found on Android while checking the fix: a keyboard put away leaves the field its focus, so the next touch brought it back. `useKeyboardHeight` reports it (the window grew back) and the viewer blurs the field.
  - CR-001: the two documents no longer say a phone cannot use an application's computers.
  - CR-002: the comment over `usePictureZoom` and two test names describe its two present users.
- Changed files or areas: `299c3266da` (14 files)
- Local validation and result: IMP-13 (red first), IMP-14 to IMP-17 (pass) in the handoff's Checks Run; the Android app with Gboard on an emulator (IMP-16)
- Next recipient or routing: Code Review (`get_handoff_rules`, High risk), then API/E2E
- Remaining limitations or risks: not run on the iPhone; no real computer; a floating keyboard would be taken for a keyboard put away (not tried); a tap on the dark area around the picture still closes the keyboard. FU-007 (seen on the emulator, not from this change)

### IR-003 — Local Fix: the first tap after a scroll on the iPhone, and a floating keyboard

- Triggering role, report path, and round: code reviewer, `api-e2e-test-review-report.md` (CRR-004, test-code review round 1 of API-REV-002); `code-review-report.md` for CR-004
- Triggering finding IDs: `CR-005` (High), `CR-004` (Low)
- Classification: `Local Fix`; `Medium`, architectural risk `High`, confirmed. No design change
- Prior authoritative result: IR-002 passed source review (CRR-003) and API/E2E round 2 (API-REV-002); CRR-004 found a source defect
- Current authoritative result: fixed; implementation checks pass
- Related solution revision IDs: `SR-004`
- Related architecture-review revision IDs: `ARCH-REV-002`
- Related code-review revision IDs: `CRR-003`, `CRR-004`
- Related API/E2E revision IDs: `API-REV-002`
- Related delivery revision IDs: `N/A`
- Approved behavior or requirement IDs affected: UC-002, UC-006; AC-002, AC-004
- Implementation delta:
  - CR-005: on the iPhone a drag that scrolls the page from over noVNC's canvas made the web view take the next tap for a hover. While the tap layer is shown, the page's document has a passive `touchstart` listener. The layer moved to `computer-tap-layer.ts` with a node test. Cause and limits: handoff and IMP-19.
  - CR-004: the viewer no longer blurs the keyboard field when the window gets the keyboard's room back; noVNC takes the focus again, and **Keyboard** turns that off although the field kept the focus. The callback of `useKeyboardHeight` is renamed `onRoomGivenBack`.
- Changed files or areas: `c31068982a` (frontend SDK, the phone's desktop viewer, `useKeyboardHeight`, their tests, `MSP-986-11`, web `remote_access.md`, IR-003 evidence)
- Local validation and result: IMP-18 (red first), IMP-19 (cause), IMP-20 to IMP-24 (pass)
- Next recipient or routing: Code Review (`get_handoff_rules`, High risk), then API/E2E
- Remaining limitations or risks: the iPhone result is from the simulator, not a real finger; why WebKit takes the tap for a hover is unknown; no floating keyboard tried; no real computer

