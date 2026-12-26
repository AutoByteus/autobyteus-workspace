# API/E2E Test Progress Log

| Time | Case ID | Event (`Started`/`Checkpoint`/`Completed`) | Result | Note |
| --- | --- | --- | --- | --- |
| 2026-12-26 10:29 | API-07 | Started | | unit, integration, web, Electron, script files of the eight extra groups |
| 2026-12-26 10:43 | API-07 | Completed | Pass | one web failure, red on base, filed before (autobyteus-69 FU-003) |
| 2026-12-26 10:45 | API-09 | Started | | EXT-01i with the signed-catalog file |
| 2026-12-26 10:45 | API-08 | Started | | ungated end-to-end files that name extensions |
| 2026-12-26 10:45 | API-10 | Started | | desktop assertion in the service test |
| 2026-12-26 11:01 | API-01 | Completed | Pass (Reused) | see the report row |
| 2026-12-26 11:01 | API-02 | Completed | Pass (Reused) | see the report row |
| 2026-12-26 11:01 | API-03 | Completed | Pass (Reused) | see the report row |
| 2026-12-26 11:01 | API-04 | Completed | Pass (Reused) | see the report row |
| 2026-12-26 11:01 | API-05 | Completed | Pass (Reused) | see the report row |
| 2026-12-26 11:01 | API-06 | Completed | Pass (Reused) | see the report row |
| 2026-12-26 11:06 | API-08 | Completed | Pass | 46 passed, 7 skipped, with API-09 and API-10 |
| 2026-12-26 11:06 | API-09 | Completed | Pass | EXT-01i |
| 2026-12-26 11:06 | API-10 | Completed | Pass | first run failed by a mistake in my assertion |
| 2026-12-26 11:06 | WEB-01 | Started | | rendered application notice, card and agent field on a KDE node |
| 2026-12-26 11:10 | WEB-01 | Completed | Pass | en and zh-CN, both windows, no browser errors |
| 2026-12-26 11:10 | FRESH-01 | Started | | release job Linux x64 on a fresh clone in ubuntu:22.04 |
| 2026-12-26 11:14 | DESK-02 | Started | | released beta.14 installed by its own installer in a GNOME 50 Wayland VM, Desktop Control 2.0.0 installed |
| 2026-12-26 11:26 | FRESH-01 | Completed | Pass | release job steps in ubuntu:22.04, clean-image step on the host |
| 2026-12-26 11:26 | DESK-02 | Checkpoint | | branch AppImage put over the managed install; catalog now lists 2.0.1 |
| 2026-12-26 11:27 | DESK-02 | Completed | Pass | packaged app on GNOME 50 offered and installed 2.0.1 over 2.0.0 |
| 2026-12-26 11:27 | DESK-01 | Started | | fresh install of 2.0.1 from the card in the packaged app |
| 2026-12-26 11:28 | DESK-01 | Completed | Pass | fresh install of 2.0.1 from the packaged app on GNOME 50 Wayland |
| 2026-12-26 11:28 | DESK-03 | Started | | log out, sign in to Plasma (Wayland), newer version 2.0.2 published |
| 2026-12-26 11:31 | DESK-03 | Completed | Pass | under Plasma: stays installed, own message, no update to 2.0.2, Off, On, Remove |
| 2026-12-26 11:31 | DESK-04 | Completed | Pass | card says why, no Install; direct install refused |
| 2026-12-26 11:31 | WSL-01 | Started | | build-wsl-archive.sh in the VM (its own Docker) |
| 2026-12-26 12:01 | WSL-01 | Checkpoint | | first attempt stopped at rejoining the parts: the VM's /tmp quota (check-archive.sh not reached); rerun with TMPDIR on the VM's disk |
| 2026-12-26 12:02 | API-11 | Completed | Pass | check:test-catalog OK after the test edits |
| 2026-12-26 12:11 | WSL-01 | Completed | Pass | archive built, the gate passed; a wrong expectation fails with actual 'desktop' |
| 2026-12-26 12:13 | Round 1 | Completed | Pass | VM, scratch and job image removed; report and revision record written |
