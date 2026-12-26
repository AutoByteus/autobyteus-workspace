# API/E2E Test Progress — autobyteus-951

Scratch (cleared at reboot): /private/tmp/951-api.4DpvA9

| Time | Case | State | Result / note |
| --- | --- | --- | --- |
| 2026-12-26 00:33:44 | API-10 | Started |  | previous release node, released extension 1.0.0, program 0.1.0, app 1.5.20 |
| 2026-12-26 00:46:48 | API-10 | Completed | Pass | old node: paired 1.5.20; old node refuses 1.1.0 |
| 2026-12-26 00:46:48 | API-11 | Completed | Pass | D-7 sentence; Update offered; phone still connects |
| 2026-12-26 00:46:48 | API-12 | Completed | Pass | updated to 1.1.0 / program 0.2.0; phone kept, unused dropped |
| 2026-12-26 01:00:46 | API-20 | Completed | Pass | fresh node, this build: Add a phone > open app by camera; page moved on 1.7 s after the switch |
| 2026-12-26 01:00:46 | API-21 | Started |  | no-phone state shows 'Add a phone' (done); app-closed-then-one-press still open |
| 2026-12-26 01:00:46 | API-22 | Started |  | scan on/off VPN, share, Paste a link recognised; Type an address path says Can't connect - under analysis |
| 2026-12-26 01:00:46 | RESTART | Completed |  | app update restarted the runtime ~02:00; emulator and fresh node stopped, nothing of mine left running |
| 2026-12-26 01:18:19 | API-21 | Completed | Pass | no phone: 'Add a phone'; closed after the WireGuard scan and reopened: one blue button 'Show QR code' |
| 2026-12-26 01:18:19 | API-22 | Completed | Pass | on VPN: offer + one tap / one-more-code; off VPN: for WireGuard (scan, share, paste); no key in log |
| 2026-12-26 01:18:19 | API-26 | Completed | Pass | three codes, one used: one added phone; names 'sdk_gphone64_arm64' and '(2)' |
| 2026-12-26 01:22:02 | API-23 | Completed | Pass | app 1.5.20: Add a phone > WireGuard > Next > code > 'Home Mac, Connected' |
| 2026-12-26 01:22:02 | API-25 | Completed | Pass | warning, How to open it, port changed inside the panel; panel stays with a new code |
| 2026-12-26 01:22:02 | API-27 | Started |  | New code for a never-connected phone, then for a paired one |
| 2026-12-26 01:25:30 | API-27 | Completed | Pass | never-connected: code > on > Next > app connected; paired one: 'is back on your VPN', Close only |
| 2026-12-26 01:26:09 | API-29 | Completed | Pass | rows 2 and 3 of the screen's order, sentences and main action as specified |
| 2026-12-26 01:26:20 | API-30 | Started |  | code made, panel left open for 30 minutes on a second page |
| 2026-12-26 01:33:33 | API-24 | Completed | Pass | saved Tailscale entry on our VPN: no Open Tailscale, Scan > connected; 4 other can't-reach rows as specified |
| 2026-12-26 01:33:33 | API-31 | Started |  | Phone Setup at 1440, 1000, 640-ish and 390 px |
| 2026-12-26 01:34:22 | API-31 | Completed | Pass | switch beside title at 1440, under subtitle and aligned at 1000/800/390; no page overflow |
| 2026-12-26 01:57:18 | API-30 | Completed | Pass | expired after 30 min: 'The code expired.' + New code; unused entry dropped, list unchanged |
| 2026-12-26 02:01:54 | API-32 | Completed | Pass | as UIS-003 row 3; advice cannot help a revoked phone, FU-005 |
| 2026-12-26 02:05:36 | API-28 | Completed | Pass | joined node: 'Add it on Home Mac first.' + code; phone connected to it over the VPN |
| 2026-12-26 02:08:30 | API-40 | Started |  | clean agent, clean node, old Tailscale-style connection on the phone |
| 2026-12-26 02:17:09 | API-40 | Completed | Pass | gpt-5.5 with two screen tools: connected in 4.5 min, one scan (WireGuard code in WireGuard), one tap; Claude CLI try hit the vault key's usage limit |
| 2026-12-26 02:21:37 | CLEANUP | Completed | Pass | all nodes, emulator, sharing node stopped; scratch and build leftovers deleted; only the user's VPN listens |
| 2026-12-26 02:49:35 | ROUND-2 | Started |  | CRR-004: rerun API-10, 11, 12, 20 at contract version 9 |
| 2026-12-26 02:57:16 | API-10 | Completed | Pass | round 2 on beta 13: paired + connected; 1.1.0 'needs a newer AutoByteus', stays 1.0.0 |
| 2026-12-26 02:57:16 | API-11 | Started |  | merged node on the beta 13 data |
| 2026-12-26 02:58:34 | API-11 | Completed | Pass | contract 6 read as outdated; phone still connects; update offered |
| 2026-12-26 02:58:34 | API-12 | Started |  | Update to 1.1.0 (contract 9), then restart the node |
| 2026-12-26 03:00:29 | API-12 | Completed | Pass | 1.1.0 contract 9 On; phone kept, connected, unused entry gone; survives node restart |
| 2026-12-26 03:02:15 | API-20 | Started |  | round 2: fresh merged node, add a phone |
| 2026-12-26 03:05:16 | API-20 | Completed | Pass | merged node lists the real phone: connected, then paired; page moved on 2.0 s after the switch |
| 2026-12-26 03:07:08 | CLEANUP-R2 | Completed | Pass | nodes, emulator stopped; scratch and SDK dist deleted; only the user's VPN listens |
| 2026-12-26 06:15:00 | API-50 | Completed | Fail | release Test step reproduced on dbd64c6a (row written after the run) |
| 2026-12-26 06:15:00 | API-51 | Completed | Pass | fix d2067fe: Linux 261/261, guard fails the old order (row written after the run) |
| 2026-12-26 06:15:00 | API-52 | Completed | Pass | pack 1.1.1: differs from 1.1.0 in the version line only (row written after the run) |
| 2026-12-26 06:15:00 | API-53 | Completed | Fail | also on main 8c817ef: test 177 1 of 15 full runs, 0 of 30 alone; FU-007, FU-008 (row written after the run) |
| 2026-12-26 06:14:00 | CLEANUP-R3 | Completed | Pass | VM and scratch folder deleted |
