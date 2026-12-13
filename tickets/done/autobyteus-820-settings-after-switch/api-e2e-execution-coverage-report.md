# API/E2E execution coverage report — autobyteus-820
API-REV-001, Round 1 — Pass (96.4%). No prior API round or base merge. See api-e2e-revision-record.md and api-e2e-test-progress.md. Medium / High; reviewed route CRR-001. Product 9aad078bc4, review head 927ad51172; base 631ac539d6. ENV-1 macOS arm64, Node 22.23.1 / pnpm 10.28.2, worktree root. Commands, load and output excerpts under evidence/. See api-e2e-coverage-investigation.md for scope and setup.
## Selection and environment
- DEC-009/010: complete impact map in api-e2e-coverage-investigation.md. Not a blanket package run. API-ENV resolved via DEC-009. Read uptime before each heavy command, retained below, including runs above 20. Serial. Vitest server upper bound 4 workers (scripted E2E files serial), web ≤2. No external keys. Base 631ac539d6; no post-review product changes.
- ENV-1: ticket worktree root on macOS ARM64. Command in the first two lines of each case log, evidence/ prefix throughout. Temporary output roots are examples: substitute fresh paths. Reused IMP setup, scripts and exclusions per implementation-handoff.md. API-02..03 use built-server E2E and real run files/WS; 04C rebuilds tracked packages. API-06 uses a clean clone because contract source and dist affect the build. API-07..09: built worktree server, desktop renderer via Nuxt dev and mobile-web production (08B), private node data and temporary homes, Chrome via playwright-core. Demo (07D) uses its own generated demo node. The installed desktop, its data, real accounts and provider credentials are untouched.
- API-09: paired 412×915 phone at /mobile and 1440×1000 desktop. Real independent pairing and owner access, LAN hostname mapped to loopback. Native provider HTTP, Codex CLI, AGY responses scripted; actual runtime adapters, tool dispatch, WS, GraphQL, storage, tree, restart and browser interactions. Deterministic failure and quota signals; no proof of provider availability, billing or vendor-specific rate limits. No IPC/preload or shell-specific change.
- Repository checkpoint (before broader UI; evidence API-01/02R/03T/04C): **Required**. No live held UI, paired browser or release build yet. Confidence 75/90/90/90/90/50/90%, mean 82.1%, categories in scorecard order below. Use only affected UI paths, held/stopped state and return journeys; release gates separately. No reason to repeat unit, Nuxt, unrelated phone, server integration or E2E cases.

## Cases
|Case|UC / AC|Boundary|Command|Env|Result|Evidence|Look for|Notes|
|---|---|---|---|---|---|---|---|---|
|API-01|001–009|Reused|IR-001 Checks run|see IMP headers|Pass|IMP-02..07,09,10,11|held and fresh notice; 10718 unit passes; 78 contract; 0 new pairs|See investigation for commit validity. IMP-01 pre-fix red; scoped proofs not full UI.|
|API-02|001/007|Native failure to Codex|log header|ENV-1 927ad51172|Fail|API-02.log|Wrong refusal substring in probe; fixed in 02R| 9:59  up  2:48, 8 users, load averages: 44.76 44.63 36.40|
|API-02R|007|Pin exact validator refusal and retry|log header|ENV-1 927ad51172|Pass|API-02R.log|refused, effort high, stored high; 6df97bce20| 9:59  up  2:48, 8 users, load averages: 48.04 45.43 36.93|
|API-ENV|001–009|Heavy slot|TESTING.md Machine load|ENV-1|Not Tested|uptime 54 at review; 57.74,32.35,48.04,46.94 through 10:00 CET|Resolved by DEC-009|Timing decision, not a skipped criterion.|
|API-07S|006|Phone selector syntax|log header|ENV-1 4d97fea506|Pass|API-07S.log|Both selectors parse; behavior in 07D/08|10:00  up  2:49, 8 users, load averages: 33.57 41.82 36.17|
|API-03T|009|Failed-turn recovery scripted file except 820 already executed|log header|ENV-1 442ea9cd0f|Pass|API-03T.log|26 passed; skipped 820 (02R), live Claude and trace cost|10:02  up  2:51, 8 users, load averages: 34.96 39.67 36.02|
|API-04C|007|Rebuild and compare tracked wire contracts|log header|ENV-1 7c9fd105d8|Pass|API-04C.log|3 contract packages match source|10:08  up  2:57, 8 users, load averages: 25.93 32.40 33.72|
|API-08B|006|Build production phone|log header|ENV-1 7c9fd105d8|Pass|API-08B.log|The /mobile build holds no demo code|10:08  up  2:57, 8 users, load averages: 25.33 32.05 33.58|
|API-09A|001–008|Paired switch agent|log header|ENV-1 7c9fd105d8|Fail|API-09A.log|Probe selector for High wrong; corrected for 09B|10:09  up  2:57, 8 users, load averages: 33.35 33.39 34.01|
|API-09B|001–008|Paired switch all|log header|ENV-1 7c9fd105d8|Fail|API-09B.log, API-09B-agent-desktop.png, API-09B-agent-form.png, API-09B-copy-desktop.png, API-09B-dirty-phone.png, API-09B-dirty-warning.png|Agent, copy, dirty and crew passed. Incorrect own-tree read for team/org; harness locale on blank restart. See 09C.|10:10  up  2:59, 8 users, load averages: 39.95 35.78 34.89|
|API-09C|001–008|Paired switch team,org,crew|log header|ENV-1 7c9fd105d8|Pass|API-09C.log, API-09C-crew-desktop.png, API-09C-crew-form.png, API-09C-crew-phone.png, API-09C-crew-restarted-phone.png, API-09C-crew-restarted.png, API-09C-crew-router.png, API-09C-org-desktop.png, API-09C-team-desktop.png|Team/Org and crew all pass; actual CLI, stored setting, restart, router, no browser errors|10:12  up  3:01, 8 users, load averages: 37.33 36.07 35.17|
|API-08|006,009|Phone sheets, refusal, races, empty|log header|ENV-1 7c9fd105d8|Pass|API-08.log|4 passed, one accepted per race, Cancel alone in empty form|10:13  up  3:02, 8 users, load averages: 42.68 38.05 35.97|
|API-09D|001–008|Paired switch draft|log header|ENV-1 7c9fd105d8|Pass|API-09D.log, API-09D-draft-phone.png, API-09D-draft-warning.png|Named warning, low before Refresh and high after; Save disabled|10:15  up  3:04, 8 users, load averages: 31.95 37.54 36.13|
|API-07T|006,009|Desktop failure and recovery|log header|ENV-1 d548cf1531|Pass|API-07T.log|TF-D-01..07 pass; Gemini test only, idle|10:16  up  3:04, 8 users, load averages: 57.74 43.23 38.26|
|API-07P|009|Post-commit failure response and exact text|log header|ENV-1 d548cf1531|Pass|API-07P.log|Two selected assertions passed (54cf2b8263)|10:17  up  3:06, 8 users, load averages: 60.86 46.22 39.69|
|API-07B|006|Build demo mobile assets|log header|ENV-1 54cf2b8263|Pass|API-07B.log|Demo operations check|10:17  up  3:06, 8 users, load averages: 59.13 46.78 40.04|
|API-07D|006,009|Demo switch and refusal|log header|ENV-1 54cf2b8263|Pass|API-07D.log|Two 440×956 journeys, 0 findings/errors|10:18  up  3:06, 8 users, load averages: 42.36 43.82 39.17|
|API-03R|009|Stopped Save, return and restart|log header|ENV-1 54cf2b8263|Fail|API-03R.log|RS-09, RS-04 and SB-02 passed; SB-01 and SB-03 timed out on stale observer. See 03S.|10:18  up  3:07, 8 users, load averages: 42.82 43.55 39.27|
|API-04S|all|Server type gate with TFC-820|log header|ENV-1 54cf2b8263|Pass|API-04S.log|0 production; test diagnostics 848 in 275 match baseline. Includes bec6bdc0d1 edits.|10:23  up  3:11, 8 users, load averages: 23.91 32.68 35.61|
|API-03S|009|Stopped Save via own conversation and root command|log header|ENV-1 54cf2b8263|Pass|API-03S.log|3 passed (bec6bdc0d1 helper); Org forced archive failure, retry and Team restart.|10:24  up  3:12, 8 users, load averages: 26.77 32.36 35.31|
|API-06C|all|Fresh clone|log header|ENV-1 bec6bdc0d1|Pass|API-06C.log|119209 files; commit confirmed by 06I.|10:24  up  3:13, 8 users, load averages: 27.09 31.77 34.99|
|API-06I|all|Frozen clean install and release prerequisites|log header|ENV-1 bec6bdc0d1|Pass|API-06I.log|Lockfile current, 119209 files scanned, licensing consistent.|10:26  up  3:14, 8 users, load averages: 21.91 29.13 33.71|
|API-06|all|Unsigned ARM64 and web typecheck|log header|ENV-1 bec6bdc0d1|Pass|API-06.log|Fresh web gate PASS (0 production, 85 test errors at baseline); DMG and ZIP block maps.|10:26  up  3:14, 8 users, load averages: 24.96 29.47 33.75|
|API-06V|all|Prisma and terminal verification from workflow|log header|ENV-1 bec6bdc0d1|Pass|API-06V.log|Prisma schema and library arm64, ok: node-pty spawn probe.|10:32  up  3:21, 8 users, load averages: 37.59 27.85 30.54|

## Acceptance-criteria proof
|AC|Cases|What was observed|
|---|---|---|
|001|01 (IMP-01 → 02), 09C crew|The same editorcrew agent in the selected delegated row, already open desktop Settings and reopened phone Configure. Failed native → Codex, High. The server tree launch agrees (origin settings); no old Team default or decision. The sidebar itself shows identity/status, not a model label.|
|002|09B agent/copy, 09C team/org|Standalone (desktop switches with phone held), delegated agent and root Team member plus Org agent (phone switches with desktop held), checked both visible texts and the matching run's own saved config or delegated tree.|
|003|09C crew after restart|Codex limit → real router tool → held card shows native, “The editor has capacity.” and Model Router · runtime switch; tree source model_router, null settings, no View decision.|
|004|09B dirty, 09C crew, 09D draft, IMP-09 family|Clean held Settings follows. On the stopped delegated member the unsaved Low draft survives a desktop switch to High; phone names editordraft, blocks Save, Refresh removes the note and shows High. Standalone uses “This run now uses”. Multi-edit and other-edit preservation at spec layer.|
|005|09C crew|Reload/reselect; both clients leave, node stops and starts with same data, same run reopened. Both still show High.|
|006|07T, 08, 09B agent, 09C crew, IMP-09|Compared screenshots on same model within each surface. Desktop Model and Thinking controls; phone Runtime/Model, Thinking and Reasoning Effort, with long values elided. Suggested, Medium → High, no workspace or approval in form. Desktop menu excludes blocked runtime, phone sheets contain only the offered choice. Empty leaves Cancel. Picker spec: Fast on Sonnet then gpt-5.4 submits null.|
|007|02R, 09B/C/D|Invalid setting rejected with exact node reason, no launch change, then corrected. First turn/start on scripted Codex gpt-e2e has effort high; matching saved reasoning_effort and card, not merely the requested value.|
|008|09C crew|Running selected copy: lock and Stop this copy hint, current model only; router reason only on automatic switch.|
|009|03T, 03R, 03S, 07D/P/T, 08, IMP-05/09|Unswitched Settings, stopped Save and return; continue once, race both orders, removed model refusal leaves the form open, no marker on refusal. Server maps switched_not_posted to switched_not_continued; handler keeps Continue, card text “The run was switched, but it could not be continued. Use Continue.” Tested post-commit failure at unit/handler/card layers, not by manufacturing a failed post in a live browser.|
|010|Delivery only|Not proven here. Beta, tag, notes and publishing on the merged target belong to Delivery after pre-tag gates, not this implementation validation.|
All implementation criteria 001–009 critical. 01 = reused checks as indexed in implementation-handoff.md (IMP-09-first on the pre-298247ef77 working tree, IMP-09-focused and final IMP-09, different sets; counts not added). No new migration, discard or compatibility code. Same stored run after restart and omitted settings use the normal readers and defaults, not a second versioned path.

## Test changes for proportional review
Medium / High reviewed route. No production edits or test-file removals. All paths relative to the worktree.
- 6df97bce20: autobyteus-server-ts/tests/e2e/run-events/turn-failure-continue-built-server.e2e.test.ts adds TFC-820 (02R).
- ed7da2393a: autobyteus-web/tests/e2e/{mobile-turn-failure-cases,turn-failure-demo-probe}.mjs update assertions for actual phone sheets instead of the removed desktop trigger/explanation and disabled Submit (07D,08).
- d548cf1531: autobyteus-web/tests/e2e/turn-failure-desktop-probe.mjs adds an opt-in mode, switch-settings-cases.mjs and fixtures/switch-settings-model.mjs are new there (09, 07T normal mode). Agent/copy/dirty from 09B still valid: 09C changed only own Team/Org reads, locale init on blank documents and scope of cleanup; 09D adds draft. Crew restart exercised the locale fix. No 09A/B aggregate pass inferred.
- 54cf2b8263: autobyteus-web/components/conversation/segments/__tests__/TurnFailureSegment.spec.ts adds a missing post-commit text pin (07P).
- 7c9fd105d8: TESTING.md standalone policy change requested by founder. Verified origin/personal de78c96233 cherry-pick with git diff --exit-code and matching blob a3b760fbf3b52c61bafa3a190f743946c0ab4527. No second push, branch integration or release attempted.
- bec6bdc0d1: autobyteus-server-ts/tests/e2e/runtime/agy-switch-back-built-server.e2e.test.ts updates stale root-only observation. Original 03R direct and worker waits timed out despite replies on disk. Switched observation only, no product change: 03S confirms both and exercises the shared standalone helper again. FU-001 is separate.

## Confidence and remaining risk
Judgment of tested guarantees, not statement or line coverage. Mean of seven categories, post-repository → after required broader checks.
|Category|Before|Final|Basis and limit|
|---|---:|---:|---|
|Requirements / AC|75%|95%|Five run kinds plus dirty standalone/member, automatic delegated Team, reload/restart; not every combination. AC-010 is a later release outcome.|
|Changed boundaries|90%|100%|Real WS command, tree change, owner and observers, metadata, runtime arguments and both surfaces. Strict schema/refusals in contracts and built node.|
|Integration realism|90%|95%|Real API/storage, separate phone/desktop sessions, controlled provider/CLI responses. No vendor conformance claim.|
|Environment and identity|90%|100%|Actual paired phone bundle, owner session, isolated data, launch IDs and matching tree/CLI. No external credential needed.|
|Failure/lifecycle|90%|95%|Validation before commit, failed post at unit/spec layer, deterministic races, stopped return, restart and retry. A live post failure was not forced.|
|User surface|50%|95%|Observed controls, lock/source and note on applicable surfaces. Browser-width phone, not hardware. CR-001 Low remains implementation-owned: reselecting the original model while a delegated desktop draft is marked was not replayed; 09D uses Refresh.|
|Durable coverage|90%|95%|Selected API, browser, fixture and spec updates; gated runs need their scripted setup. See FU-001 outside this scope.|
|Overall|82.1%|96.4%|Further unrelated suites would not address these residuals. No accepted unverified implementation criterion.|

## Build, lifecycle and evidence
- 06C/I/06/06V: frozen clean clone of bec6bdc0d1; workflow prechecks, fresh web typecheck via packaging, bundled server bootstrap, unsigned desktop ARM64, Prisma target and terminal checks in resources, bundle and Electron process. No tag to compare, signing/notarization, other architectures, OS or publication: not tested here, runner/Delivery only. This is not a signed release. No change to release inputs after this except ticket documents.
- API-02R, 07P, 09B/C/D, 04S and 03S log headers give checkout at start; their test edits were applied locally and then committed at the IDs above. 03R used original helper loaded before edits. Screenshot date, environment and command are the matching log's. Evidence excerpts are the durable records; large raw output goes with the temporary directory.
- Evidence: /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-820-settings-after-switch/tickets/in-progress/autobyteus-820-settings-after-switch/evidence/
- Cleanup: probes report frontend exited, zero servers left and temporary root removed, including failed paired attempts. Isolated CLI/browser children closed. No process using the scratch folder remained; moved owned scratch, temporary homes, raw output and fresh clone to Trash after saving evidence. Worktree build outputs left for project reuse. No changes to the main checkout or other tickets.

## Latest authoritative result
**Pass, 96.4%, API-REV-001.** AC-001..009 proven for the selected scope. No open implementation failure from this round or unresolved evidence decision. Historical Fail rows reflect test-harness errors only, resolved as linked above. Medium / High: hand off to /code_reviewer for proportional review of all eight changed test files. AC-010 pending Delivery.
