# Implementation Revision Record — autobyteus-843

The current code and `implementation-handoff.md` remain authoritative; this record locates the delta.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Architecture Reviewer, `design-review-report.md`, ARCH-REV-002 (Pass, 10/10) | N/A | `Initial Baseline` | SR-001, SR-002, ARCH-REV-001, ARCH-REV-002 | Implemented and checked on macOS; source review next (Small / High) |

## Revision Entries

### IR-001 — The installer installs for the current user only, with a folder check and an all-users refusal

- Triggering role, report path, and round: Architecture Reviewer; `design-review-report.md` and `architecture-review-revision-record.md`, round 2 (ARCH-REV-002, Pass at `cf2681ac66`).
- Triggering finding IDs: N/A (the earlier AR-001 was resolved in SR-002 before this pass).
- Classification: `Initial Baseline`.
- Prior authoritative result: N/A.
- Current authoritative result: source at `9e0d97bc5e` on the rename `3da850f932`, not pushed. Task size Small, architectural risk High, both confirmed. Nothing has run on Windows.
- Related solution revision IDs: SR-001, SR-002.
- Related architecture-review revision IDs: ARCH-REV-001 (Fail, AR-001), ARCH-REV-002 (Pass).
- Related code-review revision IDs: N/A.
- Related API/E2E revision IDs: N/A.
- Related delivery revision IDs: N/A.
- Why this baseline or implementation revision is recorded: the first implementation of the approved design.
- Approved behavior or requirement IDs affected: REQ-1…REQ-7, AC-1…AC-7, DEC-2 (the release-notes line).
- Implementation delta:
  - `3da850f932`: `autobyteus-web/build/windows/uninstall.nsh` renamed to `installer.nsh` with no content change; the include path in `build.ts`, three references in `docs/electron_packaging.md` and the path in the 840 spec follow.
  - `9e0d97bc5e`: `installer.nsh` gains `customInstallMode` (current user forced, installer pass only), the all-users refusal in `customInit` after the 840 silencing, and `customPageAfterChangeDir` with the folder check as a plain `Page custom`; `build.ts` gets comments only; the 840 spec's exact-body assertion is rewritten; a new spec `windowsInstallerPerUser.spec.ts` (6 cases).
  - Ticket documents (docs commit): `implementation-handoff.md`, this record, `release-notes.md`, `follow-ups.md` (FU-843-02), `evidence/IMP-01…IMP-05`.
- Changed files or areas: `autobyteus-web/build/windows/installer.nsh`; `autobyteus-web/build/scripts/build.ts` (the `nsis` block, comments and the include path); `autobyteus-web/electron/updater/__tests__/windowsInstallerUpdate.spec.ts`; `autobyteus-web/scripts/__tests__/build-release/windowsInstallerPerUser.spec.ts`; `autobyteus-web/docs/electron_packaging.md` (path only).
- Local validation and result: IMP-01 compile of the real include passes and each of three misspelled copies fails at its own hook (the `customInstallMode` copy fails only after the uninstaller pass was built, so the guard works); IMP-02 mutations; IMP-03 `updates` Electron 282 passed, `updates` + `build-release` web 185 passed / 1 skipped, `others` 116 passed; IMP-04 gates (web typecheck at its baseline, guards, test catalog, module cycles, licensing, hygiene, `build.ts` outside `nsis` unchanged); IMP-05 NSIS source read for the go-back.
- Next recipient or routing: Code Reviewer (Small / High route).
- Remaining limitations or risks: the page, elevation and go-back behavior is unproven until the Windows runners run AC-1…AC-6; `/allusers` and `/currentuser` edge cases and the nested-parent limit are listed in the handoff.
