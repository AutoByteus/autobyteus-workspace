# Test progress — API-REV-001, 2026-12-29 CET

|Time|Case|Event|Result|Note|
|---|---|---|---|---|
|20:03:30|API-01|Started|-|Headers and diff|
|20:03:55|API-01|Completed|Pass|Reused after fixture rerun. IMP-web worktree abort 1018 superseded by IMP-clean; not counting initial bad fixtures.|
|20:03:55|API-02|Started|-|Repo layers and test build prerequisites|
|20:05:22|API-02|Checkpoint|-|App update interrupted web Vitest. No job alive. Resume at web, scripts + core finished.|
|20:06:39|API-02|Checkpoint|-|118? scripts 116 and core 4; web 18, prepare and 5 transport tests passed; server others running.|
|20:08:38|API-02|Checkpoint|-|38 server files, 186 tests and native 2 pass. Conversation-order active. Durable changes 2e7cb2be98.|
|20:10:51|API-02|Checkpoint|-|Mobile bundle built; checking committed tests and native helper.|
|20:11:32|API-02|Completed|Pass|Web interrupted by app update; rerun complete. No inference or playback claimed.|
|20:11:32|API-03|Started|-|New SDK clone, branch verification|
|20:13:51|API-03|Checkpoint|-|New clone, registry suites and frozen install completed; package build/test in progress.|
|20:15:26|API-03|Completed|Pass|Shallow clone: no tag/minimum-version release claim.|
|20:15:26|API-04|Started|-|Fresh ARM64 clone at SDK verification commit|
|20:18:16|API-04|Checkpoint|-|Clean clone 2e7cb2be98: hygiene, licensing and install passed. ARM64 build in web types.|
|20:20:23|API-04|Checkpoint|-|Web typecheck passed: 0 production / 84 baseline. Bundling renderer.|
|20:23:50|API-04|Completed|Pass|Unsigned build only|
|20:23:50|API-10|Started|-|Check pre-merge gate ownership and scope|
|20:23:50|API-10|Completed|Not Tested|Delivery: after Secret Gate, push only branch; verify on final commit must pass before merge, capture run ID and SHA. No tag or release.|
|20:23:50|API-05|Started|-|MB English suite + picker and recording|
|20:25:01|API-05|Completed|Pass|Screens inspected: no clipped controls, same draft. Voice service scripted.|
|20:25:01|API-06|Started|-|RFB connections, disposal and existing English viewer|
|20:25:23|API-06|Completed|Pass|Real WebSocket and noVNC, fixture computer and language source.|
|20:25:23|API-07|Started|-|Built node NL-03 and NL-10 plus English regressions|
|20:26:37|API-07|Checkpoint|-|Owned node up, NL-01,04–09 passed; entering app.|
|20:27:16|API-07|Completed|Pass|Only history served by test; public language from host|
|20:27:16|API-08|Started|-|Production /mobile, paired chat + voice|
|20:28:27|API-08|Completed|Pass|Real pairing; emulated viewport and native audio.|
|20:28:27|API-09|Started|-|Isolated Electron with embedded node|
|20:29:05|API-09|Checkpoint|-|Setup guard stopped before switching. The desktop font fits English in one line; expand fixture detail for both surfaces. Owned instance gone.|
|20:29:50|API-09|Checkpoint|-|Repeat still single line. 1200 px app minus 323 px sidebar → 877 px full sheet (<900), not the 400 px docked panel.|
|20:30:18|API-09|Completed|Pass|Two preconditions caught insufficient wrap before switch; see investigation. Final wide sheet 877px.|
|20:30:18|API-07|Started|-|Final fixture repeat after API-09 changed English step detail|
|20:32:18|API-07|Checkpoint|-|Caught assertion on second switch: Sensor 8 unchanged with -0.5 px per switch but cumulative 1 px vs original. Confirm browser rounding.|
|20:32:18|API-11|Started|-|Measure fractional scroll behavior|
|20:32:39|API-11|Completed|Pass|Reproduces both offsets without SDK. Compare each switch to previous reading.|
|20:32:40|API-07|Checkpoint|-|Test-only baseline fix after API-11 reproduced behavior: compare each switch, 0.5 px max and bidirectional reflow.|
|20:34:27|API-07|Completed|Pass|Final fixture repeat; after API-11 measured rounding; final screenshots on baseline fix.|
|20:34:27|API-08|Started|-|Repeat both cases using changed helper after API-09, including pre-input screenshot|
|20:35:26|API-08|Completed|Pass|Final fixture repeat; MSP-39 uses different fixture, result stands.|
|20:35:26|API-02|Started|-|Recheck gates at final test commit|
|20:35:38|API-02|Completed|Pass|Only fixture detail and phone screenshot changed after first gate run; no source or typecheck change.|
|20:35:38|API-09|Started|-|Repeat with per-switch nearest pixel check|
|20:36:10|API-09|Completed|Pass|Final fixture repeat with stricter bound. Screenshots final attempt.|
