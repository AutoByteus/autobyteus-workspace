# Implementation Revision Record

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Architecture review pass, `design-review-report.md`, round 2 | N/A | `Initial Baseline` | SR-004, ARCH-REV-001, ARCH-REV-002 | Implemented; not run on Windows |
| IR-002 | `code_reviewer`, `code-review-report.md`, round 1 | CR-001 | `Local Fix` | SR-004, ARCH-REV-002, CRR-001 | Two unused texts removed; not run on Windows |

## Revision Entries

### IR-001 — Program in `App`, data beside it

- Triggering role, report path, and round: `architecture_reviewer`, `design-review-report.md`, round 2 (pass)
- Triggering finding IDs: `N/A` (the open Low finding F-003 is corrected in passing)
- Classification: `Initial Baseline`
- Prior authoritative result: `N/A`
- Current authoritative result: implementation complete against SR-004; `Medium` / `High` confirmed
- Related solution revision IDs: `SR-004`
- Related architecture-review revision IDs: `ARCH-REV-001`, `ARCH-REV-002`
- Related code-review, API/E2E and delivery revision IDs: `N/A`
- Why recorded: the initial implementation handoff
- Approved behavior or requirement IDs affected: REQ-001 to REQ-013; UC-001 to UC-007, UC-010, UC-012
- Implementation delta: the installer puts the program into `App` and takes old copies' uninstaller away; the app puts
  the data beside the program, accepts it in any folder, guards it from sharing and names it at first start
- Changed files or areas: see "Key Files Or Areas" in `implementation-handoff.md`
- Local validation and result: IMP-01 to IMP-06, all pass
- Next recipient or routing: code review
- Remaining limitations or risks: no installer behaviour run on Windows; U-1 untested

### IR-002 — Two sign-in texts nothing reads

- Triggering role, report path, and round: `code_reviewer`, `code-review-report.md`, round 1 (CRR-001, fail)
- Triggering finding IDs: `CR-001`
- Classification: `Local Fix`
- Prior authoritative result: CRR-001 `Fail` (dead code left in two touched files)
- Current authoritative result: the two texts are removed; awaiting the delta review
- Related solution revision IDs: `SR-004`
- Related architecture-review revision IDs: `ARCH-REV-002`
- Related code-review revision IDs: `CRR-001`
- Related API/E2E and delivery revision IDs: `N/A`
- Why recorded: review rework
- Approved behavior or requirement IDs affected: none
- Implementation delta: `settings.agentRuntimes.signIn.waitingYourAutoByteus` and `.openScreen` deleted in both
  languages (four lines, nothing added); the handoff's dead-code line corrected
- Changed files or areas: `autobyteus-web/localization/messages/{en,zh-CN}/windowsSetup.ts` (`1abceaca61`)
- Local validation and result: IMP-02, IMP-04 and IMP-07 pass on `1abceaca61`
- Next recipient or routing: code review (delta)
- Remaining limitations or risks: unchanged from `IR-001`: no installer behaviour run on Windows; U-1 untested
