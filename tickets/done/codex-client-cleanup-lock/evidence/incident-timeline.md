# Incident evidence (node docker-8001 = this host, server 1.5.15-beta.5, started 2026-12-01 02:09 UTC)

Sources: /home/autobyteus/data/logs/server.log (current run from line 802586), run traces under /home/autobyteus/data/memory.

## event-networking (Computer Use Operator, Event Networking Team)
- Trace manifest `agent_teams/event_networking_team_cb19…/computer_use_operator_2d7490…/raw_traces_manifest.json`: segment 9 runtime `codex_app_server` 11-27 05:50 → 12-01 04:50, closed by a `runtime_switch` at 12-01 05:38 UTC.
- Last Codex traces 12-01 04:50:13–04:50:18: `run_bash` (empty result, "Waiting for Add Account"), `get_handoff_rules`, `send_message_to` → DELIVERED. No final assistant message follows: the turn had not ended in the traces.
- 04:48:24 server log: workspace registered again for event-networking (run activation).
- 04:50 → 05:38: the user's messages failed with "Codex client generation for '/home/autobyteus/workspace/event-networking' has unresolved cleanup." (Task autobyteus-43). The error is not stored in traces and not logged.
- 05:38:19 the operator restarts on another runtime (AnthropicLLM) and works (server log lines 1110–1180 of the current run).
- server.log contains no Codex lifecycle lines for this window: no `CODEX_PREPARATION_RELEASE_FAILED`, `CODEX_THREAD_RELEASE_FAILED`, "exit could not be confirmed", "remains pending after close", "closed unexpectedly". The server does not log these paths.

## ryan-job-applications (Job Application Team, Computer Use Operator target)
- `job_application_agent_47bb…/raw_traces_000003.jsonl` ts 1796050384 (2026-11-30 14:53 UTC): send_message_to → AGENT_RUN_ACTIVATION_FAILED "… '/home/autobyteus/workspace/ryan-job-applications' has unresolved cleanup."; the agent's next message: "The second attempt went through" (transient).
- `raw_traces_000004.jsonl` ts 1796054388 (11-30 16:00 UTC): same error.
- `raw_traces_active.jsonl` ts 1796105772 and 1796105797 (12-01 06:16 and 06:16:37 UTC, current server run): same error twice, 25 s apart.

## aibuilders-hackday-berlin-2026-11-20 (2026-11-20)
- `agents/computer_use_operator_d4d35f…/raw_traces_active.jsonl`: Task comment quoting delegate_task failing with "Codex client generation … has unresolved cleanup" (an earlier server version).
