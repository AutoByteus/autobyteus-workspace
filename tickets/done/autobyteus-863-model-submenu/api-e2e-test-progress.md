# API/E2E Test Progress

See api-e2e-execution-coverage-report.md and api-e2e-coverage-investigation.md.

|Time CET|Case|Event|Result|Note|
|---|---|---|---|---|
|06:39:41|API-01|Started||Check evidence against diff|
|06:39:51|API-01|Completed|Pass|Reused, red reproduced|
|06:41:35|API-02|Started||syntax, repository gates|
|06:42:03|API-02|Checkpoint||syntax + catalog + hygiene + licensing passed; SR-002 delivery only; cycles next|
|06:42:19|API-02|Checkpoint||autobyteus-web typecheck one package at low priority|
|06:43:52|API-02|Checkpoint||autobyteus-server-ts typecheck one package at low priority|
|06:45:02|API-02|Completed|Pass|both production typechecks clean; baseline test counts unchanged|
|06:45:02|API-03|Started||prepare worktree backend for targeted probe|
|06:45:08|API-03|Checkpoint||autobyteus-server-ts build one package at low priority|
|06:45:34|API-03|Checkpoint||settings-model-drill-in, /tmp/api863.b6REty/menu|
|06:46:38|API-03|Checkpoint||1440 full-label check failed. Investigate Codex label vs model name and geometry.|
|06:47:09|API-03|Checkpoint||settings-model-drill-in, /tmp/api863.b6REty/menu2|
|06:48:14|API-03|Completed|Pass|14 names each; selection, dismissal and focus both widths|
|06:48:35|API-04|Started||runtime-switch, /tmp/api863.b6REty/standalone|
|06:49:31|API-04|Checkpoint||RSW-01 pass, reverse RSW-02 pending|
|06:50:08|API-04|Completed|Pass|RSW-01 and RSW-02 passed|
|06:50:11|API-05|Started||application-setup-without-default-runtime, /tmp/api863.b6REty/app|
|06:51:40|API-05|Checkpoint||S02/S03 selection steps reached, checking S05 and cleanup|
|06:52:02|API-05|Completed|Pass|Five application cases, no browser errors|
|06:52:07|API-03|Started||settings-model-drill-in, /tmp/api863.b6REty/menu3|
|06:53:23|API-03|Completed|Pass|Wait for inventory, confirm rendered chip and title, same result|
|06:53:51|API-06|Started||final gate checks after measurement refinement|
|06:54:14|API-06|Completed|Pass|syntax, global gates and ticket cycles green|
|08:31:41|API-07|Started||DR-002 fresh tag clone and eligibility replay|
|08:32:39|API-07|Checkpoint||Clone detached at release SHA; checkout underway|
|08:33:19|API-07|Completed|Fail|Candidate resolved to 1.5.18 build 406, equal to approved floor|
|08:33:23|API-08|Started||Recovery candidates and contract checks|
|08:33:49|API-08|Completed|Pass|Same-core negative control rejected; 1.5.19-beta.1 clears observed floor only; iOS contract and 23 checks pass|
|08:33:49|API-09|Started||Correlate archived push run and signed upload rejection with resolver output|
|08:33:49|API-09|Completed|Fail|Actual TestFlight upload rejected, matches tag, SHA, build and floor|
