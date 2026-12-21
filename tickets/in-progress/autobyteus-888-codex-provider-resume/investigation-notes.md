# Investigation notes — autobyteus-888 (Codex refuses to resume after a provider change)

- Task: autobyteus-888, Project project_a1377344-25db-482a-97cc-ecfdb0fb495a, from `/project_task_manager`, for the founder (Ryan).
- Worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-888-codex-provider-resume`, branch `codex/autobyteus-888-codex-provider-resume`, base `origin/personal` `673baca1f7`. Finalization target: `personal`.
- Rules kept: read-only on live data; no secret read (only the four `AUTOBYTEUS_*_AUTH` lines of the settings file); no retry, restart or paid call.

## Evidence (2026-12-21, times CET)

| ID | Fact | Source | How |
| --- | --- | --- | --- |
| E-1 | The desktop runs 1.5.20-beta.5 (779), started 06:08 | `Info.plist`; `ps` | Read |
| E-2 | Live settings now: `AUTOBYTEUS_CODEX_AUTH=api-key`, `AUTOBYTEUS_CLAUDE_AUTH=api-key`, `AUTOBYTEUS_ANTIGRAVITY_AUTH=api-key` (Grok not set: sign-in). File changed 07:07 | `~/.autobyteus/server-data/.env`, those lines only | Read |
| E-3 | The server saved `AUTOBYTEUS_CODEX_AUTH` twice at about 06:11, then Codex, Claude and Antigravity together at about 07:07. The log line comes from `ServerSettingsService.updateServerSetting`, which the Settings pages call (Agent Runtimes row: `AgentRuntimeRow.vue:264`; advanced server settings) | `logs/server.log` lines 3530304-5, 3530781-3 | Read |
| E-4 | No agent run's journal records changing these live settings; agents only wrote code, designs and simulator fixtures that name them | `search_memory` | Searched; absence, not proof |
| E-5 | #729 `implementation_engineer_6780ccc9…`: switched from Claude Agent SDK (opus) to Codex App Server (gpt-6.3-astra) at 06:34; its Codex conversation started on the sign-in (provider `openai`), so the setting was sign-in then; last saved event 06:37 ("Implementation remains paused … worktree untouched") | its `raw_traces_active.jsonl` | Read |
| E-6 | A run's route is read from the current setting each time its session starts or is restored (`routeFor` ← `runtimeAuthChoice`, "read whenever a run starts"); nothing stores the route a run started with. Same for Claude (`claude-session-query-options.ts:51`), Antigravity, ACP runtimes | code at `673baca1f7` | Read; to reproduce |
| E-7 | After 07:07, resuming that conversation asks Codex for provider `autobyteus_key_f86c68cca87d`; Codex 0.179.0 refuses: `failed to load configuration: Cannot change this thread's model provider from openai to autobyteus_key_f86c68cca87d on resume.` | screenshot; `codex-relay-provider.ts` | Read |
| E-8 | 779 meant this refusal to start a session renewal (DEC-039). The check `isUnresumableCodexThread` uses `rpcMessage.startsWith("Cannot change this thread's model provider")`; the real message starts with `failed to load configuration: `, so the renewal never runs and the error comes back at every message. 779's evidence (F-32, probe C-1) recorded the text without that prefix; the unit test uses the bare text | `codex-unresumable-thread.ts:19`; 779 investigation F-32; `codex-thread-manager.test.ts:472` | Read |
| E-9 | The refusal comes before any turn: no call was made on the API key for this run, nothing was billed, the conversation and its Codex rollout are untouched | E-7, code order | Read |
| E-10 | **Claude runs did move to the paid key without a word, and stayed on it.** A Claude process gets its account when it opens (`claude-session.ts` `beginOpenStreamingSession` -> `resolveClaudeSessionQueryOptions` -> `prepareRunProviderRelay`; `ANTHROPIC_BASE_URL` is set in `claude-sdk-spawn-environment.ts:42`) and keeps it while it lives. Four processes opened between 07:07 and 09:12 still ran at 09:29, after the choice was back on sign-in: `solution_designer_42db1c23…` and `architecture_reviewer_9d48bae4…` (team d15183a9), `solution_designer_da498f6a…` and `architecture_reviewer_adcc1be2…` (#729). Process 24407 (`solution_designer_42db1c23…`) held a connection to the key relay on 127.0.0.1:53739 at that time | `ps`, `lsof` (no environment read), session IDs in the run records | Observed for one; by code and start time for the other three |
| E-11 | Estimated use on the key: about 70 USD. The four above since their start: 298 calls, 33 USD (at 09:29). Four sessions that began in the window and have ended: 449 calls, 35 USD. The 779 Solution Designer's own session, 09:03-09:09: 28 calls, 3 USD. Not counted, probably on the sign-in: two sessions already working at 07:07. Unknown: earlier processes of the first four between 07:07 and their restart | Claude session files (usage fields); prices from the app's own usage records (Opus 5.5: 4 / 8 / 0.20 / 20 USD per million input / 1 h cache write / cache read / output) | Estimate, not the provider's bill |
| E-12 | No Codex conversation of 2026-12-21 was made on a key | `~/.codex/sessions/2026/12/21`: 0 of 2 | Read |

Correction, 2026-12-21: E-9 holds for the failing Codex run only. The first report's "nothing was billed" was too broad (E-10, E-11).

## Open

- Answered: the founder changed the setting himself, without knowing what it did (his chat, 2026-12-21). He set it back at 09:12; the settings file shows sign-in for all.
- Reproduction in isolation: a sign-in Codex conversation resumed after the setting goes to api-key; the same for Claude (expected: silently continues on the API key).
