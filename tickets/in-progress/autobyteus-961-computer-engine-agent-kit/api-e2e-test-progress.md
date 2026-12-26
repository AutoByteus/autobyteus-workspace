# API/E2E Test Progress: autobyteus-961

- Execution coverage report: `api-e2e-execution-coverage-report.md`
- Planned cases: the coverage investigation's Planned Cases (same case IDs)
- Times are UTC. Scratch of this run: `/private/tmp/aq961`

| Time | Case ID | Event (`Started`/`Checkpoint`/`Completed`) | Result (`Pass`/`Fail`/`Blocked`/`Not Tested`) | Note (what is running and where, what to do next) |
| --- | --- | --- | --- | --- |
| 2026-12-26 12:23:20 | EXT-01 | Started |  | npm test and pack on a fresh clone of extensions 1d26e8f with Node 22.24.0 |
| 2026-12-26 12:24:16 | EXT-01 | Completed | Pass | 265 pass, 0 fail, 1 skipped; computer-engine-2.0.0.tar.gz packed, checksum OK |
| 2026-12-26 12:27:52 | ENG-01 | Started |  | computer-engine-live on merged package 1d26e8f, clone /private/tmp/aq961/s, log /private/tmp/aq961/logs/ENG-01-cel.log, case JSON in /private/tmp/aq961/ev-cel |
| 2026-12-26 12:28:59 | DC-01 | Completed | Pass | 6 success answers read once with equal values; 1 refusal still a failure with its text |
| 2026-12-26 12:35:17 | ENG-01 | Completed | Pass | 14/14 on merged package 1d26e8f, incl. CEL-10/11/13; 431 s |
| 2026-12-26 12:35:30 | ENG-02 | Started |  | shared-kept suite -t MKC on merged package, log /private/tmp/aq961/logs/ENG-02-mkc.log |
| 2026-12-26 12:42:04 | ENG-02 | Completed | Pass | MKC-01..06 6/6 on merged package |
| 2026-12-26 12:42:04 | UPG-01 | Started |  | released v1.5.20 on /private/tmp/aq961/d1 under scratch HOME; setup done (key, shared folder, agents); installing released engine 1.0.0 from the public catalog |
| 2026-12-26 13:03:24 | UPG-01 | Completed | Pass | released v1.5.20 + engine 1.0.0: Research + shared folder, file, sign-in, all five tools and three refusals; Agent Package Creator works by names (AC-012 stable) |
| 2026-12-26 13:03:25 | UPG-02 | Completed | Pass | released app, catalog 2.0.0: installed 1.0.0 keeps working (note read, login kept); fresh data folder says Needs a newer AutoByteus |
| 2026-12-26 13:03:25 | UPG-03 | Completed | Pass | new build, engine 1.0.0: Update offered; no computer tools for old-names or ticked agent; Computers tab, screen, login, Computer Desk page work |
| 2026-12-26 13:03:25 | UPG-04 | Completed | Pass | Update to 2.0.0 with Research running: same record and folders, starts, file and login there |
| 2026-12-26 13:03:25 | UPG-05 | Started |  | old conversation Open computer works; new conversation checked in LIVE-01 |
| 2026-12-26 13:11:01 | UPG-05 | Completed | Pass | Open computer on old and new conversations; Computers tab refreshes live; journal lines same shape |
| 2026-12-26 13:11:01 | APP-01 | Completed | Pass | editor: 5 tools and 1 skill; pickers list none; untick, new run and engine off remove them; on and re-tick bring them back |
| 2026-12-26 13:11:01 | APP-02 | Completed | Pass | Agent Package Creator: names on released app, tick on new build (all five tools, skill from the extension folder) |
| 2026-12-26 13:11:01 | LIVE-01 | Completed | Pass | native gpt-5.5, only the tick: kept computer stopped; one-off temporary destroyed |
| 2026-12-26 13:11:01 | LIVE-03 | Started |  | native: each tool and refusal |
| 2026-12-26 13:14:57 | LIVE-03 | Completed | Pass | native part: answers match the released app's; one allowed wording difference; COMPUTER_NOT_YOURS |
| 2026-12-26 13:14:57 | DESK-01 | Completed | Pass | temporary computer on the app page with screen and ready/removed events; name and user's computer refused COMPUTER_NOT_YOURS |
| 2026-12-26 13:14:57 | LIVE-02 | Started |  | Codex gpt-6.1-terra through a throwaway CODEX_HOME |
| 2026-12-26 13:20:01 | LIVE-02 | Completed | Pass | Codex gpt-6.1-terra, only the tick: Gallery kept and stopped, one-off destroyed, skill linked from the extension folder |
| 2026-12-26 13:20:01 | LIVE-03 | Completed | Pass | Codex part: every tool and refusal matches; argv sent as JSON text was accepted; the card shows the message only (converter unchanged) |
| 2026-12-26 13:20:01 | APP-03 | Completed | Pass | Settings list on the new build holds all five computers; Delete of Atelier from its menu removed it |
| 2026-12-26 13:20:01 | ENG-03 | Completed | Not Tested | superseded: UPG-03/04 ran the same update with the same package bytes |
| 2026-12-26 17:58:55 | REU-09 | Completed | Pass | reused IMP-20 UPD-01: routes behind Settings and Computers answer with engine 1.0.0 |
| 2026-12-26 17:58:55 | LNX-01 | Completed | Not Tested | DEC-010: the Linux side checks the released beta; nothing ran there; round closed |
