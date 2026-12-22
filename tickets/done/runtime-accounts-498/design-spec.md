# Design Spec: runtime-accounts-498

## Solution And Approval Basis

- Current solution revision ID: SR-018 (one plain sentence in every hand-over message about interrupted steps; it replaces SR-017). Before it: SR-016 (corrections after ARCH-REV-012: a start that a switch overtook is repeated by its owner before its message is posted; a sign-in as somebody else also stops the runs started before it was read; the stop has a time limit). Before it: SR-015 (Switch stops the runtime's running agents at once; each continues on the new account from its work journal; conversations are not shared between accounts: the user's decision D-8). Earlier: SR-014 (an application keeps its agent: CR-016), SR-013 (Grok 1.x has no `whoami`), SR-012 (Linux terminal), SR-011 (AR-014 to AR-018), SR-010 (the approved page) and SR-004 to SR-009 (`solution-revision-record.md`)
- Requirements baseline: `requirements-doc.md` SR-015, with one wording made exact in SR-016 (AC-006, an agent that is just starting). SR-010 approved by the user on 2026-12-21; the change of SR-015 is his own direction of the same day (D-8)
- Behavior-defining supplement: the redesigned page, approved by the user on 2026-12-21 (`autobyteus-web-design`, specification `tickets/done/runtime-accounts-redesign-498/ui-ux-spec.md`, VIS-01 to VIS-39, on `personal` @ `3c327d02`; he approved the content at `8e8c938d`). It replaces the package at `4b73aa7c` (VIS-001 to VIS-026)
- User approval of the design: SR-010 on 2026-12-21; the behaviour of SR-015 by his own words on the same day. For technical corrections his standing rule applies: a pass of the architecture review counts as his approval
- Design status: **Architecture Design Complete** (SR-016), passed as ARCH-REV-013. SR-015 had failed as ARCH-REV-012 (AR-024, AR-025), both answered in SR-016. SR-014 passed as ARCH-REV-011 and is implemented and reviewed (CRR-009); what SR-015 changes in it is listed under "What SR-015 changes in the built code"
- Canonical investigation notes: `investigation-notes.md` (SR-003 Update, E-15 to E-20; E-21 and E-22 for the architecture reads; E-23 for round 2's reads and the cycle simulation; E-24 for DI-001; E-25 for DI-002 and DI-003; E-26 for CR-003 and CR-004; E-37 to E-39 for SR-011; E-43 and E-44 for SR-015; E-45 for SR-016)
- Review history: ARCH-REV-001 round 1 Fail (8.9); ARCH-REV-002 round 2 Fail (9.3); later rounds in `architecture-review-revision-record.md`; ARCH-REV-007 round 7 Fail (9.2); ARCH-REV-012 round 12 Fail (9.45), Design Impact (`design-review-report.md`). Each finding's resolution is in `solution-revision-record.md` (SR-004 for round 1, SR-005 for round 2, SR-011 for round 7, SR-016 for round 12).
- Authorities read (2026-12-21): the skill's `references/design-principles.md`; project `DESIGN.md` (rules 1 to 14) and `GLOSSARY.md`; `TESTING.md` for the validation plan.
- Conflicts with the principles: none found.

## Current-State Read

- Each runtime has one sign-in on a node: the vendor's own store in the user's home (`~/.claude`, `~/.codex`, Grok's sign-in file, Antigravity's keychain entry). AutoByteus never chooses it. Every vendor process inherits the server's environment: `runRuntimeCommand` spawns with `process.env` (`runtime-command-runner.ts:49`); Claude takes `buildClaudeSignInSpawnEnvironment(process.env)` (`claude-sdk-client.ts:332`); Codex, Grok and Antigravity build their launch from `process.env` (E-19).
- What differs between the runtimes is already held by `AgentRuntimeStrategy`, one stateless strategy per runtime (`agent-runtime-strategy.ts:20`, E-18). The page's state, usage and sign-in come from `AgentRuntimeStatusService`. Model Routing and launch readiness get theirs from `AvailableAgentRuntimesService` (`available-agent-runtimes-service.ts:289`).
- Process lifetimes differ:
  - **Claude:** one process per run, opened lazily at the first message and reopened with `resume` (`claude-session.ts:237`, `claude-session-process.ts:42`).
  - **Codex:** one app-server per working folder, shared by its runs (`codex-app-server-client-manager.ts:40`). A run's thread is reopened on the same client by `reopenThread` (`codex-thread-manager.ts:76`). A runtime is ended and restored at the run's next input when its app-server closed unexpectedly (`endRuntime`; the key-refusal path went with autobyteus-888).
  - **Grok (ACP):** one process per run (`acp-session-launcher.ts:123`).
  - **Antigravity:** one stream process per run (`agy-agent-run-backend-factory.ts:144`).
- A conversation that cannot be resumed becomes a fresh session from the work journal at activation (`SavedRuntimeSessionMissingError`; Codex at `codex-thread-manager.ts:193`, DEC-039). The run's next input then begins with the hand-over text that names its journals. This holds for every run kind, applications included, and sends nothing to a model before that input (E-44).
- Claude, Codex, Grok and Antigravity always run on the node's own sign-in, unless the node is relayed (autobyteus-888 removed the "Sign-in or API key" choice and `runtime-auth-setting.ts`). A run with a provider relay never uses the node's sign-in (`claude-sdk-client.ts:327`).
- Folders inside the server data folder are already refused for folder sharing (`computer-folder-refusals.ts:130`), so account folders need no new rule.
- Every run kind can already be stopped by its owner while it works, and is restored at its next input. The restore opens processes with the then-current launch, and a conversation that can't be resumed is renewed in a fresh session that receives the message (E-22):
  - **Standalone root:** an in-place runtime switch (`standalone-agent-run-root.ts:203`) and `readyAgent` (`standalone-root-message-delivery.ts:77`).
  - **Command path:** `resolveCommandReadyAgentRun` (`standalone-agent-run-lifecycle-service.ts:115, 378`).
  - **Team and Org members:** `startForInput` and `tryPrepareTerminationIfQuiescent` (`configured-agent-execution-handle.ts:190, 296`), with `beginMemberSessionRenewal`.
- Credential variables in the server's environment (`CLAUDE_CODE_OAUTH_TOKEN`, `XAI_API_KEY`, `OPENAI_API_KEY`, `GOOGLE_API_KEY` and others) outrank a folder's sign-in. Today four private lists remove them only for relays (MP-003).
- Sign-in today (E-31): `startSignIn` runs `codex login` or `grok login --oauth` without a terminal (`RuntimeProcessOperation`: no input, output discarded, 10-minute limit). It outlives the page and is one of the row's operations, so it never overlaps an update. Claude and Antigravity only get a hint. The Applications setup page uses the same call for Codex and Grok (`ApplicationRuntimeSignInFix.vue`).
- The workspace terminal runs only an interactive bash per WebSocket and dies with it (`pty-session.ts`, `terminal-handler.ts`, `/ws/terminal/:sessionId`). Its PTY library runs a single command and reports its end (E-31).
- Sign-in readings drop the email and organization all four programs report (E-28).

No structural problem blocks the change. Its difficulty is that four process lifetimes must each honour one rule. The owners' existing stop and the existing renewal from the work journal let them do so without new process code.

## Task Size And Architectural Risk

- Task size: **Large**
- Size rationale: a new owner with its stores and four folder strategies; the strategy interface and all four strategies; the status service, the sign-in reader and the availability reader; a sign-in terminal with its WebSocket route, and a one-command mode of the shared terminal sessions; the launch of four runtimes and the process account on every backend; the stopper, `stopAgent` on the roots and `resolveInputReadyAgentRun`; the account of a conversation, asked and recorded by the four launch owners; the Codex app-server slots; one optional field along the failed-turn path, including two contracts packages; a GraphQL type, a query and five mutations; the web cell, terminal, stores, card and translations. About 85 files.
- Architectural risk: **High**
- Risk rationale:
  - It changes which credential every vendor process starts with.
  - It stops working agents on a new trigger and continues them in fresh sessions, across four process models and every run kind.
  - A mistake runs an agent on the wrong account, which DESIGN rule 7 and REQ-005 forbid.
  - It runs the vendors' login commands and passes their output and the user's typing through (REQ-009).
  - It relies on vendor behaviour that is not documented (`GROK_AUTH_PATH`; `HOME` for Antigravity).
- Escalation triggers, each returning to the Solution Designer:
  - Antigravity accounts do not stay apart on Linux (ASM-003).
  - A vendor update stops honouring the variable a strategy uses.
  - A login command does not work in the in-app terminal on macOS or Linux.
  - Signing one account out also ends another sign-in of the same account (ASM-001).

## Architecture Investigation Evidence

| Source | Reference | Observation | Decision supported | Remaining uncertainty |
| --- | --- | --- | --- | --- |
| E-15, E-17 | investigation-notes | Per-account variables; settings and skills are shared through links | The folder strategies and what they link | A real signed-in second account (ASM-001) |
| E-18 | `agent-runtime-strategy.ts:20` | The runtime differences already have a strategy | Account folders get a strategy of their own beside it, not inside it | — |
| E-19, E-21a | `runtime-command-runner.ts:49`, `claude-sdk-client.ts:192, 327-332`, `codex-app-server-client-manager.ts:40`, `acp-session-launcher.ts:123`, `agy-agent-run-backend-factory.ts:144` | Every vendor process takes the server's environment in one known place per runtime | The account's environment is added in exactly those places | — |
| E-21b | `claude-session.ts:232-237`, `claude-session-process.ts:42-60` | Claude opens its process lazily and resumes after an exit | The account is taken at each process open | — |
| E-21c | `codex-thread-manager.ts:76, 177, 193, 295` | Codex turns an unresumable thread into a fresh session at activation | A conversation of another account takes the same path, without asking Codex | — |
| E-21d | `busy-runs.ts:6` | `busyStatusOf` tells whether a run works: a turn, a pending command or an event-stream task | The page says that working agents were stopped | A Codex background terminal alone isn't counted |
| E-22a | `agent-run-manager.ts` `terminateAgentRun`; `configured-agent-execution-handle.ts` `releaseRuntimeForUserStop`; `root-team-run.ts` `executeAgentCommand` | A working run can be interrupted and ended by its owner, and stays restorable | Switch stops runs this way | — |
| E-22b | `standalone-root-message-delivery.ts:77`; `standalone-agent-run-lifecycle-service.ts:115, 292, 378`; `configured-agent-execution-handle.ts:190, 420-426` | The input owners restore an ended run before posting, and renew a lost session | The hand-over needs no new process code; the message is carried | — |
| E-22c | `claude-sdk-spawn-environment.ts:5-13`; `codex-app-server-launch-config.ts:63, 123`; `grok-build-launch-profile.ts:110, 116`; `antigravity-relay-launch.ts:11` | Credential variables are removed only for relays, from four private lists | One leaf list; added accounts remove them | — |
| E-22d | `runtime-not-signed-in-error.ts:16-33` and its callers | One text for every not-signed-in failure and start refusal; stored in the run's history | It stays as it is; the card adds the account | — |
| E-22e | `turn-failure-payload.ts:10-51`; `raw-trace-item.ts`; `agent-presentation-message-dtos.ts` (strict) | The payload owner, the stored trace and the strict member schema | The full path of `account_identity_id` | — |
| E-23c | `live-agent-roots.ts:26-31`; `run-events-composition.ts:104`; `team-member-runtime-switch.ts:43`; `root-team-run.ts:386` | Live roots are found by `placeOf`; members end through their member control | Switch and Remove stop runs through their roots (`stopAgent`) | SR-005 (AR-012) |
| E-23d | `application-execution-scope.ts:218`; `application-conversation-runs.ts:73`; `model-router-agent.ts:141, 169`; `agent-run-command-coordinator.ts:143-147`; `agent-run-service.ts:242` | Input to runs reached by id bypasses the root input paths | `resolveInputReadyAgentRun`, in the run's lane, so an input waits for a stop and restore under way | SR-005 (AR-011) |
| E-23f | `agent-run-service.ts:220`; `delegated-run-idle-shutdown.ts:69` | Runs no root holds end through the lifecycle service | `AgentRunService.stopForAccountChange` | SR-005 (AR-012) |
| E-23g | `evidence/module-cycles-simulation/planned-imports.py`, `result-2026-12-21.txt` | The planned imports add no reciprocal folder pair and no review finding | The placements in Dependency Rules | SR-005 (AR-010) |
| E-25a | `TurnFailureSegment.vue:118-126`; `nodeRuntimeReading.ts:11, 33-61`; `available-agent-runtimes-service.ts:121-134`; IMP-03 | The card reads the reset by runtime and model from a 30 s node reading of the active account | The reset is matched by account too | SR-007 (DI-002) |
| E-25b | `tickets/done/turn-failure-error-and-continue/requirements-doc.md` DEC-010 | The reset is read when the card is shown, not stored; the record keeps what selects the reading | Kept; the account joins the selection | SR-007 |
| E-25c | UI spec UXJ-009 (VIS-011, VIS-014); design UC-010 row | The API-key notice needs to know whether added accounts exist | Withdrawn with the API-key mode | SR-007 (DI-003), SR-009 |
| E-26a | `late-usage-limit-classification.ts:5, 60`; `run-events-composition.ts:55-58`; `available-agent-runtimes-service.ts:259` | The late usage-limit check reads the active account | It reads the error's own account | SR-008 (CR-003) |
| E-26b | `agentRuntimesSettings.ts:116`; `runningAgentCount` | The switch note's second sentence needs a fact from the node | `workingAgentsStopped` and `agentsNotStopped` on Use's result | SR-008 (CR-004), SR-015 |
| E-27 | `origin/personal` @ `201d765e88`: autobyteus-888 (`5d9ba16204`), autobyteus-884 (`0ba72e1eaa`) | The API-key mode, `runtime-auth-setting.ts` and `onKeyRefused` are gone; `auth`/`readAuth` became `key`/`readKey`; "Use previous version" is gone; checks have a scope and restart when the runtime's copy changes | Base Update (below) | SR-009 |
| E-28 | `evidence/account-identity/` | All four programs report the signed-in email; Claude also an organization, Codex a workspace | Accounts named by email; `identity` on the sign-in reading | A real second account (ASM-001) |
| E-29, E-31 | `evidence/pty-sign-in/`; `runtime-process-operation.ts`; `agent-runtime-status-service.ts:254`; `pty-session.ts`; `terminal-handler.ts`; `ApplicationRuntimeSignInFix.vue`; node-pty probe | Login commands wait in a PTY; node-pty runs one command, takes input and reports the exit; a sign-in outlives the page; the workspace terminal does not | `RuntimeSignInTerminal`, its own route, the shared PTY sessions with a command | A finished sign-in |
| E-30 | Terms pages, 2026-12-21 | The unmodified program may be used by its user; offering a login of one's own is barred | The vendor's command runs visibly; AutoByteus reads nothing of it | A reading, not a guarantee |
| E-21e | `external-runtime-memory-writer.ts:52` and the `key_problem` path | An optional fact already travels with a failed turn to the card | `account_identity_id` follows the same path | — |
| E-21f | `computer-folder-refusals.ts:130` | The server data folder is refused for sharing | REQ-010 holds without a new rule | — |
| E-21g | `available-agent-runtimes-service.ts:266, 289`; `agent-runtime-status-service.ts:282` | Usage, sign-in and the Codex hold are read in the user's home folder, with no account | Both readers pass an account | — |
| E-21h | `provider-relay-process-access.ts` | Process singletons reach process-wide facts through an accessor set or created once | `setRuntimeAccounts` at startup, `getRuntimeAccounts()` throwing when unset, follows it | Revised in SR-005 (AR-010) |
| E-43 | OpenAI's engineer and a user in openai/codex #13724; PRs #58890, #58918 | A Codex conversation can hold parts only its first account can read; the refusal can come after it opened | No conversation is continued on another account | — |
| E-44 | `evidence/handover-at-switch/` | Stop at Switch and the hand-over work for a single agent, a Team and applications (13 cases, stand-in programs) | DS-003 to DS-005 | Grok, Antigravity, Linux, real accounts |

E-21 rows are reads at `37759a4616` made for this design; they are added to the investigation notes.

## Intended Change

One owner keeps, per runtime, the user's accounts and which one is in use. The user signs in from the page: the vendor's own login command runs in a terminal under the runtime's row, for his own sign-in or for a new separate one. Each account is shown by the email its program reports. Every process AutoByteus starts for that runtime runs on the account in use. A switch stops the runtime's running agents at once; each continues on the new account at its next message, in a fresh provider conversation, from its work journal.

## Change Scope

- In scope: UC-001 to UC-008, UC-011 and UC-012 for Claude, Codex, Grok and Antigravity, with UC-009 and UC-010 preserved. Areas:
  - a new `runtime-accounts` owner and a leaf list of credential variables;
  - the runtime strategies and the readers of state and usage;
  - the launch of the four runtimes and `processAccount` on every backend;
  - stopping runs through their owners at Switch, after a sign-in and for Remove; the account of each conversation;
  - the Codex app-server slots;
  - the sign-in terminal: its session, WebSocket route and page component, and a one-command mode of the shared terminal sessions;
  - `account_identity_id` on a failed turn, and the signed-out card;
  - the Agent Runtimes API, page, stores and translations;
  - the failed-turn card.
- Derived consumers of the changed structures:
  - `AgentRuntime.account` is replaced by `accounts[]`. Its readers are `AgentRuntimeRow.vue`, `agentRuntimesPresentation.ts`, `runtimeAvailabilityStore.ts`, `AgentRuntimesNowSection.vue` (Model Routing), `UpdateChecksCard.vue`, `updateNotificationsStore.ts` and `updateAutomationStore.ts`. Each one reads the active account (`accounts.find(a => a.active)`) or the list. When the list is empty (`UNREADABLE`) they treat the sign-in as unknown, as they treat one that can't be read today.
  - The `turn_failure` record and the `TURN_FAILED` payload gain an optional `account_identity_id`. Every hop, live and replayed, standalone and member, contracts included, is listed under Final File Responsibility Mapping ("Failed-turn path"). Each carries it like `key_problem`; the card looks the email up with it.
  - `AgentRuntimeOperationInfo` gains `accountId` and `outcome` (sign-in only); its readers are the Accounts cell and the terminal.
  - `ApplicationRuntimeSignInFix.vue` signs in the account in use through the same mutation; what it shows does not change. `signInRoute` stays for it alone.
  - `TerminalSession.start` gains an optional command; the workspace terminal and the agents' terminal tools never pass one.
- Deliberately left alone:
  - Model Routing's choices: it reads the usage of the account in use and never an account. Its reading only says which account it was read on (`accountIdentityId`), for the failed-turn card.
  - The provider relay: subscription logins are removed in FU-003.
  - API keys and the Key Vault.
  - DeepSeek Harness, apart from the strategy signature.
  - The run tree's reset after Back to Workspace (the same on `personal`).
- Follow-ups: FU-003 (relay API keys only).

### What SR-015 changes in the built code

The branch holds SR-014. SR-015 mostly takes away.

| Goes | Stays, renamed | New |
| --- | --- | --- |
| The conversation links of Claude, Codex and Antigravity, their checks and refusal (`historyEntry`, `UnsharedEntry` for stores, `assertHistoryShared`, `RuntimeAccountHistoryNotSharedError`, `ACCOUNT_HISTORY_NOT_SHARED`, its texts) | `RuntimeAccountRunMover` → `RuntimeAccountRunStopper` | `conversation-account.ts` and `conversation_account.json` |
| The move at a message: `endIfNotCurrent` and the mover in `StandaloneRootMessageDelivery`, `ConfiguredAgentExecutionHandle`, `ConfiguredAgentExecutionFactory`, the root builder and the supervisor. Their code goes back to `personal`'s; the member's handle and the supervisor then get only what DS-005 adds | `endIdleRunsOn` → `stopOutdatedRuns`; the roots' `endAgentIfQuiet` → `stopAgent`; `AgentRunService.endIfQuiet` → `stopForAccountChange` | `RuntimeAccounts.isOutdated`, replacing `isCurrent`; `outdated-account.ts`; the repeated start in the two owners of a start |
| `workingRunsOn`, `countWorkingRunsOn`, `backgroundWorkOf`, the unannounced quiet end of a member | `workingOnPreviousAccount` → `workingAgentsStopped` and `agentsNotStopped`; `ACCOUNT_HAS_WORKING_AGENTS` → `ACCOUNT_AGENTS_NOT_STOPPED` | Antigravity's own files read in the account's folder |

Unchanged: the accounts file, sign-in and its terminal, identities, the page's look, the card, the late usage-limit check, the Codex slots, and SR-014's `followRun`, `whenSettled` and lifecycle report.

## Terminology

- **Account:** one of the user's sign-ins to one runtime on this node. **His own** (`"default"`) is the vendor program's own store, as his terminal uses it; this document also calls it Default. An **added** account has a folder of its own.
- **Identity:** whom the vendor program reports for an account: an email, and for Claude an organization, for Codex a workspace. **Identity id:** an opaque UUID for "this account while it reported this identity"; it changes when the reported identity changes, and it never exists without an identity.
- **Sign-in revision** (`signInRevision`): a number in memory, one per account. It goes up whenever somebody may have signed in there anew. A process or reading made at an older revision is not of the account's present sign-in.
- **Conversation account:** the account a provider conversation was begun on, with its identity id, written in the run's own folder (`conversation_account.json`).
- **Active account** (page: green, "In use" for a screen reader): the account the runtime's new processes start on. One per runtime, chosen only by the user.
- **Account environment** (`RuntimeAccountEnvironment`): what turns the server's environment into an account's. An added account removes the runtime's own credential variables and sets its folder variables; Default changes nothing.
- **Process account** (`processAccount`; `processAccountId` is its id): the account a live run works on, with its sign-in revision and identity id when its process was started, held in memory by the backend. It stays while the run is live, also when Claude's or Grok's process is closed for a while. It is null before the first process, and when the run uses a provider relay (a relayed node).
- **Outdated run:** a live run whose process account is not the account in use, or was started before the last sign-in on that account ended; after a sign-in as somebody else, also one started before that was read.
- **Hand-over:** a run whose conversation was begun on another account starts a fresh provider conversation; its next message begins with the existing text that names its work journals. The run, its id and its chat stay the same.

## The Pattern

One manager, four small strategies. The rules are the same for all four runtimes, so they have one owner; only the account's folder differs, so only that is a strategy. This follows `AgentRuntimeStrategy`, which already holds what differs between the runtimes (E-18). Four separate managers would repeat the same rules four times.

| Part | Owns |
| --- | --- |
| `RuntimeAccounts` (new, one) | The list, the active account, the last reported identities, "same account", all refusals, the stored files, and the environment for a process or a sign-in |
| `RuntimeSignInTerminal` (new, one per running sign-in) | The vendor's login command in a PTY: its output kept in memory only, input, size, time limit, end |
| Account folder strategy (new, one per runtime) | What names the account to the vendor program, how its folder is prepared, which settings it shares with the default account |
| `conversation-account.ts` (new, one for all four) | Which account a conversation was begun on, and whether it may be reopened on the account in use |
| `AgentRuntimeStrategy` (existing) | The vendor's status, usage, sign-in and sign-out commands; each now runs for a given account |

| Runtime | Named by | Shared with the default account | Separate |
| --- | --- | --- | --- |
| Claude | `CLAUDE_CONFIG_DIR` | `settings.json`, `CLAUDE.md`, `skills`, `commands`, `agents`, `plugins`, `output-styles` | Sign-in; `projects` (its conversations and Claude's own memory); `.claude.json`, so also Claude's own MCP servers |
| Codex | `CODEX_HOME` | `config.toml`, `AGENTS.md`, `skills`, `rules`, `prompts`, `plugins`, `hooks.json` | `auth.json`; its conversations; Codex's own databases |
| Grok | `GROK_AUTH_PATH` | Everything else (same home), its conversations too; they are still handed over, by the same rule | The sign-in file |
| Antigravity | `HOME`, with shell startup files that give the agent's commands the user's real home | `config`, `settings.json` | Sign-in; its conversations and their files |

| Runtime | Login command in the terminal | Identity read from |
| --- | --- | --- |
| Claude | `claude auth login` | `claude auth status --json`: `email`, `orgName` |
| Codex | `codex login` | `account/read`: `email`, `workspaceName` |
| Grok | `grok login --oauth` | 2.x: `grok whoami`: "Logged in as <email>". 1.x has no such command: its ACP request `_x.ai/auth/info`, field `email` (SR-013) |
| Antigravity | `agy login` | `agy login --status`: "Signed in as <email>" |

## Use Cases And Production Paths

| UC | Status | Current path | Target path | Spines |
| --- | --- | --- | --- | --- |
| UC-001 | Changed | Page → `AgentRuntimeStatusService.check` → `signInReader.read` in the home folder → one `account.state` | The same, once per account, with each account's environment; a signed-in reading carries the identity → `RuntimeAccounts.recordIdentity` → `accounts[]` | DS-001 |
| UC-002 | New | — | Add → new unlisted folder → `RuntimeSignInTerminal` in its environment → the program ends → read → signed in and not listed: listed; anything else: signed out and folder deleted | DS-002 |
| UC-011 | Changed | Codex, Grok: the command without a terminal; Claude, Antigravity: a hint | Sign in → the same terminal in that account's environment → read → identity recorded, outcome for the note | DS-002 |
| UC-012 | New | — | The terminal belongs to the row's operation on the node; each window attaches and gets the output so far | DS-009 |
| UC-003 | New | — | Use → the status service reads the account's sign-in → `RuntimeAccounts.use` → the runtime's outdated runs are stopped through their owners | DS-003, DS-005 |
| UC-004 | New | — | Message → the run's owner restores it, as after any stop → the launch owner asks for the account: the conversation is of another one → the existing renewal: fresh session → posted, with the hand-over text | DS-004 |
| UC-005 | New | — | Switch → every live run of the runtime, idle or working, is interrupted and stopped by its owner; one that is just starting is started once more by its own start, on the account in use, before its message is posted | DS-005 |
| UC-006 | Changed | The failure card shows the limit and reset (E-12) | The backend's failure carries `account_identity_id` → record → card, which looks the email up. The switch stopped the run; Continue restores it on the account in use with a hand-over | DS-006, DS-004 |
| UC-007 | New | — | Remove → the status service stops a run Switch could not stop (refusal if it fails again), runs sign-out, then `RuntimeAccounts.remove` | DS-007 |
| UC-008 | Changed | `runtimeNotSignedInText(kind)` on a turn failure or start refusal | The text stays as today, without an account. The card adds the email from `account_identity_id`, and says so when another account is in use now | DS-006 |
| UC-009 | Changed (page) | Vendor default store | Only his own account: it is active and adds no variables; every agent path is as today. The page shows the email | DS-001, DS-004 |
| UC-010 | Passing through | Relayed node | A run with a relay gets no account environment, and its process account is null, so no switch stops it. The row stays as today | DS-004 |

## Relevant Supplemental Task Artifacts

| Artifact | Purpose | IDs | Relationship | Status |
| --- | --- | --- | --- | --- |
| `autobyteus-web-design`, `runtime-accounts-redesign-498` (specification to follow; prototype `components/settings/agent-runtimes/{AgentRuntimeAccounts,AgentRuntimeRow,AgentRuntimeSignIn}.vue`, `TurnFailureSegment.vue`) | The page the user approved: layout, states, transitions, copy (en, zh-CN) | REQ-001 to 011, AC-001 to 016 | The web files below implement it. Its simulated parts (delays, small window, texts after the browser step) are not requirements | Page approved by the user 2026-12-21 |
| `evidence/account-identity/`, `evidence/pty-sign-in/` | The four identity commands; two login commands in a PTY | E-28, E-29 | The strategies and the terminal follow them | Evidence |
| `evidence/data-contract-prototype/walk.mjs` | The folder strategies run against the four real programs | E-20 | The strategies follow it: entries, variables, startup files | Evidence |
| `product-design-request.md` | The request to the Product Team | — | History | Done |

## Task Design Health Assessment

- Change posture: Feature
- Current design issue found: No
- Structural triggers that could fire, and why each does not:
  - One fact, several owners. The active account has one owner, `RuntimeAccounts`. Each process account is held by the one backend that owns that process. The credential variable lists, which existed in four private copies, get one owner.
  - Duplicated policy across four runtimes. The rules (the own account, active, same account, refusals) live once in `RuntimeAccounts`; which runs a switch stops lives once in `RuntimeAccountRunStopper`; whether a conversation may be reopened lives once in `conversation-account.ts`. Only the folder layout is per runtime. Stopping, restoring and the renewal are each run owner's existing code.
  - A shared structure growing loose. `AgentRuntime.account` is replaced, not paired with a second field.
  - Option creep in the strategy. Account reads take an explicit environment, not an optional flag.
- Deliberate deviations: none.
- Root cause classification: No Design Issue Found
- Refactor needed now: No. The strategy interface gains an environment. The Codex slot key gains the account. Both are extensions of healthy owners.

## Base Update (SR-009; read again 2026-12-21): `origin/personal` @ `4f85e08da4`

Everything 888 and 884 removed stays removed. On top of the new code, this ticket adds its accounts:

| New code in `personal` | How the accounts fit |
| --- | --- |
| The four runtimes have one mode, sign-in; relayed nodes use the relay | An added account applies whenever the node is not relayed. There is no third case |
| `AgentRuntime.auth` is replaced by `key`, set for DeepSeek Harness only; `readKey` | Kept as is. `accounts` replaces only `account`. Accounts never read `key` |
| `CodexThread.onKeyRefused` is removed; `endRuntime` handles an app-server that closed unexpectedly | The app-server slot stays (account, folder), so an unexpected close ends only runs of that account's app-server |
| `isUnresumableCodexThread` matches Codex's provider refusal anywhere in its text | Unchanged, for a thread that is lost on its own account. A thread of another account is never offered to Codex |
| Checks have a scope, `versions` or `withAccount`; `recheckChangedCopy` restarts a check when the runtime's copy changes | Per-account readings run only in the `withAccount` scope. A `versions` check keeps the last account readings and starts no vendor program for an account. A restarted `withAccount` check reads the accounts again; a reading of an outdated generation is dropped, as for the single account |
| A Team member's stop reads `offline` and says so on its stream (autobyteus-729) | Switch uses the member's Stop as it is: the member really is stopped until its next message. The member handle needs no change |
| `resolveCodexAppServerLaunch` gets its relay from `processNodeRelayAccess` | With no relay, the account's `build(process.env)` is the environment |
| Page: no switch in the Account cell; DeepSeek names its key; no "Use previous version" | The redesigned page is built on this table. `runtime-account-choice-888`'s "Together With Several Accounts" and `runtime-accounts-498`'s UI specification no longer apply |

## Data Contract

- Contract location: this section
- Shown to the user: the first version with SR-003, 2026-12-21; this one (SR-010) with this review. Main changes: no labels; what the programs last reported is remembered with each account; a failure keeps an opaque id; the sign-in terminal.

### The folder's name

- `<server data>/agent-runtime-accounts/`. AutoByteus always says "agent runtime" for Claude, Codex, Grok and Antigravity (GLOSSARY.md), and the page is Agent Runtimes. "Runtime" alone also names other things, and "provider" already means the API-key providers and the provider relays.
- It is not inside `<server data>/agent-runtimes/`: that folder holds installed programs, which updates and removals replace. A sign-in must not live there.
- The ticket branch still creates `runtime-accounts` (`runtime-accounts.ts:30`, the stand-in program and three test files). Nothing with that name was released, so it is renamed without a migration. The code's own names (`RuntimeAccounts`, `runtime-management/runtime-accounts/`) stay.

### Stored: `<server data>/agent-runtime-accounts/accounts.json` (mode 0600), the accounts

One file for all four runtimes, one shape.

| Field | Meaning | Written by | Read by |
| --- | --- | --- | --- |
| `runtimes` | One entry per runtime; key: the runtime kind (`claude_agent_sdk`, `codex_app_server`, `grok_build`, `antigravity_cli`) | `RuntimeAccounts` | `RuntimeAccounts` |
| `runtimes.<kind>.activeAccountId` | The account in use: `"default"` (his own) or an added account's `id` | Switch | Every process start; the row |
| `runtimes.<kind>.accounts[]` | His own first, then the added ones in the order added | Add (after its sign-in is confirmed), Remove, `recordIdentity` | The row, every account action |
| `accounts[].id` | `"default"`, or a new UUID, which is also the name of the account's folder | Add | `activeAccountId`, the folder |
| `accounts[].identityId` | A UUID for this account while it reports this identity. In the file only together with `identity` | `recordIdentity` and `finishAdd`, nothing else | The failed turn; the runtime reading; the card's look-up |
| `accounts[].identity` | Whom the vendor program reported last, **in that provider's own fields** (next table). Left out until something was reported | `recordIdentity`, after each signed-in reading | The row (also while signed out, unreadable or being checked), the card's look-up, "same account" |

| Provider | `identity` holds | Read from |
| --- | --- | --- |
| Claude | `email`, `organization` | `email`, `orgName` |
| Codex | `email`, and `workspace` when it has one | `email`, `workspaceName`: the ChatGPT workspace, "when available" (Codex's own schema, 0.179.0) |
| Grok | `email` | 2.x: "Logged in as …"; 1.x: `_x.ai/auth/info` → `email` |
| Antigravity | `email` | "Signed in as …" |

- **No file, or no entry for a runtime,** means "his own, in use, nothing reported yet".
- **Ours and theirs are apart.** `id`, `identityId` and `activeAccountId` are ours and equal for every provider, because the list, Switch and Remove are the same. `identity` is theirs: each provider's strategy fills only what its program reports, under the program's own name (Codex says workspace). A field a program doesn't report is not in the file, also not as null.
- **One place knows the fields:** `runtime-account-identity.ts` lists them per runtime and gives the two answers the shared code needs: whether two identities are the same, and what to show (the email, and the organization or workspace). The page, the card and `RuntimeAccounts` have no branch per provider. A new provider adds its line there and its strategy.
- **Not stored, on purpose:** the sign-in state (read live), the folder's path (it follows from runtime and `id`), any token, any sign-in output.
- **When the identity id is made (SR-011, AR-015):** when a signed-in reading reports an identity and the record has none, or another one. Never before an identity is known, so an id can't pass to somebody else.
  - A failure before the first reading carries no id. The rules for such a record apply: with one account its reset as today, with several no name and no reset.
  - A signed-in reading without an email changes nothing, with one exception: the first signed-in reading after a sign-in on that line. Then the old identity and its id are removed ("Email unknown"), because it can be somebody else.
- **A late reading records nothing.** One that began before a sign-in (its environment's revision is older) is used only when it reports the recorded identity. Otherwise the line keeps its last state until the next reading.
- **Same account:** every field of that provider's `identity` is equal; the email without regard to case, a missing field only to a missing field. By email alone, one person's second organization could never be added.
- **A reported identity never stops an agent.** A malformed one counts as not reported, and its `identityId` goes with it, so an old failure can't get a wrong name. A field that isn't that provider's is ignored. Failing to save an identity is logged without its content, and the run goes on.
- **A file that can't be read** (see Invariants): a runtime without an added account's folder runs on his own account, because there is no other. A runtime with one refuses to start. What the row then shows and offers: `accountsMode` in the page's API.
- **Privacy (REQ-010).** An email or organization leaves `accounts.json` only through the two GraphQL reads below. It never goes into a log, prompt, tool answer (the available-runtimes report included), raw trace, run history or stream payload. Those carry at most `account_identity_id`.

### Stored: the account's folder `<server data>/agent-runtime-accounts/<kind>/<id>/` (mode 0700)

Filled by the vendor's program, which keeps the sign-in there or in the system keychain. AutoByteus creates it, adds the links in the table above, and never opens what the vendor writes.

**While an Add runs** the folder is not listed yet. An empty file `<id>.pending` beside it says so; it goes when the account is listed or the folder is deleted. At server start, each folder with such a file is signed out and deleted: what a stopped server left behind. A folder without the file is never deleted there. The folder can't be renamed afterwards, because Claude's keychain entry depends on its path.

### The account folder's settings links

- **Which:** the "Shared" column of the pattern table. An entry is linked at each preparation when Default has it, so one the user creates later in Default is linked at the next start.
- **Conversations are never linked, moved, copied or opened.** Each account's program keeps them in its own folder. AutoByteus writes nothing into the user's own vendor folder.
- A settings file the vendor first creates, or replaces, while an added account is active stays that account's own (logged).
- Preparation runs at Add and at every process start on an added account (`launchFor`). An account folder that is not a folder, or can't be prepared, is the general failure of that action or start, logged without content. There is no special code for it.
- **Folder deletion** removes links and never follows them (`fs.rm` with `recursive`). A unit test proves this.
- A folder the ticket branch made earlier can still hold links to conversations. Nothing was released, so no code cleans them up; test data is made anew.

### Stored: the account of a run's conversation, `<run folder>/conversation_account.json` (SR-015)

One small file beside the run's other records, for every agent run of the four runtimes: single, Team or Org member, delegated, application, Model Router's.

| Field | Meaning | Written by | Read by |
| --- | --- | --- | --- |
| `runtimeKind`, `conversationId` | The provider conversation this file is about: the run's saved platform id | The runtime's launch owner, once the conversation's id is known: at its start and at each restore | The same launch owner, before it reopens a saved conversation |
| `accountId` | `"default"` or the added account's id it was begun on | The same | The same |
| `identityId` | That account's identity id then; left out when none was known. Opaque, no email | The same | The same |

```json
{ "runtimeKind": "codex_app_server", "conversationId": "0199…", "accountId": "301f1777-6f1f-4188-9b3e-0a4add7b7738", "identityId": "d2a90c84-0c39-4a5e-8a43-1b7f65b0e921" }
```

**May this conversation be reopened on the account in use?** Asked before any vendor program starts.

| The file | Answer |
| --- | --- |
| Same runtime, conversation and account; the identity ids are equal, or one of them isn't known | Yes: it is resumed as today |
| Another account, or another identity on the same line (he signed in there as somebody else) | No: hand-over |
| Missing | Yes on his own sign-in, where every conversation from before this ticket was begun; no on an added account |
| Unreadable, or about another conversation id | No: hand-over. A hand-over loses little; a wrong resume can leave an agent that fails at every message |

- **"No" is `ConversationOnAnotherAccountError`,** a kind of `SavedRuntimeSessionMissingError`, so the two existing renewal owners handle it. The only addition there: the line in the chat reads "Codex account changed, so a new session continues from the work journal." (the runtime's name; no email, because agents can read it).
- **It is asked only when a run is restored.** A program that is reopened inside a live run (Claude after its process ended, Grok for new tools) stays on the run's own account: `launchFor(kind, <the run's account id>)`, without the question. Otherwise a sign-in changed in a terminal could make a live run fail at each message.
- **The file follows the id.** Codex gives a run without messages a new thread id at a reopen (`reopenThread`); the file is written there again. A write that fails is logged, and the run goes on; its next restore is then a hand-over.
- **Why a file and not a field beside the saved platform id:** three record families (single run, Team tree, applications' runs) commit that id at different moments. The conversation id in the file makes an old file harmless. It is deleted with the run's folder.
- **No vendor text decides anything.** The rule is the same for Grok, whose conversations lie in one home.

### Stored, one optional field: the run's `turn_failure` record

| Field | Meaning | Written by | Read by |
| --- | --- | --- | --- |
| `account_identity_id` | The identity id of the account the failed process ran on, taken when that process started. Present for Claude, Codex, Grok and Antigravity on a sign-in whose identity was known, also with one account. Absent for a relay, other runtimes, a process started before any identity was read, and records from before this ticket. It is opaque: no email, path or credential | The backend, on its `TURN_FAILED`. The payload type and its parser are owned by `agent-execution/domain/turn-failure-payload.ts`; stored in the raw trace by `external-runtime-memory-writer`, as `key_problem` is | The failed-turn card, live and replayed, standalone and member |

The terminal `ERROR` event also carries `account_id` (the account) and, when known, `account_identity_id`, for the late usage-limit check only. `account_id` is not copied to `TURN_FAILED` or stored.

### Exchanged: the node's runtime reading (`availableAgentRuntimes`), one optional field

| Field | Meaning | Read by |
| --- | --- | --- |
| `agentRuntimes[].accountIdentityId` | The identity id of the account the entry's `limits` and `models[].blocked` were read on, after that reading's own sign-in report was recorded. Present for the four runtimes on a sign-in | The failed-turn card. Model Routing ignores it. Agents may see it: it is opaque |

### Exchanged: the card's look-up `agentRuntimeAccountIdentities(runtimeKind)` (SR-010)

Returns `[{ identityId, email, organization, active, signedOut }]` (`organization`: what to show beside the email, Claude's organization or Codex's workspace), one per account, from `accounts.json` and, for `signedOut`, the status service's last answer in memory (false when there is none): no vendor program is started. The card names an account when the list has more than one entry and contains the failure's identity id; the organization is added only when another entry has the same email. Not in the list (removed, or that line is another account now): no name.

### The failed-turn card's reset (SR-007, DI-002; revised in SR-010)

DEC-010 (turn-failure-error-and-continue) stands: the reset is not stored with the failure. The card reads it from the node's runtime reading when it is shown, and the record keeps what selects the reading.

- **Match.** The card uses a model's `blocked.until` only when the reading's entry was read on the failure's account: `accountIdentityId` equals `account_identity_id`.
  - A record without one (from before this ticket, or a failure before any identity was read) matches as today when the runtime has one account, and never when it has several.
  - An entry without one (a relayed node) matches as today, by runtime and model.
  - No match: no reset time, with the existing guidance ("Switch the model, or continue later.").
- **Freshness across Switch.** If a reading under 30 seconds old was read on another account, the card asks once for a fresh one. That forced read is shared: it joins a read in flight, and a reading under 2 seconds old counts as fresh. The Settings page forgets the cached reading and the cached look-up after a successful Switch, Remove or sign-in.
- **Order.** The usage-limit card looks the email up only after its reading, because that reading also notices when an account reports another identity. So after his own sign-in changed in a terminal outside AutoByteus, the old id has gone from the list before the card names anything. A failure that still carried the old id gets no name and no reset: nothing rather than something wrong. A cached reading can be up to 30 seconds behind such a change.

### The signed-out card (SR-010)

- The card knows a signed-out failure by the existing code `RUNTIME_NOT_SIGNED_IN` (Codex, Claude). Its text stays as it is today and names the runtime only.
- With several accounts the card adds the account's email from the look-up.
- **The failed account is not the one in use any more** (another identity id is active, and that account is not known to be signed out): the guidance is "Agents now use {active}. Continue to use it."; without a known email "Agents now use another account. Continue to use it." In every other case: "Sign in again, then continue."
- **The same account signed in again keeps "Sign in again, then continue."** The node's last answer can be older than the failure, so the card never claims that this account works again. Continue works as soon as it does.
- Grok and Antigravity find out at the start of a process. That refusal is a message without a card and names the runtime only; Settings shows which line is amber.

### The late usage-limit check (SR-008, CR-003)

Claude, Grok and Antigravity give no usage-limit signal. For them, `LateUsageLimitClassification` asks after a terminal error whether the run's model is blocked now (`late-usage-limit-classification.ts`). That check must read **the account the failed turn's process ran on**, not the active account.

- **The account.** The classifier takes it from the terminal `ERROR` it observes (`account_id`, and `account_identity_id` when known). The backend stamps that error with the turn's process account when it creates the error, not at delivery, so a process that has already exited still has its account.
- **The reading.** `ModelBlockedReading.isModelBlocked(runtimeKind, model, { accountId, identityId } | null)`. The composition binds it to `AvailableAgentRuntimesService.readRuntime(kind, {accountId})`:
  - no account (relay, other runtimes), or the active one: today's reading;
  - another account that still exists: the same limits read and coverage (`blockByLimits`) in `environmentOf(kind, accountId)`. It is not cached for, or seen by, Model Routing;
  - the entry must have been read on the asked account, **and on the same identity** (SR-011): if somebody else signed in on that line meanwhile, its limits say nothing about the failed turn. The match is the card's: equal identity ids; without one on the error, only when the runtime has one account. Otherwise the answer is "not blocked".
- **An account that is gone** (removed, unreadable file): no reading, so not classified, as with any unreadable reading today; the card shows the general error.
- **When it still matters (SR-015):** the user hits a limit and switches while this check is running.
- **Results:**
  - A turn on his own account that hits its limit just before a switch is classified on his own account. Its card names that one, with no reset time (AC-007).
  - An unrelated error there, while the account in use is exhausted, stays unclassified.
  - Codex is unchanged: it has its own signal.
- **Not changed:** Model Routing's detector and choices (the active account).

### The switch note's second sentence (SR-008, CR-004; SR-015)

Use's result carries two numbers, both from the stopper. The page already has the email of the account that was in use.

| Field | Meaning | Note |
| --- | --- | --- |
| `workingAgentsStopped` | Stopped runs that worked at that moment (`busyStatusOf(run).busy`) | Above 0: "Agents working on {email} were stopped. Send a message to continue." |
| `agentsNotStopped` | Runs still live on the old account afterwards | Above 0, instead: "{n} agents could not be stopped and still use {email}. Stop them, then continue." |

- Both 0 (only idle ones, or none): the first sentence alone, as approved.
- The switch has succeeded in every case. A failure of the stopping itself never turns it into a refusal; it is logged with the run id.
- Texts, same keys and places as today:

| Key | en | zh-CN |
| --- | --- | --- |
| `accounts.note.working` | Agents working on {{who}} were stopped. Send a message to continue. | 正在 {{who}} 上工作的智能体已停止。发送消息即可继续。 |
| `accounts.note.notStopped.one` / `.other` (new) | 1 agent could not be stopped and still uses {{who}}. Stop it, then continue. / {{count}} agents could not be stopped and still use {{who}}. Stop them, then continue. | {{count}} 个智能体未能停止，仍在使用 {{who}}。请先停止它们，再继续。 |
| `accounts.removeWorking` | An agent still runs on it and could not be stopped. Stop it, then remove the account. | 仍有智能体在此账号上运行且未能停止。请先停止它，再移除账号。 |
| `accounts.note.notShared`, `accounts.note.notAdded` | Go, with the state that shows them and `wouldLose` | The same |

### Exchanged: the page's API (`AgentRuntime`)

`accounts` replaces `account`; one release, no old field beside it (DESIGN rule 9).

| Field | Meaning | Read by |
| --- | --- | --- |
| `accountsMode` (SR-011; replaces the branch's `supportsAccounts`) | What this row can hold; next table | The Accounts cell |
| `accounts[].id` | `"default"` or the UUID | Every account action |
| `accounts[].own` | True for his own sign-in; always the first entry | The row: no trash icon |
| `accounts[].active` | Exactly one is true, unless `accounts` is empty (`UNREADABLE`) | The row's colour; the runtime's own state |
| `accounts[].state` | Signed in, signed out, unknown, checking, not applicable (as today). `checking` only while nothing is known yet; a new check keeps the last answer until it has its own | The row |
| `accounts[].email`, `.organization` | What `runtime-account-identity.ts` gives to show, or null. For Codex, `organization` is the workspace | The row |
| `operation` with `kind: signIn` | `accountId`: the account being signed in, null for an Add. `state`: `running`; `didNotFinish` (the program ended and the account is not signed in; its terminal stays until closed); `finished` with `outcome` | The row, the terminal |
| `operation.outcome` | `added`, `signedIn`, `signedInAsOther` (another identity than before), `listedTwice`, `alreadyListed`, `alreadyListedSignedOut`, `notConfirmed`. With `outcomeAccountId`, the line it is about. Gone at the next account action or check | The note under the accounts |

**The row's four modes (AR-016).** The node decides; the page has no rule about platforms, relays or files.

| `accountsMode` | When | `accounts` | Offered |
| --- | --- | --- | --- |
| `SEVERAL` | The four runtimes on a node that isn't relayed, on a supported platform, with a list that can be saved | All, his own first | Everything in the next table |
| `OWN_ONLY` | No further account can be added here: `supported(platform)` is false (Antigravity outside macOS until checked), or `accounts.json` can't be read or saved while this runtime has no added account's folder | His own | Sign in (AC-015), Check again. No Add; there is nothing to switch to or remove |
| `STATE_ONLY` | A relayed node (UC-010) and DeepSeek Harness | One entry with the state only, as today; no email | Nothing. The cell is today's (VIS-29), also when no email is known |
| `UNREADABLE` | `accounts.json`, or this runtime's entry in it, can't be read, and this runtime has an added account's folder | Empty: which account is in use can't be known | Check again. The cell shows "Couldn't check" alone, without Add, as the approved rule L-6 has it for a runtime that was never read |

- The log says which file can't be read and for which runtime, never its content. In `OWN_ONLY` for that reason a reported identity can't be saved, so the line reads "Email unknown".
- **Add is refused before the terminal opens** when the mode isn't `SEVERAL`, so nobody finishes a login that can't be listed. If the write still fails after the login: signed out, folder deleted, outcome `notConfirmed`.
- In `STATE_ONLY` and `UNREADABLE` every account action is refused, in `OWN_ONLY` all but Sign in for `"default"`. Codes: `ACCOUNTS_UNREADABLE` when the file is the reason, else `AGENT_RUNTIME_SIGN_IN_UNSUPPORTED` for Add and Sign in and `ACCOUNT_NOT_FOUND` for Switch and Remove. The page doesn't offer these actions, so only a stale window meets them; it shows the general failure text and reads the row again.
- The page's rule for a status-only window stays apart from the mode, as today.

| Action | Input | Refusals |
| --- | --- | --- |
| Add (`addAgentRuntimeAccount`) | runtime | By mode, above; `AGENT_RUNTIME_BUSY`; `AGENT_RUNTIME_SIGN_IN_UNSUPPORTED` (relayed node, no browser, platform not supported) |
| Sign in (`startAgentRuntimeSignIn`) | runtime, id | The same, plus `ACCOUNT_NOT_FOUND` |
| End a sign-in (`endAgentRuntimeSignIn`) | runtime | None: it ends a running one, or closes the terminal of one that did not finish |
| Switch (`useAgentRuntimeAccount`) | runtime, id | `ACCOUNT_NOT_SIGNED_IN`, `ACCOUNT_SIGN_IN_UNREADABLE`, `ACCOUNT_NOT_FOUND`; none of them stops an agent. On success also `workingAgentsStopped`, `agentsNotStopped` |
| Remove (`removeAgentRuntimeAccount`) | runtime, id | `ACCOUNT_IS_DEFAULT`, `ACCOUNT_IS_ACTIVE`, `ACCOUNT_AGENTS_NOT_STOPPED`, `ACCOUNT_NOT_FOUND`; `AGENT_RUNTIME_BUSY` while it is being signed in, or while the runtime is being installed, updated or changing its channel: Remove runs that program to sign out. An install, update or channel change is refused the same way while a Remove runs |

- **What the page shows from this** (all cases are in the UI/UX specification):
  - One account, signed out: only the Sign in button, which signs in his own (`"default"`).
  - Several: one line each; amber or grey with Sign in when signed out; "Couldn't check" when unknown, never the look of a signed-in line.
  - A sign-in and a change of version of the same runtime exclude each other, as the node refuses it. Remove is not offered during a change of version either. Switch stays possible during both.
  - Not applicable (Codex with a provider that needs no OpenAI sign-in): the dash of today, no Add.

### Exchanged: the sign-in terminal, WebSocket `/ws/agent-runtimes/:runtimeKind/sign-in` (SR-010)

| Message | Direction | Meaning |
| --- | --- | --- |
| `output` (base64) | Node → page | The first message holds everything printed so far, then each new part. The first line, `$ claude auth login`, is written by the node: program name and arguments, never the folder or a variable |
| `input` (base64), `resize` | Page → node | As the workspace terminal's messages, with the same codec |
| `ended` | Node → page | The program ended, or there is no sign-in |

- The route goes through the node access gate, like `/ws/terminal`. Closing the socket ends nothing (UC-012). Several windows may attach; all see the same, and the last size sent counts.
- **In memory only:** the output so far (the last 64 KB) lives in the session object. It is dropped when the sign-in finishes with an outcome (the page then closes the terminal), when the terminal is closed, when the next sign-in of that runtime starts, or with the server. It is never logged, stored, parsed or sent anywhere else, and input is never kept (REQ-009). AutoByteus learns the result only from the program's own status command.
- The page makes an `https` address in the output clickable on the user's own computer. On a remote node the page belongs in that node's browser, so it stays plain text.

### How a sign-in ends (SR-010)

The program's end, the close icon, 10 minutes (as today) or a server stop end the terminal. After the program's own end the node reads that account's sign-in once.

**The order is always the same (SR-011, AR-017):** the program is gone (DS-009) → for a line: `RuntimeAccounts.signInEnded(kind, id)` → the reading → the outcome → for a discarded Add: the sign-out → the folder is deleted. So nothing reads, signs out or deletes while the login program may still write.

- `signInEnded` is called for every end on a listed line, whatever the outcome: the program may have changed the sign-in even when it was closed. From then on every run and reading from before is outdated (AR-014), and the runtime's outdated runs are stopped, as at a Switch. On the line in use, Sign in is offered only when it is signed out, so no working agent is lost. The next message continues the same conversation when the same account signed in again, and hands over when it is another one.
- **A run started between that end and the reading** (AR-025) opens on what the record still says, so on the first person's conversation. If the reading then finds somebody else, that run is stopped too, whoever read it: the sign-in itself, or a later Check again after `notConfirmed` ("Which run is outdated").
- If the program can't be ended even by force, the node logs it, reads nothing and ends the operation with `didNotFinish`. An Add keeps its folder and `.pending`; the next server start signs it out and deletes it.


| Reading | Sign in on a line | Add |
| --- | --- | --- |
| Signed in | Identity recorded. Outcome `signedIn`; `signedInAsOther` when it differs from the record; `listedTwice` when another line has the same account. The line shows what its program reports, in every case | Not listed yet: listed, outcome `added`, not in use. Listed: signed out and folder deleted, outcome `alreadyListed` or `alreadyListedSignedOut` |
| Signed out | `didNotFinish`; the terminal stays | The same; signed out and folder deleted |
| Unknown | `notConfirmed`: the line shows "Couldn't check", the note asks for Check again. The sign-in may well have worked, so signing in again is not the advice | `notConfirmed`: nothing is added, the note says to try again; signed out and folder deleted |
| Closed by the user | The program is ended (DS-009); the state is read again; no outcome | Signed out and folder deleted; no outcome |
| Time limit | The same, with `didNotFinish` unless the reading says signed in | Signed out and folder deleted, `didNotFinish` |
| Server stop | The program is ended (DS-009) | The folder goes at the next start (`.pending`) |

- A sign-in is never moved, copied or shared between accounts (REQ-009), so Add never repairs a signed-out line.
- "Signed out" for a discarded Add runs the vendor's sign-out in that folder's environment first, because Claude and Antigravity may use the system keychain.

**Remove, in detail**

- **Remove signs the account out first**, with the runtime's own command in that account's environment (`claude auth logout`, `codex logout`, `grok logout`, `agy logout`), then deletes the account's folder. Deleting the folder alone is not enough: Claude and Antigravity can keep the sign-in in the system keychain, outside the folder. If the sign-out command fails, the failure is logged, without its output, and the removal still completes. The provider's copy of that account's conversations goes with the folder (Grok's stay, in the shared home). The chats and work journals are AutoByteus's own and stay.
- **Remove stops a run that is still on that account first** (MP-001): normally none, because Switch stopped them. If one can't be stopped, Remove is refused with `ACCOUNT_AGENTS_NOT_STOPPED`, and nothing is signed out or deleted.
- **Where the page is a status-only remote window** (no browser can open there), Switch and Remove work; Add and Sign in are not offered, as today.

### In memory: the account environment

`RuntimeAccountEnvironment` = `{ runtimeKind, accountId: "default" | uuid, signInRevision, build(base: NodeJS.ProcessEnv): NodeJS.ProcessEnv }`. Only `RuntimeAccounts` creates it, through `environmentOf(kind, id)`, `activeEnvironment(kind)`, `launchFor(kind)`, which also prepares the folder and adds the account's `identityId` when there is one, or `beginAdd(kind)` for a folder that is not listed yet. It is the one account input of every read, sign-in, sign-out and process start (AR-009).

- **Default:** `build(base)` returns `base` unchanged, as today (UC-009).
- **Added account:** `build(base)` removes the runtime's own credential variables, then sets the folder variables. Credential variables outrank a folder's sign-in (MP-003).

| Runtime | Credential variables removed for an added account | Variables set | Default store linked from |
| --- | --- | --- | --- |
| Claude | `CLAUDE_CODE_OAUTH_TOKEN`, `CLAUDE_CODE_OAUTH_TOKEN_FILE_DESCRIPTOR`, `ANTHROPIC_API_KEY`, `CLAUDE_CODE_API_KEY`, `CLAUDE_CODE_API_KEY_FILE_DESCRIPTOR`, `ANTHROPIC_AUTH_TOKEN` | `CLAUDE_CONFIG_DIR` | The server's `CLAUDE_CONFIG_DIR` if set, else `~/.claude` (the rule of `claude-agent-runtime-strategy.ts:41`) |
| Codex | `OPENAI_API_KEY`, `CODEX_API_KEY` | `CODEX_HOME` | The server's `CODEX_HOME` if set, else `~/.codex` (`runtime-default-skill-folders.ts:13`) |
| Grok | `XAI_API_KEY`, `GROK_API_KEY`, `GROK_AUTH_PROVIDER_ACCESS_TOKEN`, `GROK_XAI_API_BASE_URL` | `GROK_AUTH_PATH` | Nothing linked (same home) |
| Antigravity | `GOOGLE_API_KEY`, `GEMINI_API_KEY` | `HOME`, `BASH_ENV` | `<os.homedir()>/.gemini/antigravity-cli` |

The lists move from their private copies (`claude-sdk-spawn-environment.ts:5-13`, `codex-app-server-launch-config.ts:63`, `grok-build-launch-profile.ts:110`, `antigravity-relay-launch.ts:11`) into one leaf module, `runtime-management/runtime-credentials/runtime-credential-env.ts`. The relay launches and the folder strategies both import it. For the relay this changes nothing, except that Antigravity's relay launch now also drops an inherited `GEMINI_API_KEY` before setting its own.

### In memory: the process account

Each backend holds the account its run works on, with the sign-in revision and the identity id of the moment its process started: `AgentRunBackend.processAccount(): { accountId, signInRevision, identityId? } | null`, read through `AgentRun.processAccount`; below, `processAccountId` means its `accountId`. It stays while the run is live, also while Claude's or Grok's process is closed, because the next process opens on the same account. **It is set in the same step in which the launch owner got the account from `launchFor`**, before the program is started: a Switch that comes while the program opens then sees which account the run is on. It is null before a new run's first process, for a relay run, and for runtimes without accounts (native, DeepSeek, other ACP runtimes). After a restart no run is live, so nothing needs saving.

**Which run is outdated (SR-011, AR-014; SR-015).** `RuntimeAccounts.isOutdated(kind, processAccount)` is true when that account is not the one in use, **or** its revision is older than the one `signInEnded` last gave that account. It replaces `isCurrent`.

- **Where it is asked** (one question, `isOnOutdatedAccount(run)` in `agent-execution/services/outdated-account.ts`; a run without a process account is never outdated):
  - by the stopper, for all live runs of the runtime: after a Switch, after a sign-in ended on a listed line, when a reading finds somebody else there, and before Remove;
  - by the owner of a start, when the start is finished and before anything is posted (DS-005);
  - by the run's owner once more inside its lane or fence, right before it stops the run, so a replacement is never stopped.
  - Not at messages to a run that was already live.
- **The revision** lives in `RuntimeAccounts`, in memory, one number per account, with the number since which its present sign-in counts (`since`) and whether somebody read who signed in (`unread`):

| Event | Number | `since` | Live runs of that account |
| --- | --- | --- | --- |
| `signInEnded` | up | the new number | Outdated; the status service asks for the stop |
| `recordIdentity`, the first reading after it: the same account, or the first identity ever | up only when a new identity id was saved | unchanged | Those started since then stay |
| `recordIdentity`, the first reading after it: another account, or no email where one was known | up | the new number | Those started since then are outdated too. `RuntimeAccounts` tells its one listener, which asks for the stop |
| `recordIdentity` without a sign-in in AutoByteus: another account (changed in a terminal outside) | up when saved | unchanged | Stay. A background reading must not interrupt work. New agents get a new Codex app-server, and the run's next restore hands over, because the identity id differs |

  - **The listener** (`onOutdated(kind)`) is set once, by the composition, to the stopper. So it doesn't matter who made that reading: the sign-in, Check again, the page's query or the availability reading behind the card. The reading doesn't wait for the stop, and a failed stop is logged.
  - An identity that can't be saved raises nothing (AR-019). `unread` then stays, so the next reading that can be saved decides.
  - While the accounts file can't be read, no run is outdated.
- **One rule for the four runtimes.** A Codex app-server keeps the sign-in it started with (reproduced in ARCH-REV-007). What a running Claude, Grok or Antigravity program does was not tested and doesn't matter: none of them is used for a new turn after a sign-in on its line.
- **Codex app-servers are shared by (account id, revision, folder)** (DS-008), so neither a new agent nor a reading after a sign-in joins an older one. The process account is that of the app-server.
- **When the runtime becomes `UNREADABLE` during an open conversation** (AR-019), a live run goes on, on the account it works on; a restore or a new start is refused with the reason. Switch and Remove are refused then, so nothing can become outdated.
- **A start during a running sign-in or a Switch** is judged by its owner when it is finished, and repeated then if it is outdated (DS-005).
- **Limit:** a sign-in changed in a terminal outside AutoByteus is noticed at the next reading by a new program. While an agent works in the home folder on Codex, that reading shares its app-server and can still report the old account, until the app-server ends. A card then says what the process ran on, which is right.

### Example

`accounts.json`:

```json
{
  "runtimes": {
    "claude_agent_sdk": {
      "activeAccountId": "301f1777-6f1f-4188-9b3e-0a4add7b7738",
      "accounts": [
        { "id": "default", "identityId": "7c1e5a0b-52b7-4a8c-9d53-3f3f0f7f2c11", "identity": { "email": "alex@gmail.com", "organization": "Personal" } },
        { "id": "301f1777-6f1f-4188-9b3e-0a4add7b7738", "identityId": "d2a90c84-0c39-4a5e-8a43-1b7f65b0e921", "identity": { "email": "alex@company.com", "organization": "Northwind" } }
      ]
    },
    "codex_app_server": {
      "activeAccountId": "default",
      "accounts": [
        { "id": "default", "identityId": "77c19a52-6f0e-4a0b-8b1e-9f4d5c2a7e10", "identity": { "email": "alex@gmail.com" } },
        { "id": "a3d4e9b2-1c7f-4e05-9b61-2f8c0d5e7a14", "identityId": "9f02c6d1-3b7a-4c58-a1de-60b2e7f49c33", "identity": { "email": "alex@gmail.com", "workspace": "Northwind" } }
      ]
    },
    "grok_build": {
      "activeAccountId": "default",
      "accounts": [
        { "id": "default", "identityId": "b81e0d47-95ac-4f7e-b2c4-1d8f6a3e5b92", "identity": { "email": "alex@gmail.com" } }
      ]
    }
  }
}
```

### Invariants

- Exactly one active account per runtime; `activeAccountId` is `"default"` or the `id` of a listed account.
- Only the user's Switch writes `activeAccountId`. Nothing in AutoByteus changes it at a limit, a failure, a sign-in or a sign-out.
- The active account cannot be removed, so the ID always resolves. If a hand-edited file breaks this, that runtime's agents refuse to start with the reason; they do not fall back to another account.
- An unreadable `accounts.json` is logged without its content. When the file is not JSON, that concerns every runtime. When one runtime's entry has an invalid `activeAccountId` or id, it concerns that runtime only; the others work as usual (DESIGN rule 7).
  - A runtime that has an added account's folder refuses to start until the file is repaired: its choice can't be known, and starting on another account would break the rule above. The file is left unchanged (DESIGN rule 7).
  - A runtime without one runs on his own account, the only one there is. So a user with one account can't be stopped by this file (UC-009). Folders that a stopped Add left behind (`.pending`) don't count.
  - What can't be read is replaced by the next write only when no added account's folder belongs to it (for a file: of any runtime; for an entry: of that runtime), because then it holds no choice of the user's. Otherwise it is left as it is, and nothing is written there, also no reported identity. The row's mode follows from this (`accountsMode`).
- `identityId` and `identity` exist together or not at all (AR-015).
- An account is listed only after its own sign-in was confirmed. Its folder exists as long as it is listed.
- His own sign-in is never signed out, removed or written by AutoByteus. Only the vendor's program changes it, in his terminal or in the sign-in terminal he opened.

### Data Contract Validation

| UC | Step | Reads | Writes | Served |
| --- | --- | --- | --- | --- |
| UC-001 | Show the accounts; sign-in ended; can't be read; no email reported; same email twice | `accounts.json`; live state | The identity record | Yes |
| UC-002 | Add: succeeds, already listed (signed in or out), same email in another organization, closed, fails, not confirmed, server stopped meanwhile | Identities | One listed account, its folder and identity; or nothing | Yes; needed the identity in `accounts.json` and the `.pending` file |
| UC-011 | Sign in: his own for the first time, a signed-out line, with another account, with one already listed; while agents of that line are open | Identities; the sign-in revision in memory; `conversation_account.json` | The identity record | Yes; needed `outcome`, `signInRevision` (AR-014), and the conversation's identity id to tell the same person from another one |
| UC-012 | Return during a sign-in | The session in memory | — | Yes |
| UC-003, 005 | Switch with idle, working and starting agents; one that can't be stopped; signed out meanwhile; can't be read | Live state, `processAccount` of the live runs | `activeAccountId` | Yes |
| UC-004 | Next message after a switch; switch back; a second message; a conversation from before this ticket; a run without a message; the file missing or damaged | `activeAccountId`, `conversation_account.json`, the saved conversation id | `conversation_account.json` | Yes; an account id alone would resume a line that is somebody else now |
| UC-006 | Limit reached, switch, Continue; the account removed or changed since | `account_identity_id`, the look-up | `account_identity_id` | Yes; an account id alone would name the wrong email after a line changed its account. No id before an identity (AR-015) |
| UC-007 | Remove (sign out, delete the folder); refusals; a message afterwards | The list, `activeAccountId`, live runs' `processAccount` | The list; the folder is deleted | Yes; the removed id in `conversation_account.json` differs from every account, so the run hands over |
| UC-008 | The sign-in ended (turn failure or start refusal); switched meanwhile | `account_identity_id`, the look-up with `active` | `account_identity_id` | Yes |
| UC-009 | One account | No file, or his own entry | The identity record | Yes; agents don't depend on it |
| UC-010 | Relayed node | The relay setting only (`relayedNodeSettings()`); the accounts file is not read | — | Yes; needed `accountsMode` (AR-016) |

- Checks run: `evidence/data-contract-prototype/walk.mjs` with the four real programs on macOS (E-20); reopening a conversation (E-11, E-16); the identity commands (E-28); two login commands in a PTY up to the browser step (E-29). `evidence/data-contract-prototype/accounts-file-walk.mjs` (2026-12-21): the SR-010 accounts file, each provider's identity, Add, Switch, Remove, a card's name and damaged data, with invented accounts; extended for SR-011 with the sign-in revision, the modes and the reviewer's case; all 15 cases pass (E-35, E-38). `evidence/terminal-prototype/`: the one-command session and its end, with stand-in programs on macOS (E-37). `evidence/handover-at-switch/` (2026-12-21): `conversation_account.json` through the whole server, 13 cases (E-44). Not run: a finished sign-in, and everything that needs a second real account (ASM-001).
- Contract changes the validation caused: Grok moved from its home folder to `GROK_AUTH_PATH`; Antigravity's folder gained shell startup files; ARCH-REV-001 added the removal of credential variables, the default store each strategy links from, and the process account accessor. SR-010 removed `label`, `account_label` and `signInCommand`, and added the reported identity and its id, the look-up, the sign-in terminal and its outcomes. SR-011 (ARCH-REV-007) added `accountsMode` and the sign-in revision, and ties `identityId` to a known identity. SR-015 removed the shared conversation stores and added `conversation_account.json`.

## Persisted Data / State Transition Decision

`Directly Usable — No Migration`. `accounts.json`, the account folders and `conversation_account.json` are new, and their absence means today's behavior. `account_identity_id` is optional, and the reader of `turn_failure` already accepts records without a field. The unreleased shapes on the ticket branch (`label`, `account_label`, `account_id` on a failed turn) are removed without a reader for them.

## Data-Flow Spine Inventory

| Spine | Scope | Use cases | Attached at | Start | End | Governing owner | Why it matters |
| --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | UC-001, 009 | - | The page's query or Check again | `accounts[]` on the row | `AgentRuntimeStatusService` | State and identity per account, never a token |
| DS-002 | Primary | UC-002, 011 | - | Add / Sign in | The account signed in, listed or discarded, with an outcome | `AgentRuntimeStatusService` (the sign-in); `RuntimeAccounts` (list, identity) | Sign-in only by the vendor's own program |
| DS-003 | Primary | UC-003 | - | Switch | `activeAccountId` written; no run left on the old account (DS-005) | `AgentRuntimeStatusService` → `RuntimeAccounts` | The only writer of the active account |
| DS-004 | Primary | UC-003, 004, 006, 009, 010 | - | A backend starts a vendor process (new run or restore) | The process runs on the active account (or with its relay), in its own conversation or a fresh one | Each runtime's existing launch owner; the existing renewal owners | The account reaches the process; no conversation is opened on another account |
| DS-005 | Bounded local | UC-003, 005, 007, 011 | DS-003, DS-007 and DS-002 after their write; a reading that finds somebody else; DS-004 when a start is finished | Outdated runs are asked for, or a start is finished | None is live, or it is counted as not stopped; the start's run is on the account in use | `RuntimeAccountRunStopper` decides which live ones; each run's owner stops it, and repeats its own start | No agent goes on using the old account |
| DS-006 | Return-Event | UC-006, 008 | A turn, at the backend's turn failure; DS-004 at a start refusal | The vendor's failure | The card names the account | The backend (fact); `turn-failure-payload.ts` (contract) | REQ-007, AC-010 |
| DS-007 | Primary | UC-007 | - | Remove | The list changed; the folder signed out and deleted | `AgentRuntimeStatusService` → `RuntimeAccounts` | No residue in the keychain; no process left on a removed account |
| DS-008 | Bounded local | UC-001, 004 | DS-001 and DS-004 at the Codex client manager | A lease for (account, folder) | One app-server per account and folder | `CodexAppServerClientManager` | Runs on different accounts never share an app-server |
| DS-009 | Bounded local | UC-002, 011, 012 | DS-002 while the vendor's program runs | A window attaches | The program ended or was ended | `RuntimeSignInTerminal` | Output and typing pass through and are not kept |

**Area:**
- New: `runtime-management/runtime-accounts/*`, `runtime-management/runtime-credentials/runtime-credential-env.ts`, `runtime-management/agent-runtimes/runtime-sign-in-terminal.ts`, `api/websocket/runtime-sign-in-terminal.ts`, `agent-execution/services/runtime-account-run-stopper.ts`, `agent-execution/backends/shared/conversation-account.ts`.
- The shared terminal sessions: `autobyteus-ts/src/tools/terminal/{terminal-session,pty-session,isolated-pty-session,isolated-pty-bridge-source,session-factory}.ts`; `services/terminal-streaming/terminal-handler.ts` (its message codec moves to a file both routes use).
- Runtime reads and launches:
  - `runtime-management/agent-runtimes/*` and its strategies;
  - `available-agent-runtimes/available-agent-runtimes-service.ts`;
  - the Claude, Codex, Grok/ACP and Antigravity clients and launchers;
  - `antigravity-relay-launch.ts`.
- Backends: the four, plus `agent-run-backend.ts`, the native and DeepSeek backends (`processAccount` returns null), and `agent-run.ts`.
- Stopping: `standalone-agent-run-root.ts`, `root-team-run.ts`, `live-agent-roots.ts`, `standalone-agent-run-lifecycle-service.ts`, `agent-run-service.ts`, `run-events-composition.ts`, `build-studio-server.ts`.
- Renewal: `standalone-agent-run-lifecycle-service.ts`, `configured-agent-session-renewal.ts`, `configured-agent-activation-planner.ts`, `domain/runtime-switch.ts`, `errors.ts`.
- Antigravity's own files: `agy-brain-file.ts`, `agy-agent-run-backend.ts`, its factory.
- The not-signed-in text: `agent-execution/domain/runtime-not-signed-in-error.ts` and its four callers.
- The failed-turn path (full list under Final File Responsibility Mapping).
- The GraphQL type; the web page, stores, card and translations.

## Primary Execution Spines

- **DS-001:** `AgentRuntimesQuery → AgentRuntimeStatusService.check(row) → RuntimeAccounts.list(kind) → per account: RuntimeAccounts.environmentOf(kind, id) → AgentRuntimeSignInReader.read(kind, {cwd, deadline, account}) → strategy.readSignIn(executable, cwd, {deadline, account}) → vendor commands with account.build(process.env) → signed in: RuntimeAccounts.recordIdentity(account, identity) → row.accounts[] with accountsMode`
  - `readSignIn` keeps each runtime's present test of "signed in" and adds the identity. Claude and Codex: from the same answer. Grok and Antigravity: from their identity command, started beside it within the same time limit. An identity that can't be read is null and never changes the state.
  - **Grok by release line (SR-013, E-41).** `grok whoami` runs only when the program's version text says `[unified]` (`grokChannelOf`, today's test for 2.x). On every other version `whoami` would be taken as a **prompt**: it asks the model, uses the plan and leaves a session (REQ-002 forbids that). There the email comes from `runAcpExtensionRequest(grokBuildLaunchProfile, ["_x.ai/auth/info"], { deadline, account })`, the short process the usage reading already uses; it needs no `authenticate` and sends no prompt. No answer or an unknown method: no email.
    - Both have the limit of `grok models` beside them (15 s, or the caller's deadline when that is sooner), never the ACP process's own 90 s. The strategy tests the program's raw version text, because `readRuntimeVersion` removes `[unified]` (AR-022).
  - **The rule behind it:** a vendor subcommand is run only where that program is known to have it, because a program may take an unknown word as a prompt.
  - Every reading of the active account records the identity too, so the availability reading behind the card notices a changed account.
- **DS-002:**
  - Start: `addAgentRuntimeAccount(kind) or startAgentRuntimeSignIn(kind, id) → AgentRuntimeStatusService: row installed and idle, accountsMode allows it, browser available → Add: RuntimeAccounts.beginAdd(kind) (folder with .pending, settings linked); Sign in: RuntimeAccounts.environmentOf(kind, id) → operation = {signIn, running, accountId | null} → RuntimeSignInTerminal(strategy.signInArgv(executable), account.build(process.env))` → DS-009.
  - End: `terminal.finished (the program is gone) → a listed line: RuntimeAccounts.signInEnded(kind, id) → signInReader.read(kind, {account: environmentOf(kind, id), taken anew; an Add: its own}) → "How a sign-in ends": RuntimeAccounts.recordIdentity / finishAdd / discardAdd (after the vendor's sign-out) → a listed line: port stopOutdatedRuns(kind) (DS-005) → operation = finished with outcome, or didNotFinish`.
- **DS-003:** `useAgentRuntimeAccount → AgentRuntimeStatusService.useAccount → signInReader.read(kind, {account: environmentOf(kind, id)}) → signed in? (signed out: ACCOUNT_NOT_SIGNED_IN; unknown: ACCOUNT_SIGN_IN_UNREADABLE; nothing stopped) → RuntimeAccounts.use(kind, id): accounts.json → port stopOutdatedRuns(kind) (DS-005) → result {workingAgentsStopped, agentsNotStopped} → the page shows the note and refreshes`
  - The write comes first. So a message that arrives meanwhile starts the agent on the new account, and nothing that is stopped can come back on the old one. A start that had already read the old account is repeated by its owner (DS-005).
  - Switch answers when every stop has settled: normally well under a second, at most about 20 seconds (DS-005, time limit). It waits for no start.
- **DS-004:** `the backend's existing launch (new or restore) → provider relay for the run? → (no relay) accountForConversation(kind, run folder, saved conversation id | null) → RuntimeAccounts.launchFor(kind): folder prepared, RuntimeAccountEnvironment → a saved conversation: may it be reopened there? (Data Contract) → yes, or a new one: vendor process spawned with account.build(process.env) → the backend holds processAccount → recordConversationAccount once the conversation's id is known`
  - **No:** `ConversationOnAnotherAccountError, before any program starts → the run's existing renewal: renewLostSession (runs no Team holds) or beginMemberSessionRenewal (Team and Org members) → fresh session on the account in use, behind the marker "… account changed …" → the run is published → its next input begins with RuntimeHandoverNoticeService's text and carries the message`. Nothing here is new but the error and the marker's words.
  - **The hand-over message explains an interrupted step (SR-018, replaces SR-017).** The last paragraph, after "Long output is shortened.", gets one sentence, the same in every hand-over:
    > An interrupted step in the journal was cut off before it finished; the user did not refuse it.
    - It names no cause, on the user's word: the agent needs to know only that this is a hand-over and that nobody refused the step. It holds for a Switch, the person's own Stop, a restart, a changed runtime or model, and a lost session. A step the person refused reads as rejected in the journal (CR-018).
    - So no flag is needed: the marker's key stays `session_renewal:`, and the reader and the notice service stay as on `personal`. Only `buildRuntimeHandoverNoticeText` changes. The chat's line stays.
  - **Nothing was said yet:** a run without any conversation (`AgentConversationActivityInspector`: `none`) starts plainly on the account in use, without marker and hand-over text; its record keeps its first start time. Team members do this already; `renewLostSession` now does it for `ConversationOnAnotherAccountError`.
  - **A message from the user or another agent, Continue, a Task or an application's input** all restore a stopped run through this path, as after a Stop.
  - Claude: `resolveClaudeSessionQueryOptions` at each lazy process open.
  - Codex: `CodexThreadManager.startThread`, whose lease is `beginAcquire(folder, account)`; `reopenThread` records a new thread id.
  - Grok: `AcpSessionLauncher.open`.
  - Antigravity: `AgyAgentRunBackendFactory.launch`. It also gives the backend the folder its own files are read from: `<HOME of the account's environment>/.gemini/antigravity-cli/brain` (images, tool results and arguments, task exit messages). Today that path is fixed to the user's home (`agy-brain-file.ts:12`), which held only because the conversations were linked there.
- **DS-005:** `stopOutdatedRuns(kind) → the live runs of that runtime with isOutdated(kind, run.processAccount) → how many of them work (busyStatusOf) → all at once: stopThroughOwner(run) → how many owners could not stop theirs → {workingStopped, notStopped}`
  - The counts come from the owners' answers, not from "is the run id still live": a message or an application may already have started its replacement.
  - **Every live run, idle or working** (D-8). A reply is interrupted as with the user's Stop, and what was said stays. Background tasks and terminals of the run end with it. A run that is not live needs nothing.
  - **Through its owner** (AR-012), as the port assembled in `compositions/build-studio-server.ts` routes it:
    1. **A run a live root holds** (`LiveAgentRoots.placeOf`): the root's `stopAgent(agentRunId)`.
       - Agent roots: `StandaloneRunAgentHandle.stopForAccountChange` in the root's gate, which is `StandaloneAgentRunLifecycleService.stopForAccountChange` in the run's transition lane. The root stays live, and its next input restores the agent.
       - Team roots: a member command of its own, `executeAgentCommand(id, { kind: "stop_for_account_change" })` → `ConfiguredAgentExecutionHandle.stopForAccountChange`, inside the handle's activation fence. The Team stays live and the member reads `offline`. The user's Stop stays as it is; it doesn't hold back inputs, and this one must (next point).
       - Org members, and the members of an application's Team, are members or agents of their roots, which `placeOf` finds.
    2. **A run no live root holds** (helpers, the Model Router's agent, applications' agents): `AgentRunService.stopForAccountChange(runId)`, the same method of the lifecycle service.
       - **An Application's run** is restored at once in the same turn of its lane, which goes on after the stop was answered, so Switch doesn't wait for that start. It runs on the account in use and so with a fresh conversation (SR-014). An `ATTACHED` binding always has a live run: its Stop, idle shutdown, switch and new subscriptions rely on it. The application sees the interrupted turn, if one ran, and nothing else.
       - **What that restore costs:** one start of the vendor program. No message is sent and no tokens are used. The hand-over text goes with the application's next message, not before (the code reviewer's question in CRR-009).
  - It is recorded as an idle shutdown is, not as the user's Stop: no `terminatedAt`.
  - **A message that meets the stop waits for it.** Both owners stop inside the lane or fence in which their inputs start a run, so such a message then starts the agent on the new account and arrives once. Not covered, as with the user's Stop today: a message whose run was found live a moment before the stop, and which is posted while it is being stopped, is refused.
  - **A run that is just starting (AR-024).** Its start may have read the old account before the write, and it usually holds a message. The owner of the start decides, before it hands the run on: `the start is finished and the run is live → isOnOutdatedAccount(run)? → that owner ends it and starts it once more → asked again → only then the waiting message is posted`.
    - The two owners: `StandaloneAgentRunLifecycleService.resolveInsideTransition`, in the same lane turn; `ConfiguredAgentExecutionHandle.initializeReady`, in the same readiness attempt, asking `assertInputAllowed()` before each new start. A Task's first packet, a teammate's message, Continue, a restart resume and an application's input all go through one of the two.
    - The repeat is a normal start: a new conversation, or a restore that hands over (DS-004). A run that never spoke gets no hand-over text.
    - It is asked only right after a start, never for a run that was already live: a run Switch could not stop must not be ended by a message.
    - It repeats as often as the account changed during it, so only by another act of the user. If the first run can't be ended, the start fails and the message is refused with the reason, as with any failed start.
    - Switch does not wait for starts (one can hang for minutes), and doesn't count such a run: nothing of it was interrupted.
    - So nothing outside needs to hear that a run went live: `runPublished` is not needed, and the stopper is no run-lifecycle observer.
  - **Time limit.** `AgentRunManager.stopForAccountChange(run)`: input is fenced and the turn interrupted (`interruptForAccountChange`, at most 10 seconds), then the run is released (`releaseExactRun`), whether the interrupt was answered or not. The member's handle does the same two steps with its own release. Without the limit, a program that doesn't answer an interrupt held Switch for ever.
    - Claude, Grok, Antigravity: the run's own process is ended, so the run is stopped after about 10 seconds. (Claude run; the others by reading.)
    - Codex: its app-server serves other runs, so it can't be ended for one. Its release waits up to 10 more seconds and then counts as not stopped.
  - **A run that can't be stopped** counts in `agentsNotStopped`. Its program is still there on the old account, and the page says so (UC-003), but the run takes no new work (AR-026, run in ARCH-REV-013 with a silent Codex):
    - Its input is closed: a message is refused at once with a visible error, and runs on neither account. What a single agent's program still says is not shown in the chat.
    - The user's Stop waits until the program answers, as today, and then ends the run. The next message arrives on the account in use, with the hand-over.
    - Another Switch, or Remove, tries again. While the program is silent, Remove is refused.
  - **Not continued by itself.** A stopped agent waits for its next message, from the user or another agent. The account's change is the user's act, and what to do next is too (REQ-005).
  - **Who holds the run follows its id, not its `AgentRun` (SR-014, CR-016).** A stop with a restore replaces the `AgentRun` of a run id; "move" below means that replacement. For an Application's agent run two holders kept the old one: the lifecycle report, which then ended the binding, and the application's event stream. Now:
    - **`AgentRunManager.followRun(runId, listener)`** gives the live `AgentRun` now and each later one at its publication, before anything is posted to it. So no turn of the new one is missed.
    - **`observeAgentRunLifecycle`** follows the run through it. `ATTACHED` is told once. A move changes the binding only if working changes: a stopped turn ends it, as any interrupted turn does. After `FAILED` it reports nothing more, as today.
    - **A real end:** the run's `AgentRun` is inactive, and still is after `whenSettled(runId)`. That waits for the run's transition lane, in which an end and its restore are one turn. Then `TERMINATED`, as today.
    - **The application's stream** (`ApplicationAgentStreamRuntimeSource`) subscribes through `followRun`; its sequence and turn filter go on. Opening one waits for `whenSettled` first, because during a move there is no live run for some seconds.
    - **Stop and idle shutdown of such a run** (`terminateAgentRunAsOwner`, `prepareIdleShutdownAsOwner`) wait for it too. Otherwise a Stop during Switch's restore finds nothing, and the run comes back with no owner.
    - **The restore after the stop fails:** the switch stands and the run has ended; a warning names it. An `ATTACHED` binding becomes `TERMINATED` with `BINDING_ENDED`, and the application's `reopen` restores it and names the reason. A `FAILED` binding stays `FAILED`, and its next message tries again.
    - **Not affected:** Applications' Teams, whose binding and stream follow the Team root; every other subscriber, which attaches at each publication (memory, file changes, artifacts, work journal, usage limit, notices, stream sequences) or watches again (Model Router's agent, delegated runs, Task status).
- **DS-007:**
  - Remove: `removeAgentRuntimeAccount → AgentRuntimeStatusService.removeAccount → RuntimeAccounts.assertRemovable(kind, id) → port stopOutdatedRuns(kind) (DS-005; normally nothing is left) → one could not be stopped: ACCOUNT_AGENTS_NOT_STOPPED → strategy.signOutArgv with that account's environment → RuntimeAccounts.remove(kind, id) → accounts.json → folder deleted (links removed, never followed)`.
  - A run of the removed account is not live. Its next message finds a conversation of an account that isn't in use, and hands over (DS-004).

## Return Or Event Spines

- **DS-006**, attached at the backend's turn failure and at a start refusal (DS-004):
  - Turn failure: `the backend's failure (usage limit or not signed in) → (Claude, Grok, Antigravity: LateUsageLimitClassification reads the error's own account_id and account_identity_id, "The late usage-limit check") → TURN_FAILED payload (turn-failure-payload.ts) with account_identity_id = processAccount().identityId, absent when there is none → canonical failure observer and lifecycle-status transformer → external-runtime-memory-writer → raw trace (autobyteus-ts raw-trace-item.ts) → replay (history-run-events, turn-failure-replay-placement) and live (agent-run-event-message-mapper; members: presentation adapter → presentation message projector, strict schema → team event → team stream) → web parser → turnFailureHandler → TurnFailureSegment → look-up: the email; reading: the reset`.
  - Not signed in: `runtimeNotSignedInText(kind)` stays exactly as today, in turn failures and in start refusals (`RuntimeNotSignedInStartError`). It is stored and agents can read it, so it names the runtime and never the account (REQ-010).

## Bounded Local Spines

- **DS-008**, at the Codex client manager in DS-001 and DS-004: `beginAcquire(cwd, account) → slot key "<accountId>\u0000<signInRevision>\u0000<resolved cwd>" → generation spawned with account.build(launch env) → leases → last release retires it`. The predecessor rule of autobyteus-43 applies per key, unchanged. The strategy's reads lease with the account they were given, so `holdClient(cwd, account)` and the reads of one availability step share one generation.
- **DS-009**, inside DS-002: `RuntimeSignInTerminal → a shared PTY session with the one command → output: kept in memory (64 KB) and sent to every attached window ⇄ input and size from a window → the program ends, or end(), the 10-minute limit or server close → nothing of the program is left, and all output was delivered → session.close() → finished`. The WebSocket route attaches and detaches; it starts and ends nothing.
  - **The command runs directly, without a shell.** `TerminalSession.start(cwd, environment?, command?)`: with a command, the session runs that program instead of bash. The folder is the user's home. In this mode the session adds two things (E-37):
    - **`whenEnded()`** settles only after the program ended **and** everything it printed was read. `read()` goes on giving what is left after the exit. (Today both sessions discard it.) The isolated session waits until its bridge's streams have ended, not for the bridge's exit message.
    - **`programPid`**: the program's process, which leads its own process group in the PTY. The isolated bridge sends it when it reports that it is ready.
  - **`RuntimeSignInTerminal` owns the end of the program** (AR-017), for every way it ends, the program's own end included. The session's `close()` alone doesn't prove it.
    - With the server's `utils/process-tree.ts`: hang-up and terminate to the program's process group → up to 3 s → kill → up to 2 s → `session.close()` → `finished`. "Gone" means that the group no longer exists. "Not permitted" counts as still there. If the group still answers after the kill, but every member has already ended and only waits to be collected (state `Z`), it counts as gone (seen on Linux, E-40). After the program's own end the group is normally gone already, and nothing is sent.
    - **The browser stays when it isn't in the program's process group:** on macOS, where the system opens it, and on Linux whenever a browser is already open, because the new page then goes to it (E-40). AutoByteus's own Linux, in Docker and in the Windows app, always keeps one open. Known limit: Risks.
  - **Which session:** macOS `IsolatedPtySession`, Linux `PtySession`. Other platforms have no in-app sign-in. **There is no Windows case:** the Windows app runs its server in its own WSL Linux, built from the server image (E-40), so there everything is Linux.
  - **On Linux the session keeps the terminal's other side open** (`ptsName`, without making it the controlling terminal) from the start of the command until node-pty reports the exit. Otherwise Linux drops what was not read yet when the program ends (E-40).

## Spine Narratives

| Spine | Narrative | Subjects | Owner | Off-spine |
| --- | --- | --- | --- | --- |
| DS-001 | For each account of a runtime, the node asks the vendor program, started with that account's environment, whether it is signed in and as whom, and remembers the last identity | Account, state, identity | Status service | Deadlines, the Codex hold per account |
| DS-002 | Sign in runs the vendor's login command in a terminal the user sees, in that account's environment. Add does the same in a new folder and lists the account only when the program then reports a sign-in that is not listed yet | Account, terminal, outcome | Status service; `RuntimeAccounts` | Links, startup files, leftovers of a stopped server |
| DS-003 | Switch checks with the vendor that the account is signed in, writes `activeAccountId`, then has every run on the old account stopped | Active account | Status service, `RuntimeAccounts` | — |
| DS-004 | Every process start asks for the active account, unless the run has a relay. A saved conversation is reopened only on the account it was begun on; otherwise the run's existing renewal starts a fresh one, and the next message hands the work over from the journal. The backend remembers the account | Process account, conversation account | Existing launch owners and renewal owners | Relay decision (existing) |
| DS-005 | The stopper finds the live runs that are not on the present sign-in of the account in use, and has each one's owner stop it, idle or working. A start that the change overtook is repeated by its owner before its message is posted. An application's run is restored at once | Live runs | Stopper; the runs' owners | Counting for the note |
| DS-006 | A failed turn carries the opaque identity id of the account its process ran on; the card turns it into an email only when that is still true | Failure | Backend; payload owner; the card | Look-up |
| DS-007 | Remove makes sure no run is left on the account, signs it out with the vendor's command, and deletes the folder, entry and identity | Account | Status service, stopper, `RuntimeAccounts` | — |

## Spine Actors

`AgentRuntimeStatusService`, `RuntimeAccounts`, the four account folder strategies, the four `AgentRuntimeStrategy` implementations, `AgentRuntimeSignInReader`, `AvailableAgentRuntimesService`, `RuntimeAccountRunStopper`, `conversation-account.ts`, the runs' owners (Agent roots, Team roots and member handles, `AgentRunService`), the two renewal owners, `LiveAgentRoots`, `AgentRunManager`, the four backends and their launch owners, `CodexAppServerClientManager`, `turn-failure-payload.ts`, `ExternalRuntimeMemoryWriter`, `TurnFailureSegment.vue`, `AgentRuntimeAccounts.vue`.
`RuntimeSignInTerminal`, its WebSocket route, `AgentRuntimeSignIn.vue`.

## Ownership Map

```text
RuntimeAccounts (runtime-management/runtime-accounts/runtime-accounts.ts; planned)
- Decides (what is equal and what is shown of an identity: runtime-account-identity.ts): the active account; which live run is outdated (isOutdated); whether two identities are the same account; when an identity id is made; what the runtime's list allows (accountsMode, from the file and the platform); refusals ACCOUNT_IS_DEFAULT, ACCOUNT_IS_ACTIVE, ACCOUNT_NOT_FOUND
- Holds or writes: accounts.json (through its file class); account folders (create, prepare, delete; the .pending file). Each change's read-modify-write runs in one serialized step. In memory, per account: the sign-in revision, the number since which its present sign-in counts, and whether an identity was read since the last sign-in there
- Creates: account ids and identity ids (UUID), folders, RuntimeAccountEnvironment values
- Used by: DS-001 to DS-007
- Does not own: sign-in state (the vendor, through strategies); running vendor commands (the status service); how a run is stopped (its owner); which account a conversation was begun on (conversation-account.ts)

RuntimeAccountsFile (runtime-accounts-file.ts; planned)
- Decides: the current file shape only; an invalid choice is an error, logged without content; malformed reported fields read as null
- Holds or writes: <server data>/agent-runtime-accounts/accounts.json, mode 0600, temp file and rename

RuntimeSignInTerminal (runtime-management/agent-runtimes/runtime-sign-in-terminal.ts; planned)
- Decides: when the terminal is over (program end, end(), time limit, close of the server), and that nothing of the program is left before it says so
- Holds: the PTY session, the last 64 KB of output in memory, the attached windows
- Starts: the vendor's login command in the environment it is given, through a shared PTY session. Ends its process group with utils/process-tree.ts
- Used by: DS-002 (AgentRuntimeStatusService creates and ends it), DS-009 (the WebSocket route attaches)
- Does not own: which account; the result (the status service reads it); any log or file

Account folder strategies (account-folders/*.ts; planned, one per runtime)
- Decides: the variables set; which credential variables are removed (from runtime-credential-env.ts); the default store it links from; its settings entries; startup files (Antigravity); supported(platform)
- Holds or writes: links and startup files inside the account folder; nothing in the default store; never what the vendor writes

runtime-credential-env.ts (runtime-management/runtime-credentials/; planned leaf)
- Holds: each runtime's own credential variables (moved from four private lists)
- Used by: folder strategies; the Claude, Codex, Grok and Antigravity relay launches

RuntimeAccountRunStopper (agent-execution/services/runtime-account-run-stopper.ts; from the branch's mover)
- Decides: which live runs are stopped (isOnOutdatedAccount), and the two counts, from the owners' answers
- Starts: nothing; it calls the stop it is given, which the composition routes to the run's owner
- Imports: outdated-account.ts only. Its run and stop inputs are structural types declared in its own file (cycle check, E-23, E-45)
- Used by: DS-003, DS-002, DS-007 through the port stopOutdatedRuns; RuntimeAccounts' listener
- Does not own: stopping, restoring or renewing a run (its owner); the active account (RuntimeAccounts)

outdated-account.ts (agent-execution/services/; new)
- Offers: isOnOutdatedAccount(run): the run's process account, asked of RuntimeAccounts.isOutdated; false without one
- Used by: the stopper, the two owners of a start, and both when they stop

conversation-account.ts (agent-execution/backends/shared/; new)
- Decides: whether a saved conversation may be reopened on the account in use
- Holds or writes: <run folder>/conversation_account.json, temp file and rename
- Offers: accountForConversation(kind, runFolder, savedConversationId | null) and recordConversationAccount(kind, runFolder, conversationId, account)
- Used by: the four launch owners only
- Does not own: what happens then (the renewal owners); accounts (RuntimeAccounts)

Renewal owners (existing, modified): StandaloneAgentRunLifecycleService.renewLostSession, beginMemberSessionRenewal
- After: the marker says "account changed" for ConversationOnAnotherAccountError; for that error a run nobody spoke with starts plainly; otherwise unchanged

Runs' owners (existing, modified): StandaloneAgentRunRoot.stopAgent, RootTeamRun.stopAgent, AgentRunService.stopForAccountChange
- After: stop one run that is on an outdated account, idle or working, inside the lane or fence its inputs wait for, within the time limit

Owners of a start (existing, modified): StandaloneAgentRunLifecycleService.resolveInsideTransition, ConfiguredAgentExecutionHandle.initializeReady
- After: a finished start on an outdated account is ended and repeated before the run is handed on. How a message is posted is as on personal

AgentRunBackend and AgentRun (existing, modified)
- After: processAccount(): { accountId, signInRevision, identityId? } | null, read-only. Claude: the run's, kept while its process is closed. Codex: the app-server's, through the lease. ACP: Grok's launch account, null for other ACP runtimes. Antigravity: the launch account. Native, DeepSeek: null

Launch owners (existing, modified): resolveClaudeSessionQueryOptions / ClaudeSdkClient, CodexThreadManager.startThread / CodexAppServerClientManager, AcpSessionLauncher.open with the Grok launch profile, AgyAgentRunBackendFactory.launch
- After: DS-004: ask and record the conversation's account; a reopen inside a live run stays on the run's account

AgentRuntimeStrategy (existing, modified)
- After: readSignIn and readUsageLimits take { deadline?, account }; a signed-in reading carries `identity` in that provider's own fields; signInArgv for all four; holdClient(cwd, account); signOutArgv(executable). signInRoute stays, for the Applications setup page only

AgentRuntimeStatusService (existing, modified)
- After: accountsMode and accounts[] per row (it adds the relay and runtimes without accounts to what RuntimeAccounts answers); per-account reads that record the identity; Add and Sign in through one RuntimeSignInTerminal per runtime, with outcomes; Switch and Remove; at start, the leftovers of a stopped Add. Coordinates the vendor checks, RuntimeAccounts and the port stopOutdatedRuns

AvailableAgentRuntimesService (existing, modified): reads with activeEnvironment(kind), resolved by itself

turn-failure-payload.ts (existing, modified): owns account_identity_id in the TURN_FAILED payload and its parser
```

The GraphQL resolver is a thin facade over `AgentRuntimeStatusService`.

## Thin Entry Facades

| Facade | Owner behind it | Why it exists | Must not own |
| --- | --- | --- | --- |
| `AgentRuntimesResolver` (`api/graphql/types/agent-runtimes.ts`) | `AgentRuntimeStatusService`; `RuntimeAccounts` for the card's look-up | The page's API | "Same account", refusals, file access |
| WebSocket route `runtime-sign-in-terminal.ts` | `RuntimeSignInTerminal`, through the status service's `signInTerminal(kind)` | The terminal's transport | Starting or ending a sign-in; logging a message |
| `setRuntimeAccounts(instance)` / `getRuntimeAccounts()` | `RuntimeAccounts` | The startup composition sets the one instance; the process singletons (Claude client, Codex manager, launchers) read it, like `setProcessProviderRelayAccess` / `getProcessProviderRelayAccess`. Reading it unset throws | Any rule |

## Off-Spine Concerns

| Concern | Spines | Serves | Responsibility | Why | Risk if on the main line |
| --- | --- | --- | --- | --- | --- |
| Linking settings entries | DS-002, DS-004 | Folder strategies, through `link-shared-entries.ts` | Link the entries that exist in the default store. Leave an entry the vendor turned into its own file, and log it | Settings are shared (REQ-011) | Diverging settings |
| Antigravity startup files | DS-004 | Antigravity folder | `.zshenv`, `.bashrc`, `.bash_profile`, `.profile` restore the real `HOME`, then source the user's own file; `BASH_ENV` points to `.bashrc` | The agent's commands see the user's home (E-17) | Commands write into the account folder |
| Credential variables | DS-001 to 004 | Folder strategies, relays | One leaf list per runtime | An inherited credential outranks the folder (MP-003) | Agents on the wrong account |
| Counting for the note | DS-005 | Stopper | `busyStatusOf` just before the stop | The page says that work was stopped | — |
| Antigravity's own files | DS-004 | Its backend | Read them under the account's `HOME` | They lie in the account's folder now | Missing images and tool results on an added account |
| Refusal texts | DS-002, 003, 007 | The page | Codes on the server, copy on the page (en, zh-CN) | DESIGN: server codes, localized copy | — |
| Sign-in and sign-out output | DS-002, 007, 009 | Terminal; status service | Shown in the terminal only, or dropped; never logged, stored or returned | REQ-009 | Leaks |
| Shared PTY sessions | DS-009 | `RuntimeSignInTerminal` | Run one program in a PTY and report its end | The app has them already | A second PTY implementation |

## Existing Capability Reuse Check

| Need | Search terms | Places searched | Found | Decision | Why new |
| --- | --- | --- | --- | --- | --- |
| Per-runtime differences | strategy, runtimeKind | runtime-management | `agent-runtime-strategy.ts:20` | Extend (account input, sign-out) | — |
| Account folder layout | CLAUDE_CONFIG_DIR, CODEX_HOME, GROK_AUTH_PATH, HOME | server src | Only the relay's placeholder `CODEX_HOME` (`codex-app-server-launch-config.ts:128`) | Create New | That one serves the relay and goes in FU-003 |
| Credential variable lists | OWN_CREDENTIAL_ENV, ENV_KEYS, GOOGLE_API_KEY | server src | Four private lists (Data Contract) | Extend: moved into one leaf | — |
| Stopping a working run, restorable at the next message | terminateAgentRun, releaseRuntimeForUserStop, stop | agent-execution, standalone root, team, collaboration | `agent-run-manager.ts`; `root-team-run.ts`; `configured-agent-execution-handle.ts:231` | Reuse | — |
| Continue in a fresh session from the work journal | renewLostSession, beginMemberSessionRenewal, runtime hand-over | agent-execution, collaboration, runtime-handover-notices | `standalone-agent-run-lifecycle-service.ts:283-303`; `configured-agent-session-renewal.ts`; `runtime-handover-notice-service.ts` | Reuse; one more cause and its marker words | — |
| Which account a conversation belongs to | platformAgentRunId, account | run metadata, team tree, bindings | Nothing | Create New: one file per run | Three record families save the conversation id |
| Repeating a start before its message is posted | resolveInsideTransition, initializeReady, releaseExactRun | agent-execution, collaboration | `standalone-agent-run-lifecycle-service.ts`; `configured-agent-execution-handle.ts`; both already release a start and begin again for a lost conversation | Extend | — |
| Is a run working | busy | agent-execution/services | `busy-runs.ts:6` | Reuse `busyStatusOf` | — |
| An extra fact on a failed turn | key_problem | memory, projections, contracts, web | Path listed under the file mapping | Extend (same path) | — |
| A PTY that runs one command | pty, terminal session | autobyteus-ts, server | `terminal-session.ts`, `pty-session.ts`, `isolated-pty-session.ts` | Extend: an optional command, `whenEnded` | — |
| A running vendor command with a time limit | RuntimeProcessOperation | agent-runtimes | `runtime-process-operation.ts:27` | Keep for updates and installs. Create New for sign-in | It has no terminal, no input, and keeps output for messages |
| Terminal messages over a WebSocket | terminal-handler, useTerminalSession | server, web | `terminal-handler.ts`, `useTerminalSession.ts`, `terminalTransportCodec.ts` | Extract the codec and the web transport; both terminals use them | — |
| Folder sharing refusal | appDataDir | computers | `computer-folder-refusals.ts:130` | Reuse | — |

## Main Domain Subject Naming Check

| Subject | Name | Natural | Same everywhere | Drift risk | Action |
| --- | --- | --- | --- | --- | --- |
| The user's sign-ins | Account (`RuntimeAccounts`, `accounts[]`, 账号) | Yes | Yes | Low | Add "Account (runtime)" to `GLOSSARY.md` |
| The chosen one | Active account (`activeAccountId`, page: "In use") | Yes | Yes | Low | — |
| The vendor store | His own sign-in (`"default"`, `own`) | Yes | Yes | Low | The page never says "Default" |
| What a program reports | `identity` (per provider) and `identityId` | Yes | Yes | Low | Add to `GLOSSARY.md` |
| A live run's account | Process account (`processAccount`, its id `processAccountId`) | Yes | Yes | Low | — |
| The account a conversation was begun on | Conversation account (`conversation_account.json`) | Yes | Yes | Low | Add to `GLOSSARY.md` |
| Which sign-in of an account | Sign-in revision (`signInRevision`) | Yes | Yes | Low | In memory only; never on the page |

## Ownership Overlap Check

| Pass | Item | Owners | Verdict | Owner chosen | What changes |
| --- | --- | --- | --- | --- | --- |
| 1 | Active account | `RuntimeAccounts`; each backend's process account; the conversation's account | Separate owners | The user's choice; a fact about one live run; a fact about one saved conversation. Neither of the last two writes the active one | — |
| 1 | "Same account", identity id, refusals | `RuntimeAccounts`; the page | One owner | `RuntimeAccounts`; the page only words them | — |
| 1 | Signed in, and as whom | The vendor through strategies; the status row; `accounts.json` | One owner | The vendor, read live. The file is the last answer, for lines that can't answer now | — |
| 1 | A running sign-in | The row's operation; `RuntimeSignInTerminal` | Separate owners | The operation says that and for whom; the terminal holds the program | — |
| 1 | Working | `busyStatusOf` | One owner | Used for the note only; it no longer decides whether a run is stopped | AR-003's background rule goes (D-8) |
| 1 | Process start sequence | Launch owners; the stopper | One owner | The existing launch owners; the stopper has no start code | — |
| 1 | A conversation that can't go on | A vendor's refusal at resume; `conversation-account.ts` | Two causes, one path | Both raise `SavedRuntimeSessionMissingError`; the renewal owners stay the one place that starts fresh | — |
| 2 | Credential variable lists | Four private copies | One owner | `runtime-credential-env.ts` | Moved |
| 2 | The account's name on a card | The stored failure; the look-up | One owner | `accounts.json` through the look-up; the failure keeps an id | SR-010: no label in the record |
| 3 | Re-check: the default account's existence; the Codex slot | `RuntimeAccounts`; manager | One owner each | — | Nothing new |

## Ownership Boundaries

- `RuntimeAccounts` is the one entry point for accounts. Nothing else reads `accounts.json`, composes an account path or builds an account environment.
- Vendor commands run only through strategies and launch owners, with a `RuntimeAccountEnvironment` from `RuntimeAccounts`.
- Which runs are stopped is the stopper's decision. Stopping and restoring a run stays with that run's owner (Agent root, Team root and member handle, or `AgentRunService` for runs no root holds), through the stop it already has. Nothing ends a run a root holds from outside that root (AR-012).
- Only the launch owners ask or record the conversation's account, through `conversation-account.ts`.

## Boundary Encapsulation Map

| Boundary | Encapsulates | Callers | Forbidden bypass | If too thin |
| --- | --- | --- | --- | --- |
| `RuntimeAccounts` | Files, folders, folder strategies, credential removal, identity and active rules | Status service, availability reader, stopper, `conversation-account.ts`, the look-up | Reading `accounts.json`; building `<server data>/agent-runtime-accounts/...` paths; setting `CLAUDE_CONFIG_DIR` and the others anywhere else | Add a method there |
| `AgentRuntimeStatusService` | Vendor command runs for account actions | Resolver | The resolver calling `RuntimeAccounts` for Use or Remove (would skip the vendor check and the stopping) | — |
| Runs' owners | Stopping, activation, restore, renewal, posting | The stopper's port; callers posting messages | Ending a run from outside its owner | — |

## Dependency Rules

| From | To | Used by | Rule |
| --- | --- | --- | --- |
| `runtime-management/runtime-credentials/runtime-credential-env.ts` | nothing | Leaf: four named lists (`CLAUDE_CREDENTIAL_ENV`, `CODEX_CREDENTIAL_ENV`, `GROK_CREDENTIAL_ENV`, `ANTIGRAVITY_CREDENTIAL_ENV`) | Allowed |
| `runtime-management/runtime-accounts/account-folders/*` | node modules, the credential leaf, its own `runtime-account-folder.ts` and `link-shared-entries.ts` | Layout | Allowed; nothing else (AR-010) |
| `runtime-management/runtime-accounts/*` (root files) | `account-folders/*`, node modules | All | Allowed. No import of `runtime-kind-enum`, `config` or any other `runtime-management` file. Runtimes are keyed by their stored kind strings (`"claude_agent_sdk"`, `"codex_app_server"`, `"grok_build"`, `"antigravity_cli"`), the keys `accounts.json` already uses. A unit test asserts they equal the `RuntimeKind` values. The data folder is given at construction |
| `account-folders/*` | `runtime-accounts/*` root files | — | Forbidden |
| Any file in the `runtime-management` root folder (`antigravity-cli-capability.ts`, `antigravity-relay-launch.ts`, `runtime-availability-service.ts` and others) | `runtime-accounts/*` | — | Forbidden. `listAntigravityModels` takes a structural `{ build(base): NodeJS.ProcessEnv }` declared beside it, which `RuntimeAccountEnvironment` satisfies |
| `claude/client/claude-sdk-spawn-environment.ts`, `codex/client/codex-app-server-launch-config.ts`, `grok/grok-build-launch-profile.ts`, `antigravity-relay-launch.ts` | the credential leaf | Relay launches | Allowed |
| `agent-runtimes/*`, `available-agent-runtimes/*`, `claude/client/*`, `codex/client/*`, `grok/*`, `acp/*` | `runtime-accounts/runtime-accounts.ts` | DS-001 to 004 | Allowed |
| `agent-runtimes/agent-runtime-status-service.ts` | `agent-execution/*` | — | Forbidden; it gets a `stopOutdatedRuns(kind)` port from the composition |
| `agent-execution/services/runtime-account-run-stopper.ts` | `outdated-account.ts` | DS-005 | Nothing else; its inputs are structural types declared in it |
| `agent-execution/services/outdated-account.ts` | `runtime-accounts/runtime-accounts.ts`, `runtime-account-types.ts` | DS-005 | Allowed; checked with the trial: no new reciprocal pair (E-45) |
| `agent-execution/services/standalone-agent-run-lifecycle-service.ts` | `agent-memory/services/agent-conversation-activity-inspector.ts` | DS-004, nothing said yet | Allowed; members use it already; same check |
| `runtime-accounts/runtime-accounts.ts` | the stopper | — | Forbidden; it tells the one listener the composition gave it |
| `agent-execution/backends/shared/conversation-account.ts` | `runtime-accounts/runtime-accounts.ts`, `runtime-account-types.ts`, `agent-execution/errors.ts` | DS-004 | Allowed, as the launch owners' own import was |
| `compositions/*` | the stopper, `runtime-accounts.ts`, `busy-runs.ts`, `live-agent-roots.ts` | Construction, the stop's route | Allowed |
| `agent-execution/backends/*` | `runtime-accounts/runtime-accounts.ts` | DS-004, 006 | Allowed |
| `runtime-management/agent-runtimes/runtime-sign-in-terminal.ts` | `autobyteus-ts` terminal sessions; `utils/process-tree.ts` | DS-009 | Allowed. The session factory is a constructor option, so tests run without a PTY |
| `api/websocket/runtime-sign-in-terminal.ts` | the status service, the shared codec, `gated-websocket-route.ts` | DS-009 | Allowed. The cycle check lists the edge `api/websocket` → `runtime-management/agent-runtimes` inside the existing cyclic group and asks for a disposition (AR-018). **Disposition: accepted.** A transport calls the owner behind it, as the GraphQL resolver does; nothing in `runtime-management` imports `api`. No new reciprocal pair (E-39) |
| `agent-execution/services/agent-run-lifecycle-observer.ts` | the `AgentRun` type, its event types, the failure observer; called by `agent-run-service.ts` | DS-005 | Allowed. The cycle check lists the file as joining the existing cyclic group (AR-023). **Disposition: accepted.** It only takes over code of `agent-run-service.ts`, already a member. No new reciprocal pair (E-42) |
| `available-agent-runtimes/*` report and agent tools | an email or organization | — | Forbidden (REQ-010) |

Contracts across files:
- The `TURN_FAILED` payload field `account_identity_id`, owned by `agent-execution/domain/turn-failure-payload.ts`, mirrored in `@autobyteus/agent-presentation-contracts` (strict schema) and `autobyteus-team-stream-contracts`.
- The operation fields `accountId` and `outcome`, owned by `agent-runtime-types.ts` and exposed by `agent-runtimes.ts`.
- The terminal messages, owned by one codec file on each side (`services/terminal-streaming/terminal-messages.ts`, `utils/terminalTransportCodec.ts`).

**Collaborators.**
- `RuntimeAccounts` is constructed by `compositions/build-studio-server.ts` with the server data folder, before the server serves. It is set with `setRuntimeAccounts(instance)` for the process singletons, which read it with `getRuntimeAccounts()`.
  - `getRuntimeAccounts()` throws if it is unset: a vendor process must never start without its account rule (Principle 13: set before use; missing fails loudly; no hidden loop).
  - Tests construct it with their own folder. This replaces "created on first use from the server data folder", which would import `config` into `runtime-accounts` and pull it into the folder cycle group (E-23).
- `RuntimeAccountRunStopper` is constructed in `compositions/build-studio-server.ts` with `RuntimeAccounts`, the live runs and `busyStatusOf`, and set as the listener of `RuntimeAccounts` (`onOutdated`).
  - Its stop is bound once `LiveAgentRoots` (`run-events-composition.ts`) and `AgentRunService` exist, before the server serves and before restart resume starts any agent. A stop asked before that is a start-up error, not a silent skip. No reading can ask for one earlier, because it takes a sign-in that ended in this process.
- The standalone application host has no Settings page and never switches, so it has no stopper. Its launches use `conversation-account.ts` like all others.
- Process-wide bindings: `setRuntimeAccounts` / `getRuntimeAccounts` only.

## Interface Boundary Mapping

| Interface | Subject | Responsibility | Identity | Notes |
| --- | --- | --- | --- | --- |
| `RuntimeAccounts.list(kind)` | Accounts | His own first, then added in order, with the active flag and the last identity | `kind` | — |
| `beginAdd(kind)` / `finishAdd(add, identity)` / `discardAdd(add)` | One account being added | The unlisted folder and its environment; listing it unless the same account is listed (then its id is the answer); deleting it | The value `beginAdd` returns | The caller signs out before `discardAdd` |
| `recordIdentity(account, identity)` | One account | The identity record; answers the identity id the reading stands for (none for a late reading of another identity), whether it changed, and whether another line has the same account. As the first reading after a sign-in that finds another account: it makes the runs started since then outdated and tells the listener | The `RuntimeAccountEnvironment` the reading was made in | Its revision tells a late reading |
| `signInEnded(kind, id)` | One listed account | Raises the sign-in revision; every run from before is outdated | `(kind, id)` | Called by the status service once the program is gone, before the reading; it then asks for the stop |
| `onOutdated(listener)` | The runtimes | Told the kind when a reading made live runs outdated | `kind` | One listener, set once by the composition; a second one is an error |
| `accountsMode(kind)` | A runtime's list | `SEVERAL`, `OWN_ONLY` or `UNREADABLE` | `kind` | `STATE_ONLY` is the status service's |
| `identities(kind)` | A runtime's accounts | The card's look-up | `kind` | No vendor program |
| `leftoverAdds()` | Folders with a `.pending` file that are not listed; for a listed one only the file is removed. None while the list can't be read | For the status service at start | — | — |
| `use(kind, id)` / `remove(kind, id)` / `assertRemovable(kind, id)` | One account | The stored change and its refusals | `(kind, id)`; `id` is `"default"` or a UUID | `use` trusts that the caller checked sign-in |
| `environmentOf(kind, id)` / `activeEnvironment(kind)` / `launchFor(kind, id?)` | One account | A `RuntimeAccountEnvironment`; `launchFor` also prepares the folder and adds the `identityId` when there is one | `(kind, id)` / `kind`; `launchFor` takes an id only for a reopen inside a live run | For reads, sign-in/out and starts |
| `isOutdated(kind, processAccount)` | One live run | Whether its account is not in use, or its sign-in revision is older than that account's `since`; false when the file can't be read | `kind` and the process account | Replaces `isCurrent`. Asked through `isOnOutdatedAccount(run)` |
| `RuntimeSignInTerminal`: `attach(window)` → `detach`, `write(data)`, `resize(rows, cols)`, `end()`, `finished` | One running sign-in | As the ownership map says | The object; one per runtime | — |
| `TerminalSession.start(cwd, environment?, command?)`, `whenEnded()`, `programPid` | One PTY | Bash as today, or the one command `{ file, args }`; its end after all output; its process | — | Existing callers unchanged |
| `AgentRuntimeStrategy.readSignIn(executable, cwd, {deadline?, account})`, `readUsageLimits(executable, cwd, {deadline, account})`, `holdClient(cwd, account)`, `signOutArgv(executable)` | The vendor | As today, in that account's environment | `account: RuntimeAccountEnvironment` | Required |
| `runRuntimeCommand(command, args, timeout, env)` | A command | As today, with the given environment | — | Version and update pass `process.env` |
| `ClaudeSdkClient.readUsage({deadline, account})`, `listModels({deadline?, account})` | Claude | As today, with `account.build(...)` before the relay/sign-in choice | `account` | Callers meaning "active" resolve `activeEnvironment` |
| `listAntigravityModels({deadline?, account})` | Antigravity | Sign-in read per account; launch check with the launch account | `account` | — |
| `runAcpExtensionRequest(profile, methods, {deadline, account}, relay)` | Grok usage | As today, in the account's environment | `account` | — |
| `CodexAppServerClientManager.beginAcquire(cwd, account)` | App-server | A lease on the (account, sign-in revision, folder) slot | `account.accountId` and `account.signInRevision` in the key | — |
| `AgentRunBackend.processAccount()` / `AgentRun.processAccount` | Live process | Its account, sign-in revision and identity id, or null | — | Read-only |
| `RuntimeAccountRunStopper.stopOutdatedRuns(kind)` | The live runs of one runtime | `{ workingStopped, notStopped }` after every stop has settled; never throws | `kind` | Behind the status service's port |
| `isOnOutdatedAccount(run)` | One live run | `isOutdated` of its process account; false without one | The run | The stopper and the runs' owners |
| `AgentRunManager.stopForAccountChange(run)` | One exact live run | Interrupts it, at most 10 seconds, then releases it; whether it is stopped | The `AgentRun` | `interruptForAccountChange(run)` alone for the member's handle, which releases itself |
| `ConfiguredAgentExecutionHandle.stopForAccountChange()` | One Team or Org member | In its activation fence: asked again, interrupted, released, `offline` published | The handle | Behind the member command `stop_for_account_change` |
| `accountForConversation(kind, runFolder, savedConversationId \| null)` | One start | The account to start with, or `ConversationOnAnotherAccountError` before any program starts | The run's folder and the saved id | Not asked at a reopen inside a live run |
| `recordConversationAccount(kind, runFolder, conversationId, account)` | One conversation | Writes `conversation_account.json`; nothing without an account (relay); a failed write is logged | The same | — |
| `AgentRunService.resolveInputReadyAgentRun(runId)` | One run reached by id | The live run, else its activation with renewal, in the run's lane | `runId` | Replaces `resolveAgentRun` and `getAgentRun ??` for input |
| `AgentRunService.stopForAccountChange(runId)` | One run no root holds | In the run's lane: asked again, stopped, answered; then for an Application's run its restore, in the same turn. `false` when it could not be stopped. A failed restore is logged | `runId` | The stop's route only |
| `AgentRunManager.followRun(runId, listener)` | One run id | Its live `AgentRun` now, if any, and each later one at publication, before its first input; returns the unfollow. A listener's error is logged and reaches nobody else | `runId` | The run's lifecycle report and the application stream |
| `AgentRunService.whenSettled(runId)` | One run no root holds | Resolves when no activation or move of it is under way (one empty turn of its lane) | `runId` | Never fails; says nothing about the run being live |
| `ApplicationExecutionStreaming.whenSettled(target)` | One application target | The same for an agent run; at once for a Team | The target | Before `attach`, which stays synchronous |
| `LiveAgentRoot.stopAgent(agentRunId)` | One agent of a live root | `true` when it is no longer live, with the root's own stop | `agentRunId` | Agent and Team roots |
| GraphQL: `addAgentRuntimeAccount(runtimeKind)`, `startAgentRuntimeSignIn(runtimeKind, accountId)`, `endAgentRuntimeSignIn(runtimeKind)`, `useAgentRuntimeAccount(runtimeKind, accountId)`, `removeAgentRuntimeAccount(runtimeKind, accountId)` | Accounts | The actions; a refusal returns its code | `(runtimeKind, accountId)` | A result with `code`, not an exception |
| GraphQL query `agentRuntimeAccountIdentities(runtimeKind)` | Identities | The card's look-up | `runtimeKind` | — |

## Interface Boundary Check

| Interface | Singular | Identity explicit | Ambiguous selector risk | Action |
| --- | --- | --- | --- | --- |
| `RuntimeAccounts` methods | Yes | Yes | Low | — |
| Account input of reads and helpers | Yes | Yes; one type | Low; required, resolved by callers | — |
| `beginAcquire(cwd, account)` | Yes | Yes | Low | — |
| Stopper, `conversation-account.ts` | Yes | Yes | Low | — |
| GraphQL account mutations | Yes | Yes | Low | — |

## Subsystem Allocation

| Area | Owns | Spines | Decision |
| --- | --- | --- | --- |
| `runtime-management/runtime-accounts` | Accounts, folders, active account, environments | All | Create New |
| `runtime-management/agent-runtimes` | Vendor commands, page state | DS-001 to 003, 007 | Extend |
| Runtime clients and launchers | Process environments | DS-004, 008 | Extend |
| `agent-execution/services` | Which runs a change stops | DS-005, 007 | Create New (one file) |
| Runs' owners | Stopping one run | DS-005 | Extend |
| `agent-execution/backends/shared` | The conversation's account | DS-004 | Create New (one file) |
| Failed-turn path | `account_identity_id` | DS-006 | Extend |
| `runtime-management/agent-runtimes` and the WebSocket route | The sign-in terminal | DS-002, 009 | Create New (two files) |
| Shared terminal sessions | One command in a PTY | DS-009 | Extend |
| Web settings and conversation | Page and card | DS-001 to 003, 006, 007 | Extend |

## Final File Responsibility Mapping And Target Files

Server (`autobyteus-server-ts/src/`):

| Path | Change | Responsibility | Must not contain |
| --- | --- | --- | --- |
| `runtime-management/runtime-accounts/runtime-accounts.ts` | Add | `RuntimeAccounts`, `setRuntimeAccounts` / `getRuntimeAccounts()`, serialized writes | Vendor command runs |
| `runtime-management/runtime-accounts/runtime-accounts-file.ts` | Add | `accounts.json` (current shape only, 0600, temp + rename; reported fields read leniently, the choice strictly) | Rules; logging content |
| `runtime-management/runtime-accounts/runtime-account-identity.ts` | Add | The identity type and fields per runtime; reading a stored one; same identity; what to show | Vendor commands; ids; the file |
| `runtime-management/runtime-accounts/runtime-account-types.ts` | Add | `RuntimeAccountEnvironment`, ids, refusal codes and their error | — |
| `runtime-management/runtime-accounts/account-folders/runtime-account-folder.ts` | Add | The folder strategy interface and the four by kind | Imports of the root files |
| `runtime-management/runtime-accounts/account-folders/link-shared-entries.ts` | Add | `linkSettings` for existing default-store entries, keeping a vendor-made file | Conversations |
| `runtime-management/runtime-accounts/account-folders/{claude,codex,grok,antigravity}-account-folder.ts` | Add | Layout, removed variables, default store, `supported(platform)` | — |
| `runtime-management/runtime-credentials/runtime-credential-env.ts` | Add | Each runtime's own credential variables | Anything else |
| `runtime-management/claude/client/claude-sdk-spawn-environment.ts`, `codex/client/codex-app-server-launch-config.ts`, `grok/grok-build-launch-profile.ts`, `antigravity-relay-launch.ts` | Modify | Use the leaf lists; Codex, Grok and Antigravity launches take the account (`launchFor`) when unrelayed | — |
| `runtime-management/agent-runtimes/agent-runtime-strategy.ts`, `runtime-command-runner.ts`, `agent-runtime-sign-in-reader.ts`, `agent-runtime-types.ts` (`signIn` operation gains `accountId`, `finished` and `outcome`; a signed-in reading gains `identity`; `accountsMode` replaces `supportsAccounts`) | Modify | Account input; `signOutArgv`; `env` argument | — |
| `runtime-management/agent-runtimes/strategies/{claude,codex,grok,antigravity}-agent-runtime-strategy.ts` | Modify | Reads with the account and the identity; `signInArgv` for all four (Claude `auth login`, Antigravity `login`); `signOutArgv`; the comments that no such command may be offered or exists are replaced by D-5; Codex leases with the account; Antigravity's outdated comment corrected | — |
| `runtime-management/agent-runtimes/strategies/deepseek-harness-agent-runtime-strategy.ts` | Modify | New signature only | — |
| `runtime-management/agent-runtimes/agent-runtime-status-service.ts` | Modify | `accountsMode`, `accounts[]`; per-account reads, a late one dropped; Add, Sign in, end, Switch, Remove; leftovers at start | File access; `agent-execution` imports; terminal handling |
| `runtime-management/agent-runtimes/runtime-sign-in-terminal.ts` | Add | `RuntimeSignInTerminal`, the end of the program's group included | Accounts; logging or storing output or input |
| `utils/process-tree.ts` | Modify | One added function: whether every member of a process group has already ended (state `Z`, from `ps`), with its unit test (AR-021). The existing functions, their three columns and their other users stay unchanged | The policy of ending; the terminal only asks it |
| `api/websocket/runtime-sign-in-terminal.ts`, and the file that registers the WebSocket routes | Add / Modify | The gated route: attach, input, size, detach | Starting or ending a sign-in; logging a message or a parser's error text, which can hold typed characters (REQ-009) |
| `services/terminal-streaming/terminal-messages.ts`, `terminal-handler.ts` | Add / Modify | The message codec, moved out of the handler | — |
| `autobyteus-ts/src/tools/terminal/{terminal-session,pty-session,isolated-pty-session,isolated-pty-bridge-source,session-factory,index}.ts` | Modify | Optional `command`; `whenEnded()` after all output; `programPid`; `getCommandSessionFactory()` (macOS isolated, Linux `PtySession`, else none) | Anything about sign-in |
| `compositions/agent-runtime-status-composition.ts` | Modify | Receives `RuntimeAccounts` and the `stopOutdatedRuns` port | — |
| `agent-execution/services/busy-runs.ts` | Unchanged from `personal` | The branch's `backgroundWorkOf` goes | — |
| `compositions/build-studio-server.ts` | Modify | Constructs `RuntimeAccounts` (data folder) and sets it; constructs the stopper, sets it as `RuntimeAccounts`' `onOutdated` listener and routes its stop | — |
| `agent-collaboration/execution/services/live-agent-roots.ts`, `compositions/live-agent-root-of.ts`, `compositions/run-events-composition.ts` | Modify | `stopAgent(agentRunId)` on `LiveAgentRoot`, by `placeOf` | — |
| `standalone-agent-run-root/domain/standalone-agent-run-root.ts` | Modify | `stopAgent`: the handle's `stopForAccountChange` in the gate; the root stays live. `switchAgentRuntime` as on `personal` | — |
| `agent-team-execution/domain/root-team-run.ts` | Modify | `stopAgent`: the member command `stop_for_account_change`. `team-member-runtime-switch.ts` as on `personal` | — |
| `available-agent-runtimes/available-agent-runtimes-service.ts` | Modify | `activeEnvironment(kind)` for reads and the hold | — |
| `runtime-management/claude/client/claude-sdk-client.ts` | Modify | `resolveSpawnEnvironment(relay, account)`; `readUsage` and `listModels` take the account | — |
| `runtime-management/codex/client/codex-app-server-client-manager.ts` | Modify | Slot key by account, sign-in revision and folder; environment per account; the generation's process account | — |
| `runtime-management/acp/acp-agent-launch-profile.ts`, `runtime-management/acp/acp-discovery-handshake.ts` | Modify | The account's environment in Grok launches, discovery and extension requests | — |
| `runtime-management/antigravity-cli-capability.ts` | Modify | `listAntigravityModels({deadline?, account})` | — |
| `agent-execution/backends/agent-run-backend.ts`, `agent-execution/domain/agent-run.ts` | Modify | `processAccount()` | — |
| `agent-execution/backends/claude/session/{claude-session-query-options,claude-session}.ts` | Modify | The conversation's account at the first process, then the run's own at each reopen; hold the process account while the run is live | Stop logic |
| `agent-execution/backends/codex/thread/codex-thread-manager.ts`, `codex/backend/codex-agent-run-backend.ts` | Modify | The conversation's account, its lease and record (`startThread`; `reopenThread` when the thread id changes); the process account. On release, unsubscribe the thread on its client before the lease's release if the client stays open (check; add if missing) | Move logic |
| `agent-execution/backends/acp/session/acp-session-launcher.ts`, `acp/backend/acp-agent-run-backend.ts`, `grok/*/grok-build-session-profile.ts` | Modify | The same for Grok; the process account, kept while its process is closed | — |
| `agent-execution/backends/antigravity/backend/{agy-agent-run-backend-factory,agy-agent-run-backend}.ts` | Modify | The conversation's account in `launch`; the process account; the folder of its own files, given to the readers | Stop logic |
| `agent-execution/backends/autobyteus/*` and `deepseek-harness/*` backend files | Modify | `processAccount()` returns null | — |
| `agent-execution/domain/runtime-not-signed-in-error.ts` and its callers | Unchanged from `personal` | The label parameter of the ticket branch goes | An account |
| `agent-execution/services/runtime-account-run-stopper.ts` | Rename from the branch's mover | `stopOutdatedRuns` | Stopping, restoring |
| `agent-execution/services/outdated-account.ts` | Add | `isOnOutdatedAccount(run)` | The rule (`RuntimeAccounts`) |
| `agent-execution/backends/shared/conversation-account.ts` | Add | The file and its one question | Renewal; accounts |
| `agent-execution/errors.ts`, `agent-execution/domain/runtime-switch.ts`, `agent-collaboration/execution/backends/{configured-agent-session-renewal,configured-agent-activation-planner}.ts` | Modify | `ConversationOnAnotherAccountError`; the marker's words for it | — |
| `runtime-handover-notices/services/runtime-handover-notice-builder.ts` | Modify | The sentence about an interrupted step (SR-018) | The cause of the hand-over |
| `agent-execution/backends/antigravity/stream/{agy-brain-file,agy-background-task-monitor}.ts` | Modify | The folder of a home; the readers already take one | — |
| `standalone-agent-run-root/domain/standalone-run-agent-handle.ts` with its backend in `agent-execution/runtime/process-run-supervisor.ts` | Modify | `stopForAccountChange`, which `ensureReady` waits for; the supervisor passes it to the lifecycle service and is otherwise as on `personal` | — |
| `agent-team-execution/domain/team-member-execution-command.ts`, `agent-team-execution/local/{flat-team-execution-manager,flat-team-agent-execution-handle}.ts` | Modify | The member command `stop_for_account_change` down to the member's handle | — |
| `standalone-agent-run-root/services/{standalone-root-message-delivery,standalone-root-builder}.ts`, `agent-execution/runtime/process-run-supervisor-input.ts`, `standalone-application-host/start-standalone-application-host.ts` | Back to `personal` for this ticket's mover | — | — |
| `agent-execution/services/standalone-agent-run-lifecycle-service.ts`, `agent-execution/services/agent-run-service.ts` | Modify | `resolveInputReadyAgentRun` (in the transition lane), `stopForAccountChange` with an Application run's restore, the repeated start in `resolveInsideTransition`, the plain start of a run nobody spoke with, the renewal's cause, `whenSettled`, and the wait in the owner's Stop and idle shutdown | — |
| `agent-execution/services/agent-run-lifecycle-observer.ts` | Add | `observeRunLifecycle`: today's body of `observeAgentRunLifecycle`, by run id. Taken out because `agent-run-service.ts` nears 500 lines | Ending or restoring a run |
| `agent-execution/services/agent-run-manager.ts` | Modify | `followRun`, told in `notifyPublished` before the profile's lifecycle observer; `stopForAccountChange` and `interruptForAccountChange` with the time limit | — |
| `application-agent-streaming/services/{application-agent-stream-runtime-source,application-agent-stream-subscription}.ts` | Modify | Follow the run; wait for `whenSettled` before `attach`, then check the subscription's state again | Knowing about accounts |
| `application-platform/execution/{application-execution-scope,application-execution-scope-contracts}.ts`, `agent-execution/runtime/application-run-access.ts` | Modify | Pass `whenSettled` and `followRun` through | — |
| `agent-execution/services/agent-run-command-coordinator.ts`, `application-platform/execution/application-execution-scope.ts`, `agent-execution/runtime/application-conversation-runs.ts`, `model-routing/services/model-router-agent.ts`, `compositions/model-routing-composition.ts` | Modify | Use `resolveInputReadyAgentRun` for input | — |
| `agent-collaboration/execution/backends/{configured-agent-execution-factory,configured-agent-execution-support}.ts` | Back to `personal` | The mover and the unannounced quiet end go | — |
| `agent-collaboration/execution/backends/configured-agent-execution-handle.ts` | Modify, from `personal`'s code | The repeated start in `initializeReady`; `stopForAccountChange` in the activation fence | The mover |
| `compositions/runtime-account-run-stopper.ts` | Rename | Builds the stopper | — |
| `api/graphql/types/agent-runtimes.ts` | Modify | `AgentRuntimeAccountEntry`, `accounts[]` replacing `account`, `accountsMode`, `operation.accountId` and `outcome`, the five mutations, the look-up query | — |

**Failed-turn path:** each file carries `account_identity_id` next to `key_problem`. The one place that creates it is the backends' shared `agent-execution/backends/shared/runtime-account-failures.ts`, which on the ticket branch adds the label.

**The late usage-limit check and the switch note (SR-008):**

| File | Change |
| --- | --- |
| `agent-execution/backends/shared/late-usage-limit-classification.ts` | `isModelBlocked(kind, model, account)`; account and identity id are taken from the observed terminal error |
| The Claude, Grok and Antigravity backends | Stamp the terminal error with the turn's process account when it is created (with CR-001) |
| `compositions/run-events-composition.ts` | Binds the reading to `readRuntime(kind, {accountId})`; "not blocked" when the entry's account or identity differs |
| `available-agent-runtimes/available-agent-runtimes-service.ts` | `readRuntime(kind, {accountId?})`: an inactive existing account is read in its environment and not cached for Model Routing |
| `agent-execution/services/runtime-account-run-stopper.ts` | The two counts |
| `agent-runtimes/agent-runtime-status-service.ts`, `compositions/build-studio-server.ts`, the GraphQL Use mutation | `workingAgentsStopped` and `agentsNotStopped` on Use's result |
| `AgentRuntimeAccounts.vue`, `useAgentRuntimes.ts`, `agentRuntimesMutations.ts` | The second sentence of the switch note; the sharing refusals go |

**The card: reset, account, signed out (SR-007, SR-010):**

| File | Change |
| --- | --- |
| `autobyteus-server-ts/src/available-agent-runtimes/available-agent-runtimes-service.ts`, `available-agent-runtimes-report.ts` | Each Claude, Codex, Grok and Antigravity entry read on a sign-in carries `accountIdentityId`, after its sign-in report was recorded |
| `autobyteus-web/types/availableAgentRuntimes.ts` | `accountIdentityId?: string` on `ExternalAgentRuntimeEntry` |
| `autobyteus-web/services/runContinuation/nodeRuntimeReading.ts` | `resetOf(report, runtime, model, identityId)` matches the account as above; `readNodeRuntimes` gains a shared forced read (in-flight joined; under 2 s fresh) |
| `autobyteus-web/services/runContinuation/nodeAccountIdentities.ts` (Add) | The look-up, shared by the cards on the screen and forgotten with the reading |
| `autobyteus-web/components/conversation/segments/TurnFailureSegment.vue` | The account's email; the reset by identity id, with one fresh reading on a mismatch; the signed-out card and its two guidances |
| `autobyteus-web/components/settings/.../AgentRuntimeAccounts.vue` (or its store) | `forgetNodeRuntimeReading()` after a successful Switch, Remove or sign-in |
| `agent-runtimes/runtime-read-account.ts` (SR-009) | One question: do this runtime's accounts apply here? Yes for the four runtimes on a node that is not relayed. `storesAccountsHere` and the import of `runtime-auth-setting.ts` go; so does the "stored but not local" state in `runtime-account-readings.ts` |
- Owner: `agent-execution/domain/turn-failure-payload.ts` (type and parser).
- Server, live:
  - `agent-execution/events/agent-run-canonical-failure-observer.ts`;
  - `agent-execution/events/processors/lifecycle-status/{agent-turn-failures,lifecycle-status-event-transformer}.ts`;
  - `services/agent-streaming/agent-run-event-message-mapper.ts`;
  - `application-agent-streaming/services/application-agent-stream-event-projector.ts`;
  - `application-orchestration/services/application-orchestration-host-service.ts`.
- Server, memory and replay:
  - `agent-memory/domain/{models,memory-recording-models}.ts`;
  - `agent-memory/store/external-runtime-memory-writer.ts`;
  - `agent-memory/services/raw-trace-record-normalizer.ts`;
  - `run-history/projection/{historical-replay-event-types,history-run-events}.ts`;
  - `run-history/projection/transformers/turn-failure-replay-placement.ts`;
  - `agent-execution/turn-failures/turn-failure-records.ts`;
  - `application-agent-communication/services/application-agent-conversation-mapper.ts`.
- Server, members:
  - `agent-collaboration/execution/domain/collaboration-agent-execution-event.ts`;
  - `agent-collaboration/execution/events/{agent-presentation-event,agent-presentation-message-projector,collaboration-agent-presentation-adapter}.ts`;
  - `agent-collaboration/execution/services/failed-turn-continuation.ts`: carried, so the continued card keeps it;
  - `agent-team-execution/domain/team-agent-event.ts`.
- `autobyteus-ts/src/memory/models/raw-trace-item.ts`: the stored trace.
- Contracts, with `dist` rebuilt and committed as today:
  - `autobyteus-agent-presentation-contracts/src/agent-presentation-message-dtos.ts`: the strict `TURN_FAILED` schema gains the optional field;
  - `autobyteus-team-stream-contracts` DTOs.
- Web:
  - `services/agentStreaming/protocol/{messageTypes,messageParser}.ts`;
  - `services/agentStreaming/teamStreamDtoAdapters.ts`;
  - `services/agentStreaming/handlers/turnFailureHandler.ts`;
  - `types/segments.ts`;
  - `components/conversation/segments/TurnFailureSegment.vue`.
- Not needed: `configured-agent-execution-handle.ts`'s `readiness_failure` card (a start failure). It names the runtime, as today.

Web (`autobyteus-web/`):

| Path | Change | Responsibility |
| --- | --- | --- |
| `components/settings/agent-runtimes/AgentRuntimeAccounts.vue` | Add | The Accounts cell of the approved page: lines, Switch, Sign in, trash with its question, notes, Add |
| `components/settings/agent-runtimes/AgentRuntimeSignIn.vue` | Add | The terminal under the row: xterm, close icon, clickable `https` address on the own computer |
| `composables/useTerminalTransport.ts` (Add), `useTerminalSession.ts` (Modify), `components/workspace/tools/terminalAppearance.ts` (Add), `Terminal.vue` (Modify) | Add / Modify | The WebSocket transport and the text style, extracted and used by both terminals; the workspace terminal does not change |
| `components/settings/agent-runtimes/AgentRuntimeRow.vue`, `agentRuntimesPresentation.ts`, `AgentRuntimesManager.vue` | Modify | The column "Accounts" and its widths; the terminal under the row; `accounts[]` |
| `components/applications/setup/ApplicationRuntimeSignInFix.vue`, `composables/settings/useAgentRuntimes.ts` | Modify | Sign in passes the id of the account in use; nothing else changes there |
| `components/settings/agent-runtimes/runtimeAvailabilityStore.ts`, `stores/updateNotificationsStore.ts`, `stores/updateAutomationStore.ts`, `components/settings/UpdateChecksCard.vue`, `components/settings/model-routing/AgentRuntimesNowSection.vue` | Modify | Read the active account from `accounts[]` |
| `graphql/queries/agentRuntimesQueries.ts`, `graphql/mutations/agentRuntimesMutations.ts`, `graphql/updateNotifications.ts` | Modify | Fields and mutations |
| `localization/messages/{en,zh-CN}/agentRuntimesSettings.ts`, `turnFailure.ts` | Modify | The approved copy |
| `docs/settings.md` | Modify | Accounts and sign-in in Agent Runtimes; that a switch stops running agents and they continue from their work journal |

Project documents: `GLOSSARY.md` (Account, Identity, Process account, Conversation account); the server's agent-runtime docs.

## Folder Boundary Check

| Folder | Depth | Clear | Risk | Note |
| --- | --- | --- | --- | --- |
| `runtime-management/runtime-accounts` | Persistence and domain of one subject | Yes | Low | Beside `agent-runtimes`: it serves launchers too |
| `runtime-accounts/account-folders` | Off-spine (per-runtime layout) | Yes | Low | Imports nothing from its parent (AR-010) |
| `runtime-management/runtime-credentials/runtime-credential-env.ts` | Leaf fact | Yes | Low | Shared by relays and folder strategies without a cycle |

## Legacy Removal Policy

- Obsolete in this scope:
  - `AgentRuntime.account` and the web reads of it.
  - The sign-in mutations without an account, and `RuntimeProcessOperation` as the carrier of a sign-in.
  - The hint to use the command line for Claude and Antigravity on the Settings page, with its texts.
  - From the ticket branch, never released: labels and Rename, `signInCommand` and the copied command, per-account usage, `account_label`, `supportsAccounts` (server, GraphQL, web and tests), and everything under "What SR-015 changes in the built code", first column, the label in the not-signed-in text, "Default" as a word on the page.
  - Strategy reads without an account.
  - The Codex slot key of folder alone.
  - The four private credential lists.
  - Antigravity's comment that it has no login command.
- Compatibility wrappers kept: None.

## Removal / Decommission Plan

| Item | Why unnecessary | Replaced by | Notes |
| --- | --- | --- | --- |
| `AgentRuntime.account` | One account becomes a list | `accounts[]` | Server and web in one release |
| Sign-in mutations without `accountId`; `cancelAgentRuntimeSignIn` | Sign-in is per account and has a terminal | `startAgentRuntimeSignIn(kind, id)`, `addAgentRuntimeAccount(kind)`, `endAgentRuntimeSignIn(kind)` | The Applications setup page moves too |
| Labels, Rename, the copied command, per-account usage, `account_label` | The user: accounts by email, signed in from the page, no usage | Identities; the terminal; Model Routing | Ticket branch only; no reader for the old shapes |
| Strategy reads without an account | Every read names its account | The required `account` | — |
| Codex slot key = folder | Accounts need separate app-servers, and so does a new sign-in on one | `(accountId, signInRevision, folder)` | — |
| `supportsAccounts` | One yes/no can't tell four rows apart (AR-016) | `accountsMode` | Ticket branch only |
| The move at the next message; the quiet-only end; the background rule | The user: stop at once (D-8) | `stopOutdatedRuns` | Ticket branch only |
| Shared conversation stores and `ACCOUNT_HISTORY_NOT_SHARED` | No conversation is continued on another account (E-43) | `conversation_account.json`, the existing renewal | Ticket branch only |
| Private credential lists in four files | One owner per fact | `runtime-credential-env.ts` | — |

## Backward-Compatibility Rejection Log

| Candidate | Why considered | Decision | Replacement |
| --- | --- | --- | --- |
| Keep `account` beside `accounts[]` | Old web builds | Rejected | Web and server ship together (DESIGN rule 9) |
| An optional account defaulting to the server's environment | Fewer call-site changes | Rejected | Required; a missing account must not silently mean Default |
| Fall back to Default when the file is unreadable | Keep agents running | Rejected | Sign-in runs refuse to start (REQ-005, DESIGN rule 7) |
| Try the resume on another account first, hand over when refused | Keeps the provider's conversation where it works | Rejected | A refusal can come after the conversation opened, and then no renewal starts (E-43). One rule for four runtimes |

## Concrete Examples

| Topic | Good | Avoided | Why |
| --- | --- | --- | --- |
| Account environment | An added Claude account: `build(env)` drops `CLAUDE_CODE_OAUTH_TOKEN` and the API keys, then sets `CLAUDE_CONFIG_DIR="<data>/agent-runtime-accounts/claude_agent_sdk/<id>"`. His own: `build(env) = env` | `{...process.env, CLAUDE_CONFIG_DIR}` with an inherited token | The token outranks the folder (MP-003) |
| Antigravity | `HOME="<data>/agent-runtime-accounts/antigravity_cli/<id>"`, `BASH_ENV="<that>/.bashrc"`; `.zshenv`: `export HOME="/Users/u"`, then `. "$HOME/.zshenv"` if present | An account home without startup files | The agent's commands would write into the account folder |
| Switch, idle agent | Claude run on his own account; Switch to B → written → the root stops the run → message → restore: the file says `default`, B is in use → fresh session on B, opened with "[System: runtime hand-over] …" and the message | Ending it only at its next message | One moment at which the account changes |
| Switch, working agent | A Codex agent is testing; Switch to B → the turn is interrupted, the agent reads offline, the note says "Agents working on alex@gmail.com were stopped. Send a message to continue." → "go on" → a new thread on B reads the journal | Letting it finish on the old account, which may be at its limit | D-8 |
| Switch, agent just starting | "Check the logs" starts the agent; its start reads his own account; B is written → the start is finished: outdated → its owner ends that run and starts it once more on B → "Check the logs" is posted, once | Stopping it from outside when it goes live: the message that started it was lost | AR-024 |
| Limit | Turn fails at the limit → card → Switch to B (the idle run is stopped) → Continue → fresh session on B → "Continue the task where it was left off." after the hand-over text | Reopening the thread on B, which may be refused at the first message | E-43 |
| Same account again | B in use, second message → the run is live on B, or its restore finds B in the file → the same thread | A hand-over at every restore | REQ-006 |
| Back to his own account | Switch back → the thread in the file is B's → hand-over again. The first thread is not looked up | Remembering a thread per account: it would miss what happened on B | One conversation at a time |
| Add, already listed | He adds an account and logs in with the one he already has → the program reports alex@gmail.com, Personal → listed → sign-out in the new folder, folder deleted → "alex@gmail.com is already in the list." | Pointing the listed line at the new folder | A sign-in is never moved (REQ-009) |
| His own sign-in changes outside | A turn fails on alex@gmail.com (identity id 1). In his terminal he logs in as alex@company.com. The next reading gives his own line identity id 2 → the old card finds no id 1: no name, no reset | A failure that keeps `"default"` and shows alex@company.com | REQ-007: never a wrong account |
| Signed in as somebody else, conversation open | A Codex agent on his own line fails: the sign-in ended. He signs in there as alex@company.com → revision 1 → the live run is of revision 0, so it is stopped → Continue: the file holds the first person's identity id → fresh thread in a new app-server on alex@company.com → the message is posted. Had the same person signed in again, the thread would be resumed. Had a message come before the new sign-in was read, it would have run in the first person's thread; the reading then stops that run too, and the next message hands over. A new agent in the same folder gets the new app-server too | Comparing `"default"` with `"default"` and keeping the old app-server | UC-008, UC-011 (AR-014) |
| Not signed in | Stored text: today's, "Claude Agent SDK isn't signed in on the node this agent runs on. …" The card adds alex@company.com from the look-up | The email, or a command with the folder's path, in the stored text | REQ-010: the run's history is agent-readable |

## Change / Refactor Sequence

The ticket branch holds SR-014, reviewed (CRR-009). SR-015 on top of it:

1. `conversation-account.ts`, its error and the marker's words; the four launch owners ask and record; reopen on the run's own account; Antigravity's folder. Unit tests.
2. `isOutdated` with `since` and the listener, `outdated-account.ts`, the stopper from the mover, the owners' `stopAgent` and `stopForAccountChange` with the time limit, the repeated start in the two owners, the port; Switch, sign-in and Remove use it.
3. Take away what "What SR-015 changes in the built code" lists. Compare the files marked "back to `personal`" with `personal`.
4. The result fields, GraphQL, the page's texts, `docs/settings.md`, `GLOSSARY.md`.
5. The tests that state the old rules (named in `evidence/start-during-switch/results.txt`) change or go; the cases of that folder and of `evidence/handover-at-switch/` become real tests. Six test doubles of a backend need `processAccount()`.

## Key Tradeoffs

- **Stop at Switch, then hand over (SR-015, D-8).** Considered and rejected:
  - Sharing the conversations (SR-006 to SR-014): it rests on four undocumented folders, and Codex can refuse a conversation at a moment when nothing takes over (E-43). Its cost was links, checks and refusals in four strategies.
  - Handing over for Codex only: two rules to know, to test and to explain, and Claude's folder is undocumented too.
  - Letting working agents finish first: they would go on spending the account the user just left, which is often at its limit. The user decided against it.
  - Cost: the new provider conversation knows what the work journal holds, and long tool output is shortened there. A stopped reply is lost from where it was interrupted. Switching back hands over again. The user accepted this; the same hand-over is in daily use for a change of runtime.
- **The stop happens at Switch, not at each message.** One place instead of three input owners, and what the page says is true at once. Cost: Switch answers after the stops: normally well under a second, about 20 seconds at worst.
- **The owner of a start repeats it (SR-016).** Considered and rejected:
  - Stopping the run from outside when it goes live (SR-015): the message that started it was lost.
  - Switch waits for starts: one can hang for minutes.
  - Asking at each post whether the run is outdated: that is the move at a message again, in three places.
  - Cost: such a start takes twice as long. It happens only when the user switches during a start.
- **Links, not copies, for shared settings.** One source of truth. Cost: a vendor that replaces a linked settings file makes it the account's own (logged).
- **A required account input everywhere.** More call sites change, but no read silently uses Default.
- **The failure keeps an opaque id; the card looks the email up (SR-010, replaces AR-008's label).** The run's history is agent-readable, so no email may be stored there (REQ-010). An account id alone would name the wrong account once a line signs in as somebody else, which his own sign-in can do at any time in a terminal. Cost: one more id and a small query.
- **Remembered emails (SR-010).** A signed-out or unreadable line must still say which account it is. Considered: asking the program only (it can't answer when signed out). Cost: one file with emails, private to the user, on his own computer.
- **A terminal of its own for sign-in, not the workspace terminal.** The workspace terminal starts a shell anyone can type anything into, and dies with its window. A sign-in is one command, must survive the page and must say when it ended. Both share the PTY sessions, the codec, the web transport and the text style.
- **A sign-in stops the line's agents even when the same account signed in again (SR-011).** Considered: comparing identity ids only. That needs no number in memory, but a process whose sign-in had ended would be kept, and what each program then does would have to be known for four vendors and every version. Cost: one restore, in the same conversation.
- **The result is read from the program's status command, not from the terminal's text.** Parsing the output would mean reading sign-in material, and it changes with vendor versions.

- **An application's run is followed by its id (SR-014).** Considered and rejected:
  - Detach the binding's observer and attach it again around the replacement, as the application's own switch does: that covers only paths through the binding's queue, not Switch, and not the stream, which would close.
  - Leave the run ended after Switch until its next message: then an `ATTACHED` binding has no live run, and the end report, new subscriptions and idle shutdown each need a rule for it.
  - Cost of the choice: each Application agent on the old account starts its program once, after Switch.

## Risks

- **Undocumented vendor behaviour** (`GROK_AUTH_PATH`, `HOME` for Antigravity). Mitigation: the check on real accounts with the user before release (DEC-009; ASM-001), and the escalation triggers.
- **What a hand-over loses:** see Key Tradeoffs. The provider's conversation of the account that was left stays in that account's folder until Remove, and is not opened again by AutoByteus.
- **An agent whose helpers were stopped.** A Team member, or an agent given a Task, that Switch stopped does not go on by itself, and whoever waits for it is not told, as with the user's Stop today. The page tells the user to send a message.
- **A program that doesn't answer its interrupt** makes Switch take about 10 seconds; a Codex run is then counted as not stopped (about 20 seconds) and refuses messages until its program answers and it is stopped (DS-005).
- **A message sent in the moment of the stop** to a run that was just found live can be refused, as with the user's Stop today. The moment is very short, and no case met it.
- **A direct message by run id** to a stopped agent is answered "not running", as today; teammates' and Task messages restart it.
- **Stopping a working Codex member of a Team** can send the interrupt twice, also for the user's Stop today (`evidence/handover-at-switch/results.txt`; FU-008).
- **Antigravity on Linux** (ASM-003), which is also Docker and the Windows app. `supported(platform)` is true on macOS. Linux is true only after the check. Until then the row is `OWN_ONLY`: his own account with Sign in, no "+ Add account".
- **The account variable is in the agent's command environment** (for example `CLAUDE_CONFIG_DIR`). This is the same exposure as the default `~/.claude` that the agent's user can already read. No text AutoByteus writes names the folder.
- **Usage of an account that is not in use** is read only for the late usage-limit check, by starting the vendor program in its environment. Proven without sign-in (E-20) but not with a real second sign-in.
- **Sign-out of one of several sign-ins of the same account** (a discarded Add, a removed duplicate) might end the other one too, if a vendor revokes more than the one sign-in. Not known and not testable without real accounts: part of the user's check (ASM-001) and an escalation trigger.
- **The browser on a Linux desktop (accepted).** If no browser is open and the login program starts one as its own child, that browser closes when the sign-in ends (E-40): the terminal's end hangs it up. The sign-in itself is not affected, as it has ended by then. It can't happen in Docker or the Windows app. A detour around it would add a helper to every sign-in for this one case.
- **Vendor wording.** Grok's and Antigravity's identity commands print text. A changed text gives a null email ("Email unknown"), never a wrong state. Grok 2.x may use `grok whoami --format json` if it gives the email.
- **Codex thread in two app-servers** can no longer happen across accounts: a thread is opened on one account only. Release still unsubscribes the thread on a client that stays open.

## Design Walk

| Walk | Result | What failed and what changed |
| --- | --- | --- |
| UC-001 (one, several, signed out, unknown, no email, same email twice; an inherited credential variable) | Fixed | Round 1: an inherited token showed an added account as signed in (AR-005). SR-010: an unreadable sign-in must not look signed in; the last known email comes from `accounts.json` |
| UC-002 Add: succeeds; already listed, signed in and signed out; same email in another organization; closed; fails; not confirmed; server stopped meanwhile; status-only window | Fixed | SR-010: comparing emails alone made a second organization impossible; signing a listed line in would have moved a sign-in; a stopped server left a folder (`.pending`) |
| UC-011 Sign in: his own for the first time; a signed-out line; with another account; with an account on another line; his own account changed in a terminal outside; with a conversation open on that line; a new agent in the same folder; a reading that began before; no email reported afterwards | Fixed | SR-010: the prototype signed the other line in. SR-011 (AR-014): processes of the line kept the old sign-in. SR-015: they are stopped when the sign-in ends; the same person resumes, another one hands over; a change outside stops nobody. SR-016 (AR-025): a message between the sign-in and its reading reopened the first person's conversation, and nothing stopped that run; the reading now does, also a later Check again. Run (E-45) |
| UC-002, 011, 012 the program prints and exits at once; ignores hang-up; leaves a child that ignores hang-up and terminate; its browser | Fixed | SR-011 (AR-017): the last line was lost and processes survived. One owner of the end, run with stand-ins (E-37) |
| The row on a relayed node, on an unsupported platform, with an unreadable file | Fixed | SR-011 (AR-016): `accountsMode` |
| UC-012 leave, reload, second window; an update started meanwhile | Fixed | SR-010: the terminal belongs to the node's operation; both exclude each other |
| No dead end: every account in use can be left (Switch), signed in again, or added beside | Pass | An added account in use, signed out, while his own is signed out too: sign in on either line, then Switch |
| UC-002/004/007 first conversation on an added account before Default has any | Pass | SR-015: each account keeps its own conversations, so the case that caused DI-001 is gone; the chat and the journal are AutoByteus's |
| UC-003 Switch; while signed out; while its sign-in can't be read; during a sign-in or an update | Fixed | SR-010: `ACCOUNT_SIGN_IN_UNREADABLE` |
| UC-004 next message after a switch: single agent, Team member, delegated agent, command path, application; Continue; a second message; switch back; a run that never got a message; a conversation from before this ticket; the file missing, damaged or of another conversation | Fixed | SR-015. Found on the way: a live run's own reopen must not ask (it would fail at each message after a sign-in outside); Codex's reopen without a conversation gives a new id; Antigravity's files were read in the user's home. Run: single agent, Team, applications (E-44) |
| UC-004 Application agent and its notices; the Model Router's live agent; direct messages and live-only notices | Pass | All reach a run that is either live on the account in use or stopped; `resolveInputReadyAgentRun` waits in its lane |
| UC-003 to 007 what an application sees: Switch while idle and while working, back, the same account signed in again, Continue, Remove; a stream opened, a Stop and an input while Switch restores; a restore that fails; a real end | Fixed | SR-014 (CR-016): earlier walks did not ask who still held the old run. SR-015: the restore is at Switch. SR-016: Switch no longer waits for it. Run: 11 cases (E-45) |
| UC-005 Switch with a working, an idle, a starting and a stopped agent; what started it: a person's first message, a later one, a teammate's, a Task's first packet, an application; two Switches during one start; a message during the stop; a background task; one that can't be stopped; a program that doesn't answer | Fixed | SR-015: a start that read the old account came live on it afterwards. SR-016 (AR-024): it was then stopped, but the message that started it was lost; its owner now repeats the start before posting. Found while trying it: an unanswered interrupt held Switch for ever. Run with counter-checks (E-45) |
| UC-006 limit → Switch → Continue; Continue on the exhausted account; a team member's card after reload | Fixed | Round 1's path for the account was incomplete (AR-007). Full path listed, with contracts and `dist` |
| UC-006 reset and name on the card: Continue on an exhausted account within 30 s of another one's failure; a replayed failure of an account not in use; a run failing after Switch; a removed account; a line that is another account now; a record from before this ticket; a failure before any identity was read; a member | Fixed | SR-011 (AR-015): an id made before any identity could name somebody else. Implementation (DI-002, IMP-03): the card matched by runtime and model only. SR-010: an account id would name a wrong email after a line changed; the identity id does not |
| UC-005 + UC-006 a turn that hits Default's limit just before a switch (Claude, Grok, Antigravity); an unrelated Default error while Work is exhausted; the account removed meanwhile; somebody else signed in there meanwhile | Fixed | Source review (CR-003): the late check read the active account. It now reads the error's own account, and only for the same identity (SR-011) |
| UC-003 Use while agents work on the previous account; while only idle runs are on it; one can't be stopped | Fixed | Source review (CR-004): the page had no source for its sentence. SR-015: two counts from the stopper |
| UC-010 API key | Removed | autobyteus-888 removed the choice, so the four runtimes have no API-key mode. DI-003's answer (SR-007) and the notice are withdrawn |
| UC-007 remove; his own; the one in use; during its sign-in; a run that Switch could not stop; a message to a chat of the removed account | Fixed | Round 1: idle processes were left on a removed account (AR-004, MP-001). SR-015: Switch already stopped them; Remove checks again |
| UC-008 sign-in ended at a turn and at a start; switched meanwhile | Fixed | SR-010: "Sign in again, then continue" was wrong after a switch; the look-up's `active` decides the guidance. The stored text names no account |
| UC-009 one account | Pass | His own account → `build(env) = env` everywhere; a damaged `accounts.json` can't stop a run, as there is no added account's folder |
| UC-010 relayed node | Pass | A relay means no account and a null process account |
| Overlap check settled | Pass | Three passes |
| Every dependency used by a spine step; `account-folders` direction; cycle check | Fixed | AR-010: placements revised; `check:module-cycles --base` on the planned imports: no new pair (E-23); with SR-010's imports one listed edge, accepted (E-39, Dependency Rules) |
| Every removal replaced | Pass | — |

## Guidance For Implementation

- Start from `evidence/data-contract-prototype/walk.mjs`. The folder strategies must reproduce its result on macOS, now without the prototype's own variable removal, which the strategies own. It also linked the conversations; that part no longer applies (SR-015).
- `evidence/start-during-switch/trial-change.patch` shows the whole path working with the old names; it replaces the patch of `evidence/handover-at-switch/`. It differs from this design in: the member command (a flag on `stop`), the stop's counts (one yes or no), a damaged `conversation_account.json` (it throws), a failed write (it throws), `reopenThread` (it doesn't record), the result fields and the page.
- Tests:
  - A Team member at Switch: its stream shows the interrupted turn and `offline`, then `initializing` and the turn at its next message. The Team stays live.
  - `RuntimeAccounts` (temp data folder, fake home), including inherited credential variables; each provider's identity fields; identity ids (none before a reading, first reading, after a sign-in, same, other email, other organization or workspace, no email with and without a sign-in before, malformed, a late reading); `isOutdated` after a Switch, a sign-in on the line in use and on another one, every row of the table under "Which run is outdated", with a reading by the availability service too, and a listener that is told once; an identity that can't be saved after a sign-in, then can; the mode in each row of its table; an unreadable `accounts.json` with and without an added account's folder, malformed reported fields; the same account; leftovers, a listed account with a `.pending` file included.
  - AR-014 with stand-in programs: a sign-in on the line in use while a Codex conversation is open: as another account → stopped, Continue hands over in a new app-server; as the same account → the same thread is resumed in a new app-server; a new agent and the reading after it use the new one; the same for Claude, Grok and Antigravity.
  - `conversation-account`: every row of its table; a failed write; a relay run writes nothing; no vendor program is started for a "no", for each of the four runtimes; a reopen inside a live run after his sign-in changed outside; Codex's new id at a reopen without a conversation.
  - AC-014 for all four, with disposable homes and stand-in programs, with and without a Default store: AutoByteus writes nothing into the user's own vendor folder, and only Grok's program, which has one home for all accounts, writes its conversations there.
  - Antigravity on an added account: an image, a long tool result and a background task's exit are read from the account's folder.
  - Each folder strategy against the real installed program, signed out, as in E-20.
  - The stopper: idle, working and background-task runs of the runtime are stopped, runs of other runtimes and relay runs are not; one stop fails, the others go on; the counts, also when a replacement is live before the stopper counts.
  - A start during Switch (`evidence/start-during-switch/`, S1 to S5): the message that started the agent arrives exactly once and on the account in use, for a single agent (new and restored), a Team member, a Task's first packet and an application; two Switches during one start; a run Switch could not stop is not ended by its next message.
  - A message during the stop itself (S6), single agent and Team member.
  - A sign-in with a message before its reading (S7): somebody else, the same person, `notConfirmed` and then Check again.
  - A program that doesn't answer the interrupt (S8, S9): Switch answers in bounded time. For Codex the run is counted; Remove then refuses; a message to it is refused with a reason; once the program answers, Stop ends the run and the next message hands over.
  - `processAccount` is known before the program is started, for each of the four runtimes.
  - Each run kind at Switch and at its next message: single agent, Team member, Org member, delegated agent, Application agent and notice, Model Router's agent. Two inputs at once to a stopped member arrive once each, with one hand-over.
  - Remove when a run could not be stopped: refused, nothing signed out or deleted; after its Stop it works.
  - An application at Switch (`evidence/start-during-switch/handover-app.case.ts`, 11 cases): the binding's status and every event it received. An interrupted turn may be reported twice for a Codex Team member (FU-008).
  - `followRun`: the live run first, a later one before its first input, no call after the unfollow, one failing listener does not stop the others. The lifecycle report: one `ATTACHED`; no `TERMINATED` while the lane is taken.
  - The hand-over text (SR-018): the sentence once, in every hand-over; nothing in the text names an account.
  - A conversation lost on its own account still renews with today's marker; one of another account with the new words. No email in either.
  - `account_identity_id` from a backend to the card: live, replayed and as a member.
  - Sign-in with stand-in vendor programs that print, wait for input and end each way: every row of "How a sign-in ends", for his own account and for Add; attach, detach and second window; the 10-minute limit with a short one; no process left after each end, for a program that ignores hang-up and one with a child that ignores hang-up and terminate; a process it started on its own stays; the last line kept when it prints and exits at once, on macOS and, in a container of the server image, on Linux (each platform's session class); long output complete there; the folder is deleted only after the program is gone; a busy runtime.
  - Leak check (AC-011): stand-in programs print a marked address, code and email; the marks are then searched in logs, data folder, raw traces, tool answers and every API reply but the two that carry emails.
  - Grok's identity on both release lines: with a 1.x stand-in that records its arguments, `whoami` is never run and no prompt is sent; the email comes from `_x.ai/auth/info`; an unknown method gives no email. With the real 1.x program and the local login server of `evidence/grok-identity/`: two accounts, each with its own email, and signing out the added one leaves the other.
  - The row's four modes: relayed node, Antigravity on an unsupported platform, a damaged file with and without an added folder of that runtime; Add refused before the program starts.
  - The new route logs nothing of a malformed message.
  - The workspace terminal and the agents' terminal tools: their existing suites, unchanged.
  - The Applications setup page: Sign in for Codex and Grok signs in the account in use.
  - The card's reset (IMP-03 extended): the scenarios in the walk row for UC-006's reset, each showing the failed account's reset or none, never another's. One extra read per screen at most.
  - The late check (CR-003): each walk case above, with a stand-in limits reading per account; Codex untouched.
  - The switch note (CR-004): working agents stopped, only idle ones, some not stopped (one, several); en and zh-CN joining.
  - A leftover `AUTOBYTEUS_<runtime>_AUTH=api-key` setting (888's AC-016): the added account in use is still the one the run starts on.
  - The page against the approved references.
- Never run a sign-in, sign-out or identity read on the user's real accounts in tests. The one exception is the check the user does together with the API/E2E engineer (DEC-009; steps in the requirements doc). Commit no real email in a test, log or evidence file.
- Live provider tests, if any, go through the test vault per `TESTING.md`.
- Residual checks from the review:
  - Remove leaves no folder or keychain entry (MP-001).
  - Codex release unsubscribes on a client that stays open.
