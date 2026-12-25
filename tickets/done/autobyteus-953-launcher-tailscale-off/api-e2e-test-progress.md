# API/E2E Test Progress

- Execution coverage report: `api-e2e-execution-coverage-report.md`
- Planned cases: the coverage investigation's Planned Cases (same case IDs)

| Time | Case ID | Event | Result | Note |
| --- | --- | --- | --- | --- |
| 08:34 | API-04 | Started | | published-address test file |
| 08:35 | API-04 | Completed | Pass | evidence/API-04-published-address-tests.log |
| 08:35 | API-04 | Started | | rerun with the edits applied; the earlier Completed row ran the unedited file and does not count |
| 08:36 | API-04 | Completed | Pass | evidence/API-04-published-address-tests.log |
| 2026-12-25 07:39:45 | API-08 | Completed | Pass | ran before this row was written; 21 PASS in evidence/API-08-linux-real-tailscale-journey.log |
| 2026-12-25 07:39:45 | API-09 | Completed | Pass | evidence/API-09-linux-docker-refusal.log; launcher half inside the API-08 log |
| 2026-12-25 07:39:45 | API-07 | Started |  | mac_journey.py |
| 2026-12-25 07:39:45 | API-05 | Started |  | mac_journey.py |
| 2026-12-25 07:39:45 | API-10 | Started |  | mac_journey.py |
| 2026-12-25 07:40:01 | API-07 | Completed | Pass | evidence/API-07-*.log |
| 2026-12-25 07:40:01 | API-05 | Completed | Pass | evidence/API-05-*.log |
| 2026-12-25 07:40:01 | API-10 | Completed | Pass | evidence/API-10-*.log |
| 2026-12-25 07:48:38 | API-12 | Completed | Pass | evidence/API-12-fresh-start-build.log |
| 2026-12-25 07:50:10 | API-14 | Started |  | mac_pwsh.ps1 |
| 2026-12-25 07:50:10 | API-15 | Started |  | mac_pwsh.ps1 |
| 2026-12-25 08:06:29 | API-13 | Completed | Pass | server typecheck and 5 others layers pass; conversation-order (8 of 85) and native-input-history (load) red on ticket commit and on base 6a569d8bd7 alike, FU-004/FU-005; no Started row was written for this case |
| 2026-12-25 08:06:53 | API-14 | Started |  | rerun: mac_pwsh.ps1 with TERM/SHLVL kept and an alarm |
| 2026-12-25 08:06:53 | API-15 | Started |  | rerun: same probe |
| 2026-12-25 08:07:01 | API-14 | Completed | Pass | status and upgrade --all each print one notice with the PowerShell install command; evidence/API-14-15-powershell-on-this-mac.log |
| 2026-12-25 08:07:01 | API-15 | Completed | Pass | real CLI names the address while off; Test-ComputerHasAddress false for it, true for an own address; first run hung under env -i (Tailscale app binary), no product change |
| 2026-12-25 08:07:40 | API-06 | Started |  | api06.py |
| 2026-12-25 08:08:14 | API-06 | Completed | Pass | no docker run/rm/stop by the three commands on the base-made node; same as base; a first run failed two too-strict checks of mine (volume inspect, UPDATED_AT) |
| 2026-12-25 08:13:19 | API-11 | Completed | Pass | licensing, hygiene, catalog, module cycles, secret gate on d8eed3b224; no Started row |
| 2026-12-25 08:14:08 | API-16 | Started |  | macOS VM ab953-mac, real tailscaled |
| 2026-12-25 08:17:15 | API-16 | Completed | Pass | macOS VM, real tailscaled: address found on utun when on, gone when off; base fails, new works; VM deleted |
