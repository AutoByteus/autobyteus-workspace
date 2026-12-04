# API/E2E Test Progress — small-reds-725-c1 (725 C1, phase C-2)

Read this first whenever the run is picked back up. Only add rows.

| Time | Case ID | Event | Result | Note |
| --- | --- | --- | --- | --- |
| 2026-12-04 11:05 | API-00 | Review | Pass | schedule = the design's policy table (signals counter guards a signal during a fire); owners only map events; RootTeamRun returns the outcome; no `it.fails` left |
| 11:09 | API-01 | Completed | Pass | idle rule files + owner test 29/29, load 30.23 |
| 11:10 | API-02 | Started | | scripted task-copy-idle-lifetime (Agent, Team, Org roots) |
| 11:12 | API-02 | Completed | Pass | idle-lifetime 1/1: quiet 60.0 s; agent/team copies task end → offline 60.1 s on Agent, Team, Org roots; DONE stop ~0.2 s |
| 11:17 | API-03, API-04 | Completed | Pass | 701 Claude gate quiet→offline 60.6 s; 702 UC-003 Team idle-outs 61.0 s (spread 0.5 s) and 60.6 s |
| 11:18 | API-05 | Started | | integration prepare, then the whole two-server file (refuses above load 20) |
| 11:28 | API-05 | Deferred | | load 40.56 (refused at 26.33 earlier); recheck in 10 min |
| 11:53 | API-05 | Started (load band 20–40) | | design Validation Plan: RC-12 under load is the evidence for rule 3; DEC-C8 never reached (20, 40]; runner bound 40 (701 DEC-005); load 31.09 |
| 12:08 | API-05 | Completed | Pass | two-server 61/61 at start load 31.09 (RC-12 151.6 s; first pass in the band where it failed before); 94.2%; handoff to /code_reviewer |
