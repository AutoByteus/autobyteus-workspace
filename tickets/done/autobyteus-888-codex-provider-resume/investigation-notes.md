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
| E-13 | While a runtime uses a key, `account.state` is the key's state, and it is read only at a check: `AgentRuntimeSignInReader.read` uses `statusOf`; `auth-changed` only calls `state.refresh()` (`AgentRuntimesManager.vue:67`) | code | Read |
| E-14 | **Reproduced (P-1), Codex 0.179.0, temporary home, local recorder, no real key or call.** `openai` to a key: code -32600, ``failed to load configuration: Cannot change this thread's model provider from `openai` to `autobyteus_key_aaa` on resume.``, no `data`. Key to another key, and key to the sign-in: `data.type` = `modelProviderNotConfigured` (recognized today). Same provider: resumes. No provider call in any case | `probes/codex-provider-change-refusal-probe.mjs` (`node <file>`) | Reproduced |
| E-15 | Every start and restore of every run (standalone, member, delegated) goes through `AgentRunManager.beginActivation` (`agent-run-manager.ts:126`; callers: `standalone-agent-run-lifecycle-service.ts:250,307,369,382`, `configured-agent-activation-planner.ts:137,190,192,195`). `new` is also a runtime switch and a renewal; `platform_restore` continues a saved session. `onPublished` is called once the agent has started | code | Read |
| E-16 | A run's memory folder already holds small per-run records of this kind: `seen_tool_names.json`, `seen_skill_versions.json` (tolerant read, atomic write). Memory sync copies all files; deletion removes the folder | `seen-tool-names-store.ts`; `local-memory-export-scanner.ts` | Read |
| E-17 | The current choice is also read outside the route of a run: the model lists of Claude, Grok and Antigravity (`processNodeRelayAccess`), and through them the saved-model check before a restore (`run-model-selection-refusal.ts:45`) and Antigravity's check at every start (`agy-agent-run-backend-factory.ts` `assertAvailable`). Codex's shared app-server does not depend on it (`codex-app-server-launch-config.ts:109`) | code | Read |
| E-18 | Before autobyteus-779 Claude already had an API-key mode (`CLAUDE_AGENT_SDK_AUTH_MODE`), moved to `AUTOBYTEUS_CLAUDE_AUTH` by `20261220_label_saved_keys`. So old Claude runs can belong to a key | `label-saved-keys-migration.ts` | Read |

Correction, 2026-12-21: E-9 holds for the failing Codex run only. The first report's "nothing was billed" was too broad (E-10, E-11).

## Answered

- The founder changed the setting himself, without knowing what it did. He set it back at 09:12; the settings file shows sign-in for all.
- Codex's refusal: reproduced (E-14).
- Claude's silent change: observed live for one process (E-10) and read in code (E-6); not reproduced in isolation. The implementation starts with a failing test for it.

## Supplements

| Artifact | Purpose | Status |
| --- | --- | --- |
| `product-design-request.md` | The brief and the founder's corrections | Done |
| UI/UX spec, design repository `personal` at `5c963ffdfcc9a8a12e4cadff53c448a7946ec466`, `tickets/done/runtime-account-choice-888/` | The Account cell and its question | Approved; Product-owned |
| `probes/codex-provider-change-refusal-probe.mjs` | P-1, Codex's exact answers | Used by AC-009 |
| `founder-agent-runtimes-page.png` | The page of the incident | Evidence |

## Can one conversation change its account? (2026-12-21, at the founder's request)

| ID | Runtime | Finding | How |
| --- | --- | --- | --- |
| E-19 | Claude | Sign-in -> key -> sign-in continues the same session. The whole conversation, thinking signature included, went to the relay with the key; Anthropic refused the test key for its monthly limit, so its answer on a key is known only from the live run (E-10 to E-12) | P-4 |
| E-20 | Antigravity 1.6.1 | Both directions continue the same conversation; the whole history is sent on the key, without thought signatures. Google's own answer on a key is unproven: the test key has no quota (429 for six models), so a local answer stood in | P-3 |
| E-21 | Antigravity | The Gemini 4 Neon, Carbon and Hydrogen models exist on both accounts; Claude and Helium models only on the sign-in, Argon and Gemini 3.x only on a key | P-2, `agy models` |
| E-22 | Grok 2.0.25 | **A signed-in Grok never uses the key as we pass it today** (`XAI_API_KEY`): nothing reaches the relay, the sign-in is used, and the page says "Billed to API". Documented: the stored session comes before `XAI_API_KEY` | P-3 with and without `prefer-key`; Grok user guide 02, "Auth Precedence" |
| E-23 | Grok | `GROK_CONFIG` cannot change that (its allowlist drops auth and model tables); four ways tried | P-5; user guide 05 |
| E-24 | Grok | With its own `GROK_HOME` a Grok on a signed-in Mac uses the key (models and responses 200). Its sessions are then in another folder, so a conversation needs a handover | P-4 |
| E-25 | Codex | Refuses (P-1): handover | P-1 |

Founder's decision, 2026-12-21: keep the switch; where a runtime cannot continue the session, hand over as a runtime switch does. SR-002 (an account kept per run) is withdrawn.

| ID | Finding (architecture, 2026-12-21) | Source |
| --- | --- | --- |
| E-26 | Grok 2.0.25 opens a session of another `GROK_HOME` with `Path not found.`, `data.code` `FS_NOT_FOUND`: exactly what `isMissingSession` (`grok-build-session-profile.ts:100`) turns into a lost session. The first folder still opens it | Probe with two temporary folders, a made-up key and a local server |
| E-27 | The handover of a lost session covers standalone and application runs (`renewLostSession`) and members (`beginMemberSessionRenewal`), with the steps of the runtime switch | code |
| E-28 | A quiet stop exists (`tryPrepareAgentRunTerminationIfQuiescent`): refused while a turn, queued input, an interrupt or a background task is open; used by the idle shutdown and the in-place switch | `agent-run-termination.ts:65` |
| E-29 | Codex resumes with `thread/unsubscribe` first, so a conversation still loaded in the shared app-server also gets the refusal (F-43 of autobyteus-779) | `codex-thread-manager.ts:267` |

## Removing the choice (2026-12-21, after the founder's decision; code at `d889273f4e`, which includes `origin/personal` `0ba72e1eaa`)

| ID | Finding | Source |
| --- | --- | --- |
| E-30 | The choice is read in two places only, `routeFor` and `processNodeRelayAccess`; both already answer "direct" for `sign-in`. Relayed nodes are decided before it | `provider-relay-access.ts:162`, `provider-relay-process-access.ts:31`; `git grep` |
| E-31 | On a node that is not relayed only DeepSeek Harness still needs a key's relay. A run's key ID is read only by Codex's provider name | `routeFor`; `git grep keyId` |
| E-32 | The page takes `auth` on any row as "not relayed" and then reads the key list for DeepSeek's label | `AgentRuntimesManager.vue:103-116` |
| E-33 | `20261220_label_saved_keys` writes `AUTOBYTEUS_CLAUDE_AUTH=api-key` for Claude's old mode. It is released, in v1.5.20-beta.5 only. A same-ID repair reaches only installations that have not run it | migration; `released-migration-order.json`; `git tag --contains deafd36340`; migration guideline, "Correcting a released migration" |
| E-34 | About 15 live suites give a test-owned Claude its key through `AUTOBYTEUS_CLAUDE_AUTH=api-key` | `git grep` in `tests/` |
| E-35 | **P-6:** a test-owned Claude 2.1.353 with `ANTHROPIC_BASE_URL` and `ANTHROPIC_AUTH_TOKEN` reports `loggedIn: true` and sends `/v1/messages` to that address with the pass as its bearer, without the OAuth beta. The sign-in route leaves both variables in place (`buildClaudeSignInSpawnEnvironment`) | `probes/claude-on-a-test-address-probe.mjs`; code |
| E-36 | A Codex conversation from a key is recognized on the sign-in (P-1; `assertCodexConversationProvider`). The refusal that is not recognized (E-8) can still happen without the choice: a sign-in conversation on a node that becomes relayed asks for provider `autobyteus_relay` | P-1; `codex-relay-provider.ts`; the relayed case read in code, not run |
| E-37 | Model Routing: AutoByteus's own runtime, with every provider that has a key, is in the report the router chooses from. Routing and auto-approve are off by default; then a card proposes the switch. That a real limit leads to the own runtime was not tested | `available-agent-runtimes-service.ts:208,316`; `docs/model-routing-contract.md` |
