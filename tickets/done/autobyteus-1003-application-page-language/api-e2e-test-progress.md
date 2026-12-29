# API/E2E Test Progress

See api-e2e-execution-coverage-report.md; case IDs per api-e2e-coverage-investigation.md.

|Time|Case|Event|Result|Note|
|---|---|---|---|---|
|18:02:19|R1|Started|-|reuse|
|18:02:19|R1|Completed|Pass|Only ticket records changed since check|
|18:02:19|R2|Started|-|reuse|
|18:02:19|R2|Completed|Pass|Only ticket records changed since check|
|18:02:19|R3|Started|-|reuse|
|18:02:19|R3|Completed|Pass|Only ticket records changed since check|
|18:02:19|R4|Started|-|reuse|
|18:02:19|R4|Completed|Pass|Only ticket records changed since check|
|18:02:19|R5|Started|-|reuse|
|18:02:19|R5|Completed|Pass|Only ticket records changed since check|
|18:02:19|R6|Started|-|reuse|
|18:02:19|R6|Completed|Pass|Only ticket records changed since check|
|18:02:19|R7|Started|-|reuse|
|18:02:19|R7|Completed|Pass|Only ticket records changed since check|
|18:02:19|R8|Started|-|reuse|
|18:02:19|R8|Completed|Pass|Only ticket records changed since check|
|18:02:19|R9|Started|-|reuse|
|18:02:19|R9|Completed|Pass|Only ticket records changed since check|
|18:02:19|R10|Started|-|reuse|
|18:02:19|R10|Completed|Pass|Only ticket records changed since check|
|18:02:19|R11|Started|-|reuse|
|18:02:19|R11|Completed|Pass|Only ticket records changed since check|
|18:02:19|R12|Started|-|reuse|
|18:02:19|R12|Completed|Pass|Only ticket records changed since check|
|18:02:19|R13|Started|-|reuse|
|18:02:19|R13|Completed|Pass|Only ticket records changed since check|
|18:02:19|R14|Started|-|reuse|
|18:02:19|R14|Completed|Pass|Only ticket records changed since check|
|18:02:19|API-01|Started|-|SDK branch verify access|
|18:02:19|API-01|Completed|Not Tested|No agent GitHub integration; no push or alternate credentials. Delivery needs branch verify before merge.|
|18:02:57|API-02|Started|-|always-run scripts and core|
|18:03:50|API-02|Checkpoint|-|scripts 116 and core 4 pass; load above 20, doing narrow web group|
|18:05:18|API-02|Checkpoint|-|web others 6 files 18; preparing builds|
|18:06:00|API-02|Checkpoint|-|integration prerequisites present; narrow static checks|
|18:06:28|API-02|Checkpoint|-|gates passed, selected one-worker server files|
|18:09:31|API-02|Checkpoint|-|149 passed in 34 server files. PAUSED per Solution Designer pending user decision; no tests running. Resume only on instruction with native-input-history and conversation-order. Raw logs and prepared command files in /private/tmp/e2e1003.6zfvpq; no SDK fresh, desktop or browser run started.|
|18:12:05|API-02|Checkpoint|-|SR-003 resumed: two small, single-worker harnesses|
|18:14:26|API-03|Started|-|fresh SDK checkout + registry stand-in tests; no workspace build until API-02 harness finishes|
|18:16:01|API-02|Completed|Pass|R7 covers four more files. Native video readiness in API-05. No cycle warnings.|
|18:16:50|API-03|Checkpoint|-|137d710df3 fresh SDK, both publish-step tests OK; single-child frozen install|
|18:18:28|API-03|Checkpoint|-|SDK units 34,120,14; preparing pinned 0.9.1 dependency under own scratch for browser proof|
|18:19:43|API-03|Checkpoint|-|devkit 129; release tests 13; versions consistent. Packed checks remain.|
|18:20:15|API-03|Checkpoint|-|Scratch outside repo picked corepack pnpm 12 missing bin/pnpm.cjs. Use actual workflow pnpm 10.28.2 first on PATH and retry packed only.|
|18:21:32|API-03|Completed|Pass|Corepack outside the repo initially selected 12 for the installed pnpm. Corrected PATH to actual workflow pnpm 10.28.2; only packed step retried.|
|18:21:41|API-04|Started|-|fresh clone hygiene and frozen install only; defer heavy packaging until allowed|
|18:22:02|API-04|Checkpoint|-|Second --no-local clone from the exact SDK checkout HEAD; only tracked files transferred.|
|18:23:21|API-04|Checkpoint|-|Hygiene, licensing and install done. No developer builds in clone.|
|18:23:43|API-06|Started|-|P4/P5 navigator only|
|18:23:54|API-06|Completed|Pass|Silent host and same-origin bootstrap on loopback; no CLI tested.|
|18:24:30|API-10|Started|-|phone IDs one file|
|18:24:53|API-10|Completed|Pass|Added after examining phone case registry; not phone behavior proof.|
|18:28:26|API-04|Checkpoint|Not Tested|Packaging and full-stack runs not started: TESTING.md machine-load guard. Requesting evidence decision.|
|18:29:19|API-04|Checkpoint|-|SR-005 DEC-009 running remaining Mac job steps in prepared clone now|
|18:31:47|API-04|Checkpoint|-|Fresh web gate PASS 0 production / 84 baseline; building Electron renderer.|
|18:33:57|API-04|Checkpoint|-|mac-arm64 unpacked; DMG and ZIP underway|
|18:35:54|API-04|Completed|Pass|Unsigned, no publishing. Digests/other runner platforms out of scope. Load per DEC-009.|
|18:35:54|API-05|Started|-|production mobile build|
|18:36:23|API-05|Checkpoint|-|built, starting native-video helper|
|18:36:57|API-05|Completed|Pass|Readiness only for helper, not native playback.|
|18:36:57|API-07|Started|-|NL-10/03 and surrounding suite|
|18:38:52|API-07|Completed|Pass|15/15, no unexpected errors. Observation while hidden and after return.|
|18:38:52|API-08|Started|-|paired shell|
|18:39:54|API-08|Completed|Pass|MSP-1001-1 remains passing with common setup. Local preference zh-CN, browser en-US.|
|18:39:54|API-09|Started|-|isolated Electron earlier SDK|
|18:40:19|API-09|Checkpoint|-|Earlier 0.9.1 page still editable. Starting current SDK page in separate instance.|
|18:40:50|API-09|Completed|Pass|Each remained editable. No browser errors. Isolated-app stop used forced shutdown and released both ports and root in each case.|
