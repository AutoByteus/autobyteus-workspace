# API/E2E Test Progress (autobyteus-97)

- Execution coverage report: `api-e2e-execution-coverage-report.md`
- Planned cases: `api-e2e-coverage-investigation.md`, Planned Cases

| Time | Case ID | Event | Result | Note |
| --- | --- | --- | --- | --- |
| 2026-12-26 17:03 | API-07 | Started | - | pnpm exec vitest run tests/unit/agent-execution/compaction tests/unit/agent-execution/backends/codex --no-watch |
| 2026-12-26 17:06 | API-07 | Completed | Pass | exit 0; API-07-compaction-codex-units.log |
| 2026-12-26 17:06 | API-08 | Started | - | pnpm test:conversation-order |
| 2026-12-26 17:09 | API-10 | Started | - | codex journey (API-10, 12, 13, 21); API-10-codex-journey.log |
| 2026-12-26 17:24 | API-08 | Completed | Fail | exit 1; API-08-conversation-order.log |
| 2026-12-26 17:24 | API-09 | Started | - | bash -c pnpm -C autobyteus-web guard:web-boundary && echo "web-boundary ok" && pnpm -C autobyteus-web guard:localization-boundary && echo "localization-boundary ok" && pnpm -C autobyteus-web audit:localization-literals && echo "localization-literals ok" |
| 2026-12-26 17:25 | API-09 | Completed | Pass | exit 0; API-09-web-guards.log |
| 2026-12-26 17:25 | API-08 | Checkpoint | - | rerun of the 2 failing files at HEAD and with changed server files at base; API-08-head-against-base.log |
| 2026-12-26 17:27 | API-08 | Completed | Pass | no failure from this change: 74 passed; 8 writer-gate failures identical on base (FU-004); first run's 11 card failures were TMPDIR on the hard drive (24/24 on tmpfs) |
| 2026-12-26 17:27 | API-10 | Checkpoint | - | host restarted: code-mode stand-in, node data on tmpfs, journey split into parts (runtime-host.mjs, parts/) |
| 2026-12-26 17:27 | API-10 | Completed | Pass | single and team: willRetry error mended by Codex, ATTACHED, no RUN_FAILED, tool ran; API-10-codex-journey.log |
| 2026-12-26 17:27 | API-12 | Started | - | refused twice, then usage limit; next turn works each time |
| 2026-12-26 17:36 | API-12 | Completed | Pass | status, one RUN_FAILED per turn, conversation, tools and re-attach pass for single and team; single agent's failure text missing in 2 of 6 turns: pre-existing, FU-005 |
| 2026-12-26 17:36 | API-24 | Completed | Pass | control: base loses the single Codex agent's failure text for the same event order; API-24-failure-text-single-codex.log; FU-005 |
| 2026-12-26 17:36 | API-13 | Started | - | codex part gone |
| 2026-12-26 17:36 | API-13 | Completed | Fail | API-10-codex-journey.log |
| 2026-12-26 17:36 | API-21 | Started | - | codex part stop |
| 2026-12-26 17:36 | API-21 | Completed | Fail | API-10-codex-journey.log |
| 2026-12-26 17:36 | API-21 | Checkpoint | - | the 'Completed Fail' row above is wrong: the part never ran (its name, stop, is the host's shutdown word); renamed app-stop |
| 2026-12-26 17:36 | API-13 | Started | - | codex part gone (fresh host, HEAD build) |
| 2026-12-26 17:38 | API-13 | Completed | Fail | API-10-codex-journey.log |
| 2026-12-26 17:38 | API-21 | Started | - | codex part app-stop (fresh host, HEAD build) |
| 2026-12-26 17:38 | API-21 | Completed | Fail | API-10-codex-journey.log |
| 2026-12-26 17:38 | API-25 | Started | - | after a failed turn and a dead CLI, is the next message accepted (with/without an earlier working turn) |
| 2026-12-26 17:57 | API-25 | Completed | Fail | stuck run after the Codex app-server dies: 4 of 6 fresh nodes at HEAD, 2 of 6 at base (release failed on 4); pre-existing, unchanged Codex thread cleanup; API-25-codex-dead-app-server.log |
| 2026-12-26 17:57 | API-21 | Started | - | codex part app-stop on a fresh node |
| 2026-12-26 17:58 | API-21 | Completed | Pass | API-10-codex-journey.log |
| 2026-12-26 17:58 | API-21 | Started | - | rerun: team fails and recovers before its Stop |
| 2026-12-26 17:58 | API-21 | Completed | Pass | API-10-codex-journey.log |
| 2026-12-26 17:58 | API-14 | Started | - | claude journey: baseline, mended (529), failed turns (400), CLI process gone |
| 2026-12-26 18:01 | API-14 | Completed | Pass | baseline, mended 529, failed turns (team full; single: status, one RUN_FAILED, tools, re-attach), CLI gone: pass; single agent's failure text is null every time, also at base (FU-005); API-14-claude-journey.log |
| 2026-12-26 18:01 | API-24 | Checkpoint | - | Claude: null text in 2 of 2 at HEAD and 5 of 5 at base; evidence renamed API-24-single-agent-failure-text.log |
| 2026-12-26 18:02 | API-15 | Started | - | scripted AGY: program killed mid-turn; then API-16 message not sent (same part) |
| 2026-12-26 18:02 | API-15 | Completed | Pass | API-15-16-agy-team-member.log |
| 2026-12-26 18:02 | API-16 | Completed | Pass | API-15-16-agy-team-member.log |
| 2026-12-26 18:02 | API-17 | Started | - | TAE file with TAE-6 to TAE-8 (first exploratory run) |
| 2026-12-26 18:07 | API-17 | Started | - | final assertions: whole file at HEAD, then base control (API-22); bin tae.sh |
| 2026-12-26 18:19 | API-17 | Completed | Pass | TAE-6, TAE-7 (API-18 inside TAE-6) pass at HEAD; whole file 8/8; API-17-19-tae-head.log |
| 2026-12-26 18:19 | API-18 | Completed | Pass | inside TAE-6; API-17-19-tae-head.log |
| 2026-12-26 18:19 | API-19 | Completed | Pass | TAE-8 pass at HEAD; API-17-19-tae-head.log |
| 2026-12-26 18:19 | API-22 | Checkpoint | - | base: 7 of 8 fail, TAE-1 passes (single agent, mended error, unaffected at base); TAE-6/7 fail on no RUN_FAILED; TAE-8 failed on the team binding left FAILED by earlier tests, so it runs alone at base next |
| 2026-12-26 18:19 | API-20 | Started | - | probes/web-native-failure.mjs at HEAD build |
| 2026-12-26 18:20 | API-11 | Started | - | probes/upgrade.mjs, after the TAE-8 base-alone run |
| 2026-12-26 18:22 | API-22 | Completed | Pass | TAE-8 alone at base fails: the pause's text is the runtime's raw error, not the retry hint; with API-22's first run, TAE-2 to TAE-8 all fail at base |
| 2026-12-26 18:22 | API-11 | Checkpoint | - | first run: HEAD checks all pass, team stored FAILED recovered; single agent was not FAILED at base (mended loss does not fail it there), so its upgrade half proved nothing; rerun with a refused turn for the single agent; API-11-upgrade-first-run.log |
| 2026-12-26 18:23 | API-11 | Completed | Pass | both bindings stored FAILED by base; this build: attached at start, first tool call works, no new events, table definitions unchanged; API-11-upgrade.log |
| 2026-12-26 18:31 | API-20 | Checkpoint | - | first run: all passed but the 'names the reason' check, which read the wrong elements of the card (the screenshot shows EACCES on it); probe fixed, rerun; then API-26 on the base server build |
| 2026-12-26 18:31 | API-26 | Started | - | bin/web.sh, after the API-20 rerun |
| 2026-12-26 18:35 | API-20 | Completed | Pass | failed turn shown with its reason, status Error, next message answered, Idle; API-20-studio-web.log and screenshots |
| 2026-12-26 18:35 | API-26 | Completed | Pass | control at base shows the fault: status stays Running, no failed turn, next message Queued; API-26-studio-web-base.log and screenshots |
| 2026-12-26 18:35 | API-23 | Started | - | catalog, licensing, hygiene, module cycles (--ticket), server typecheck on 6a1aa0c622 |
| 2026-12-26 18:37 | API-23 | Completed | Pass | catalog, licensing, hygiene, module cycles (one finding, accepted by code review), server typecheck (0 production errors, test errors at baseline 760); API-23-gates.log |
| 2026-12-26 18:41 | API-23 | Checkpoint | - | round complete: result Fail (API-25); report and revision record written; scratch cleaned |
| 2026-12-26 18:47 | API-25 | Checkpoint | - | failure-origin review CRR-003: defect from before this ticket, FU-006, out of scope; API-REV-002, round passes on in-scope checks; no rerun (product code unchanged) |
