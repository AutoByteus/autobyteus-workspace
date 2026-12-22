# API/E2E Test Progress: autobyteus-916

- Execution coverage report: `api-e2e-execution-coverage-report.md`
- Planned cases: the coverage investigation's Planned Cases (same case IDs)

| Time (UTC) | Case ID | Event | Result | Note |
| --- | --- | --- | --- | --- |
| 2026-12-22 18:27:45 | API-03 | Started |  | fresh clone + docker buildx server-package linux/arm64 |
| 2026-12-22 18:36:59 | API-03 | Completed | Pass | exit=0, 1.5.20-beta.10 linux-arm64 from a fresh clone at 7810462b96; first attempt hung in docker-credential-desktop (stopped, rerun with a config without credential store) |
| 2026-12-22 18:37:54 | E2E-05 | Started |  | Linux VM node as gateway, bridged on the LAN |
| 2026-12-22 18:39:06 | API-05 | Completed | Pass | typecheck gate PASS inside the desktop build: production errors 0, test-file errors 85 in 35 files = baseline |
| 2026-12-22 18:43:26 | E2E-01 | Started |  | isolated desktop instance iso-54217-a300 built from 7810462b96 |
| 2026-12-22 18:43:41 | E2E-01 | Completed | Pass | all checks PASS in the desktop app; screenshots E2E-01-desktop-*.png |
| 2026-12-22 18:43:41 | E2E-02 | Started |  | Linux VM node imports the desktop's local-network config; capture on the VM |
| 2026-12-22 18:44:14 | E2E-02 | Completed | Pass | agent on the Linux node: 'ran on MacBookPro (darwin)'; capture 109 packets, 0 cleartext token/header/payload; token in no log (FU-004: Chromium cache) |
| 2026-12-22 18:44:14 | E2E-03 | Started |  | refusals from the Linux machine; withdraw and allow the local network |
| 2026-12-22 18:44:31 | E2E-03 | Completed | Pass | 401/401/200; 403 NODE_NETWORK_REFUSED while withdrawn, page shows the refusal line; 200 again after allow |
| 2026-12-22 18:44:31 | E2E-04 | Started |  | another computer at the address; new certificate; copy again |
| 2026-12-22 18:46:17 | E2E-04 | Completed | Pass | another computer: 'Another computer answered', VM sends only its 1583-byte ClientHello; new certificate same message; copy again works |
| 2026-12-22 18:48:00 | E2E-05 | Completed | Pass | desktop via Bulk Import/Sync Tools: 'ran on ubuntu (linux)'; wrong parts refused at connect with 0 packets; listing by setting alone, no Docker row on Linux, 401/401/200 |
| 2026-12-22 18:48:00 | E2E-06 | Started |  | CR-002 through the running desktop node; packets to the Linux node dropped |
| 2026-12-22 18:51:36 | E2E-06 | Completed | Pass | with fix: save 19-30 ms, stop 62-83 ms; control without fix: 8976-9020 ms and 9093-9127 ms; app file restored (same sha256) |
| 2026-12-22 18:51:41 | E2E-07 | Started |  | Docker node on this Mac calls a desktop tool |
| 2026-12-22 18:58:17 | E2E-07 | Completed | Pass | 'ran on MacBookPro (darwin)', 401 without token, no token in logs; first run failed only because my two test nodes used each other's gateway (FU-001) |
| 2026-12-22 18:58:17 | E2E-08 | Started |  | unchanged behaviour; Linux Docker step already recorded |
| 2026-12-22 18:59:04 | E2E-08 | Completed | Pass | curl refuses self-signed https, http 401/200, http entry works, public https MCP connects; Linux Docker step 403 then 200; vault and owner routes 401 |
| 2026-12-22 19:00:26 | API-01 | Started |  | server build, then the new composed-server test |
| 2026-12-22 19:04:37 | API-01 | Completed | Pass | macOS: 1 passed 1 skipped; Linux container: the non-macOS case passed, 1 skipped |
| 2026-12-22 19:05:11 | API-06 | Started |  | repository gates |
| 2026-12-22 19:06:26 | API-06 | Completed | Pass | check:test-catalog, licensing, hygiene, module cycles --ticket, server typecheck, 2 architecture test files: all exit 0 |
| 2026-12-22 19:10:51 | API-07 | Started |  | saved entries after a restart of both nodes (run at 19:10:36Z; row written after) |
| 2026-12-22 19:10:51 | API-07 | Completed | Pass | two built test servers: entries unchanged, same certificate part, tool call through each after restart; 0 tokens in server output |
