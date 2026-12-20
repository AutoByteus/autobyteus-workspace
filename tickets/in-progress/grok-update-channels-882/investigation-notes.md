# Investigation Notes

## Investigation Meta

- Package identifier: `grok-update-channels-882`
- Request / ticket: Task autobyteus-882, Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`
- Workspace root: `/Users/normy/autobyteus_org/autobyteus-worktrees/grok-update-channels-882`
- Repository mode: `Git`; branch `codex/autobyteus-882-grok-update-channels`
- Resolved base: `origin/personal` @ `d206c7f151` (fetched 2026-12-20, no newer commit)
- Finalization target: `origin/personal`
- Bootstrap result: done; blocker: none
- Second part (from SR-006): workspace `/Users/normy/autobyteus_org/autobyteus-worktrees/grok-2-agent-runs-882`, branch
  `codex/autobyteus-882-grok-2-agent-runs`, base `origin/personal` @ `d82f742a4e` (the merged first part)
- Current solution revision ID: `SR-017`
- Authorities read (2026-12-20): `references/requirements-engineering.md`, `finding-the-cause.md`, `ticket-scope.md`,
  `project-documents.md`, `handoff.md`; design gate: `references/design-principles.md`, root `DESIGN.md`
  For the second part all were read again, with `TESTING.md` and `RELEASE.md`
- Investigation status: complete, except the scale in U-3, and U-4 and U-6. The signed-in turn shows them

## Initial Request And Clarifications

- Original request: the Task's description (problem, start points, constraints). Its one comment: same team and runtime
  choices, no new launch.
- User-supplied facts: the page showed "Up to date" while Grok was "reportedly on 1.x"; the earlier version and channel
  were unknown. `grok update --channel unified` in the terminal switched to 2.0.25; after that the page shows 2.0.25,
  "Up to date". The two screenshots are private and are neither copied nor quoted here.
- Constraints: no touching the founder's tools, accounts, settings or sessions; no paid calls; no release or deployment;
  no silent channel switch; keep deliberate channel choices.

## Cause

**"Up to date" was right for the channel and left the channel out.** Grok 1.x on its default `stable` channel answers
`grok update --check --json` with its newest *stable* version and `"channel":"stable"`. AutoByteus reads the version
and drops the channel (`grok-agent-runtime-strategy.ts:22-32`), so the page says "Up to date" without saying for what.
Grok 2.x is published only on another channel, `unified`. Neither `grok update --check` nor `grok update` mentions it on
`stable`. The vendor now gives `unified` to new installs, so a user who installed earlier never learns of it.

| Possible cause | Verdict | How it was established |
| --- | --- | --- |
| Normal per-channel behavior, told without its channel | **The cause** | `Reproduced`: the probe below, with a fresh stable install |
| Stale or failed check | Ruled out | The vendor answers live; a failed check shows "Check failed", not "Up to date" (`agent-runtime-status-service.ts:329-333`). The founder's `version.json` shows a check on 2026-12-20, stable 1.0.116 |
| AutoByteus checks another binary than the terminal | Ruled out for this computer | Read-only: `grok` on PATH is one install (`~/.local/bin/grok` → `~/.grok/bin/grok`). Runs, checks and updates share `grokBuildCommand()` (`grok-build-launch-profile.ts:40`). The running server's environment was not inspected |
| A genuinely missed update on the own channel | Ruled out | 1.0.116 was the newest stable version that day (public feed) |

The earlier version was most likely 1.0.116: it is the last 1.x download in `~/.grok/downloads` and the vendor's own
record of the switch names it. This is an inference from files, not something seen on screen.

## Grok 2.x Agent Runs

Second part, investigated 2026-12-20. Paths are under `autobyteus-server-ts/src/` unless they start with another folder.

### Why No Agent Starts

After a session opens, AutoByteus waits up to 15 s for Grok's message `_x.ai/mcp/server_status` "ready"
(`agent-execution/backends/grok/grok-build-mcp-readiness.ts:4`, `acp/session/acp-agent-session.ts:162`). Grok 2.x connects
to our tool server and reads the tools, but never sends that message. `Reproduced`; the same wait is in every released version.

| Grok | Our tool server | `server_status` | Other Grok messages | `tools/list` asked on our server |
| --- | --- | --- | --- | --- |
| 1.0.116 | works / unreachable | ready / unavailable | `mcp/list`: ready / unavailable | Yes / No |
| 2.0.25 | works / unreachable | **never / never** | `mcp_initialized` sent and `mcp/list` "ready" **in both cases** | Yes / No |

Only the last column is right everywhere. It is a fact on our side, so no later Grok version can misreport it.

### Why Testing Did Not Find It

1. I had put agent runs on Grok 2.x out of scope (FU-002). So the tests proved that the button switches, and nobody asked
   whether agents run afterwards. That was my mistake: offering a version says it works.
2. Every automated Grok test uses a fake Grok that always sends the 1.x "ready" message
   (`tests/fixtures/grok-acp/fake-acp-agent.mjs:72`, `scripts/tests/fixtures/fake-grok-acp.mjs:34`). It stays green whatever the
   real Grok does.
3. The live tests need a sign-in and run on request; the release smoke check runs only the installed Grok, after the merge.

A real Grok needs **no account** to run whole turns: with an API key variable and `GROK_XAI_API_BASE_URL` pointing at a local
server that plays the model, both versions do everything. It is also the environment of our relayed nodes. So a real test
before the merge costs nothing.

### Grok 2.0.25 Compared With 1.0.116

Real programs, throwaway homes, `env -i`, local model stand-in, no account. All `Reproduced`. Outputs in
`evidence/grok-2-agent-runs/`.

| Subject | Finding | Evidence |
| --- | --- | --- |
| First message right after `tools/list` was answered | The request to the model already offers our tools, on both. On 1.x the request is byte-for-byte as long as with waiting for "ready", which comes 40-50 ms later | `first-prompt-1x-*`, `tool-calls-*` |
| When `tools/list` comes | 2.x: around the answer to session open or load, also with an empty list. 1.x: shortly after | same |
| MCP protocol | 2.x asks for 2025-11-25 and accepts our 2025-03-26 and the held GET stream | `mcp-protocol-2x` |
| Tool calls, file edits, exit codes, our MCP tool | 2.x shows its model other tool names, but reports calls to us with the 1.x names and shapes | `tool-calls-approvals-2x` |
| Approve, deny | As 1.x | same |
| Stop | As 1.x (`cancelled`) | `stop-2x` |
| Background command that ends later | Grok starts a turn itself, but **2.x names its prompt differently at the start and at the end, and sends its text in another frame**. Corrected on 2026-12-20 (CR-004): this row said "announced as on 1.x", read from a recording whose IDs were all `<id>`. The names, the order, two commands, Stop and a waiting message: design, Data Contract | `self-started-turns-1x`, `self-started-turns-2x` |
| Other turns Grok starts itself (AR-009) | On 2.x a goal ends as `notifications-goal-<uuid>`; `/loop` is a watched background command and ends like one. On 1.x also `notifications-<uuid>` (monitor) and `subagent-completed-<uuid>` (schedule); its scheduled work and a typed `/goal`'s planner run in sessions of their own. The client's prompt is a bare uuid on both. The 2.0.25 program contains further kinds, so no list can be complete | `self-started-turns-1x`, `self-started-turns-2x`, `review-self-started-names` |
| A message during such a turn (AR-010) | `AgentRun` held it until the turn ended; Grok's next goal turn mostly came first: 10 of 17 messages overtaken, one by 34 turns. Grok queues a `session/prompt` sent during its own prompt and runs it next, on both versions. With a prototype that sends it at once, 0 of 36 overtaken, two messages run in order, Stop ends all, the goal goes on | `review-goal-waiting-message`, `join-own-turn` |
| Switched-off Grok tools, workspace skills, instructions, model | As 1.x with our exact launch settings | `launch-settings-*` |
| Compaction | Works. A manual `/compact` now also sends `auto_compact_started`, so our label says "automatic" | `compact-2x`, `turn-totals-2x` |
| Missing session; signed out | The same answers as 1.x | `missing-session-2x`, `usage-limits-fake-login-2x` |
| **Restoring a 1.x conversation on 2.x** | History and tools are there, **the instructions are gone** unless the session meta is sent again. Sent again in all other cases, they stay once, not doubled | `restore-*`, `instructions-after-restore` |
| 2.x conversation on 1.x | `FS_NOT_FOUND`, which our lost-session handling already covers | `2x-session-on-1x` |
| **Reasoning effort** | 2.x prints "`--reasoning-effort` has no effect on Grok's background service" and uses its default. Set as the session option `reasoning_effort`, it works on both, new and restored | `model-and-effort` |
| **Model** | `--model` counts only for a new session. A restored one keeps its own model on 1.0.41, 1.0.116 and 2.0.25 (found by the Architecture Reviewer). The session option `model` works everywhere, but **1.0.41 and 1.0.44 then drop the instructions**; 1.0.48 and later keep them | `review-restored-model`, `session-options` |
| **Effort after a model change** | 1.0.48 and 1.0.116 keep the old effort, even one the new model does not offer; 2.0.25 keeps it when the new model offers it. Each model's efforts and default are in `models.availableModels[]._meta` of the answers to new, load and resume, also through the ACP library | `review-effort-after-model-change`, `model-state-sources` |
| Values Grok does not offer | Unknown model, or an effort the model does not list: refused with `-32602`, nothing changes. After a model change the answer names the new model's efforts. `--model` with an unknown model: 1.x silently takes another, 2.x refuses the session | `session-options` |
| Switches for more usage | `x.ai/turnUsage`, `x.ai/generationTotals` give one more turn total, nothing per call | `usage-switches-2x` |
| **Token usage** | 2.x sends `response_completed` only for calls that use a tool, **with zeros**. `turn_completed` carries the right total (input includes cached, number of calls). A stopped turn without a finished call carries none, on both. On 1.x the per-call reports add up to the total | `turn-totals-*` |
| **Usage limits** | `_x.ai/billing` does not exist on 2.x. `_x.ai/account/usage` does: `{"kind":"modelEndpoint"}` with an API key, "noLogin" when signed out. An invented login is refused, so the plan's answer stays unseen. The program names the kinds `planUsage`, `managedByTeam`, `apiKey`, `modelEndpoint`, `noBillingData`, and the fields `period`, `usedPercent`, `resetsAtMs` | `billing-relayed-key-*`, `usage-limits-fake-login-*` |
| Relayed node with an API key | Session and turns work | `billing-relayed-key-2x` |
| Relayed node with a login token | "Authentication required" for an invented token, on both versions. Never proven with a real one (known from autobyteus-581) | earlier probe |
| Start time | 2.x starts a background service: 3 to 7 s to the first answer on a busy machine, 1.x under 1 s | all |

An older recording has a stopped 1.x `/compact` whose total repeated the previous turn's
(`tests/fixtures/grok-acp/compaction-cancel-manual.jsonl`). 1.0.116 no longer does that, but totals must not be used
where per-call reports have numbers.

### The Official SDK

The user asked on 2026-12-20 whether Grok's official SDK is much easier to integrate than ACP. Tried: `@cursor/sdk` 1.6.1
(2026-12-18), in a throwaway folder, without an account. Answer: no (requirements DEC-014).

| Subject | SDK 1.6.1, local agent | ACP with Grok 2.0.25 |
| --- | --- | --- |
| **Agent instructions** | `systemPrompt` (replace or append). "Server-side access is enabled per account. Without it, the first `send` fails" (`options.d.ts`). Vendor staff, 2026-10-19: "isn't open to external accounts yet", no waitlist; advice: a rule file in the workspace. Not possible for us: many agents share one workspace | `_meta.rules`, documented in Grok's built-in guide without a condition; `Reproduced` with an API key |
| Approvals | Yes: `local.onToolApproval` (shell, write, delete, outside reads, MCP). The public docs still say there is none | Yes |
| Our tools over HTTP, stop, resume, background work, compaction | Yes by its types; compaction even starts and ends clearly | Yes, `Reproduced` |
| Change model and effort on resume | Yes (`send({ model })`) | Yes, through session options |
| Tokens | One `usage` per turn, "enabled per account"; nothing per call | Turn total |
| Sign-in | Its own API key or its own browser login; the installed Grok's login is not used | The installed Grok's login |
| Grok 1.x, and conversations made with the installed Grok | No | Yes |
| xAI key, relayed nodes | No: the agent loop runs on the vendor's servers (`agent.v1.AgentService`), no xAI address (`sdk-without-account.txt`) | Yes, `Reproduced` |
| Tests without an account | No: nothing runs before the vendor's service answered | Yes |
| Stability | 28 releases from June to 2026-12-03; tool arguments and results "not stable" | Protocol with a version |
| Shipping it | "All rights reserved", terms of service; 46 MB installed; no Windows on ARM; usage reports to the vendor without a switch we found | The user installs Grok |
| Code | A new backend. Ours for the Claude SDK: about 5,600 lines of backend and 1,400 of client | Grok's own part: 780 lines. The shared part (about 2,600) serves DeepSeek Harness too and stays |

### Code Facts For The Design

| Place | Fact |
| --- | --- |
| `agent-tools/mcp/agent-tools-mcp-method-dispatcher.ts:82-98` | The one place that answers `tools/list`, in one step, for a known run session |
| `agent-tools/mcp/agent-tool-mcp-run-session-id.ts` | The session ID derives from the run ID, so a reopened run uses the same one |
| `acp/backend/acp-agent-run-backend.ts:232` | A reopen ends the old process completely before the new one starts |
| `acp/session/acp-session-launcher.ts:145-163` | Session meta goes only to `session/new` |
| `acp/acp-agent-session-profile.ts:106` | `configSelection` exists; Grok returns nothing, DeepSeek Harness sends model and effort |
| `runtime-management/acp/acp-agent-launch-profile.ts:22` | `reasoningEffort` in the launch request; only Grok reads it |
| `token-usage/pricing/token-cost-calculator.ts:71` | The price step is chosen from the record's input tokens |
| `token-usage/projections/token-usage-run-fold.ts` | `per_turn` records without special kinds go through the general path already |
| `runtime-management/acp/acp-discovery-handshake.ts:76-78` | A Grok refusal ("method not found") becomes a general "failed"; the caller can't tell |
| `acp/session/acp-agent-session.ts` | 493 lines; the limit is 500 |

### Unknowns

| ID | Description | Handling |
| --- | --- | --- |
| U-3 | The signed-in plan answer of `_x.ai/account/usage`: **read on 2026-12-20** (user's permission, DEC-013; `usage-limits-signed-in-2x.txt`). Still open: that `usedPercent` runs to 100, since it was 0 | After the signed-in turns, compare the value with `grok usage`, before the tag |
| U-4 | Whether the real xAI service makes 2.x report numbers per call. 2.x reports only calls that use a tool, so with numbers the design's rule would lose the last call of each turn (AR-003; my earlier note was wrong) | The first signed-in run compares; a difference returns to design |
| U-6 | Whether a signed-in 2.x accepts an agent's instructions, as it does with an API key | The first signed-in run |
| U-5 | A later Grok may read the tool list only on first use | Then starts fail with the clear message, and the new test shows it before a merge |

## Source Log

| Date | Type | Source | Finding |
| --- | --- | --- | --- |
| 2026-12-20 | Web | docs.grok.com/build/whats-new | 2.x is on the opt-in `unified` channel. Switch: `grok update --channel unified`. Back: `grok update --legacy-stable`. An organization-managed team needs its admin first. Settings, sessions and sign-in stay |
| 2026-12-20 | Web | docs.grok.com/build/overview (docs.x.ai redirects to it) | The install command for new users is already the unified script |
| 2026-12-20 | Web | Public version files | `x.ai/cli/stable` 1.0.116; `/alpha` 1.0.117; `/enterprise` 1.0.100; `x.ai/cli/unified/latest` 2.0.25. The vendor's own unified config names `https://x.ai/cli/unified` as its source, `auth = "anonymous"` |
| 2026-12-20 | Web | npm `@xai-official/grok` | `latest` 1.0.116, `alpha` 1.0.117; no 2.x |
| 2026-12-20 | Code | `src/runtime-management/agent-runtimes/**`, `agent-runtime-installs/**`, GraphQL type, page row | See Technical Facts |

| 2026-12-20 | Web | docs.grok.com/build/agents-window/sdk/typescript and `/changelog` | SDK options, limits, releases |
| 2026-12-20 | Web | forum.cursor.com/t/175262 | Staff on `systemPrompt`: not open to external accounts; `AGENTS.md` or a project rule instead |
| 2026-12-20 | Package | `@cursor/sdk` 1.6.1: `options.d.ts`, `agent.d.ts`, `run.d.ts`, `messages.d.ts`, `LICENSE.md` | The table in The Official SDK |
| 2026-12-20 | Program | The guide inside Grok 2.0.25 ("Agent mode (ACP) and IDE integration") | ACP is for "IDEs, SDKs, eval harnesses, and custom apps"; `rules`, `yoloMode`, the options `model` and `reasoning_effort` are documented |

## Runtime And Probe Findings

All under `env -i`, in throwaway homes, with no credential. Reproduction: `probes/grok-channels-probe.sh` (under a
minute); its output: `evidence/grok-channels-probe-20261220.txt`.

| Scenario | Observation | Established |
| --- | --- | --- |
| 1.x on stable, check | `latestVersion` 1.0.116, `updateAvailable` false, `channel` "stable", exit 0 | `Reproduced` |
| 1.x on alpha, or pinned with `GROK_UPDATE_CHANNEL` | The answer names that channel (`alpha`, `enterprise`) and its version | `Reproduced` |
| 1.x JSON on stdout | Only the JSON; other text goes to stderr | `Reproduced` |
| 2.x on unified, check | `latestVersion` 2.0.25, exit 0, **no `channel` field** | `Reproduced` |
| `grok update --check --channel unified` | Refused: "--channel unified takes no --check". Grok cannot check another channel; the public version file can | `Reproduced` |
| Offline | 1.x: exit 0 with `error` text; 2.x: exit 1. Both already become "Check failed" | `Reproduced` |
| 1.x signed out, `grok update --channel unified` | Refused, nothing changed: "…sign in with `grok login` and try again" | `Reproduced` |
| 2.x, `grok update --legacy-stable` | Back on 1.0.116, also signed out | `Reproduced` |
| 1.x signed in, `grok update --channel unified` | Downloads and switches | Founder's own terminal; not repeated here (needs an account) |
| AutoByteus's commands on 2.x | `--version`, `models` ("You are not authenticated."), `login --oauth`, `agent --no-leader stdio` `initialize` answer as on 1.x | `Reproduced`, signed out only |

- Temporary diagnostics: none in the source. The throwaway homes under `/tmp/ab882` were removed.

## Technical Facts

| Place | Today | Meaning for the change |
| --- | --- | --- |
| `agent-runtime-strategy.ts:30` | `readLatestVersion(executable): Promise<string>` | The answer has no room for a channel |
| `grok-agent-runtime-strategy.ts:22-32` | Reads `latestVersion` and `error` only | The channel is lost here |
| `agent-runtime-installer.ts:31`, `user-installs.ts:21-23`, `agent-runtime-node-installs.ts:120-122` | Port `readNewestVersion` returning a string; user installs ask the strategy, node installs ask npm | Same return shape for both |
| `agent-runtime-status-service.ts:220-229` and `325-333` | The same "compare and set the state" written twice, page check and background check | A new fact would have to be written in both |
| `agent-runtimes.ts:39-43, 132` | `AgentRuntimeUpdates { state latestVersion }` | Where the page gets update facts |
| `AgentRuntimeRow.vue:33-35` | `UP_TO_DATE` → "Up to date" | Where the text misleads |
| `AgentRuntimeRow.vue:67` | Precedent for "do this in a terminal", with a form for another node's computer | Same pattern |
| `agent-runtime-status-service.ts:234-250` | `listUpdateStates()` feeds notifications and automatic updates from version and state only | Unchanged, so another channel can never notify or update |
| `agent-runtime-status-service.ts` | 491 lines; the project keeps files under 500 | Merge the two copies instead of adding lines |
| `DESIGN.md` rule 10 | The node's GraphQL is one release with the app, a clean cut | No compatibility path needed |

### The same defect in the other runtimes?

| Runtime | Newest version from | Same defect? |
| --- | --- | --- |
| Claude | The channel in the user's Claude settings, else `latest` | No. The default is the newest channel; `stable` applies only to a user who set it |
| Codex | GitHub's latest release | No. Only prereleases are newer |
| Antigravity | The vendor's one manifest | No channels |
| DeepSeek Harness | npm `latest` | No. It is the channel the vendor gives everyone |
| Grok on a node that installs its own runtimes (server image) | npm | The status is right for what the node can install. npm has no 2.x, so there is no supported way there: follow-up FU-001 |

## Structural And Payload Surfaces

- Structural: one internal port's return type, one optional part of a GraphQL view type, one page row.
- Payload: two locale files, tests, three documents, the glossary.
- Confirmed absent: stored data, migration, security boundary, deployment, new owner.

## Persisted Data And State Facts

None. Update facts live in memory and are read again by each check.

## Assumptions, Unknowns And Risks

| ID | Type | Description | Status |
| --- | --- | --- | --- |
| R-1 | Risk | The vendor may move or rename the channel or its public version file. The page then shows the channel without the note | Accepted: no wrong statement results |
| U-1 | Unknown | A signed-in agent run on Grok 2.x was not tested: it uses an account and quota | Became the second part; see U-3, U-4 |
| U-2 | Unknown | Which accounts or organizations the vendor lets switch. Its own command answers that | Accepted; the note links to the vendor's page |

## Supplemental Artifacts

| Path | Purpose | Status |
| --- | --- | --- |
| `probes/grok-channels-probe.sh` | Reproduces the cause with real Grok installs | Current |
| `evidence/grok-channels-probe-20261220.txt` | Its output | Current |
| `evidence/grok-2-agent-runs/finding-20261220.md` | The first finding, after the release smoke check | Current |
| `probes/grok-2-agent-runs/agent-session-local-model.mjs` | A whole agent session with a real Grok and a local stand-in model: tools, approvals, stop, restore, totals | Current |
| `probes/grok-2-agent-runs/model-and-effort.mjs` | Which model and effort reach the model | Current |
| `probes/grok-2-agent-runs/session-options.mjs` | Every case of setting model and effort on an open session, and whether the instructions stay | Current |
| `probes/grok-2-agent-runs/model-state-sources.mjs` | Which answers name each model's efforts and default | Current |
| `probes/grok-sdk/sdk-without-account.mjs`, `evidence/grok-sdk/sdk-without-account.txt` | What the official SDK does without an account | Current |
| `probes/grok-2-agent-runs/review-two-runs-2x.mjs`, `evidence/grok-2-agent-runs/review-*.txt` | The Architecture Reviewer's own runs | Reviewer's |
| `probes/grok-2-agent-runs/usage-limits-fake-login.mjs` | Usage limits with an invented login | Current |
| `probes/grok-2-agent-runs/usage-limits-signed-in.mjs` | The plan's usage limits from a signed-in Grok, 0 tokens, texts masked | Current; needs the user's permission |
| `probes/grok-2-agent-runs/self-started-turns.mjs` | Turns Grok starts itself, seventeen cases on 2.x and eleven on 1.x, each uuid with its own label | Current |
| `probes/grok-2-agent-runs/join-own-turn-prototype.patch` | Prototype of SR-017's turn rule and join, with five cases through the real server. On 908fa3303c | Current |
| `probes/grok-2-agent-runs/review-goal-waiting-message.patch` | The Architecture Reviewer's prototype and measurement of SR-016 | Reviewer's |
| `probes/grok-2-agent-runs/acp-mcp-probe-fake-key.mjs`, `acp-mcp-probe-signed-in.mjs` | Grok's messages with the tool server reachable and not | Current; the second needs a signed-in Grok |
| `evidence/grok-2-agent-runs/*.txt` | Their outputs, session IDs removed; each names its case in the first line | Current |

## Architecture Investigation Findings

- The scripted Grok CLI in the tests already answers `"channel":"stable"`
  (`tests/fixtures/agent-runtimes-fake-cli.mjs:277`). Once the channel is used, every test that checks this fake asks
  for the public unified version, and both fetch stubs pass unknown URLs to the real network
  (`tests/e2e/helpers/agent-runtimes-e2e-harness.ts`, `autobyteus-web/tests/e2e/fixtures/agent-runtimes-vendor-sources.mjs`).
  Both stubs need a Grok source.
- `readLatestVersion` has five implementations and one caller (`user-installs.ts:22`); `readNewestVersion` has two
  implementations and two callers (both in the status service).
- No other reader uses the page's `updates` object: notifications and Model Routing's "Agent runtimes now" read other data.
- The "Update checks" card and `update_notifications.md` already name xAI as contacted for Grok, so the extra read
  needs no new disclosure.
