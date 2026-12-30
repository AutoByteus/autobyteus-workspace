# API/E2E Test Progress

See api-e2e-execution-coverage-report.md and api-e2e-coverage-investigation.md.

| UTC | ID | Event | Result | Notes |
|---|---|---|---|---|
| 07:21:40 | API-01 | Started | | Check implementation evidence |
| 07:21:40 | API-01 | Completed | Pass | reused |
| 07:22:32 | API-03 | Started | | Scout first and later launches |
| 07:22:39 | API-03 | Checkpoint | | Scout first and later launches exit 1, inspect 03.raw |
| 07:23:04 | API-03 | Checkpoint | | Missing sdk-contracts/dist, no tests collected; restore tiny source prerequisite only |
| 07:23:05 | API-03 | Started | | Scout first and later launches |
| 07:23:27 | API-03 | Completed | Pass | Scout first and later launches |
| 07:23:40 | API-04 | Started | | Collaboration wording |
| 07:24:25 | API-04 | Completed | Pass | Collaboration wording |
| 07:24:36 | API-10 | Started | | configured-skill-on-demand-loading |
| 07:24:46 | API-10 | Completed | Pass | configured-skill-on-demand-loading |
| 07:24:46 | API-10 | Started | | grok-build-runtime-replay |
| 07:25:35 | API-07 | Started | | Repository scripts |
| 07:25:57 | API-07 | Completed | Pass | Repository scripts |
| 07:25:57 | API-14 | Started | | Catalog and hygiene |
| 07:26:03 | API-14 | Completed | Pass | Catalog and hygiene |
| 07:26:20 | API-02 | Started | | Heavy run preflight |
| 07:26:20 | API-02 | Checkpoint | | Above load limit; continue narrow files |
| 07:26:22 | API-10 | Completed | Pass | grok-build-runtime-replay |
| 07:26:23 | API-10 | Started | | runtime-accounts-graphql |
| 07:26:47 | API-10 | Checkpoint | | runtime-accounts-graphql exit 0, inspect 10-accounts.raw |
| 07:26:57 | API-10 | Completed | Pass | accounts 8/8; negative-case text is not a failure |
| 07:26:57 | API-08 | Started | | agent-package-definitions-live-refresh |
| 07:27:23 | API-08 | Completed | Pass | agent-package-definitions-live-refresh |
| 07:27:23 | API-08 | Started | | daily-assistant-collaborator |
| 07:27:40 | API-08 | Completed | Pass | daily-assistant-collaborator |
| 07:27:40 | API-08 | Started | | project-run-history |
| 07:28:01 | API-08 | Completed | Pass | project-run-history |
| 07:28:01 | API-08 | Started | | search-memory-member-runs |
| 07:28:31 | API-08 | Completed | Pass | search-memory-member-runs |
| 07:28:32 | API-02 | Started | | Server build and integrations preparation |
| 07:28:39 | API-12 | Started | | Check designated sharing service |
| 07:28:40 | API-12 | Completed | Not Tested | Vault-dependent subset; missing designated service |
| 07:29:01 | API-02 | Completed | Pass | Server build and integrations preparation |
| 07:29:01 | API-05 | Started | | Server typecheck |
| 07:29:56 | API-05 | Completed | Pass | Server typecheck |
| 07:29:56 | API-05 | Started | | Web typecheck |
| 07:31:44 | API-05 | Checkpoint | | Web typecheck exit 1, inspect 05-web.raw |
| 07:31:44 | API-11 | Started | | Build released fixture |
| 07:32:15 | API-11 | Completed | Pass | Build released fixture |
| 07:32:15 | API-11 | Started | | application-memory-folders-startup |
| 07:32:39 | API-05 | Checkpoint | | SIGABRT Nuxt compiler 4096 MB; inspect program roots and GC settings |
| 07:32:54 | API-11 | Completed | Pass | application-memory-folders-startup |
| 07:32:54 | API-11 | Started | | application-memory-folders-two-nodes |
| 07:33:25 | API-11 | Completed | Pass | application-memory-folders-two-nodes |
| 07:33:25 | API-07 | Started | | Core isolation |
| 07:33:26 | API-07 | Completed | Pass | Core isolation |
| 07:33:26 | API-07 | Started | | Server cross-cutting |
| 07:34:02 | API-07 | Completed | Pass | Server cross-cutting |
| 07:34:02 | API-07 | Started | | Web cross-cutting |
| 07:34:18 | API-07 | Completed | Pass | Web cross-cutting |
| 07:34:18 | API-07 | Started | | Native input history |
| 07:34:46 | API-07 | Completed | Pass | Native input history |
| 07:34:46 | API-07 | Started | | Conversation order |
| 07:36:24 | API-07 | Checkpoint | | conversation-order: compaction-card integration running |
| 07:37:24 | API-07 | Completed | Pass | Conversation order |
| 07:37:24 | API-09 | Started | | delegator-view-follows-child |
| 07:37:55 | API-09 | Completed | Pass | delegator-view-follows-child |
| 07:37:55 | API-09 | Started | | team-tab-subtree-messages |
| 07:38:12 | API-09 | Completed | Pass | team-tab-subtree-messages |
| 07:38:12 | API-09 | Started | | own-stream-turns-read-once |
| 07:38:36 | API-09 | Completed | Pass | own-stream-turns-read-once |
| 07:38:36 | API-09 | Started | | background-step-stop-own-view |
| 07:39:08 | API-09 | Completed | Pass | background-step-stop-own-view |
| 07:39:08 | API-09 | Started | | history-list-read-timing |
| 07:39:24 | API-09 | Completed | Pass | history-list-read-timing |
| 07:39:24 | API-12 | Started | | Claude WS interrupt (ungated only) |
| 07:39:31 | API-12 | Checkpoint | | Claude WS interrupt (ungated only) exit 0, inspect 12-interrupt.raw |
| 07:39:31 | API-12 | Started | | Claude CLI signed out |
| 07:39:44 | API-12 | Checkpoint | | Claude CLI signed out exit 0, inspect 12-out.raw |
| 07:39:45 | API-05 | Started | | Web typecheck (larger V8 nursery) |
| 07:40:02 | API-12 | Completed | Pass | 12-interrupt selected cases; excludes paid cases per DEC-007 |
| 07:40:02 | API-12 | Completed | Pass | 12-out selected cases; excludes paid cases per DEC-007 |
| 07:40:02 | API-05 | Checkpoint | | V8 young-generation allowance increased; unchanged gate |
| 07:41:17 | API-05 | Completed | Pass | Web typecheck (larger V8 nursery) |
| 07:41:17 | API-06 | Started | | Prompt integrations |
| 07:41:28 | API-06 | Completed | Pass | Prompt integrations |
| 07:41:28 | API-10 | Started | | application-import-codex-launch |
| 07:41:44 | API-10 | Completed | Pass | application-import-codex-launch |
| 07:43:24 | API-15 | Started | | Real program application catalog |
| 07:44:23 | API-15 | Checkpoint | | Stop unproductive programs probe: CLI trace has reply and catalog present, but expected path uses unshortened ID. Apply independent IC-03 rule to both probes. |
| 07:44:23 | API-15 | Checkpoint | | Real program application catalog exit 130, inspect 15-programs.raw |
| 07:44:23 | API-15 | Started | | Real DeepSeek application catalog |
| 07:44:46 | API-15 | Completed | Pass | Real DeepSeek application catalog |
| 07:44:47 | API-15 | Started | | Real programs (IC-03 long folder rule) |
| 07:45:53 | API-15 | Checkpoint | | Real programs (IC-03 long folder rule) exit 1, inspect 15-corrected.raw |
| 07:45:54 | API-12 | Started | | Signed-in Codex semantic prompts |
| 07:46:09 | API-12 | Checkpoint | | Signed-in Codex semantic prompts exit 1, inspect 12-codex.raw |
| 07:46:09 | API-13 | Started | | Projects prompt readers PLN-01–03 |
| 07:46:57 | API-13 | Completed | Pass | Projects prompt readers PLN-01–03 |
| 07:46:58 | API-15 | Started | | Grok isolated timeout rerun |
| 07:47:29 | API-15 | Completed | Pass | Grok isolated timeout rerun |
| 07:47:29 | API-12 | Started | | Signed-in Codex semantic prompts |
| 07:48:05 | API-15 | Completed | Pass | Verified six later-task receipts. DEC-006 first Grok daemon timeout, passed alone. |
| 07:48:05 | API-12 | Checkpoint | | Recorder require failed under ESM tests/.tmp; non-ESM root enabled gpt-6.1-terra. |
| 07:50:48 | API-12 | Checkpoint | | Test client baseline: CLI automatic review approved the control. Keeper finished, root carries status only. See API-12-diagnosis.txt. |
| 07:53:39 | API-12 | Checkpoint | | Signed-in Codex semantic prompts exit 1, inspect 12-live.raw |
| 07:53:47 | API-12 | Started | | Signed-in Codex semantic prompts |
| 07:54:55 | API-12 | Checkpoint | | Signed-in Codex semantic prompts exit 0, inspect 12-final.raw |
| 07:54:56 | API-12 | Completed | Pass | 5 Codex tests passed. Claude-only case not selected per DEC-007. |
| 07:54:56 | API-05 | Started | | Server typecheck after live test baseline |
| 07:55:55 | API-05 | Completed | Pass | Server typecheck after live test baseline |
| 07:55:55 | API-14 | Started | | Test catalog after baseline |
| 07:55:57 | API-14 | Completed | Pass | Test catalog after baseline |
| 07:55:58 | API-14 | Started | | Ticket module cycles |
| 07:56:03 | API-14 | Completed | Pass | Ticket module cycles |
