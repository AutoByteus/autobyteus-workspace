# API/E2E Test Progress

Your own progress log while tests run. Read it first whenever you pick the run back up.

- Execution coverage report: `tickets/in-progress/run-row-arrow-751/api-e2e-execution-coverage-report.md`
- Planned cases: the coverage investigation's Planned Cases (same case IDs)
- Own worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/run-row-arrow-751-api-e2e` (branch `codex/autobyteus-751-api-e2e`, from `ca26ff5350`); scratch root `/private/tmp/api751`

| Time | Case ID | Event (`Started`/`Checkpoint`/`Completed`) | Result (`Pass`/`Fail`/`Blocked`/`Not Tested`) | Note (what is running and where, what to do next) |
| --- | --- | --- | --- | --- |
| 2026-12-07 10:10 | setup | Completed | Pass | own worktree at ca26ff5350; frozen install, prebuild, nuxt prepare; server build (load 49-89) |
| 2026-12-07 10:11 | API-05 | Started | | agent-org-task-team-disclosure probe with new 751 cases, ticket tree, out /private/tmp/api751/probes/ttrc-ticket-1 (load 169) |
| 2026-12-07 10:13 | API-05 | Checkpoint | | run 1: 11/11 scenarios pass but browser errors (stale stub: taskWorkerTasks, /ws/projects); baseline-fix commit 04876201f4, rerun as ttrc-ticket-2 |
| 2026-12-07 10:15 | API-05 | Completed | Pass | ttrc-ticket-2 11/11 no errors; red control with base AgentOrgRunMemberTree + WorkspaceAgentOrgHistoryCollection fails 751-01; product files restored |
| 2026-12-07 10:18 | API-04 | Started | | whole `test:nuxt` --maxWorkers=2 (load 356) |
| 2026-12-07 10:34 | API-04 | Completed | Pass (in scope) | 857 files pass, 1 fail: voice-input-extension integration teardown race, unrelated; alone 2/2 pass; urgent FU-751-03 sent to Solution Designer 10:37 |
| 2026-12-07 10:38 | API-11 | Started | | `pnpm build:electron:mac` in own worktree, log /private/tmp/api751/logs/API-11-build-electron.log (load 356); driver gained Projects view steps P-00..P-04 and a seeded Project |
| 2026-12-07 10:45 | API-04c | Checkpoint | | PM decision: fix FU-751-03 here (baseline fix in the voice-input test: teardown waits for in-flight lists). Edited; run alone x5 after the build (the build rewrites .nuxt) |
| 2026-12-07 10:45 | API-11 | Checkpoint | | build exit 0; instance iso-57594-53f4 (scripted AGY), seed Pass; running check --variant=ticket |
| 2026-12-07 10:53 | API-11 | Completed | Pass | check-ticket 23/23 Pass, 0 browser errors (run 4 after 3 harness fixes: hidden-selected rows, row count, locator, Show older, Org open by route); instance stopped --keep |
| 2026-12-07 10:53 | API-12 | Started | | installed /Applications/AutoByteus.app (1.5.15-beta.13) on the same data root; check --variant=base |
| 2026-12-07 11:08 | API-12 | Completed | Pass | base 1.5.15-beta.13 reproduces: Runs-view Team/Org arrows do nothing (R-02..04), Workspaces/Projects arrows open the run (W-01, P-01), Org Team arrow selects (R-08); arrow geometry identical; instance stopped --keep. Next: API-07 build:mobile-web |
| 2026-12-07 11:08 | API-07 | Started | | build:mobile-web in own worktree |
| 2026-12-07 11:09 | API-07 | Completed | Pass | phone bundle built; run-list-disclosure, agent-org-team-disclosure-, agent-org-run-disclosure-, workspace-team-run-disclosure all in _nuxt/Cad2555O.js → whole phone probe required |
| 2026-12-07 11:09 | API-08 | Started | | whole mobile-shell probe under env -i, out /private/tmp/api751/probes/msp-1, log /private/tmp/api751/logs/API-08-msp.log (173.77 178.09 203.50) |
| 2026-12-07 11:10 | API-08 | Checkpoint | | run msp-1 did not start: spawn corepack ENOENT (my env -i PATH lacked the nvm bin dir). Rerun msp-2 with it, fresh HOME (168.58 174.03 200.30) |
| 2026-12-07 12:11 | API-08 | Completed | Pass | msp-2: mobile-shell probe: Pass, 128/128 cases (incl. MSP-02, MSP-124, MSP-685-2 holding the changed unfold loops); cleanup serversLeft 0. Next: API-06 fixture probes |
| 2026-12-07 12:11 | API-06 | Started | | team-group-icon, team-activity-presentation, background-agent-renderer-contention, standalone-agent-error-stop under env -i, out /private/tmp/api751/probes/fx-* (40.56 67.20 69.46) |
| 2026-12-07 12:24 | API-08 | Checkpoint | | cleanup: msp-1's crash (spawn corepack ENOENT) had left alpha/beta servers + 8 scripted-runtime children running for 74 min (ppid 1, ports 61539/61540): stopped by pid; its root mobile-shell-probe-D2DQ5t removed by exact name |
| 2026-12-07 12:28 | API-06 | Checkpoint | | background-agent-renderer-contention: 2 stale fixture answers (run-status lastActivityAt; start-up GetExtensions read reaching the generic route) → baseline-fix commit 6c6f93851c; fx-bgarc-6 Pass 12/12. Next: standalone-agent-error-stop alone |
| 2026-12-07 12:36 | API-06 | Completed | Pass | after baseline fixes 6c6f93851c (bgarc) and e983e4d2b4 (saes: fixture contexts lacked pendingMessages since 688): team-group-icon 4/4, team-activity 4/4, bgarc 12/12, saes 5/5. saes failed the same with base product files (control) |
| 2026-12-07 12:36 | API-09/API-10 | Started | | real-stack probes sequentially (/private/tmp/api751/run-realstack.sh): owner-scoped seed(--unrelated 0)+check B-002,B-003; remote-runs-in-tree; task-closure-tree BR-007; stopped-delegator-views SDV-07; LRL-001..005; AFS-001..003; log /private/tmp/api751/logs/API-09-10-realstack.log |
| 2026-12-07 12:55 | API-09/API-10 | Checkpoint | | batch 1: SDV-07, LRL-001..005, AFS-001..003 Pass; B-002 Pass; B-003 Fail (Artifacts click lost while the Org opens: probe now waits for the settled view; FU-751-04); RTP-03 Fail (stale title assertion since autobyteus-500: fixed); BR-007 not run (needs BR-003: my case selection). Batch 2 started |
| 2026-12-07 13:05 | API-09/API-10 | Checkpoint | | batch 2: rrit-2 Pass (after RTP-03 fix); tct-2 BR-003,BR-007 Pass; B-003 still Fail in osfr-check-2/-3: my added wait read a Messages tab label that never matched |
| 2026-12-07 13:15 | API-09 | Checkpoint | | B-003 wait now reads the settled panel content; osfr-check-4 --cases B-003 |
| 2026-12-07 13:16 | API-09/API-10 | Completed | Pass | B-003 Pass (99e861fdbf); probe fixes committed 9ed3a7e9fa, 4510fe4deb |
| 2026-12-07 13:16 | API-14, API-08b | Completed | Not run | by decision: user direction to stop at the change's risk (report Deviations) |
| 2026-12-07 13:25 | Cleanup | Completed | Done | no isolated instance listed, no process left; evidence copied; /private/tmp/api751 removed by exact path |
