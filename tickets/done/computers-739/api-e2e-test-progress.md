# API/E2E Test Progress

- Execution coverage report: `api-e2e-execution-coverage-report.md`
- Planned cases: the coverage investigation's Planned Cases

| Time | Case ID | Event | Result | Note |
| --- | --- | --- | --- | --- |
| 2026-12-07 21:45 | API-R03 | Started |  | test:integration:prepare + test:integration (background), /tmp/cmp739api/API-R03.log |
| 2026-12-07 22:20 | API-R03 | Completed | Pass | `Test Files  99 passed \| 21 skipped (120)`, `Tests  572 passed \| 72 skipped (644)` |
| 2026-12-07 22:21 | API-R04 | Started |  | whole server E2E under env -i (background), /tmp/cmp739api/API-R04.log |
| 2026-12-07 21:57 | API-R04 | Checkpoint | Not Tested | interrupted by the app restart (v1.5.15) after ~10 min; restarted from the beginning |
| 2026-12-07 22:45 | API-R04 | Completed | Pass | `Test Files  147 passed \| 194 skipped (341)`, `Tests  674 passed \| 919 skipped (1593)` |
| 2026-12-07 22:46 | API-R05 | Started |  | gated tool-list suites (no model) |
| 2026-12-07 22:50 | API-R05 | Completed | Pass | codex empty list 1/1; search-memory agy 3/3 |
| 2026-12-07 22:55 | API-R07 | Completed | Pass | 3 files, 76 tests |
| 2026-12-07 22:56 | API-R06 | Started |  | build:mobile-web, then the whole phone probe (background); /tmp/cmp739api/API-R06.log |
| 2026-12-07 23:30 | API-R06 | Completed | Pass | `mobile-shell probe: Pass`, 131 cases Pass |
| 2026-12-07 23:32 | API-L01..L07 | Started |  | computer-desktop-live.e2e.test.ts run 1 (background); tickets/in-progress/computers-739/evidence/API-L-desktop-live/run1/ |
| 2026-12-07 23:36 | API-L01..L07 | Completed | Not Tested | run 1 invalid (suite setup): the in-process host never made the node identity ready, so every create refused 'identity is waiting for its data migration'. Fixed with configureNodeIdentityCapability(true) as other in-process suites do |
| 2026-12-07 23:37 | API-L01..L07 | Started |  | run 2 (background); evidence/API-L-desktop-live/run2/ |
| 2026-12-07 23:50 | API-L01..L07 | Completed | Fail (suite) | run 2: DSK-01, 04, 05 Pass. DSK-02/07: my RFB click hit the window edge (Chromium x 15..960; click at 960) so keys reached the desktop (API-E01 diag: inside the window typing works); DSK-03: record removal raced the 4502 assertion; DSK-06: in-process host advertised localhost:8000 for pairing. Suite fixed |
| 2026-12-07 23:52 | API-L01..L07 | Started |  | run 3, DSK-01,02,03,06,07 (background) |
| 2026-12-08 00:05 | API-L01..L07 | Completed | Fail (suite) | run 3: DSK-01, 02, 03, 07 Pass; DSK-06 pairing PAIR_ADDRESS_UNREACHABLE: getBaseUrl is read once at start, my late config.set had no effect. Fix: a reserved port in .env forwarded to the server's port |
| 2026-12-08 00:06 | API-L06 | Started |  | DSK-06 alone (background) |
| 2026-12-08 00:15 | API-L06 | Completed | Pass | DSK-06 alone: workedS 249, aliveAtAnswer ready, removedAfterAnswerS 175 |
| 2026-12-08 00:16 | API-L01..L07 | Started |  | run 5, the whole suite, all 7 (background); evidence/API-L-desktop-live/run5/ |
| 2026-12-08 00:45 | API-L01..L07 | Completed | Pass | run 5: `Tests  7 passed (7)`; evidence/API-L-desktop-live/run5/ |
| 2026-12-08 00:47 | API-R01b | Completed | Pass | server typecheck with the new suite: 924 = baseline |
| 2026-12-08 00:48 | API-R08 | Started |  | fresh-start desktop build (background), /tmp/cmp739api/API-R08.log |
| 2026-12-08 01:15 | API-R08 | Completed | Pass | fresh clone, frozen install, build, verify steps exit 0; system-level.json staged and packaged, equal to source |
| 2026-12-08 01:16 | API-L08 | Started |  | packaged app journey (isolated instance of the fresh build) |
| 2026-12-08 01:45 | API-L08 | Completed | Pass | packaged app: staged pin, docker on PATH, plain START_FAILED on the shipped pin (release gate), tile View/Control in the real Studio |
| 2026-12-08 01:50 | (round 1) | Completed | Pass | report and revision record written (95%); DEC-012 accepted risk; FU-739-06 added |
| 2026-12-08 10:00 | (round 2) | Started |  | after merge 3a662cec26 + NAS fix; plan in the investigation's Round 2 Rerun Plan |
| 2026-12-08 10:01 | (setup) | Started |  | node image autobyteus-local/autobyteus-server:739-r2 from 3a662cec26 code on chrome-vnc:739-default (background) |
| 2026-12-08 03:40 | (setup) | Completed | Pass | Docker Hub unreachable (pull hangs; a full image build stalled 2 h and was stopped); node image 739-r2 = autobyteus-server:739 with the merged dist layered (deps unchanged: no lockfile/server package.json change; TESTING.md Docker nodes rule); routedProviderFor in its peer-pairing.js; host dist rebuilt at ffa3b05565 |
| 2026-12-08 03:41 | API-L01..L07 | Started |  | round 2: the whole DSK suite, run 6 (background) |
| 2026-12-08 04:10 | API-L01..L07 | Completed | Pass | run 6 (round 2): `Tests  7 passed (7)`; DSK-06 computerPeers [{computer: true, provider: null}] |
| 2026-12-08 04:11 | API-L10 | Started |  | CMP-05/07/08 of computer-live.e2e.test.ts on a built host (dist at ffa3b05565), image 739-r2 |
| 2026-12-08 04:20 | API-L10 | Completed | Pass | CMP-05, 07, 08: `Tests  3 passed \| 5 skipped (8)` |
| 2026-12-08 04:21 | API-L11 | Started |  | panel probe CP-01..06 (both sides changed the probe file) |
| 2026-12-08 04:30 | API-L11 | Completed | Pass | panel probe `"result": "Pass"`, CP-01..06 |
| 2026-12-08 04:40 | (round 2) | Completed | Pass | report and revision record API-REV-002 updated |
