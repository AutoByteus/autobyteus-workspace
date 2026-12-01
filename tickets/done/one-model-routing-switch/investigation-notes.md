# Investigation Notes — ONE Model Routing switch (autobyteus-675)

- Package `one-model-routing-switch`; Project Task **autobyteus-675** (Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`), requested by `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`) for the founder; read in full with `get_project_task` 2026-11-30 (two comments: scope clarification; item 6 "learn from history").
- Worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/one-model-routing-switch`, branch `codex/one-model-routing-switch`, from `origin/personal` `a6fbab07eb` (2026-11-30); target `origin/personal`.
- Authorities read: `solution-designer` SKILL.md and references (updated 2026-11: data contract first, Principle 17; project documents; evidence decisions), `requirements-engineering.md`, autobyteus-646 archive (`tickets/done/usage-limit-fallback-646/`), autobyteus-32 and -314 records.

| ID | Source | Observation |
| --- | --- | --- |
| E-01 | `model-routing/model-routing-settings.ts:22,57-68` | `AUTOBYTEUS_MODEL_ROUTING_ENABLED` (off unless "true") and `AUTOBYTEUS_USAGE_LIMIT_SWITCH_ENABLED` (on unless "false"), independent. |
| E-02 | `compositions/run-events-composition.ts:123`; `model-routing/services/model-router.ts:115` | The usage-limit switch gates the switch listener; the status reports it. |
| E-03 | `model-routing/services/fallback-chooser.ts:85-160` | Order: router (only while Model Routing is on and the router's own launch is not exhausted; 40 s) → this agent's history (30 days, C-8) → node's most-used → none usable = Error. Router failure is recorded as `routerFailure`. |
| E-04 | `agent-tools/model-routing/submit-runtime-switch-tool.ts` (exists); `built-in-agents/templates/model-router/agent-config.json` (no `submit_runtime_switch`); `agent.md` (sections "Routing requests", "What you know"; no "Switch requests") | The tool exists but the router is not given it nor told about switch requests, so with the router on a switch request waits its 40 s and history decides (correction to the Task: the tool exists, it is just not wired into the router). |
| E-05 | `model-routing/services/model-router.ts:127-140` (`openDelegation`) | While Model Routing is on, every delegation reads the node's runtime report (2–5 s, up to 18 s, autobyteus-32 A-22), even when no router is set. Off: no read. |
| E-06 | `run-history/services/agent-launch-history.ts:4,35` (646 C-8) | Launch history is derived from run files (standalone/delegated `run_metadata.json`, Team/Org member launches), 30-day window, computed on demand. |
| E-07 | 646 records: exhaustion events, switch records (kept 90 days, DEC-008), token-usage ledger | Inputs for item 6's statistics exist. Failed turns other than usage limits leave no record (316 FU-001). |
| E-08 | Founder's node (PM, read-only 2026-11-30) | Model Routing off; router set to a Claude Agent SDK model; never ran (no `knowledge.md`, no decision log); 833 agent and 869 team run folders. |

- Base note (Project Task Manager, 2026-11-30): autobyteus-546 Round B (`0c7f18de9d` on `origin/personal`) removed the test-only GraphQL fields `restoreAgentRun` and `agentRunCollaborationMemberProjection`. After refreshing this worktree, E2E tests must use `autobyteus-server-ts/tests/e2e/helpers/restore-agent-run.ts` instead. Carry this into the implementation handoff.

| ID | Source | Observation |
| --- | --- | --- |
| E-09 | `services/server-settings-service.ts:345-360` (`getVisibleSettingKeys`) | Any non-sensitive `.env` key the service does not register is listed in Server Settings as "Custom user-defined setting" (editable, deletable). A removed key left in `.env` shows there. |
| E-10 | `agent-collaboration/collaborators/collaborator-launch-resolver.ts:265-345`; `launch-preferences/launch-usability-check.ts:116-119,194` | autobyteus-646 R-2: exhausted models are skipped for **every** delegation, whether or not Model Routing is on; the layers after an exhausted skip use the history pick (`configureFallbackLaunch`, `run-events-composition.ts:146-150`). |
| E-11 | `model-routing/services/switch-request-text.ts`; `agent-tools/model-routing/submit-runtime-switch-contract.ts` | Switch request text "Switch request <id>…" with agent, why (runtime/model, reset), usable now (exhausted left out), 30-day launches, earlier switches, `knowledge.md`; answer tool parameters `requestId`, `runtime`, `model`, `reason`; only the router's run may answer. |
| E-12 | `compositions/run-events-composition.ts:115-150` | The usage-limit switch listener is gated by `readUsageLimitSwitchEnabled`; the delegation's history fallback binding is unconditional. |

## E-13…E-16 — The exhaustion memory (lead from the ryan-ai-linux node, relayed by the PM 2026-11-30)

| ID | Source | Observation |
| --- | --- | --- |
| E-13 | `run-events/detectors/usage-limit-detector.ts` `decide()` | One usage-limit event lists `blockedModels` = the failed model **plus every model the runtime's limits read shows blocked at that moment**, and one `resetAt` = **the failed model's own** reset, applied to all of them. |
| E-14 | `run-events/listeners/runtime-exhaustion-view.ts` | Keyed per runtime and model (`blockedModels` of the event); a model counts as exhausted until the event's `resetAt` (or `at` + 1 h); reloaded from the event log at startup (31 days). **Nothing clears it early**: a later successful turn on that model does not. |
| E-15 | `runtime-management/agent-runtimes/usage-limits/claude-usage-limits.ts`; `available-agent-runtimes/usage-limit-model-matching.ts` (`resolveLimitCoverage`) | Claude's `weekly_all` limit applies to every Claude model (correct for an all-models limit). A `weekly_scoped` limit applies to the model family named by its `display_name`; matching needs the model's display name to start with the family's first word, and **a scoped limit that matches no model covers all models** (DEC-003 of 303: "may hide a usable model, never shows a blocked one as usable"). |
| E-16 | Consequence | A Sonnet-only weekly limit can mark Opus exhausted when (a) its family name does not match Claude's model display names (covers all), or (b) the all-models limit was at 100% at the event; Opus then gets Sonnet's reset time (E-13) and stays "exhausted" until then even after it works again (E-14). The memory is per node (the event log of the node where the run failed). Not verified on the founder's nodes (no access by rule). |

Disposition: a defect of autobyteus-646's exhaustion memory, not of 675. 675 does not change it (it only makes the memory active while Model Routing is on). Recorded as FU-001 in `follow-ups.md`.
