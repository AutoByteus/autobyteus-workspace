# Architecture Review Revision Record

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1, SR-003 ready for review | SR-003 | N/A | Fail (`Design Impact`) | 9.5; 7 (categories 3 and 11) | F-001, F-002 |
| ARCH-REV-002 | Round 2, SR-004 answers ARCH-REV-001 | SR-004 | Fail | Pass | 10.0; 9.5 (category 1) | F-001, F-002 resolved; F-003 (`Low`) new |

## Revision Entries

### ARCH-REV-001 — The old uninstaller is stopped; two reruns go wrong

- Canonical design review report: `design-review-report.md`
- Review round and trigger: round 1, the Solution Designer's request
- Triggering role, report path, and finding IDs: `/solution_designer`, `handoff-design.md`; none
- Relevant solution revision IDs: SR-003 (SR-002 was withdrawn before a result)
- Prior authoritative decision: N/A
- Current authoritative decision: `Fail`
- What baseline was established: no way found in which an old uninstaller runs over the data, for per-user and all-users copies. A reinstall by hand lands in `App\App` (F-001). An update that was interrupted while it copied files isn't finished by running it again (F-002).

#### Prior Finding Resolution

None

- New or remaining finding IDs: F-001, F-002
- Material classification changes: none; `Medium` / `High`
- Score change and the resolved or new findings behind it: first score
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: seven non-blocking notes in the report; the review read the templates and ran nothing on Windows

### ARCH-REV-002 — Reinstall and interrupted update are right

- Canonical design review report: `design-review-report.md`
- Review round and trigger: round 2, SR-004
- Triggering role, report path, and finding IDs: `/solution_designer`, `handoff-design.md`; F-001, F-002
- Relevant solution revision IDs: SR-004
- Prior authoritative decision: `Fail`
- Current authoritative decision: `Pass`
- What changed in the review result: both `High` findings are resolved. The notes on the second copy, `QuietUninstallString`, exact file names and taking a shared folder away were adopted.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| F-001 | Open, `High` | Resolved | SR-004 | DS-001: `abtFolderCheck` drops `\App` before it adds it, and runs after the install-mode page and the folder page (`assistedInstaller.nsh:18-46`). `customInstallMode` stays; the page then shows `…\App`, which gives the same folder. AC-004 has a second run by hand |
| F-002 | Open, `High` | Resolved | SR-004 | DS-003 step 3 deletes `KeepShortcuts`, so `installSection.nsh:43-50` makes the shortcuts anew. "Old layout" includes `X:\AutoByteus\App` without `UninstallString`, read by the section and `customInit`. AC-015 checks both kinds of copy |

- New or remaining finding IDs: F-003 (`Low`)
- Material classification changes: none; `Medium` / `High`
- Score change and the resolved or new findings behind it: category 3 from 7 to 10 (F-001), category 11 from 7 to 10 (F-002), category 1 from 10 to 9.5 (F-003)
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty: five residual risks in the report; nothing was run on Windows
