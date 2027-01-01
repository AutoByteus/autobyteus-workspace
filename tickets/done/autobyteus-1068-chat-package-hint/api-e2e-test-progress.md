# API/E2E Test Progress

See api-e2e-coverage-investigation.md and api-e2e-execution-coverage-report.md.

|Time UTC|ID|Event|Result|Note|
|---|---|---|---|---|
|2027-01-01 06:58:14|API-01|Started||Verify reuse|
|2027-01-01 06:58:14|API-01|Completed|Pass|Unchanged evidence verified|
|2027-01-01 06:58:14|API-02|Started||others: narrow script and core checks|
|2027-01-01 06:59:26|API-02|Checkpoint||116 script + 4 core passed; focused server checks (no integration suite, path-only test)|
|2027-01-01 06:59:55|API-02|Checkpoint||Server helpers and path integration passed; single-worker architecture checks|
|2027-01-01 07:00:46|API-02|Checkpoint||Architecture passed; narrow harnesses|
|2027-01-01 07:04:11|API-02|Completed|Pass|Both harnesses green|
|2027-01-01 07:04:11|API-11|Started||Catalog, licensing and hygiene; later ticket graph and secrets|
|2027-01-01 07:04:25|API-11|Checkpoint||3829 files catalog OK; hygiene and licensing passed|
|2027-01-01 07:05:04|API-11|Checkpoint||ae8988e227 graph clear; final gates after probes|
|2027-01-01 07:05:43|API-04a|Started||Single navigation oracle for baseline|
|2027-01-01 07:05:58|API-04a|Completed|Pass|3 passed|
|2027-01-01 07:06:55|API-11|Checkpoint||Final source graph, additional fragment measurement. Evidence request for browser window sent 07:06 UTC.|
|2027-01-01 07:07:18|API-03|Started||Chrome pnpm -C autobyteus-web test:e2e:fresh-run-auto-approval --output-dir /private/tmp/ab1068api.yjoMe9/API-03|
|2027-01-01 07:08:01|API-03|Completed|Pass|B01–08, no unanswered operations|
|2027-01-01 07:08:01|API-04|Started||Chrome pnpm -C autobyteus-web test:e2e:projects-navigation --output-dir /private/tmp/ab1068api.yjoMe9/API-04|
|2027-01-01 07:08:37|API-04|Checkpoint||Inspect 04 output|
|2027-01-01 07:09:05|API-04|Checkpoint||5 cases passed but strict close failed on missing fixture responses. Corrected and rerun in fresh folder.|
|2027-01-01 07:09:05|API-04|Started||Chrome pnpm -C autobyteus-web test:e2e:projects-navigation --output-dir /private/tmp/ab1068api.yjoMe9/API-04b|
|2027-01-01 07:09:36|API-04|Completed|Pass|B-001–005, no unanswered operations|
|2027-01-01 07:09:37|API-05|Started||Chrome pnpm -C autobyteus-web test:e2e:agent-builder --output-dir=/private/tmp/ab1068api.yjoMe9/API-05 --browser-executable="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"|
|2027-01-01 07:10:31|API-05|Completed|Pass|ABP-001: both links and unchanged count; all 8 scenarios|
|2027-01-01 07:10:31|API-06|Started||Chrome pnpm -C autobyteus-web test:e2e:chat-composer-polish --cases T06 --output-dir /private/tmp/ab1068api.yjoMe9/API-06|
|2027-01-01 07:11:17|API-06|Completed|Pass|T06 centered, Workspace inside viewport|
|2027-01-01 07:11:17|API-07|Started||Chrome pnpm -C autobyteus-web test:e2e:chat-composer-menus-open-upward --cases U01,U02,U03,U04,U05 --output-dir /private/tmp/ab1068api.yjoMe9/API-07|
|2027-01-01 07:12:33|API-07|Checkpoint||U01 positions, U02 @ and / passed; U03 in progress|
|2027-01-01 07:13:20|API-07|Completed|Pass|U01–05 incl bottom sheets and scroll|
|2027-01-01 07:13:25|API-08|Started||Chrome RUN_CHAT_PACKAGE_GITHUB=1 pnpm -C autobyteus-web test:e2e:chat-composer-menus-open-upward --cases U07 --output-dir /private/tmp/ab1068api.yjoMe9/API-08|
|2027-01-01 07:14:12|API-08|Completed|Pass|U07 GitHub imported, same draft, two client transitions, identical bounds|
|2027-01-01 07:14:12|API-09|Started||Chrome node /private/tmp/ab1068api.yjoMe9/probe.mjs --output-dir=/private/tmp/ab1068api.yjoMe9/API-09|
|2027-01-01 07:14:56|API-09|Checkpoint||Inspect 09 output|
|2027-01-01 07:15:03|API-09|Checkpoint||Inspect assumption: Shift+Tab after window resize and GitHub hover did not focus title. Check real focused element and intervening controls.|
|2027-01-01 07:15:03|API-10|Started||Chrome node /private/tmp/ab1068api.yjoMe9/probe.mjs --output-dir=/private/tmp/ab1068api.yjoMe9/API-10|
|2027-01-01 07:15:52|API-10|Completed|Pass|Agent package directory not found; BUILT_IN only, hint true|
|2027-01-01 07:15:52|API-09|Started||Chrome node /private/tmp/ab1068api.yjoMe9/probe.mjs --output-dir=/private/tmp/ab1068api.yjoMe9/API-09b|
|2027-01-01 07:16:39|API-09|Checkpoint||Inspect 09 output|
|2027-01-01 07:16:42|API-08L|Started||Chrome pnpm -C autobyteus-web test:e2e:chat-composer-menus-open-upward --cases U07 --output-dir /private/tmp/ab1068api.yjoMe9/API-08L|
|2027-01-01 07:16:55|API-09|Checkpoint||Upload stop confirmed. Low window: measure text and button by x and y, not a whole horizontal band.|
|2027-01-01 07:17:24|API-08L|Completed|Pass|U07 LOCAL_PATH branch, draft, same document and bounds|
|2027-01-01 07:17:24|API-09|Started||Chrome node /private/tmp/ab1068api.yjoMe9/probe.mjs --output-dir=/private/tmp/ab1068api.yjoMe9/API-09c|
|2027-01-01 07:18:25|API-09|Completed|Pass|EN/ZH; focus and links; collision false; 53px scroll; Starting; 1 failed, 0 hints, typed|
|2027-01-01 07:21:16|API-11|Completed|Pass|Ticket cycles: 0 new pairs, no warnings. Catalog 3829 / 83 groups. Licensing, hygiene, secret scan through bcbff394e4 passed.|
