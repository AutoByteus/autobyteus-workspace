# API/E2E Test Progress
See api-e2e-coverage-investigation.md and api-e2e-execution-coverage-report.md.
|UTC|Case|Event|Result|Note|
|---|---|---|---|---|
|05:16:13|API-01|Started||Review IR evidence|
|05:16:13|API-01|Completed|Pass|IR evidence valid as scoped|
|05:16:45|API-02|Started||Update app answer and linked browser expectations|
|05:16:56|API-02|Checkpoint||30fefe22f8; load >20, narrow checks first|
|05:16:56|API-03|Started||Small checks first|
|05:17:30|API-03|Checkpoint|Pass|Catalog, licensing, hygiene, 116 node checks. Narrow core checks next.|
|05:17:48|API-03|Checkpoint||core complete; native-input-history missing SDK dist before server prepare, rerun after build|
|05:18:15|API-03|Checkpoint|Pass|18 web; other server scoped checks single worker|
|05:19:08|API-02|Checkpoint|Not Tested|Sustained above TESTING.md load gate; evidence decision needed for current builds and probes.|
|05:19:29|API-03|Checkpoint|Pass|19 helper tests files & native-input-history now green; single worker architecture suite|
|05:20:06|API-02|Checkpoint||DEC-007 run remaining cases serially under load|
|05:20:18|API-03|Checkpoint|Pass|86 checks architecture and source-only integration|
|05:20:18|API-02|Checkpoint||prepare includes full build; SW-01 standalone|
|05:20:52|API-02|Checkpoint|Pass|Built current server and SDK|
|05:21:13|API-02|Completed|Pass|SW-01|
|05:21:13|API-03|Checkpoint||Server test input changed; typecheck; conversation harness; build mobile|
|05:22:13|API-03|Checkpoint|Pass|Server typecheck|
|05:24:49|API-03|Checkpoint|Pass|Conversation order|
|05:25:24|API-03|Checkpoint|Pass|Mobile bundle|
|05:25:55|API-03|Checkpoint|Pass|Native node fixture ready and stopped; cycles after clean git|
|05:26:07|API-03|Completed|Pass|59 catalog files; cycles at final clean commit|
|05:26:08|API-04|Started||fresh-run-auto-approval|
|05:26:52|API-04|Completed|Pass|B04|
|05:26:52|API-05|Started||settings-model-drill-in|
|05:27:49|API-05|Completed|Pass|MENU-863|
|05:27:49|API-06|Started||chat-draft-rows-live|
|05:29:10|API-06|Checkpoint||Invocation omitted prerequisite D01 clickChat/pencil; D00 leaves active run not New chat. Include D00,D01.|
|05:29:10|API-06|Started||chat-draft-rows-live|
|05:30:00|API-06|Completed|Pass|D00, D02|
|05:30:00|API-07|Started||run-settings-live|
|05:30:35|API-07|Checkpoint||Fixture serviceTiers id must be priority to advertise Fast; corrected scripted CLI before UI|
|05:30:35|API-07|Started||run-settings-live|
|05:31:05|API-10|Started||Built normalizer to tool view|
|05:31:05|API-10|Completed|Pass|name or ID; medium default|
|05:32:52|API-07|Completed|Pass|R01, R05, R02|
|05:32:52|API-08|Started||mobile-shell|
|05:33:57|API-08|Checkpoint|Pass|MSP-896-1; additional Codex via isolated app pending|
|05:33:57|API-09|Started||macOS standalone isolated-app start --build; avoid nested Nuxt inputs|
|05:34:53|API-09|Checkpoint||Stand-alone install OK; building packaged desktop|
|05:37:23|API-09|Checkpoint|Pass|Web typecheck PASS, preparing packaged server|
|05:42:21|API-09|Checkpoint||Electron 42.11.16 arm64, packaging|
|05:43:05|API-09|Checkpoint|Pass|Isolated app ready, CDP journey|
|05:43:45|API-09|Checkpoint||Initial helper sent Escape after effort selection, closing the drawer; select only, no extra keystroke.|
|05:44:40|API-09|Checkpoint||en New chat PASS; reload lands on workspace with no selection. Resume by opening saved Team in history.|
|05:45:20|API-09|Completed|Pass|Both locales, Team settings, saved blue preview and Org; remain up for 08|
|05:45:20|API-08|Checkpoint||Pair isolated desktop node, same saved Team en-US and zh-CN 390|
|05:45:34|API-08|Completed|Pass|MSP-896-1; same Codex Medium/High and exact Claude ID on both paired phones|
|05:47:46|API-11|Started||Clean-commit gates, including committed evidence|
|05:50:10|API-11|Checkpoint|Pass|d8557e2087 all final gates green. Add explicit Off vs unavailable row cross-check to evidence.|
|05:50:10|API-12|Started||Distinguish off from unavailable on closed member.|
|05:51:16|API-12|Completed|Pass|Explicit Off hides stored High; On shows it. Rebuilt SDK contracts for clean Nuxt initialization. Temporary spec removed.|
|05:51:16|API-11|Completed|Pass|Clean d8557e2087, cycles --ticket no finding; catalog, licensing, artifact hygiene, secrets and diff green.|
