# API/E2E test progress — autobyteus-792

Part A / API-REV-001. Plan: api-e2e-coverage-investigation.md. Cases and results: api-e2e-execution-coverage-report.md. Times CET.

| Time | Case ID | Event | Result | Note |
|---|---|---|---|---|
| 2026-12-13 05:09:53 | A-REC | Started | | packed read fault, restore, selective retry |
| 2026-12-13 05:09:54 | A-REC | Completed | Pass | A-REC.log exit 0 |
| 2026-12-13 05:10:11 | A-ART | Started | | staged ticket licensing and hygiene |
| 2026-12-13 05:10:16 | A-ART | Completed | Pass | A-ART.log exit 0 |
| 2026-12-13 05:23:10 | A-REC | Started | | API-REV-002, packed six regressions, 770 control and interrupted retry |
| 2026-12-13 05:23:12 | A-REC | Completed | Pass | API-REV-002, A-REC-r2.log exit 0 |
| 2026-12-13 05:23:30 | A-ART | Started | | API-REV-002, staged licensing and path hygiene |
| 2026-12-13 05:23:35 | A-ART | Completed | Pass | API-REV-002, A-ART-r2.log exit 0 |
| 2026-12-13 07:23:35 | A-PINS | Started | | API-REV-003, DEC-010; HTTPS pins, /private/tmp/np792a-jNCXegzD |
| 2026-12-13 07:24:34 | A-PINS | Checkpoint | | Lima hash verified; remaining upstream downloads serial, no VM yet |
| 2026-12-13 07:25:12 | A-PINS | Completed | Pass | A-PINS.log exit 0 |
| 2026-12-13 07:25:12 | A-BOOT | Started | | DEC-010, one Mac installation and update on /private/tmp/np792a-jNCXegzD |
| 2026-12-13 07:25:22 | A-BOOT | Completed | Not Tested | preflight only: awk delimiter; node never invoked. See A-BOOT-preflight.log. |
| 2026-12-13 07:25:22 | A-BOOT | Started | | DEC-010, one Mac installation and update on /private/tmp/np792a-jNCXegzD |
| 2026-12-13 07:25:43 | A-BOOT | Checkpoint | | First boot 14582.9 ms at load1 38.90 to 40.64 |
| 2026-12-13 07:25:45 | A-BOOT | Completed | Fail | A-BOOT.log exit 1, inspect separate serial receipts |
| 2026-12-13 07:26:43 | A-BOOT | Started | | DEC-010 replacement, SKL-11 disk detection, Mac installation and update on /private/tmp/np792a-nDlCQ2CJ |
| 2026-12-13 07:27:07 | A-BOOT | Checkpoint | | Replacement first boot 15227.8 ms, load1 26.55 to 23.14, 100GiB disk observed |
| 2026-12-13 07:27:20 | A-BOOT | Completed | Pass | A-BOOT-pair.log exit 0, inspect separate serial receipts |
| 2026-12-13 07:28:08 | A-ART | Started | | API-REV-003, staged licensing and path hygiene |
| 2026-12-13 07:28:12 | A-ART | Completed | Pass | API-REV-003, A-ART-r3.log exit 0 |
