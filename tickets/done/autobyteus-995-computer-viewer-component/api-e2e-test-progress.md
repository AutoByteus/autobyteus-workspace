# API/E2E Test Progress: autobyteus-995

- Execution coverage report: `api-e2e-execution-coverage-report.md`
- Planned cases: the coverage investigation's Planned Cases (same case IDs). API-01 to API-06 are reused implementation results.

| Time (UTC) | Case ID | Event | Result | Note |
| --- | --- | --- | --- | --- |
| 2026-12-28 19:28:35 | API-07 | Started |  | published type surface, base cd65def067 vs HEAD, scratch /private/tmp/a995-api |
| 2026-12-28 19:29:35 | API-07 | Completed | Pass | no public name removed or changed; computer-viewer adds 3 exports |
| 2026-12-28 19:29:47 | API-16 | Started |  | source and guide check for AC-011 |
| 2026-12-28 19:29:47 | API-16 | Completed | Pass | no own control, state or message in Computer Desk; guide shows viewer first |
| 2026-12-28 19:29:59 | API-09 | Started |  | viewer probe with waits after Restore and after narrowing, chromium then webkit |
| 2026-12-28 19:30:24 | API-09 | Completed | Pass | 16/16 both engines; picture fits after Restore and after narrowing |
| 2026-12-28 19:39:56 | API-10 | Started |  | desktop app iso-52404-8d1a + journey node (control 52613), driver 47995 |
| 2026-12-28 19:44:29 | API-11 | Started |  | clipboard state observed during API-10 |
| 2026-12-28 19:44:29 | API-11 | Completed | Pass | desktop: permissions denied in the frame; no read, no dialog, no console line |
| 2026-12-28 19:45:26 | API-10 | Completed | Pass | view, take over, type without a click, Escape to the computer, give back, maximize/restore, emulated resize |
| 2026-12-28 19:46:40 | API-10 | Completed | Pass | also AC-008: switch computers from control and twice without waiting: one viewer, one view stream |
| 2026-12-28 19:46:40 | API-13 | Started |  | Remove in view (page button), then agent destroy while maximized in control |
| 2026-12-28 19:48:27 | API-13 | Completed | Pass | removed in view (page Remove) and while maximized in control (agent destroy): message, no Try again, no bar, stream closed |
| 2026-12-28 19:48:27 | API-14 | Started |  | four other screens held open, then Show |
| 2026-12-28 19:48:54 | API-14 | Completed | Pass | fifth screen: message with Try again; still full says it again; after freeing one Try again shows the picture and Take over works |
| 2026-12-28 19:49:06 | API-12 | Started |  | Studio's web build in Chrome against the journey node |
| 2026-12-28 19:53:46 | API-12 | Completed | Pass | headless Chrome on the web build: take over, type without a click, Escape, give back, maximize; clipboard read denied, nothing shown |
| 2026-12-28 19:55:17 | API-15 | Started |  | Android app on my own emulator-5580 (headless), real computer through the journey node |
| 2026-12-28 19:57:30 | API-15 | Completed | Pass | take over, type, leave, maximize, tap, removed in page; removal under the host viewer reads can't-be-shown as the design states |
| 2026-12-28 20:02:54 | API-08 | Started |  | fresh clone of 3cefa401fd (includes the probe change), run alone |
| 2026-12-28 20:02:54 | API-08 | Completed | Pass | frozen install, both typechecks, hygiene and licensing all exit 0 |
| 2026-12-28 20:31:19 | API-17 | Started |  | Android emulator: Maximize, then Control inside AutoByteus's viewer |
| 2026-12-28 20:32:00 | API-17 | Completed | Pass | control inside the viewer types; leaving it: View only, Take over, one view stream |
