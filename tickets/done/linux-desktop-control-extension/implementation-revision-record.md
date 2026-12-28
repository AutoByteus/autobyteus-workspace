# Implementation Revision Record

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | `/architecture_reviewer`, `design-review-report.md`, round 2 (Pass) | AR-009, AR-010 (Low, fixed in passing) | `Initial Baseline` | SR-003, ARCH-REV-002 | Implemented; ready for source review |
| IR-002 | `/code_reviewer`, `code-review-report.md`, round 2 (failure origin) | CR-003 (High), CR-001, CR-002 (Low); API-P01, API-P02 | `Local Fix` | SR-003, ARCH-REV-002, CRR-002, API-REV-001 | Fixed; ready for source review |
| IR-003 | `/architecture_reviewer`, `architecture-review-revision-record.md`, ARCH-REV-003 on SR-005 (after CRR-004, API-REV-002) | CR-004 (High), AR-011 (Low); API-V02 | `Design Impact`, answered by SR-005 | SR-005, ARCH-REV-003, CRR-004, API-REV-002 | Implemented; ready for source review |
| IR-004 | `/architecture_reviewer`, `architecture-review-revision-record.md`, ARCH-REV-004 on SR-006 (after delivery DR-001) | DR-001 (contract version 5 taken) | `Design Impact`, answered upstream | SR-006, ARCH-REV-004, CRR-006, API-REV-003, DR-001 | Both bases merged; contract version 6; card line in Chinese; ready for source review |
| IR-005 | `/solution_designer`, message of 2026-12-25 (autobyteus-945 released contract version 6) | none (the case DEC-012 covers) | `Local Fix`: base merge and renumbering, no design change | SR-006, ARCH-REV-004, CRR-007, API-REV-004, DR-002 | Both bases merged; contract version 7; ready for source review of this delta |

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

### IR-003 — The permission is kept under the program's own app id

- Triggering role, report path, and round: `/architecture_reviewer`, `architecture-review-revision-record.md`, ARCH-REV-003 (Pass on SR-005). The failure it answers: `code-review-report.md`, CRR-004, after `api-e2e-execution-coverage-report.md`, API-REV-002
- Triggering finding IDs: CR-004 (API-V02), AR-011
- Classification: `Design Impact`, answered upstream by SR-005; `Large` / `High` confirmed
- Prior authoritative result: CRR-004 `Design Impact` (IR-002 had passed source review, CRR-003, and failed API/E2E, API-REV-002)
- Current authoritative result: implemented and checked at implementation scope; ready for source review
- Related solution revision IDs: `SR-005`
- Related architecture-review revision IDs: `ARCH-REV-003`
- Related code-review, API/E2E, delivery revision IDs: `CRR-003`, `CRR-004`, `API-REV-002`, delivery `N/A`
- Why recorded: rework after a design revision
- Approved behavior or requirement IDs affected: UC-001, UC-002, UC-003, UC-006; AC-001, AC-002; REQ-010
- Cause: the program named no app id, so the portal took one from the scope of whatever had started the node, and the permission held only under that one.
- Implementation delta: extensions `1b917e5`; core and agents unchanged
  - `index.mjs`: section "App identity" (the id, the app file's place and content, written before every session when missing or different); `#startSession` for Allow and tool calls; no session and `failed` when the file cannot be written; Remove deletes the file; `TEXT.notSupported` (AR-011).
  - `desktop_bus.py`: `Bus.register`; `check` needs `org.freedesktop.host.portal.Registry`. `desktop_session.py`: register before anything else on the session's connection.
  - Tests: every part has its own `XDG_DATA_HOME`; four new unit cases; live block "the app id", with scopes in the test desktop. Docs: extensions `DESIGN.md`, `README.md`, `TESTING.md`.
- Local validation and result: the new live cases fail on the old code with CR-004's `not_allowed` (IMP-14), 9 unit cases too (IMP-15); live suite 22/22 (IMP-16); `npm test` 188/188, pack, gitleaks (IMP-18). One earlier whole run had one look with no picture, not reproduced (IMP-17, FU-011)
- Next recipient or routing: `/code_reviewer`
- Remaining limitations or risks: real scopes, log out, reboot and update not proven (API-V02, API-V05); a node whose `XDG_DATA_HOME` differs from the session's cannot be named and fails safely; `index.mjs` is now over 500 lines (533 without comment-only lines) with no second module allowed

### IR-004 — New bases merged; Desktop Control takes contract version 6

- Triggering role, report path, and round: `/architecture_reviewer`, `architecture-review-revision-record.md`, ARCH-REV-004 (Pass on SR-006). The failure it answers: `release-deployment-report.md`, DR-001
- Triggering finding IDs: DR-001
- Classification: `Design Impact`, answered upstream by SR-006; `Large` / `High` confirmed
- Prior authoritative result: DR-001 `Blocked` (IR-003 had passed source review, CRR-005, and API/E2E round 3)
- Current authoritative result: merged, implemented and checked at implementation scope; ready for source review
- Related solution revision IDs: `SR-006`
- Related architecture-review revision IDs: `ARCH-REV-004`
- Related code-review, API/E2E, delivery revision IDs: `CRR-006`, `API-REV-003`, `DR-001`
- Why recorded: rework after a design revision, with a base merge
- Approved behavior or requirement IDs affected: UC-001, UC-006; REQ-001, REQ-012; AC-001, AC-005
- Cause: autobyteus-834 released contract version 5 for the Shared File System while this ticket was in validation.
- Implementation delta: core merge `6efea588d4` (of `origin/personal` `674938a23c`); extensions merge `d3b5802` (of `origin/main` `b3ec7c6`) and `72e6baf`; agents unchanged
  - Contract: versions 1 to 6; `desktop-control` from 6; the packer packs all of `server/` from 6. Both features kept at each resolved place.
  - `index.mjs`: each card status line carries its Chinese in `messageTranslations`.
  - Tests moved: Desktop Control at 6, "newer than this app" at 7; unit cases for the Chinese lines.
- Local validation and result: cheap gates (IMP-19); rerun plan in four groups (IMP-20); extensions `npm test` 211/211 and byte-identical packages at version 5 and lower (IMP-23); Remove of an Off Shared File System (IMP-22); real package and card on the merged node (IMP-25, IMP-26); released betas refuse version 6 (IMP-21); gitleaks (IMP-24). All pass
- Next recipient or routing: `/code_reviewer`
- Remaining limitations or risks: `autobyteus-945` also takes 6; the catalog entry must follow the AutoByteus beta; the API/E2E and delivery evidence before the merge has not been repeated beyond the plan

### IR-005 — New bases merged; Desktop Control takes contract version 7

- Triggering role, report path, and round: `/solution_designer`, message of 2026-12-25; documents at `90311056af` (DEC-012) and `c8b79d1f09` (DEC-013)
- Triggering finding IDs: none
- Classification: `Local Fix` (base merge and renumbering; DEC-012 covers it, no design change); `Large` / `High` confirmed
- Prior authoritative result: DR-002 (CRR-007 source review and API-REV-004 had passed on contract version 6)
- Current authoritative result: merged and checked at implementation scope; ready for source review of this delta
- Related solution revision IDs: `SR-006`
- Related architecture-review revision IDs: `ARCH-REV-004`
- Related code-review, API/E2E, delivery revision IDs: `CRR-007`, `API-REV-004`, `DR-002`
- Why recorded: the base changed before the release
- Approved behavior or requirement IDs affected: UC-001, UC-006; REQ-001; AC-001, AC-005
- Cause: autobyteus-945 released contract version 6 (v1.5.21-beta.7). A package left at 6 would install there and show On, with no tools.
- Implementation delta: core merge `118d3ddc72` (of `origin/personal` `19397e0ec8`); extensions merge `426a2e4` (of `origin/main` `3dc7559`); agents unchanged
  - Contract: versions 1 to 7; `desktop-control` from 7, `ownerRun` stays from 6; the packer packs all of `server/` from 7.
  - `extension-manager.ts`: the base's `starts.cancel` and our `unload(id, removing)` both kept.
  - Tests moved: Desktop Control at 7, "newer than this app" at 8. See `git show --remerge-diff` of the two merges.
- Local validation and result: gates (IMP-27); merged unit and built-server files, `CEL-01` (IMP-28, one failed server start of three, cause unknown); extensions `npm test` 242/242 and unchanged packages (IMP-29); beta.7 refuses version 7 (IMP-30); Remove of an Off AutoByteus VPN and Shared File System (IMP-31, IMP-32); real package and card (IMP-32, IMP-33); gitleaks (IMP-34). All pass
- Next recipient or routing: `/code_reviewer`
- Remaining limitations or risks: the catalog entry must follow the AutoByteus beta with version 7; the VM journeys and the live suite were not repeated (session program unchanged); FU-013 recorded
