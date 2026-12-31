# Implementation Revision Record

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Architecture reviewer, `design-review-report.md`, round 3 (pass) | `N/A` (`AR-006` handled) | `Initial Baseline` | `SR-005`, `SR-006`, `ARCH-REV-003` | Implemented; ready for code review |
| IR-002 | Code reviewer, `code-review-report.md`, round 1 (`CRR-001`, fail) | `CR-001` | `Local Fix` | `SR-005`, `ARCH-REV-003`, `CRR-001` | Fixed; returns to code review |
| IR-003 | Code reviewer, `code-review-report.md`, round 2 (`CRR-002`, fail) | `CR-002` | `Local Fix`; one `Design Impact` found | `SR-005`, `ARCH-REV-003`, `CRR-002` | Fixed, returns to code review; the design question goes to the Solution Designer |

## Revision Entries

### IR-001 — Evaluation instances run in the system's light sandbox

- Triggering role, report path, and round: architecture reviewer, `design-review-report.md`, round 3
- Triggering finding IDs: `N/A`
- Classification: `Initial Baseline`
- Prior authoritative result: `N/A`
- Current authoritative result: implemented; `task_size` Medium, `architectural_risk` High, both confirmed
- Related solution revision IDs: `SR-005`, `SR-006`
- Related architecture-review revision IDs: `ARCH-REV-003`
- Related code-review, API/E2E, delivery revision IDs: `N/A`
- Why this baseline is recorded: first implementation handoff
- Approved behavior or requirement IDs affected: UC-001 to UC-007; UC-008 and UC-009 pass through
- Implementation delta: the instance starts through a launch file into `sandbox-exec` or `bwrap`; the folders rule; the Mac's stand-in `ps`, `pgrep`, `pkill`, `top`; the check with `withoutSandbox`; `workFolder`
- Changed files or areas: `autobyteus-server-ts/src/evaluation-instances/`, its composition and tool text, one line of `build-studio-server.ts`, one export of `runtime-accounts.ts`, `scripts/copy-build-assets.mjs`, module document, access model (NA-8), glossary, test catalog, tests
- Local validation and result: `implementation-handoff.md`, "Checks Run"
- Next recipient or routing: by the handoff rules (Large or High goes to code review)
- Remaining limitations or risks: `implementation-handoff.md`, "Known Risks"

### IR-002 — On the Mac, `mktemp` leads to the instance's own temporary folder

- Triggering role, report path, and round: code reviewer, `code-review-report.md`, round 1
- Triggering finding IDs: `CR-001` (High)
- Classification: `Local Fix`
- Prior authoritative result: `IR-001` implemented; `CRR-001` `Fail`
- Current authoritative result: fixed; `task_size` Medium, `architectural_risk` High, unchanged
- Related solution revision IDs: `SR-005`
- Related architecture-review revision IDs: `ARCH-REV-003`
- Related code-review, API/E2E, delivery revision IDs: `CRR-001`; `N/A`; `N/A`
- Why this change is recorded: REQ-006 was not met on the Mac: `mktemp` without a template of its own, `-t` included, used the user's shared temporary folder
- Approved behavior or requirement IDs affected: REQ-006, REQ-007, UC-003
- Implementation delta (`af02bc57a0`): new `macos-commands/mktemp` adds `--tmpdir` to a call that has no template and leaves every other call, also one with an empty `TMPDIR`, as it is; `macos-sandbox.ts` writes it with the other stand-ins; the module document names it and adds the Known Limits line for Java, `NSTemporaryDirectory()` and the full path
- Changed files or areas: `macos-commands/mktemp` (new), `macos-sandbox.ts`, `scripts/copy-build-assets.mjs` (comment), module document, the sandbox unit test (one case, the list of commands), EVI-6 (one line)
- The finding's four points: (1) the stand-in; joined letters such as `-dt` are covered and tried; (2) the unit case and the module document; (3) the Known Limits line, which also names Swift and the full path (IMP-45); (4) `implementation-handoff.md`, "Important Assumptions" 6
- Local validation and result: `implementation-handoff.md`, "Checks Run", IMP-41 to IMP-49
- Next recipient or routing: code reviewer, for the change only
- Remaining limitations or risks: `implementation-handoff.md`, "Known Risks"

### IR-003 — The Mac's `mktemp` stand-in asks only for what macOS 12 reads

- Triggering role, report path, and round: code reviewer, `code-review-report.md`, round 2
- Triggering finding IDs: `CR-002` (High)
- Classification: `Local Fix`
- Prior authoritative result: `IR-002` fixed `CR-001`; `CRR-002` `Fail`
- Current authoritative result: fixed; `task_size` Medium, `architectural_risk` High, unchanged
- Related solution revision IDs: `SR-005`
- Related architecture-review revision IDs: `ARCH-REV-003`
- Related code-review, API/E2E, delivery revision IDs: `CRR-002`; `N/A`; `N/A`
- The design question's state: `SR-007` records it; `DEC-008` (known limit recommended) is open with the user
- Why this change is recorded: on macOS 12 and 13 every `mktemp` without a template ended with "illegal option" inside an instance, because the stand-in added `--tmpdir`, which exists from macOS 14
- Approved behavior or requirement IDs affected: REQ-004, REQ-006, UC-003
- Implementation delta (`e181f71074`): `macos-commands/mktemp` gives a call without a template or a folder of its own a template in `TMPDIR` (`<TMPDIR>/<prefix or tmp>.XXXXXXXXXX`), keeping `-d`, `-q`, `-u`; every other call runs as it was asked
- Changed files or areas: `macos-commands/mktemp`; the sandbox unit test (two cases with a stand-in that reads its options as macOS 12 and 13 do; the `-p` call of the real-sandbox case only where the system has `-p`); module document
- The finding's four points: (1) the template; (2) `-p` and `--tmpdir` calls run as they are; (3) the empty-`TMPDIR` rule stays; (4) the unit cases, seen to fail on the stand-in of `IR-002` (IMP-50), and the trial with the compiled program of macOS 13 (IMP-52)
- Local validation and result: `implementation-handoff.md`, "Checks Run", IMP-50 to IMP-60
- Found while doing it, not part of `CR-002`: `Design Impact`, login shells on macOS 12 and 13 do not find `commands/` (`path_helper` there does not read `PATH_HELPER_ROOT`; IMP-54). The module document's Known Limits say it
- Next recipient or routing: code reviewer for the change; Solution Designer for the design question
- Remaining limitations or risks: `implementation-handoff.md`, "Known Risks"
