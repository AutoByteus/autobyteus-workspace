# Investigation Notes — runtime-accounts-498

## Investigation Meta

- Package: `runtime-accounts-498` (Project Task `autobyteus-498`)
- Author: Solution Designer, 2026-11-16
- Worktree / branch: `/Users/normy/autobyteus_org/autobyteus-worktrees/runtime-accounts-498`, `codex/runtime-accounts-498`
- Base: `origin/personal` @ `1e8b6e5d0a` (fetched 2026-11-16). Finalization target: `origin/personal` (only if a build Task follows).
- Authorities read: `requirements-engineering.md`, `finding-the-cause.md`, `ticket-scope.md`, `handoff.md` (skill references); `DESIGN.md`, `TESTING.md` (headings and the credentials/environments rules).
- How findings were established: **Read** (code, vendor docs, terms), **Reproduced** (CLI probes in empty temp folders, E-06). No sign-in, sign-out, logout or real-account action was run; the founder's real Claude, Codex, Grok and Antigravity stores were not read or changed. Nothing was sent to any provider.
- **Not legal advice.** Terms are quoted as published on 2026-11-16.

## SR-002 Update (2026-12-21) — read this first

Code read @ `37759a4616`. Where this section differs from the November text below, this section holds.

**Direction (2026-12-20/21).** The user wants several personal subscription accounts per provider with a simple manual switch, Claude Code first; no automatic rotation. autobyteus-779 (Key Vault server) is done. The API-key route is autobyteus-773. His reason: each time a subscription runs out he has to sign in to another account in a terminal.

### Provider Terms (2026-12-21)

Exact wording: `evidence/terms-excerpts-2026-12-21.md`.

| Provider | Changed since November? | Several own accounts, chosen by hand | Automatic switch at a limit | Sign-in inside AutoByteus |
| --- | --- | --- | --- | --- |
| Anthropic | Usage Policy reissued (Dec 8, 2026), same clauses; legal page the same | The mechanism is documented ("Useful for running multiple accounts side by side"). Whether doing it to pass a limit is acceptable is **not stated** (U-1) | No | No, without approval |
| OpenAI | No | Not stated; circumventing rate limits is forbidden | No | Allowed for a local or open-source app; shipped |
| Google | **Yes, rewritten** | Not stated; wrapping the unmodified Antigravity is now permitted; pooling across users is not | Not stated any more; treated as No | No login command exists |
| xAI | No | Not stated; circumventing rate limits is forbidden | No | No restriction found; shipped |

### Corrections To The November Findings

1. Antigravity: "wrapping is not supported" (T-G1) no longer holds; Google rewrote its FAQ. FU-001 needs reassessment.
2. E-07: a Claude conversation **can** be found from another account's folder when both share the `projects` folder (E-11).
3. "Do not build without written approval" for a manual switch was a recommendation, not a term. The Anthropic wording has not become more permissive since; the feature is narrower now (no prompt at a limit, no automation), and the open point goes to the user as D-1 and D-2.

### Findings

- **E-09 Sign-in or API key (Read).** `runtime-auth-setting.ts`: `AUTOBYTEUS_CLAUDE_AUTH` = `sign-in` or `api-key`, read when a run starts, shown as a choice in the Account cell of `AgentRuntimeRow.vue`. Replaces E-03. With sign-in, `buildClaudeSignInSpawnEnvironment` copies the server's environment and removes API-key variables only; an inherited `CLAUDE_CODE_OAUTH_TOKEN` stays and would outrank an account folder.
- **E-10 An agent's Claude process stays open between messages (Read).** `ClaudeSession` keeps one process until the run closes ("There is no idle timer in the session itself", `docs/modules/agent_execution.md`). The environment is resolved when it opens. So a switch reaches an existing conversation only by closing the idle process and reopening the session with `resume`. Background tasks live in that process.
- **E-11 Reopening a conversation from another folder (Reproduced, 2026-12-21, Claude Code 2.1.353, synthetic conversation, no sign-in).** Folder a owns it; b shares a's `projects`; c is empty. `claude -p --resume <id>`: a and b "Not logged in · Please run /login" (conversation found); c "No conversation found with session ID". Not proven: a real reply under a second signed-in account (ASM-001). Anthropic does not document sharing `projects`.
- **E-12 Usage-limit stop today (Read).** The failed-turn card shows "{{runtime}} usage limit reached", the reset time, Continue and Switch model (`TurnFailureSegment.vue`, `turnFailure.ts`). Replaces E-05's first point.
- **E-13 Folder protection (Read).** `computer-folder-refusals.ts` refuses to share `.claude`, `.codex`, `.grok` and similar names; a new account folder has another name and needs the same refusal.
- **E-14 Claude login-token relay (Read).** autobyteus-581, off unless `AUTOBYTEUS_PROVIDER_RELAY_LOGIN_TOKENS=true`. A token from `claude setup-token` is stored as `provider.anthropic.login-token` and attached to a relayed node's calls. The same switch covers Codex and Grok, whose sign-in files are read for each call.

## SR-003 Update (2026-12-21) — all four providers

**Direction.** The user: "Let's do it for all of them. Not next tickets. We do it in the same ticket", with a design pattern for the differences between providers, an investigation of each one, and the data contract. Programs checked: Claude Code 2.1.353, codex-cli 0.179.0, Grok 2.0.25, Antigravity 1.6.1, on macOS. Every probe used new temporary folders, made-up content and, where a model answer was needed, a local stand-in server. No sign-in, sign-out or model call was made on a real account; the default accounts were only asked "signed in?".

- **E-15 A separate sign-in per account (Reproduced).** Replaces E-08's rows for Grok and Antigravity.

  | Runtime | What names the account | What is separate | Default stayed signed in, new account signed out |
  | --- | --- | --- | --- |
  | Claude | `CLAUDE_CONFIG_DIR` (documented for several accounts) | The whole folder | Yes |
  | Codex | `CODEX_HOME` (documented; the folder must exist) | The whole folder | Yes |
  | Grok | `GROK_AUTH_PATH` (named in Grok's guide, chapters 10 and 18; `GROK_HOME` is the documented folder variable) | Only the sign-in file. `grok logout` removed the file it names and left the one in `GROK_HOME` | Yes |
  | Antigravity | `HOME` (it has no variable of its own) | The whole home folder. macOS: its keychain entry is not reachable from another home. Linux: its docs name the system keyring; **not checked** | Yes |

  Antigravity now has `agy login`, `agy logout` and `agy login --status`; the comment "agy has no login command" in its strategy is out of date.
- **E-16 A conversation continues under another account's folder (Reproduced).** An earlier message was present in each case: Codex `thread/resume` with `sessions` shared; Grok `session/load` with the same home and another `GROK_AUTH_PATH`; Antigravity `--conversation` with `conversations`, `brain`, `implicit` and `conversation_summaries.db` shared (the request carried the earlier messages). Without sharing, Codex, Grok and Antigravity all answered "not found". Grok with a linked `sessions` folder failed ("Path not found"), so Grok uses `GROK_AUTH_PATH` and shares nothing by link. **Not proven:** a real reply under a second signed-in account, above all whether OpenAI accepts a conversation begun on another account.
- **E-17 Settings, skills and the agent's commands (Reproduced).** Claude and Codex see linked settings and skills on a second account. Claude's own MCP servers live in `.claude.json`, which also holds the account, so they stay per account. Antigravity runs commands with its own `HOME`, so git found no identity; shell startup files in the account's home that set `HOME` back gave the command the user's real home (zsh on macOS; bash not checked).
- **E-18 The pattern that exists (Read).** `AgentRuntimeStrategy` (`runtime-management/agent-runtimes/agent-runtime-strategy.ts`): one stateless strategy per runtime, used by one status service and one sign-in reader.
- **E-19 Where vendor processes get their environment (Read).** Claude `claude-sdk-client.ts` 332; Codex `codex-app-server-client-manager.ts` 32; Grok `grok-build-launch-profile.ts` `grokLaunch`; Antigravity `agy-agent-run-backend-factory.ts` `launch`, `antigravity-cli-capability.ts` `runCommand`; the status commands `runtime-command-runner.ts`; the sign-in `runtime-process-operation.ts`.
- **E-20 Data contract prototype (Reproduced).** `evidence/data-contract-prototype/walk.mjs`, result beside it: add, state, refusals, use, rename, reload and remove for all four with the real programs. Conversations were kept after each removal.
- **E-21 Architecture reads for the design (Read, code @ `37759a4616`).**
  - a: where processes take their environment: `runtime-command-runner.ts:49`, `claude-sdk-client.ts:192, 327-332`, `codex-app-server-client-manager.ts:40`, `acp-session-launcher.ts:123`, `agy-agent-run-backend-factory.ts:144`.
  - b: Claude opens its process lazily and resumes it; `close()` is final (`claude-session.ts:232-237`, `claude-session-process.ts:42-60`).
  - c: Codex reopens a thread on its client (`codex-thread-manager.ts:76`), ends a runtime whose key was refused (`:177`, `:295`), and turns an unresumable thread into a fresh session at activation (`:193`).
  - d: one rule says whether a run is working (`busy-runs.ts:6`).
  - e: `key_problem` travels from the failure to the card (`external-runtime-memory-writer.ts:52` and the projections).
  - f: the server data folder is refused for folder sharing (`computer-folder-refusals.ts:130`).
  - g: usage, sign-in and the Codex hold are read in the home folder with no account (`available-agent-runtimes-service.ts:266, 289`; `agent-runtime-status-service.ts:282`).
  - h: process singletons reach process-wide facts through an accessor (`provider-relay-process-access.ts`).
- **E-22 Reads after the architecture review (Read, code @ `37759a4616`).**
  - a: a run ends only when quiet (`agent-run-termination.ts:65-77`, `agent-run-manager.ts:229`); the in-place runtime switch uses this (`standalone-agent-run-root.ts:203`, `configured-agent-execution-handle.ts:296`).
  - b: the input owners restore an ended run before posting and renew a lost session (`standalone-root-message-delivery.ts:77`; `standalone-agent-run-lifecycle-service.ts:115, 292, 378`; `configured-agent-execution-handle.ts:190, 420-426`).
  - c: credential variables are removed only for relays, from four private lists (`claude-sdk-spawn-environment.ts:5-13`, `codex-app-server-launch-config.ts:63`, `grok-build-launch-profile.ts:110`, `antigravity-relay-launch.ts:11`).
  - d: one not-signed-in text for failures and start refusals (`runtime-not-signed-in-error.ts:16-33`).
  - e: the failed-turn payload owner, the stored trace and the strict member schema (`turn-failure-payload.ts`, `autobyteus-ts/.../raw-trace-item.ts`, `agent-presentation-message-dtos.ts`).
- **E-23 Reads after round 2 of the architecture review (Read and simulated, code @ `37759a4616`).**
  - a: a run's background-work view has four kinds: `snapshot`, `event-stream`, `unsupported` and `unavailable` (`agent-background-task-view.ts:15-30`, `agent-run.ts:195-203`). Codex is `snapshot` (`codex-agent-run-backend.ts:47`); Claude is `event-stream` (`claude-agent-run-backend.ts:25`).
  - b: `inspectBackgroundWork` leaves every run that is not a snapshot run `unknown` (`busy-runs.ts:13-30`). Its one caller, the busy-run recorder, acts only on `running` (`busy-run-recorder.ts:114-116`).
  - c: the live roots: `LiveAgentRoots.switchAgentRuntime` finds a run's root by `placeOf` (`live-agent-roots.ts:26-31`), built in `run-events-composition.ts:104`, with `live-agent-root-of.ts`. The member runtime switch ends a member through `memberControl(...).tryPrepareTerminationIfQuiescent()` (`team-member-runtime-switch.ts:43`). The team root switch is `root-team-run.ts:386`.
  - d: runs reached by id outside the root input paths:
    - Application input `resolveAgentRun` (`application-execution-scope.ts:218`, `agent-run-service.ts:242`);
    - Application notices (`application-conversation-runs.ts:73`);
    - the Model Router's live shortcut and restore (`model-router-agent.ts:141, 169`);
    - the command coordinator's fallback after standalone roots (`agent-run-command-coordinator.ts:143-147`).
  - e: posts that reach only a running run: direct agent messages (`global-agent-run-message-router.ts:145-173`), background-task notices (`background-task-notice-service.ts:153`), skill-update notices (`skill-update-notice-service.ts:283`) and tool-list notices (`tool-list-update-service.ts:291`).
  - f: runs no root holds already end through the manager's quiescent termination (`agent-run-service.ts:220`, `delegated-run-idle-shutdown.ts:69`).
  - g: module-cycle simulation of the planned imports (`evidence/module-cycles-simulation/`). The first two runs grew the folder cycle groups: `runtime-accounts` importing `config` and `runtime-kind-enum`, and the mover importing `busy-runs` and `AgentRun`. The third, with the placements in the design spec, gave no new reciprocal folder pair and no review finding (exit 0).
- **E-24 First conversation on an added account (DI-001; Reproduced by the implementation engineer, extended by the Solution Designer).**
  - a: IMP-01 (`evidence/IMP-01-first-conversation.mjs`, `.txt`, commit `139ad22cb5`; codex-cli 0.179.0, disposable homes, a local stand-in). Default had no `sessions/`, so Work's `sessions/` was an ordinary folder. Its first conversation could not be resumed on Default ("not found"), and Remove deleted the only rollout. With an empty `sessions/` already in Default, resume worked before and after Remove.
  - b: the cause is the prototype's rule: `walk.mjs:13` links only an existing source, also for the always-shared list (`:16-18`, `:25-26`); `:82` deletes the folder. The SR-005 design kept that rule (Off-Spine "Linking shared entries"; file mapping `link-shared-entries.ts`). Claude's `projects/` and Antigravity's `conversations/`, `brain/`, `implicit/` and `conversation_summaries.db` follow the same rule, so the same loss applies to them.
  - c: SQLite through a link whose target is missing (Reproduced, Python's SQLite 3.51.0, temp folders): the database is created at the link's target, the link stays, and in WAL mode the `-wal` and `-shm` files are created beside the target, not beside the link. The installed `agy` is a native arm64 binary containing SQLite's unix VFS names (`unix-dotfile`, "SQLite format 3"). Not yet run with `agy` itself: the implementation check confirms it.
- **E-25 The failed-turn card's reset and the API-key notice (DI-002, DI-003; Read, and IMP-03 by the implementation engineer).**
  - a: the card reads the reset when it is shown (`TurnFailureSegment.vue:118-126`) from the node's runtime reading. That reading is cached for 30 s per node binding and matched by runtime and model (`nodeRuntimeReading.ts:11, 33-61`). The server reads it on the active account only (`available-agent-runtimes-service.ts:121-134, 256-298`). IMP-03 (`evidence/IMP-03-reset-source.cjs`, `.txt`): Continue on exhausted Work right after a Default failure showed Default's 10:45; a replayed Default failure while Work was in use showed Work's 13:00.
  - b: DEC-010 (`tickets/done/turn-failure-error-and-continue/requirements-doc.md:203`) chose a reset read when shown over one stored at failure: it stays current and needs no limits read on every failure. The record keeps runtime and model "so the reading can be matched".
  - c: UXJ-009 shows "Your accounts aren't used with an API key." only when added accounts exist. The design's UC-010 row said the file is not read in API-key mode, which is right for launches but leaves the page unable to tell.
- **E-26 Source review findings needing design (CR-003, CR-004; Read from `code-review-report.md` and the code).**
  - a: `LateUsageLimitClassification.classify` asks `isModelBlocked(runtimeKind, model)` with no account (`late-usage-limit-classification.ts:5, 60`). The composition reads `readRuntime(kind)` (`run-events-composition.ts:55-58`), which uses `accountForRead`, the active account (`available-agent-runtimes-service.ts:259`).
  - b: UXJ-005 adds "Agents that are working finish on “Y”." while agents work on Y (UI spec line 173). The page had no such fact, and `runningAgentCount` counts idle live runs too.
- **E-27 The base moved (Read, `origin/personal` @ `201d765e88`, 2026-12-21).** 132 commits past `37759a4616`. A trial merge (`git merge-tree`) of `8f27ab23ec` conflicts in 18 files, all in the Agent Runtimes page, its service, GraphQL, clients and tests.
  - autobyteus-888: the founder removed the "Sign-in / API key" choice of the four runtimes; its REQ-009, 010 and 012, AC-016 and AC-021. `runtime-auth-setting.ts` is deleted. On our branch only `runtime-read-account.ts` was written against it; the others are existing readers that 888 already changed.
  - autobyteus-884: "Use previous version" is removed from the same files.
- **E-28 Every vendor program says which account it is signed in to (Reproduced, macOS, 2026-12-21, at the user's request).** `evidence/account-identity/probe.py`, result beside it. Read-only status commands on the default accounts; the script masks every value, so no address was printed or saved. No sign-in file was opened.
  - Codex 0.179.0: `account/read` gives `email`, `planType` and `workspaceName`. The app already makes this call and drops them.
  - Claude Code 2.1.353: `claude auth status --json` gives `email`, `orgName` and `subscriptionType`. The app already makes this call and drops them.
  - Grok 2.0.25: `grok whoami` prints "Logged in as <email>" (0.9 s); "Not logged in" with an empty `GROK_AUTH_PATH`, also exit 0. The app calls `grok models` today.
  - Antigravity 1.6.1: `agy login --status` prints "Signed in as <email>" (0.6 s); exit 1 in an empty home.
  - Not checked: an added second account that is really signed in (ASM-001), Linux, older program versions.
  - The earlier "privacy rule" (requirements Out of Scope, DEC-002) comes from what the available-runtimes tool tells agents (available-agent-runtimes-tool REQ-008). It does not cover the Settings page.
- **E-29 The vendors' own login commands run in a PTY (Reproduced up to the browser step, macOS, 2026-12-21).** `evidence/pty-sign-in/`. Empty homes; the browser was blocked and nobody signed in.
  - `claude auth login` (2.1.353): opens the browser, prints the address, and waits at "Paste code here if prompted >".
  - `agy login` (1.6.1): opens the browser, prints the address, and waits ("Waiting for sign-in to complete...").
  - Not checked: a completed sign-in, and a node without a browser.
  - Read: the app has a PTY terminal (`services/terminal-streaming/pty-session-manager.ts`, `Terminal.vue` with xterm). Its session starts an interactive bash in a folder (`pty-session.ts:80`); it has no way yet to run one given command.
- **E-30 Terms on signing in from inside the app (Read again 2026-12-21; same wording as `evidence/terms-excerpts-2026-12-21.md`).**
  - Anthropic: third-party developers may not "offer Claude.ai login into their own applications" or "collect, store, or intermediate" credentials. The same page says this does not "prevent an end user from signing in to the unmodified Claude Code binary with their own Claude subscription". Whether a button that starts Claude Code's own login counts as either is not stated.
  - Google: wrapping the unmodified Antigravity with a third-party UI is permitted.

## Initial Request And Clarifications

The founder (via `/project_task_manager`, Task `autobyteus-498`): he holds two Anthropic subscriptions; when one hits its limit (example: "You've hit your weekly limit · resets Nov 19, 5pm (UTC)", `CLAUDE_RUNTIME_RESULT_ERROR`) he switches by hand. He wants AutoByteus to switch among several accounts itself and to let users log in to a runtime provider's account from Settings (a PTY is fine). **Hard condition:** nothing the provider's terms forbid is built; the terms decide. Predecessor: `autobyteus-234` (report `task-results/autobyteus-234-provider-subscription-terms/report.md` in the main checkout).

## Source Log

| Date | Kind | Source | Purpose | Finding |
| --- | --- | --- | --- | --- |
| 2026-11-16 | Doc | `task-results/autobyteus-234-provider-subscription-terms/report.md` | Starting point | E-01 |
| 2026-11-16 | Doc | `tickets/done/runtime-lifecycle-review/{requirements-doc,investigation-notes}.md` (UD-006, UD-008, E-R08, E-R09, E-R21); `tickets/done/remote-node-runtime-sign-in/handoff-summary.md` | Earlier sign-in decisions | E-01 |
| 2026-11-16 | Web | https://code.claude.com/docs/en/legal-and-compliance | Anthropic authentication rules | T-A1 |
| 2026-11-16 | Web | https://code.claude.com/docs/en/agent-sdk/overview | Agent SDK note | T-A2 |
| 2026-11-16 | Web | https://www.anthropic.com/legal/aup (Effective Nov 12, 2026) | Usage Policy | T-A3 |
| 2026-11-16 | Web | https://www.anthropic.com/legal/consumer-terms (Effective Oct 8, 2025) | Consumer Terms | T-A4 |
| 2026-11-16 | Web | https://code.claude.com/docs/en/authentication | Multiple accounts, credential storage | T-A5 |
| 2026-11-16 | Web | https://code.claude.com/docs/en/errors (Usage limits), https://code.claude.com/docs/en/interactive-mode (Wait for a usage limit to reset) | What Anthropic offers at a limit | T-A6 |
| 2026-11-16 | Web | https://support.claude.com/en/articles/15036540 (updates 2026-06-15, 2026-10-07) | Agent SDK on a plan | T-A7 |
| 2026-11-16 | Web | Secondary: The Register 2026-02-20; press/GitHub reports of a staff post 2026-02-18 | Several Max accounts | T-A8 |
| 2026-11-16 | Web | https://learn.chatgpt.com/docs/app-server, https://learn.chatgpt.com/docs/auth.md, https://learn.chatgpt.com/docs/sign-in-with-chatgpt.md | Codex | T-O1, T-O2 |
| 2026-11-16 | Web | OpenAI Terms of Use (openai.com refuses automated reading, HTTP 403; clause via search index) | Rate-limit clause | T-O3 |
| 2026-11-16 | Web | https://x.ai/legal/terms-of-service (Updated Oct 27, 2026), https://x.ai/legal/acceptable-use-policy (Effective Aug 14, 2026), via Wayback snapshots of 2026-11-16; https://docs.x.ai/build/cli/reference | Grok | T-X1, T-X2 |
| 2026-11-16 | Web | https://antigravity.google/docs/faq/ (no date on page) | Antigravity | T-G1 |
| 2026-11-16 | Code | `autobyteus-server-ts/src/runtime-management/**`, `agent-execution/backends/claude/session/claude-session-output-events.ts`, `available-agent-runtimes/`, `runtime-handover-notices/` @ `1e8b6e5d0a` | Today's behavior | E-02…E-05 |
| 2026-11-16 | Command | CLI probes in empty temp folders (E-06) | Per-account folder mechanism | E-06 |

Saved excerpts: `evidence/terms-excerpts-2026-11-16.md`, `evidence/claude-code-usage-limit-errors-2026-11-16.md`, `evidence/claude-code-wait-for-limit-reset-2026-11-16.md`. Vendor doc pages show no date of their own; the date given is the day read. Wayback shows the legal page and the Agent SDK page changing often in Oct–Nov 2026 (digests 2026-10-31 … 2026-11-14), so their wording can change again.

## Provider Terms On 2026-11-16 (history)

### Anthropic (Claude)

- **T-A1 Legal and Compliance page** (no date on page; read 2026-11-16):
  - "Anthropic does not permit third-party developers to offer Claude.ai login into their own applications, or to route requests through Free, Pro, Max, or Ultra plan credentials on behalf of their users. Moreover, developers may not collect, store, or intermediate Claude.ai credentials or session tokens — sign-in to a Claude account must complete through Anthropic's own flow."
  - "… Nor does it prevent an end user from signing in to the unmodified Claude Code binary with their own Claude subscription, including where a platform hosts Claude Code …"
  - "Advertised usage limits for Pro, Max, and Ultra plans assume ordinary, individual usage of Claude Code and the Agent SDK."
  - "Anthropic reserves the right to take measures to enforce these restrictions and may do so without prior notice." Questions: "contact sales".
  - Unchanged in substance since autobyteus-234 (2026-10-20); "Ultra" was added to the plan lists.
- **T-A2 Agent SDK overview** (no date; read 2026-11-16), unchanged: "Unless previously approved, Anthropic does not allow third party developers to offer claude.ai login or rate limits for their products, including agents built on the Claude Agent SDK. Use the API key authentication methods … instead."
- **T-A3 Usage Policy, Effective Nov 12, 2026** (new since autobyteus-234), "Do Not Abuse Our Platform":
  - "Coordinate malicious activity across multiple accounts, or create multiple accounts, to avoid detection, circumvent product guardrails, or generate identical or similar inputs that otherwise violate our Usage Policy"
  - "Intentionally bypass or interfere with capabilities, restrictions, or guardrails established within our products, including by circumvention of the account sign-up or log-in process … without prior authorization from Anthropic"
  - "Resell, proxy, or otherwise provide access to Claude through unauthorized means, including services that route requests through consumer subscriptions or misrepresent the product or client being used"
- **T-A4 Consumer Terms, Effective Oct 8, 2025:** "You may not share your Account login information … or make your Account available to anyone else"; "must not … bypass[] any of our systems or protective measures"; automated access is not allowed "Except when you are accessing our Services via an Anthropic API Key or where we otherwise explicitly permit it"; Services "may have technical restrictions … the number of Inputs you may submit … within a certain period of time ('Technical Limitation')". The terms say nothing about holding several accounts.
- **T-A5 Claude Code Authentication docs** (no date): "Log in with multiple accounts — To stay signed in to multiple accounts at once, such as work and personal accounts, give each account its own configuration directory … set the `CLAUDE_CONFIG_DIR` environment variable … Each directory has its own settings, session history, and claude.ai login or API key." Credentials: macOS Keychain (entry keyed to the `CLAUDE_CONFIG_DIR`), else `<dir>/.credentials.json` mode 0600. Separate directories do not separate keyless Console sign-ins.
- **T-A6 What Anthropic offers at a limit** (errors and interactive-mode docs): wait for the reset shown; in interactive sessions Claude Code itself waits and continues after the reset; for an Opus/Sonnet-scoped limit switch to another model family; `/usage-credits` (pay-as-you-go usage credits on Pro/Max/Ultra); upgrade. Switching accounts is **not** listed as a remedy; it appears only as something that cancels the wait ("you switch accounts with `/login`"). Background and `-p` runs get no automatic wait.
- **T-A7 Help Center 15036540:** 2026-06-15 "We've paused the previously-announced changes to Claude Agent SDK usage" (Agent SDK, `claude -p` and third-party apps draw from subscription limits); 2026-10-07 Max, Ultra and Team plans include monthly API credits covering the Agent SDK and `claude -p` "when you run them with an API key from your linked Claude Console organization".
- **T-A8 Secondary only:** a Claude Code team member posted on 2026-02-18 "It's not against terms of service to have multiple MAX accounts", enforcement aims at reselling (reported by press and GitHub threads; not an official page). Users still report bans of multi-account holders.

### OpenAI (Codex)

- **T-O1 app-server docs** (no date): "If you've built a local or open-source application using Codex app-server authentication, you can continue using it"; "App-server authentication has never been permitted for commercial or hosted services." `account/rateLimits/read` and `rateLimitReachedType` exist. Nothing on several accounts.
- **T-O2 Auth docs:** credentials in `auth.json` under `CODEX_HOME` (default `~/.codex`) or the OS credential store; "treat `~/.codex/auth.json` like a password". `CODEX_HOME` gives one folder per account (mechanism; not documented as a multi-account feature). "Sign in with ChatGPT" for third-party apps exists as a partner programme (Amp, Conductor, Kilo Code, Warp …), with plan usage under the user's control.
- **T-O3 Terms of Use:** prohibits "Interfere with or disrupt our Services, including circumvent any rate limits or restrictions or bypass any protective measures or safety mitigations" (openai.com refuses automated reading; wording from the search index of the ROW terms; to be confirmed by a human read). A secondary claim of a per-device limit on paid accounts is unverified.

### xAI (Grok)

- **T-X1 Terms of Service, Updated Oct 27, 2026:** "You may not share your account credentials or make your account available to anyone else"; "we may implement rate limitations". Nothing on third-party apps or several accounts.
- **T-X2 Acceptable Use Policy, Effective Aug 14, 2026:** "Disrupting, interfering with, or unauthorized access to the Service or its safety systems, including circumventing any rate limits or restrictions"; "Accessing the Services through unauthorized automated or non-human means". CLI reference documents `grok login [--oauth|--device-auth]`, `grok logout`; no per-account home variable documented (`grok du` names "the grok home (~/.grok)").

### Google (Antigravity)

- **T-G1 FAQ** (no date; read 2026-11-16), unchanged since autobyteus-234: "Wrapping `agy` inside third-party coding agents or applications, or automating account rotation, is not supported under consumer plans." "Using third-party software, tools, or services to access Antigravity is a violation of our Terms of Service … can result in suspension or termination of your account." FAQ heading: "Can I use Antigravity CLI headless mode in third-party coding agents or automate account switching?"

## Relevant Existing Behavior (code @ 1e8b6e5d0a)

- **E-01 Earlier decisions.** UD-006 (2026-10-20): no Claude Sign in button, a command-line hint, "we have to abide their rules". UD-008: no Antigravity in-app sign-in. Codex and Grok have a **Sign in** button that runs the vendor's own browser login (`codex login`, `grok login --oauth`), also on remote nodes with a desktop browser (remote-node-runtime-sign-in). autobyteus-234 recommended an Antigravity warning/opt-in as urgent; no such warning text exists in `autobyteus-web/localization` today (searched) — see FU-001.
- **E-02 One account per runtime per node (Read).** Every vendor process starts with the server's own environment: `RuntimeProcessOperation` spawns with `env: process.env` (`runtime-process-operation.ts`); the Claude runtime's child environment is `buildClaudeSdkSpawnEnvironment(process.env)` (`claude-sdk-spawn-environment.ts`); Codex runs one app-server per working directory (`codex-agent-runtime-strategy.ts`, client manager `beginAcquire(cwd)`). So the account is whatever the vendor CLI's default store holds (`~/.claude`/Keychain, `~/.codex`, `~/.grok`, agy's store). No account is chosen per agent or run; there is no account list.
- **E-03 Claude auth mode (Read).** `CLAUDE_AGENT_SDK_AUTH_MODE` = `cli` (default; removes `ANTHROPIC_API_KEY` from the child so the subscription is used) | `auto` | `api-key` (passes the vault key `provider.anthropic.api-key`). It is a server-wide environment variable, not a Settings choice and not per run.
- **E-04 Sign-in surface (Read).** `AgentRuntimeStrategy.signInRoute`: `browser` (Codex, Grok: `signInArgv`), `commandLine` (Claude: comment "Anthropic does not allow third-party products to offer claude.ai login without approval (UD-006)"; Antigravity), `apiKeySetting` (DeepSeek Harness). `startSignIn` runs the login with no stdin and never keeps, shows or logs its output (REQ-008 of the earlier ticket). Sign-in state: `claude auth status --json`, Codex `account/read`, `grok models`, `agy models`. A PTY terminal exists (`services/terminal-streaming/`, `/ws/terminal/:sessionId`) and is already where the hint sends users.
- **E-05 Limits today (Read).**
  - A Claude turn that ends with `is_error` becomes `CLAUDE_RUNTIME_RESULT_ERROR` with the vendor's text (`claude-session-output-events.ts` 72–100); only authentication failures get their own code. The founder's message is that raw text; the reset time is inside it but nothing in AutoByteus reads it.
  - AutoByteus already reads each runtime's own usage limits with 0 tokens (`readUsageLimits`: Claude `get_usage`, Codex `account/rateLimits/read`, Grok, `agy -p "/usage"`) into `{name, remainingPercent, resetsAt, exhausted, appliesTo}` (`usage-limits/*.ts`), shown in Settings → model routing (`AvailableAgentRuntimeRow.vue`).
  - A run can change runtime with a work-journal hand-over notice to the new agent (`runtime-handover-notices/`), i.e. a mechanism to continue a conversation in a new runtime session already exists.
- **E-06 Per-account folders work and are isolated (Reproduced, 2026-11-16).** In a fresh `mktemp` folder, with `ANTHROPIC_API_KEY`/`CLAUDE_CODE_OAUTH_TOKEN` unset: `CLAUDE_CONFIG_DIR=<tmp>/claude-a claude auth status --json` → `{"loggedIn": false, "authMethod": "none", …}` (Claude Code 2.1.325); `CODEX_HOME=<tmp>/codex-a codex login status` → `Not logged in` (codex-cli 0.169.0). The founder's default stores were not touched; the temp folders hold only Claude's `.claude.json` and Codex's `tmp/`. Grok 1.0.77 documents no per-account folder variable (only `~/.grok`). Not probed: a signed-in second account, or resuming a session under another folder (would need a real account).
- **E-08 Custom home / config folder per provider (Reproduced, 2026-11-16; founder's question "if you provide a custom home it would work?").** Same commands AutoByteus's Settings page runs, printing only signed-in/out:

  | Runtime | Default store on this Mac | Empty folder | Folder switch | Isolation shown |
  | --- | --- | --- | --- | --- |
  | Claude 2.1.325 | signed in | signed out (`CLAUDE_CONFIG_DIR`) | own variable; Keychain entry keyed to the folder (T-A5) | **Yes** |
  | Codex 0.169.0 | signed in | signed out (`CODEX_HOME`) | own variable | **Yes** |
  | Antigravity (agy) | signed in | signed out (`HOME=<empty>`: "Please sign in …") | only by changing `HOME`; agy writes `~/.gemini/antigravity-cli` | **Yes** |
  | Grok 1.0.77 | signed out | signed out (`HOME=<empty>`; writes `~/.grok/`) | only by changing `HOME` | Not shown (no default sign-in to compare); likely |

  So technically one folder per account works; the terms, not the technology, decide (see the table below). Caveat for `HOME`-only runtimes (agy, Grok): a changed `HOME` also changes what the agent's own tools see (git config, SSH keys, other CLIs' settings), so per-account `HOME` needs care; Claude and Codex have dedicated variables and avoid this. The other AutoByteus runtimes (AutoByteus's own, DeepSeek Harness) use API keys from the vault, not subscription logins, so they have no account folders. Temp folders removed after the probe.
- **E-07 Session continuity across accounts (Read, vendor docs).** Claude: "Each directory has its own settings, session history" (T-A5), and AutoByteus resumes Claude sessions by id (`claude-sdk-client.ts` 343–344: `resume: sessionId`), so a run moved to another account folder cannot resume its Claude session there; it needs a new session plus AutoByteus's hand-over (E-05). Codex keeps threads under `CODEX_HOME` likewise (inferred from T-O2; not probed).

## Answers To The Task's Terms Questions (2026-11-16, history)

| | (a) Several own subscriptions, user chooses which one a run uses | (b) AutoByteus switches automatically at a limit | (c) In-app login (PTY running the vendor's own login; credentials stay with the CLI) |
| --- | --- | --- | --- |
| **Anthropic** | **Unclear — do not build without written approval.** Holding several accounts is not forbidden (T-A4 silent; T-A5 documents several accounts "such as work and personal"; T-A8 staff, secondary). But the founder's purpose — more capacity for one workload once a limit is hit — is what T-A3 targets ("create multiple accounts, to … circumvent product guardrails"; "bypass … restrictions … without prior authorization"); limits "assume ordinary, individual usage" (T-A1); and a product feature that picks among a user's subscriptions is close to "offer … rate limits" without approval (T-A2). | **No.** Bypassing a usage restriction by automation (T-A3, T-A4 "bypassing any of our systems", automated access only with an API key). Anthropic's own remedies are wait, usage credits, other model family, upgrade (T-A6). | **No, without approval.** "does not permit third-party developers to offer Claude.ai login into their own applications" (T-A1). Keeping credentials in the CLI satisfies the *separate* "must complete through Anthropic's own flow / may not collect … tokens" rule; it is not an exception to the first. Allowed: the hint telling the user to run `claude auth login` himself (today's UD-006 behavior). |
| **OpenAI (Codex)** | **Unclear.** No statement on several accounts; terms forbid "circumvent any rate limits or restrictions" (T-O3). | **No** (T-O3). | **Allowed for a local or open-source app** (T-O1); already shipped as Sign in (browser, no PTY needed). Not for a commercial or hosted service. |
| **xAI (Grok)** | **Unclear.** No statement; AUP forbids "circumventing any rate limits or restrictions" (T-X2); no documented per-account folder. | **No** (T-X2). | **No restriction found**; already shipped. |
| **Google (Antigravity)** | **No.** Wrapping `agy` in a third-party app is itself not supported on consumer plans (T-G1). | **No — named explicitly:** "automating account rotation, is not supported under consumer plans" (T-G1). | **No** (T-G1; also no login command, E-01). |

"Several accounts used to get past one account's limit" is the common thread in (a) and (b); every provider either forbids circumventing limits or names account rotation. The difference between (a) and (b) is only who presses the button, and the purpose stays the same; so the manual "continue with my other account" button is in the same unclear zone as (a) for Anthropic, OpenAI and xAI.

## What Remains Allowed (2026-11-16, history)

- **R1 Clear limit message (allowed everywhere).** Recognize a usage-limit stop for each runtime (Claude's "You've hit your … limit · resets …", Codex `rateLimitReachedType`, Grok/AGY texts or their usage reading), show "Claude weekly limit reached · resets Wed 19 Nov 18:00 (your time)" with the choices the provider itself offers: wait (optionally "continue when the limit resets", the same thing Claude Code does itself, T-A6), switch to a model outside a model-scoped limit (Opus/Sonnet), buy usage credits on the provider's site, or continue the run with a different runtime/model the user already has (existing runtime hand-over, E-05). Existing usage reading (E-05) supplies the reset time.
- **R2 Continue on the user's own API key (allowed; Anthropic's recommended route).** Today API-key mode is a hidden server-wide environment variable (E-03). Making "Claude: use my subscription / use my Anthropic API key" a Settings choice, and offering "Continue with my API key" at a subscription limit, is what T-A1/T-A2 recommend; Max/Ultra/Team monthly API credits apply to a key from the linked Console organization (T-A7). Same idea for Codex (`codex login --with-api-key` / API-key mode) and Grok (`XAI_API_KEY`), not needed now.
- **R3 A manual switch to a configuration the user prepared** = R1's "continue with another runtime/model" plus R2. It does not include another subscription account of the same provider.

## Safe Multi-Account Design (2026-11-16 sketch, replaced by SR-002)

Sketch for the founder's decision; not an approved design.
- Settings → Agent Runtimes → a runtime row gets "Accounts": a list of user labels ("Work", "Personal"), each an AutoByteus-owned config folder under the app data folder (`CLAUDE_CONFIG_DIR` / `CODEX_HOME`), plus "Default (your normal login)". AutoByteus stores only the label and the folder path; never a token. Status per account from the vendor's own status command run with that folder (E-06).
- Sign-in per account: Codex — the existing Sign in, run with that `CODEX_HOME`. Claude — the hint with the exact command to run in the app's Terminal (`CLAUDE_CONFIG_DIR=… claude auth login`), not a button, unless Anthropic approves (c).
- Choice: per agent definition (default account) and per run (picker in the run's runtime/model menu). Never automatic.
- At a limit (R1 card): "Continue with account 'Personal'" only for providers that confirmed (a) for this purpose.
- Conversation on account change: the current turn has already ended at the limit; the run starts a new vendor session under the other folder (Claude/Codex sessions live in their folder, E-07), and AutoByteus's hand-over notice (E-05) gives the new session the run's work journal. The AutoByteus conversation stays one conversation; the vendor-side session history does not move (transcript files are not copied between accounts).
- Security: folders created with user-only permissions; folder paths never in prompts, logs or agent-visible config; agent workspaces must not include the account folders (on Linux/Windows `.credentials.json` / `auth.json` are plain files the agent's own file tools could otherwise read — the same is true of `~/.claude` today); the login process's output (URLs, codes) is not kept or logged (existing rule E-04); sign-in through the vendor's flow only.
- Size if built: **Large, Medium risk** (per-run environment for Claude and per-folder Codex app-server pools, per-account status/usage, run continuity, Settings UI, remote nodes).

## Assumptions, Unknowns, And Risks

- U-1 Whether Anthropic counts a user's own second subscription, chosen by hand in a third-party app, as circumventing limits. Only Anthropic can answer (draft letter in `report.md`).
- U-2 OpenAI ToS wording read via search index, not the page itself (403).
- U-3 Whether the Nov 12, 2026 AUP line "services that route requests through consumer subscriptions" is meant to cover desktop apps like AutoByteus. The legal page (T-A1) explicitly allows an end user signing in to the unmodified binary, which is what AutoByteus does today; worth confirming in the same letter.
- R-1 Enforcement is "without prior notice" (T-A1); bans of multi-account holders are reported (T-A8). The founder's own accounts carry this risk if he keeps switching by hand outside AutoByteus too; that is his decision, not something AutoByteus should automate.

## Supplemental Artifact Inventory

| Artifact | Purpose | Status | Related | Approval applies |
| --- | --- | --- | --- | --- |
| `report.md` | User-facing proposal, provider assessment, draft letter | Current (SR-002) | all | Decisions D-1 to D-4 need the user |
| `evidence/terms-excerpts-2026-12-21.md` | Exact clauses and docs, all four providers | Evidence | SR-002 update | No |
| `evidence/terms-excerpts-2026-11-16.md` | Exact clauses (Anthropic AUP/Consumer, xAI ToS/AUP) | Evidence | T-A3, T-A4, T-X1, T-X2 | No |
| `evidence/claude-code-usage-limit-errors-2026-11-16.md`, `evidence/claude-code-wait-for-limit-reset-2026-11-16.md` | Anthropic's documented limit behavior | Evidence | T-A6, R1 | No |
| `follow-ups.md` | FU-001 | Open | E-01 | No |
- **E-31 Sign-in and terminals in the app today (Read at `origin/personal`, 2026-12-21; node-pty probe Reproduced).**
  - `AgentRuntimeStatusService.startSignIn` (`agent-runtime-status-service.ts:254`) runs `codex login` / `grok login --oauth` through `RuntimeProcessOperation` (`runtime-process-operation.ts:27`): no stdin, output never shown, 10 minutes, one operation per row. It goes on when the page closes. It then reads the sign-in to learn the result.
  - Claude and Antigravity have no `signInArgv`; Antigravity's comment says that `agy` has no login command, which is no longer true (E-29).
  - `ApplicationRuntimeSignInFix.vue` (Applications setup) also starts that sign-in for runtimes with `signInRoute` BROWSER.
  - `/ws/terminal/:sessionId` creates an interactive bash per socket and closes it with the socket (`terminal-handler.ts`, `api/websocket/terminal.ts`). `TerminalSession.start(cwd, environment?)` can't run another program and doesn't report its end. Session classes: macOS `IsolatedPtySession` (a child process with node-pty), Windows `WslTmuxSession`, else `PtySession`.
  - Probe: node-pty 1.x from `autobyteus-ts` ran `/bin/sh -c` with one command: the environment arrived, typed input was read, and the exit code (3) was reported. macOS only; not run through `IsolatedPtySession`, and not on Windows or Linux.
- **E-32 Logic check of the redesigned page (Read, design branch @ `4871e442`, 2026-12-21, at the user's request).** `prototype/runtime-accounts/accountsWorld.ts` and the two components, case by case. Findings L-1 to L-17 (solution-revision-record.md, SR-010). The most serious: accounts were compared by email alone, so a second organization of one person could not be added (`finishSignIn`); "Sign in" on one line that ended as another line's account signed in that other line; a sign-in that can't be read was shown as signed in; a card that looks an email up by account id names the wrong one after the line changed its account.
- **E-33 Second logic check (Read and Run, design branch @ `7bda7163`, 2026-12-21).** Read `accountsWorld.ts`, `signIns.ts`, the two components and the failure card's diff; clicked through states `unreadable`, `stale` (Switch), `not_shared` (Add, Switch, Remove) and `signed_out` (Switch) on the live page: as required. Not clicked by the Solution Designer: the sign-ins of L-1 to L-4 and L-10 to L-12 and the failure cards; the designer reports them. Four differences found by reading: an empty organization matched any; the reset time was shown for an account no longer in use; an unconfirmed sign-in left the line signed out; the plan as a fallback label.
- **E-34 Codex reports a workspace name (Read, Codex 0.179.0 `generate-json-schema`, 2026-12-21).** `GetAccountResponse`: a ChatGPT account has `email` and an optional `workspaceName`, "Display name of the selected ChatGPT workspace, when available". It was null on the default account in E-28. So one email in a personal and a company workspace can be told apart. Not seen with a real company workspace (ASM-001).
- **E-35 The accounts file, run (Reproduced, Node, macOS, 2026-12-21).** `evidence/data-contract-prototype/accounts-file-walk.mjs`, result beside it. Invented accounts in a temporary folder; the programs' answers have the shapes of E-28 and E-34; no vendor program ran. Ten cases pass. Not covered: a Codex workspace whose name is "not available": two sign-ins with one email would then count as one account. To be seen with a real company workspace (ASM-001).
- **E-36 `origin/personal` @ `4f85e08da4` against the design (Read, 2026-12-21).** 87 commits since `201d765e88`. In the design's files only autobyteus-729 (stop one Team member, edit saved selections) matters: `configured-agent-execution-handle.ts` announces `offline` after a quiet end. `agent-run-manager.ts`, `agent-run-service.ts` and `standalone-agent-run-lifecycle-service.ts` gain an `onFenced` callback and a Save in the transition lane; the move uses neither, and runs in the same lane or root gate as before. Runtime management, terminals and the failed-turn files are unchanged. Line numbers in the design are those of the earlier reads.
- **E-37 One command in the shared terminal sessions, run (Reproduced, node-pty, macOS, Node 22, 2026-12-21).** `evidence/terminal-prototype/`: the two session classes of `4f85e08da4` with `one-command-session.patch`, and an end that signals the program's process group. Stand-in programs only.
  - Cause of ARCH-REV-007's lost line: `PtySession.markExited` closes the session, so `read()` answers nothing although its queue still holds output; `IsolatedPtySession` empties the queue.
  - Last line kept 40 of 40 on each class; 400 lines of output complete 20 of 20 on each.
  - A program that ignores hang-up, a child that ignores hang-up and terminate, and such a child left behind by a program that ended: none left after the end, on both classes. The forced end took the waiting time plus about 40 ms (the prototype waits 1 s, the design 3 s).
  - A process the program started in a process group of its own stays open. The shell mode still works.
  - Not covered: Linux, Windows, the vendors' own login programs, and whether a browser they open is in their process group there.
- **E-38 The accounts file, run again (Reproduced, 2026-12-21).** `accounts-file-walk.mjs` with ids made only with an identity, the sign-in revision, late readings and the row's modes: 15 cases pass. ARCH-REV-007's `first-identity.mjs` on it: the card names nobody (before: somebody else). One gap found while writing it: after a sign-in whose email isn't reported, the old email stayed on the line. Closed.
- **E-39 ARCH-REV-007's evidence, adopted (Read, 2026-12-21).** `evidence/architecture-review-007/results.txt`.
  - A running Codex 0.179.0 app-server keeps the sign-in it started with, also after `auth.json` was changed or removed; a new one reads the present one. Reproduced by the reviewer with an invented API key. Claude, Grok and Antigravity: not tested; the design doesn't depend on it.
  - The cycle check with the SR-010 imports on `4f85e08da4`: no new reciprocal pair; one new edge inside the existing cyclic group, `api/websocket` → `runtime-management/agent-runtimes`. Read here: no file of `runtime-management` imports `api`.
- **E-40 Windows is Linux, and the terminal on Linux (Read and Reproduced, 2026-12-21, after the user's remark).** Corrects E-31 and the design's earlier Windows case.
  - Read: `autobyteus-web/docs/electron_packaging.md` (autobyteus-792): the Windows app carries no server; its node runs in a WSL 2 Linux of its own, built from the server Docker image. No vendor program runs on Windows itself.
  - Ran in throwaway containers of the server image (Ubuntu 24.04, node-pty 1.1.0, no network). `evidence/terminal-prototype/results-linux.txt`, `results-linux-browser.txt`, `results-macos.txt`.
  - **Output lost on Linux by node-pty itself:** a program with 400 lines was complete 12 and 11 of 30 times; on macOS 30 of 30. With the terminal's other side held open on our side: 30 of 30. In the session class with that fix: last line 40 of 40, long output 20 of 20, a program that ends at once 100 of 100, no file left open. `IsolatedPtySession` still loses output there; it is not used on Linux.
  - The end of the program works as on macOS in every case.
  - **Browser (Chromium):** started as the login program's plain child. With one already open it stays; with none open it is ended with the terminal, already by the program's own end. The image's supervisor keeps Chromium running all the time (`start-chrome.sh`, restarted when closed).
  - Ended processes that nobody collected still answer to a signal, so a group of only those must count as gone. Seen in the bare container, which has no process to collect them.
  - Not covered: the vendors' own login programs, a real sign-in, a real Windows computer.
- **E-41 Grok 1.x and 2.x (Reproduced, Grok 1.0.116 and 2.0.25, 2026-12-21, from API/E2E's question on API-10g).** `evidence/grok-identity/`. Throwaway containers of the server image without outside network, an invented login server on loopback, invented accounts. E-28 had read 2.0.25 only.
  - **1.x has no `whoami`.** Signed in, `grok whoami` sent the word to the model (5 requests to a stand-in model server) and left a session. The ticket branch runs it on every reading. 2.x has the command.
  - **1.x answers who is signed in** over ACP: `_x.ai/auth/info` after `initialize`, without `authenticate`: `email`, also team and organization fields. Without network it took 7.6 s, because the program first waits for its servers. In 2.0.25, signed in, the same request left the email empty (read on the user's sign-in; only whether fields are filled was printed), so 2.x keeps `whoami`.
  - **`GROK_AUTH_PATH` holds on 1.x with real logins:** two accounts, each with its own email; `grok logout` with the added one's path signed out that one only. On 2.x the same for the files, with invented ones: `logout` cleared only the named file.
  - **A real 1.x login and model calls can be tested without an account:** `GROK_OIDC_ISSUER` and `GROK_OIDC_CLIENT_ID` name a login server, `GROK_CLI_CHAT_PROXY_BASE_URL` a model server. The product removes none of them. 2.0.25 ignored the login server, by variable and by `config.toml`.
  - Antigravity 1.6.1 refuses an unknown word ("unexpected argument", exit 2); `claude auth status` was in use before this ticket.
- **E-42 Applications across an account move (Read and Reproduced, ticket branch @ `9a8ea4c67a`, 2026-12-21, from CR-016).** `evidence/application-move/`.
  - Read: `observeAgentRunLifecycle` (`agent-run-service.ts:256-325`) and `application-agent-stream-runtime-source.ts:27-33` keep the `AgentRun` they first got. Every other subscriber attaches at each publication or watches again; none keeps an ended one. Applications' Teams report from the Team root (`team-run-service.ts:362-394`).
  - Read: an application's input, Continue, switch, reopen, Stop and idle shutdown run one after another in the binding's queue. Remove does not, so it can meet a Stop.
  - Read: a run's end and restore already share one turn of its transition lane (`standalone-run-transitions.ts`).
  - Ran a trial change in a throwaway copy, on a real HTTP node with an installed application, the scripted Codex program and invented accounts: 12 of 12 cases pass. Without the change, or without one of its two waits, the five counter-checks fail.
  - Not covered: Applications' Teams, the other three runtimes, Linux, real accounts.
- **E-43 One conversation on two accounts (Read, 2026-12-21, from the user's question whether the links really work).** Why SR-015 stops sharing conversations.
  - A Codex conversation holds parts only the service can read (`encrypted_content`). An OpenAI engineer, openai/codex #13724, 2026-03-06: "The encryption key is based on the account that you used to sign in." The refusal (`invalid_encrypted_content`) comes at the **next message**, after the conversation opened. Our fresh session starts only when opening fails, so such an agent would fail at every message.
  - Against it: in the same issue a user reports on 2026-08-17 that two ChatGPT sign-ins continued one conversation normally. So it may work, and nobody promises it.
  - Codex is adding a check of the account at resume (openai/codex PR #58890, 2026-11-02; off by default, only for Codex's own clients) and lists local history per account (PR #58918).
  - None of the four vendors documents a shared conversation folder. E-11 and E-16 showed only that the programs open a linked conversation without a sign-in; whether the service accepts it was never shown (ASM-002).
  - Antigravity's text for a missing conversation changed between 1.5.14 and 1.5.22, so a rule that reads a vendor's refusal is fragile too.
- **E-44 Stop at Switch, then the work-journal hand-over (Read and Reproduced, ticket branch @ `0db225ab6f`, 2026-12-21).** `evidence/handover-at-switch/`.
  - Read: `SavedRuntimeSessionMissingError` at a restore already leads every run kind to a fresh session behind a marker, and the run's next input then begins with the hand-over text that names the journals (`standalone-agent-run-lifecycle-service.ts:283-303`, `configured-agent-session-renewal.ts`, `runtime-handover-notice-service.ts`). Nothing is sent to a model before that input. Applications have it as well.
  - Read: outside the vendors' programs, only Antigravity's own files are read from a conversation: images, tool results and arguments, exit messages, all under a fixed `~/.gemini/antigravity-cli/brain` (`agy-brain-file.ts:12`).
  - Read: `CodexThreadManager.reopenThread` gives a run without a conversation yet a new thread id.
  - Reproduced with a trial change: 13 of 13 cases pass, for a single agent, a Team and applications: idle, working and just starting at Switch; limit → Switch → Continue; back; Remove; a failed start. No conversation was resumed on another account. One counter-check fails without its rule. 21 existing unit tests fail, each for a rule that SR-015 replaces.
  - Not covered: Grok and Antigravity on this path, an Org's units, Linux, real accounts.
- **E-45 A start that Switch overtakes, a sign-in as somebody else, a program that doesn't answer (Read and Reproduced, ticket branch @ `0db225ab6f`, 2026-12-21, from AR-024 and AR-025).** `evidence/start-during-switch/`.
  - Confirmed ARCH-REV-012: with SR-015's rule the message that started an agent during Switch was refused (single agent) or shown but never run (Team member), and a run restored between a sign-in and its reading stayed on the first person's conversation.
  - Read: both owners of a start already release a start and begin again before they hand the run on, for a lost conversation (`standalone-agent-run-lifecycle-service.ts`, `configured-agent-execution-handle.ts`). So the repeat needs no new place.
  - Read: the first reading after a sign-in can come from the sign-in itself, Check again, the page's query or `AvailableAgentRuntimesService`. All of them write through `RuntimeAccounts.recordIdentity`, which already knows whether somebody read since the sign-in.
  - Found while trying it: an interrupt that a program never answers held Switch for ever. A Codex app-server is shared, so a run on it can't be ended by force.
  - Reproduced with a trial change: 26 of 26 cases pass (12 new, 11 for applications, 3 kept). Without the two rules, S1, S4 and S7 fail. Import check: no new pair.
  - Not covered: Grok and Antigravity on this path, an Org's units end to end, Linux, real accounts.
