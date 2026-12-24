# Implementation Revision Record

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | `/architecture_reviewer`, `design-review-report.md`, round 2 (Pass) | AR-009, AR-010 (Low, fixed in passing) | `Initial Baseline` | SR-003, ARCH-REV-002 | Implemented; ready for source review |
| IR-002 | `/code_reviewer`, `code-review-report.md`, round 2 (failure origin) | CR-003 (High), CR-001, CR-002 (Low); API-P01, API-P02 | `Local Fix` | SR-003, ARCH-REV-002, CRR-002, API-REV-001 | Fixed; ready for source review |

## Revision Entries

### IR-001 — Desktop Control: role, tools, extension and operator

- Triggering role, report path, and round: `/architecture_reviewer`, `design-review-report.md`, round 2
- Triggering finding IDs: AR-009, AR-010
- Classification: `Initial Baseline`
- Prior authoritative result: `N/A`
- Current authoritative result: implemented and checked at implementation scope; ready for source review
- Related solution revision IDs: `SR-003`
- Related architecture-review revision IDs: `ARCH-REV-002`
- Related code-review, API/E2E, delivery revision IDs: `N/A`
- Why recorded: initial implementation handoff
- Approved behavior or requirement IDs affected: UC-001 to UC-007, REQ-001 to REQ-012
- Implementation delta: core `833b79e6de`; extensions `a4fd5bb`, `b1a03e4`; agents `f0de009`
- Changed files or areas: `implementation-handoff.md`, "Key Files Or Areas"
- Local validation and result: IMP-01 to IMP-08 in the handoff. All pass except IMP-01's 22 failures, none from this change
- Next recipient or routing: `/code_reviewer`
- Remaining limitations or risks: nothing tried on the user's desktop or with a live agent; real lock, logout, unplug and app update untested; `index.mjs` size to judge

### IR-002 — Nothing is sent once the shared screen has changed or gone

- Triggering role, report path, and round: `/code_reviewer`, `code-review-report.md`, round 2 (API/E2E failure origin, after `api-e2e-execution-coverage-report.md`, round 1)
- Triggering finding IDs: CR-003 (API-P01, API-P02), CR-001, CR-002
- Classification: `Local Fix`; `Large` / `High` confirmed
- Prior authoritative result: CRR-002 `Fail` (IR-001 had passed source review, CRR-001, and failed API/E2E, API-REV-001)
- Current authoritative result: fixed and checked at implementation scope; ready for source review
- Related solution revision IDs: `SR-003`
- Related architecture-review revision IDs: `ARCH-REV-002`
- Related code-review, API/E2E, delivery revision IDs: `CRR-001`, `CRR-002`, `API-REV-001`, delivery `N/A`
- Why recorded: rework after a failed API/E2E round
- Approved behavior or requirement IDs affected: UC-003, REQ-003
- Cause: `open()` took the shared screen's stream and size once and `act()` kept using them. GNOME ends the stream of a changed or vanished screen but keeps the session, and buttons and keys name no screen.
- Implementation delta: extensions `5d7fb8b`, core `62359603f4`
  - `desktop_session.py`: `require_same_screen()` before every action reads one frame and compares its size; otherwise the session ends as `failed` with "The shared screen changed or is gone, so nothing was sent. Look at the desktop again." `frame()` closes its duplicate of the PipeWire descriptor on every way out. Header message list updated.
  - `index.mjs` `TEXT.unknownKey` and core `PRESS_KEYS_ON_DESKTOP_TOOL_DESCRIPTION`: a single character must be on the user's keyboard; `type_on_desktop` types any text.
  - Live tests: the shared screen pulled out (two screens), scale and orientation changed during a session, descriptor count; `desktop/second-screen.py`.
  - Docs: extensions `README.md`, `TESTING.md`; core `docs/modules/desktop-control.md`.
- Local validation and result: the three probes fail before and pass after (IMP-09); live suite 18/18, its new cases failing on `b1a03e4` (IMP-10); cost of the check (IMP-11); extensions 184/184, pack, gitleaks (IMP-12); core tool tests, both typechecks and static gates (IMP-13). All pass
- Next recipient or routing: `/code_reviewer`
- Remaining limitations or risks: a change during an action is not caught; the first look after a change still fails in the program's own words; with two screens keys follow the keyboard focus (FU-007); a really unplugged screen and a resolution change are not tested
