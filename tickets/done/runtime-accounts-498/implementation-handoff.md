# Implementation handoff — runtime-accounts-498

## Current implementation and upstream basis

**IR-012 · A stopped Claude call reads "interrupted", and every hand-over says that nobody refused it · ready for source review.** It fixes CR-018 and adds SR-018. SR-017 was built in between and is taken back. All else is IR-011, which passed review (CRR-010).

- Worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/runtime-accounts-498`, branch `codex/runtime-accounts-498`. **Delta to review: `7520383ca2..8ea9e3270e`**, best read as two commits: `36049fb2f2` (CR-018) and `8ea9e3270e` (SR-018). `ef1ae92db1` (SR-017) and its revert `4500ca4def` cancel each other exactly. Evidence `365421ca7b` (IMP-32 to IMP-34). No rebase, push, merge into `personal` or release.
- Basis: `code-review-report.md` CRR-013 (CR-018, from API-REV-004, API-13k); `design-spec.md` DS-004 and `solution-revision-record.md` SR-018. DR-001 is held.
- UI authority: the approved redesign at `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/runtime-accounts-redesign-498/`, with the changed note texts from the design spec.
- **Confirmed task_size=Large, architectural_risk=High**: four runtimes, process lifetime, concurrency, protected folders, typed contracts and UI. Independent source review applies.
- The sections of IR-010 and earlier describe those rounds. Where they speak of quiet ends, a move at the next message or shared conversations, IR-011 replaces them.

## IR-012 — CR-018 and SR-018: a stopped step is not a refused one

### What changed, and where

Paths are relative to `autobyteus-server-ts/src`.

| Outcome asked for | What happens now | Where |
| --- | --- | --- |
| 1. A Claude call that a Switch, Stop or restart ended reads as interrupted, for every tool | The one rule all Claude lines use reads three things as `interrupted`: Claude's own text for a stopped call, an approval that a stop ended, and the recorder's own "Tool execution interrupted." (before, that one read `failed: …`) | `agent-work-journal/rendering/runtimes/claude-translation.ts`; `agent-execution/domain/tool-approval-stop-reason.ts` |
| 2. Also for calls recorded before | The rule reads the stored call, and the revision is 7, so existing journal files are made again. Raw files stay | `agent-work-journal/domain/work-journal-models.ts` |
| 3. A real refusal never reads as interrupted | It is recorded with AutoByteus's reason and reads `failed: Tool execution denied by user.` or the person's own words. Claude's later answer is not recorded. **Your reading was right; a test now proves it** | no change; test |
| 4. No order to stop reaches the next conversation | Both of Claude's texts, and the first one with its "Correction", are replaced by `interrupted` | the same rule |
| 5. Wrong assertions and the document | Changed; the outcome kind `rejected` is gone, because nothing else used it | tests, `docs/modules/agent_work_journal.md` |
| SR-018 | The hand-over text ends with "An interrupted step in the journal was cut off before it finished; the user did not refuse it." It is the same after every kind of hand-over | `runtime-handover-notices/services/runtime-handover-notice-builder.ts` |

**Stored data:** Directly Usable, no migration; the journal is derived. After the update every run's journal is made again once.

### For the reviewer to look at

1. **The rule matches only an answer that starts with Claude's text and holds its order to stop.** Command output that quotes the text keeps its own reading. So does Claude's refusal "the user said: …", which AutoByteus never triggers.
2. **The three reasons for an approval that a stop ended** were loose strings in four Claude files. They are now one small list, so the journal can recognize them. "Tool approval timed out." is not among them. `claude-session.ts` went from 500 to 499 lines.
3. **A refusal still reads `failed: <reason>`, not "rejected"**, as before this ticket for Claude's own approvals. SR-018 says "reads as rejected"; I took that as the meaning, not as the word.
4. **A server that is killed records nothing for the open call.** Its line then says `no result in this file`, as on every runtime. An ordered shutdown records the interruption.
5. Codex and Grok say `failed: Tool execution interrupted.`. I left that; FU-012 covers it.

### IR-012 test impact plan

CRR-013, SR-018; UC-004, UC-005; REQ-006; AC-005, AC-006.

| Group | Why |
| --- | --- |
| `work-journal` | The rule, the outcome kinds and the revision |
| `claude-runtime`, `agent-memory` | The approval reasons, and what is recorded for a stop and a refusal |
| `runtime-switch`, `runtime-management` | The hand-over text, and a Switch end to end |

- **Needs Update:** `runtime-translations.test.ts`, `synthetic-run-traces.ts` (now with Claude's full text) and one line of `unchanged-groups-before.json`; all three asserted the wrong reading. `runtime-account-switch-agents.e2e.test.ts` also asks for SR-018's sentence.
- **Add:** `work-journal-claude-stopped-call.test.ts`, from Claude's frames through the real session, approvals, event converter and recorder to the journal's line. Cases for the hand-over text after a changed account, a lost session and a changed runtime.
- **Still Valid:** the other tests of these groups. **Stale / Remove:** none.

### IR-012 checks run

Only stand-in programs and synthetic accounts; no real sign-in, vendor call or real email. All on `8ea9e3270e` unless noted.

| Check | What it runs | Result |
| --- | --- | --- |
| [IMP-32](evidence/IMP-32-unit.txt) red | The new and changed tests on the source before each fix | CR-018: 10 failed. The two refusal cases passed already, which is your point about refusals. SR-018: 4 failed |
| IMP-32 green | All affected unit groups and `tests/architecture` | 4,550 passed, 13 skipped, 1 failed case and 1 failed suite. **Both are known and not from this ticket:** NAS-83 to 89 (red on `personal`) and `server-package-contents` (FU-006) |
| [IMP-33](evidence/IMP-33-e2e.txt) end to end | The whole `runtime-management` folder and the work-journal folders, on the built server. A Switch of a single agent, a Team member and Claude, and the hand-over text each program received | 91 passed, 36 skipped |
| [IMP-34](evidence/IMP-34-gates.txt) gates | Server types, catalog, licensing, hygiene, module cycles | All passed; production type errors 0, test baseline 773 unchanged; **0 new reciprocal pairs** |

The skipped cases are live suites, the container suite, and suites that need a scripted Antigravity program; among them are the lost-session and runtime-switch suites on the built server. So the hand-over text after those two causes is covered by unit tests only.

**Not run:** the real Claude (API-13k is API/E2E's), and the stand-in Claude still answers a stopped tool in its own words, which you left to API/E2E. The new unit test uses the real texts of 2.1.354. Linux; web tests, since no web file changed. The test app `iso-55051-a1ae` was not touched, and neither `electron-dist` nor `resources/server` was rebuilt.

**Frontend feedback loop:** Not Applicable; no rendered surface changed.

## IR-011 — SR-015 and SR-016: stop at Switch, hand over, repeat an overtaken start

### What it does, and where

Server paths are relative to `autobyteus-server-ts/src`.

| Use case | What happens now | Where |
| --- | --- | --- |
| UC-003 Switch | The selection is saved, then every live run of the runtime that is on an outdated account is stopped, in parallel, each by its owner. Switch answers `workingAgentsStopped` and `agentsNotStopped`; the page shows the stopped or the not-stopped sentence | `runtime-accounts.ts` `isOutdated`; `runtime-account-run-stopper.ts`; `agent-runtime-status-service.ts`; `AgentRuntimeAccounts.vue` |
| UC-003 a silent program | The interrupt waits at most 10 s, then the runtime is released. A run that still can't be ended counts as not stopped: it refuses messages with the reason until its program answers | `AgentRunManager.stopForAccountChange` |
| UC-004, 006 the next message | A saved conversation of another account is refused before any program starts. The existing renewal then starts a fresh one, whose first input carries the hand-over text. A run nobody spoke with starts plainly | `backends/shared/conversation-account.ts` (`conversation_account.json` in the run's folder); the four launch owners; `standalone-agent-run-lifecycle-service.ts`; `configured-agent-session-renewal.ts` |
| UC-004, 011 a start that is overtaken | The start's owner asks once the start is finished. An outdated run is ended and started again before the waiting message is posted, so the message arrives once | `resolveInsideTransition`; `ConfiguredAgentExecutionHandle.initializeReady` |
| UC-005 sign-in | The runs from before it are outdated when it ends. The first reading that finds another person also makes the runs started since then outdated | `RuntimeAccounts.signInEnded`, `recordIdentity`, `onOutdated` |
| UC-007 Remove | Stops what is left on the account; refuses with `ACCOUNT_AGENTS_NOT_STOPPED` when one can't be stopped | `runtime-account-actions.ts` |
| Applications | A bound run is stopped and started again at once on the account in use, after the stop is answered. SR-014's binding and stream are kept | lifecycle service `stopForAccountChange` |

**Removed:** the quiet end and the move at a message, the shared history links and their checks (`ACCOUNT_HISTORY_NOT_SHARED`), `ACCOUNT_HAS_WORKING_AGENTS`, `workingOnPreviousAccount`, `backgroundWorkOf`, `finishQuietEnd`, and the mover argument in every root, host and delivery constructor.

**Stored data:** Directly Usable, no migration. One small file per run, written when its conversation is known; it holds ids only. A run without it counts as begun on the user's own sign-in, which is true for every run from before accounts.

### For the reviewer to look at

1. **A bug of my first version, found by the end-to-end test.** A Team member's message during the interrupt of the stop met the still-live run and was refused. `AgentActivationFence.runHoldingInputs` now makes such an input wait; `startForInput` asks for it first. Red and green are in IMP-27. The trial change passes this case too, in another way; please check this fence change closely.
2. **A repeated start that can't release its first run** refuses the message with the reason, and the member shows its own status again, not "initializing".
3. **Small differences from the design's wording.** Antigravity's account is asked before `agy models`, so before any program (the design names `launch`). `configured-agent-execution-support.ts` and `root-team-run.ts` are not back to `personal`'s text, because the 500-line limit moved code there.
4. **An Org container refuses the stop command** (`MEMBER_STOP_UNSUPPORTED`): its units' own roots do the stop.
5. **Known and accepted:** a second Switch while an overtaken start releases its first run can wait for that repeated start (ARCH-REV-013, residual risk).
6. **Texts.** The refusal in AR-026 still reads "AGENT_RUN_RELEASED: exact runtime release has fenced input." (the reviewer's suggestion, not a finding). The approved Chinese note uses 它们 ("them") also for one agent. I changed neither.
7. **The stand-in program was corrected** (`agent-runtimes-fake-cli.mjs`): Claude's interrupted turn now names the messages it answered, and Codex answers every held interrupt, not only the first.

### IR-011 test impact plan (before edits)

SR-015/016, ARCH-REV-013 Pass, AR-026/027 (Low), E-43 to E-45. UC-002 to 007, UC-011; REQ-005/006; AC-005/006/014. Large / High. Base source `15e135ac89`.

**Groups picked (TESTING.md, TEST-CATALOG.md):**

| Group | Why |
| --- | --- |
| `runtime-management` | Account rules, sign-in end, Switch and Remove results, GraphQL, the page |
| `agent-runs` | Stop, repeated start, renewal, transition lane, stopper |
| `runtime-switch` | The renewal and its marker words; `switchAgentRuntime` back to `personal` |
| `claude-runtime`, `codex-runtime`, `grok-runtime`, `acp-runtime`, `antigravity-runtime` | The four launch owners, `processAccount`, Antigravity's folder |
| `teams`, `orgs`, `collaboration` | Member handle, member command, Org members, stand-ins that name the mover |
| `app-runtime`, `streaming` | An application's binding and stream across a stop and restore |
| `run-history`, `work-journal`, `remote-collaboration` | Callers that build a lifecycle service or a root; the hand-over text |
| `others` | Cycles, boundaries, generated client, catalog |

Not picked: the phone, desktop shell, projects, provider keys and extensions. They read none of the changed fields, and the search below finds nothing there.

**Search:** every name that goes or is renamed (`accountMover`, `endIfNotCurrent`, `endIdleRunsOn`, `countWorkingRunsOn`, `endAgentIfQuiet`, `endIfQuiet`, `isCurrent`, `workingOnPreviousAccount`, `ACCOUNT_HAS_WORKING_AGENTS`, `ACCOUNT_HISTORY_NOT_SHARED`, `backgroundWorkOf`, `historyEntry`), in unit, integration, e2e and gated files, server and web; and every construction of a changed owner.

| Tests | Decision |
| --- | --- |
| `runtime-accounts.test.ts` | **Update.** `isCurrent` → every row of "Which run is outdated", with the listener. The sharing refusals go; Switch and Remove results change |
| `runtime-account-run-mover.test.ts` | **Replace** by `runtime-account-run-stopper.test.ts`: the background and quiet rules are withdrawn |
| `standalone-agent-run-lifecycle-service.test.ts` | **Update.** The move at a message goes. Add the stop, the repeated start, the plain start of a run nobody spoke with, the Application restore after the answer |
| `configured-agent-execution-handle.test.ts` | **Update.** The same for a member |
| `team-member-runtime-switch.test.ts`, `standalone-root-runtime-switch.test.ts`, `live-agent-root-of.test.ts` | **Update.** `stopAgent`, no quiet end |
| `standalone-application-host-lifecycle.test.ts`, `required-host-owners.test.ts`, and the 20 files that pass `keepAccount` | **Update.** The mover is no input any more |
| Backend stand-ins without `processAccount()` | **Update** (six, named by the trial) |
| `claude-provider-turn-race.test.ts`, `agy-turn-lifecycle.test.ts`, `codex-agent-run-backend.test.ts` | **Update** where they state the old process account or the image reader's arguments |
| `conversation-account.test.ts`, `outdated-account` cases | **Add** (`backends/shared`, `agent-runs`) |
| Launch owners: no program starts for a "no"; the account is known before the program starts; a reopen stays on the run's account | **Add**, for each of the four |
| `agent-run-manager` stop: time limit, unanswered interrupt | **Add** |
| `application-account-moves.e2e.test.ts` | **Replaced** by `application-account-switch.e2e.test.ts`: the evidence's 11 cases as 10, its two launch cases are one |
| `runtime-accounts-graphql.e2e.test.ts` | **Update** result fields and codes |
| `runtime-account-switch-agents.e2e.test.ts` (new) | **Added**, 15 cases, from `handover-agent.case.ts` and `handover-start.case.ts`, plus AR-026's steps |
| `AgentRuntimesManager.spec.ts` | **Update** texts and fields |
| The page probe's `account-failure-cases.mjs` | **Update** (found while checking): Continue goes on in a new conversation |
| `agentRuntimesSettingsCatalog.spec.ts` | **Still valid**: it names none of the changed texts |
| `followRun`, `whenSettled`, lifecycle observer, application stream | **Keep** |

**Gap check:** Grok and Antigravity were not run on this path by anyone, nor an Org's units end to end. They get unit coverage here with stand-ins. Linux and real accounts stay open (ASM-001, ASM-003, DEC-009).

### IR-011 checks run

Commands, environment and output are in the evidence files. Only stand-in programs and synthetic accounts; no real sign-in, vendor call or real email.

| Check | Commit | What it runs | Result |
| --- | --- | --- | --- |
| [IMP-27](evidence/IMP-27-server-suites.txt) server suites | `e3f06aca87`¹ | All affected unit groups, the edited integration files, `tests/architecture` | 4,639 passed, 4 failed cases and 1 failed suite. After the fix of one stand-in and the commit, 3 of the cases pass. **2 remain, both not from this ticket:** NAS-83 to 89 (red on `personal`) and `server-package-contents` (FU-006) |
| IMP-27 red, then green | before and after the fix | A member's message during the stop | 1 failed, then 320 passed |
| [IMP-28](evidence/IMP-28-e2e.txt) end to end | `e3f06aca87` | The whole `runtime-management` e2e folder over HTTP and WebSocket, with the 15 agent cases, 10 application cases and 8 account cases | 66 passed, 18 skipped (live suites) |
| IMP-28, neighbours | `e3f06aca87`¹ | Run history, project delegation and update notifications on the same stand-in | included in 70 passed, 20 skipped |
| [IMP-29](evidence/IMP-29-conversation-order.txt) conversation order | `e3f06aca87` | After rebuilding the server | 85 passed |
| [IMP-30](evidence/IMP-30-gates.txt) gates | `35d8507f31`¹ | Types server and web, catalog, licensing, hygiene, generated client, demo operations, web guards, 327 web tests | All passed; production type errors 0, test baselines 773 and 85 unchanged |
| IMP-30 module cycles | `35d8507f31` | Integrated, against `origin/personal` | **0 new reciprocal pairs.** The 5 findings are the ones IR-010 recorded and are accepted for the same reasons (one-way calls to an owner; the observer's type-only import) |
| [IMP-31](evidence/IMP-31-page.txt) page | `35d8507f31` | The page probe on a real node; the notes and the refusal in English and Chinese, 1280 and 390 px | 14 passed, 1 not applicable on macOS; no browser errors, no overflow |

¹ The server suites, the neighbours and the type checks ran on the working tree that became this commit. Afterwards only one blank line, one line of a test stand-in and the `.mjs` probe changed.

Largest changed source files: 500 non-empty lines (three, all at the limit, none above).

**Frontend feedback loop:** done (IMP-31). I looked at the notes after Switch (stopped, one not stopped, three not stopped, Claude's extra line), and at a refused Remove by keyboard: focus stays on Remove, the question stays open, and nothing overflows at 390 px. The pictures use set answers of Switch and Remove; the probe uses a real node.

**Not run:** Grok and Antigravity agents through a Switch end to end (their account actions are, and their launch owners have unit tests); an Org's units end to end; Linux; Windows; real accounts (ASM-001, ASM-003, DEC-009).

## IR-010 — SR-014: the application keeps the same run across a move

API-05a (API-REV-001) → CR-016 High, CRR-007/008 → E-42, SR-014 → ARCH-REV-011 Pass. REQ-006, UC-004/006/007 and AC-005 are unchanged. DS-005 and DS-007 define the fix. AR-023 is documentation only; Remove restores an application's run **immediately**, not at its next message.

- `AgentRunManager.followRun` delivers the current live object and each replacement synchronously at publication, before the profile observer and first input. Unfollow removes only that registration. A failing listener cannot break delivery to others, including on initial attachment. Its warning contains the run id, not the exception.
- `agent-run-lifecycle-observer.ts` extracts the report from `AgentRunService`. It attaches once, drops the old event listener at a replacement, emits working changes and stops after canonical FAILED. On inactivity it waits for the transition lane and checks the same instance is still inactive before TERMINATED. No timer or registration survives a terminal report or unsubscribe.
- `ApplicationAgentStreamRuntimeSource` follows the same id through the application scope. This changes the event source, not the consumer: sequence, FIFO, turn-end filter and lease stay with the open subscription. A new subscription waits for the run's lane and rechecks cancellation before synchronous attach. No wait on an agent lane for Teams; Team source and filtering stay as before.
- `StandaloneAgentRunLifecycleService.endIfQuiet` restores the idle application run on the account in use inside the same transition as the quiet stop. A refused stop does not restore. If restore fails, the warning names the run only, Remove succeeds and the inactive run can be reopened. Non-application helpers stay stopped. The non-root owner's Stop queues the entire stop and catalog write in the lane, as suggested in ARCH-REV-011; it cannot race the replacement after waiting. Idle shutdown waits before preparing. Root Stop still goes through its owner. No change to account data, SDK, public transport, vendor or Team protocol. Updated `docs/modules/agent_runtimes.md`.

### IR-010 test impact plan (before edits)

SR-014 / ARCH-REV-011 / AR-023 text clarified after CR-016 (CRR-007/008, API-REV-001 API-05a); E-42. UC-004, 006, 007 and AC-005. TESTING.md / TEST-CATALOG.md: agent-runs (publication, same-id replacement, activation lane, owner Stop and idle shutdown), app-runtime and streaming (binding, lease, wait and event source), runtime-management (quiet Remove), others (manager/scope boundaries and cycles). Also checked catalog cross-cutting groups for run lifecycle: run-history, teams, orgs, collaboration, phone, conversation-view and stream-contracts keep their existing status/turn contracts. Searched unit/integration/gated tests for observeAgentRunLifecycle, terminateAgentRunAsOwner, prepareIdleShutdownAsOwner, endIfQuiet, followRun, whenSettled, ApplicationExecutionStreaming, ApplicationRunAccess, agentRunReads, runtimeSource and stream constructors. Needs Update: stand-ins at the new ports and lane. Add: regression for an already open stream and binding through publication, quiet removal and failed restore, listener isolation/cleanup, concurrent Stop and inputs, delayed subscription and real termination. Keep existing failure/working, turn-filter, Team and boundary checks strict. Other groups Still Valid; no contract or release change. No Replace or Stale / Remove. Reproduce before fix, then rerun the affected unit, integration and gate checks; API/E2E owns replay of the HTTP cases, including API-05b. No vendor calls or real accounts.

### IR-010 checks run

Commands, environment, output excerpts and local full-log references: `evidence/IMP-26-application-move.txt` at 9420e80834. Counts overlap; the wider initial run located missing stand-ins. Rechecked the affected files, not unrelated passing groups.

| Check | Source | Evidence and result |
| --- | --- | --- |
| IMP-26 red | f762d9aa61 production + new test | 2/2 selected cases failed: two listeners retained on the old instance, and ATTACHED → TERMINATED during slow replacement. |
| IMP-26 initial → scoped | IR-010 intermediate | 816 passed, 23 failed in 5 files; 4 unhandled errors from the same missing follow port. Updated stand-ins for the manager, lane and stream without removing checks. Scoped 187/187 passed, then all affected files checked again below. |
| IMP-26 prep and final | 08b4565549 | Integration prerequisites, shared build and bootstrap smoke passed. 377/377 in 21 files, including all 23, publication before input, Switch/back/sign-in, Continue after FAILED, slow or failed restore, cancellation, real end, Remove against Stop, input or idle shutdown, helpers, application WebSocket integration, Team and architecture boundaries. |
| IMP-26 conversation order | 08b4565549 | Rebuilt server; web boundary passed, 85/85 in 3 files under clean environment. Transitive server imports include the changed manager and service. |
| IMP-26 cheap gates | 08b4565549 | Server/web type gates with prepared dependencies passed (production 0, prior test baselines 773/85), catalog 3,679 files OK, diff, licensing and hygiene passed. Largest changed production file 499 nonempty lines. |
| IMP-26 module cycles | 08b4565549 | Integrated strict, target/base origin/personal 4f85e08da4. No new reciprocal pair. Four folder findings unchanged from IMP-19. Fifth accepted per SR-014 dependency rule: the extracted observer joins the service's existing group via a type-only AgentRun import. |

Server-only correction; frontend render loop N/A, no changed view, generated operations or persisted-data shape. No independent application HTTP, vendor or live-account run. Large / High confirmed for the cumulative package including lifecycle concurrency. No base refresh this round; on a future merge, recheck changed intersections and integrated cycles.

## IR-009 — SR-013 Grok identity without a prompt

Architecture Reviewer `design-review-report.md` / `architecture-review-revision-record.md` ARCH-REV-010 Pass, AR-022 Low, after API-10g's evidence question. No change to approved REQ-002: readings must not spend the plan. DS-001 on a signed-in 1.x Grok incorrectly sent `whoami` as a prompt (E-41). The prior code review pass CRR-006 covered IR-008, not this correction.

- `agent-runtimes/strategies/grok-agent-runtime-strategy.ts`: the status command `models` starts alongside the identity read and alone decides signed in, signed out or unknown. The strategy reads raw `--version` output in the account environment. Only successful, parseable version text ending in `[unified]` per `grokChannelOf` permits `whoami`. Otherwise it asks `_x.ai/auth/info` using the existing short ACP process with that account. The only methods sent are `initialize` and the identity request. Missing or unsupported identity yields no email; the status is retained.
- AR-022: one absolute end time, the earlier of the caller's deadline and 15 s, applies to the whole read. Version detection consumes part of that budget. No new ACP timeout or protocol, provider credential read, session, API field, data transition, web change or migration. The existing `identityOf` validation handles both sources. Updated the runtime module documentation.
- `agent-runtime-strategies.test.ts` now uses the shared executable stand-in for Grok sign-in, not its own unconditional reply. `tests/fixtures/agent-runtimes-fake-cli.mjs` refuses `whoami` on 1.x after recording the command, and models the release marker and identity method. Argument and method allowlists also exclude authentication, new sessions and prompts. Only Grok hunks in the shared fixture belong to this round.

### IR-009 test impact plan (before edits)

SR-013, ARCH-REV-010 / AR-022 Low, E-41; UC-001 / REQ-002 / AC-001. TESTING.md / TEST-CATALOG.md: runtime-management (sign-in strategy, account, deadline, discovery, status and availability), grok-runtime (release lines and process launch), acp-runtime (extension request and no session), updates and app-config (current reporting and launch-readiness consumers), others (shared fake disposal, type and boundary gates). Looked across tests, including gated probes, for createGrokAgentRuntimeStrategy, grokChannelOf, agent-runtimes-fake-cli, whoami, GROK_BUILD_COMMAND, runAcpExtensionRequest, cli-calls.log, grok-acp-requests.log, version and account fixtures. Needs Update: strategy tests and the Grok parts of the shared stand-in. Add: 1.x argument and ACP allowlist, unified marker, unreadable version, unknown method, bounded identity failure and account-specific state. Still Valid: models-based status, usage, update and launch tests including existing ACP and caller deadline checks; production contracts unchanged. No Replace or Stale / Remove for product tests. Other runtime, UI and persistence paths unchanged. Reproduce before fix, then run isolated server tests and relevant gates. No live vendor calls; real CLI checks including API-10g under DEC-010 belong to API/E2E.

### IR-009 checks run

See `evidence/IMP-25-grok.txt` at 59c49af2fc for commands, environment and excerpts. macOS arm64, Node 22.23.1 / pnpm 10.28.2, 2026-12-21. Server tests used an isolated HOME, synthetic data and fake programs. Counts overlap.

| Check | Revision | Observed result |
| --- | --- | --- |
| IMP-25 red | IR-008 production + revised stand-in | All nine initial regression cases failed: arguments included `whoami` on 1.x; no version check and no bounded ACP call. |
| IMP-25 scoped units | 2dce1180f8 production and fixture, before strengthening only the expired-budget test | 244/244 in 21 files, including all 46 strategy cases, account and status services, availability, launch and credential readiness, ACP, usage, install channels and fake disposal. |
| IMP-25 focused recheck | 2dce1180f8 final tests | All 11 selected cases passed. 1.0.116, older unsupported method, unmarked 2.x and failed version used no positional prompt or prompt method. Unified status cases, no/short/long deadlines and no launch at expiry passed. |
| IMP-25 gates | 2dce1180f8 | Server and web type gates passed (0 production errors; prior 773/85 test baselines), as did fixture syntax, diff check, catalog, licensing, artifact hygiene and integrated module cycles. No new reciprocal pairs, same four advisory dispositions as IMP-19. First server type and catalog runs saw temporary API/E2E diagnostics. Both passed after their owner removed the probes; no exclusions or baseline changes. |

No frontend feedback loop applicable: server identity source only, same row contract and appearance. No codegen, shared contract rebuild, UI or unrelated suites repeated. DEC-010 real CLI evidence belongs to API/E2E, not this check. Earlier Grok without the extension can be signed in but show no email. Reconfirmed task_size=Large, architectural_risk=High for the cumulative package, including account isolation and process lifecycle. No push, merge or release.

## IR-008 — CRR-005 local fix

Trigger: Code Reviewer `code-review-report.md` / `code-review-revision-record.md`, round 5 targeted delta, Fail / Local Fix. CR-010–014 verified; CR-015 High, UC-001 / L-7 / TR-013, is the side effect of CR-011 addressed here. Same SR-009–012, ARCH-REV-007–009, API-REV and DR N/A. No change to intended behavior, persisted data, permissions, or classification (Large / High).

`AgentRuntimeStatusService.list` projects the existing row check scope as **`AgentRuntime.checkInProgress: Boolean!`**. `agent-runtimes.ts` exposes it; the web `AgentRuntimes` query, regenerated client and local type carry it to `isRowChecking` in `useAgentRuntimes.ts`. No second flag is stored. The button, fast polling and completion announcement no longer treat a visible account placeholder as evidence of work. The initial mutation and running operations retain their existing handling. The page can therefore start a check even if a sign-in was skipped or the server restarted. The status cell keeps known lines, otherwise “Checking…”. Notification Center reads only. A version-only pass does not read accounts. See `autobyteus-server-ts/docs/modules/agent_runtimes.md`, GraphQL API.

### IR-008 test impact plan (before edits)

CRR-005 Local Fix, CR-015 High, UC-001, L-7 / TR-013, Large/High unchanged. TESTING.md / TEST-CATALOG.md (including shared GraphQL readers): runtime-management (row check lifecycle, resolver, Settings page and shared poller), web-shell (mounted Notification Center), updates (read-only checks), app-pages (application sign-in reuse), settings (page), others (codegen, catalog, cycles). Searched tests and callers for AgentRuntimeStatus[Service], agentRuntimes, accountsMode, useAgentRuntimes, isRowChecking, CHECKING, checkInBackground. No removals or renames; add a row projection of the existing in-flight check independent of account display. Add mounted regressions for a page left open over restart and idle notification reads. Needs Update: status lifecycle and resolver projections, page and notification runtime fixtures, active-check expectations. Still Valid: read-only rebind, user operations, application sign-in, version-only background checks, prior L-7 and other tests. Availability reports, routing and the demo's AvailableAgentRuntimes query are a different type, not affected. No Replace or Stale / Remove. Reproduce before fix, then rerun scoped tests, regenerate and check GraphQL, types and boundaries, and inspect the rendered page with simulated node data. No live accounts, E2E or base changes.

### IR-008 checks run and frontend feedback

Evidence commit 04a2dfdc40; commands and original log locations in `evidence/IMP-23-checks.txt` and `evidence/IMP-24-render.txt`. Local macOS arm64, Node 22.23.1 / pnpm 10.28.2, 2026-12-21. Synthetic data only.

| Check | Revision | Observed result |
| --- | --- | --- |
| IMP-23 regression | 97edd76ac2 + new assertions | Open page showed Checking instead of Check again. Panel read 31 times including the first query, not 7. Four server assertions saw no check flag. |
| IMP-23 server | 4b11218ef1 | 507/507 in 51 files: tests/unit/runtime-management, resolver, update-notification schema, composition and rollback. Includes a pending account read after a version result, with or without a known prior identity. |
| IMP-23 web | 4b11218ef1 | 105/105 in 9 specs: manager, shared read-only mode, all three notification suites, application sign-in fix, update checks, locale catalog and mobile operation checks (build-release). Check again sends the check mutation; the panel makes six idle polls per minute, no check mutation, no reads after closing. |
| IMP-23 build and gates | 4b11218ef1 | codegen:local + codegen:check passed. Both type gates passed (0 production errors; prior 773/85 test baselines), as did guards, localization audit, licensing, artifact hygiene, catalog and integrated cycles. No new reciprocal pairs, same four advisories and dispositions as IMP-19. No authored file exceeds the size limit in this delta. |
| IMP-24 Nuxt preview | 4b11218ef1 | `IMP-24-{idle,narrow,running,ready}.png`. Mounted the production manager in a temporary loopback page against simulated node replies. Kept it open for the 10 s poll across a simulated restart. The cell spinner and enabled Check again appeared together. Enter started the check; the button disabled, known lines and Switch remained, and the next poll at 2 s restored the email, button and checked announcement. Inspected at 1280 × 960 and 390 × 844: aligned rows, readable stacked state, no overflow or browser errors. Temporary page and process removed. |

No new operation, contract package, schema migration or base merge. The demo still excludes this desktop operation; reused IMP-18 for its build and the unchanged shared packages. No rerun of unrelated platform/architecture checks (the known NAS gap remains), broader API/E2E, actual server restart, vendor or real account checks. No push or release.

## IR-007 — CRR-004 local fix

Trigger: Code Reviewer `code-review-report.md` and `code-review-revision-record.md`, round 4 full re-audit of IR-006, Fail / Local Fix. Basis SR-009–012, ARCH-REV-007–009, API-REV and DR N/A. No data transition, auth, terminal-session or new diagram/API changes. No base merge this round. Classification rechecked and unchanged.

| Finding / scope | Correction in f4c69cec85 | Recheck |
| --- | --- | --- |
| CR-010 High / UC-006, 008, L-17 | `nameOfIdentity` formats both the failed and active name as email · organization when emails coincide. `TurnFailureSegment.vue` uses it in guidance as well as on the account line. Settings notes retain their separate approved parentheses. | Same-email North/South signed-out regression; IMP-22 |
| CR-011 High / UC-001, 009, L-7 | `RuntimeAccountReadings` uses the latest result when present, otherwise checking on installed runtimes. Only missing runtimes or an explicit not-required answer show the dash. `AgentRuntimeStatusService` promotes a version-only pass if a user opens the page during it; the same generation guard and one version read serve both. Background checks alone start no sign-in reads. | Background → list → pending page check; page crossing a pending background check; prior results retained; install and direct-start fixtures; IMP-22 |
| CR-012 Medium / AC-001–010 | Scope test and framework guard now name `resolveInputReadyAgentRun`. Readiness and platform lifecycle tests require runtime, default id, revision and builder. Host asserts `RuntimeAccountRunMover`. Default test environment is a typed identity transform, so imports after module reset do not require a singleton. The status fixture still resolves the real test instance at use. Restored the base peer report identity assertion. | All seven files in CRR-004 table included in IMP-21; no weakened match or test skip |
| CR-013 Medium / ACP ownership | `AcpSessionLauncher` asks the launch profile's relay for `hasOwnSignIn` and its runtime kind; a relayed launch still has no local process account. No vendor-specific name or exception to the guard. | Unchanged ACP neutrality guard, launch and relay checks |
| CR-014 Low / obsolete code | Restored `VaultName.vue` from 4f85e08da4; no runtime-rename reference or change of localization owner. | Zero base diff, KeyVault.spec.ts |

### IR-007 test impact plan (before edits)

CRR-004 Local Fix, CR-010–014, same Large/High. From TESTING.md and the catalog: conversation-view / settings / updates (same-email card and cold account checks), app-runtime / agent-runs / runtime-management / agent-tools / acp-runtime / others (scope, default environment, injection, launch ownership, guards, helpers). Search tests for nameOfIdentity, failure card, VaultName, checkInBackground, runtime-account-fixtures, beginAcquire, launcher and run resolution methods. Add card and pending-check regressions; update the seven changed-contract cases/files in the review, restore the base list assertion and retain the ACP neutrality check. Run the five named unit folders and architecture/others with isolated test data, plus affected web specs, type and structure checks and rendered controls. No base update. Earlier terminal, lifecycle, history and schema results remain applicable where not intersecting.

Disposition: regression coverage added for CR-010/011. Updated the two installed-but-unread expectations and CR-012 contracts; removed the obsolete private-id fixture from the list-tool assertion. Unchanged guards and other tests in the named groups are Still Valid. No change to prior E2E ownership or live gates. Reused unaffected checks in IMP-17–20 and the prior review; no broad release or real-account runs.

### IR-007 checks and frontend feedback

IMP-21-contracts.txt and IMP-22-render.txt at 61d8d05638 contain commands, counts and log locations. Local macOS arm64 on 2026-12-21; Node 22.23.1 / pnpm 10.28.2, synthetic stand-ins, isolated server-test HOME. Counts overlap.

| Check | Revision | Observed result |
| --- | --- | --- |
| IMP-21 red | cab3b68065; then new regression tests over unchanged source | Reproduced 12 stale cases and one ACP guard failure, wrong account separator, wrong uninitialized state and absent foreground reading when the background pass overlaps. |
| IMP-21 focus and web | f4c69cec85 (before final comment) | All 162 server and 132 web tests passed. Includes both new high-priority cases, all seven CR-012 files, unmodified ACP guard and Key Vault. |
| IMP-21 requested groups | f4c69cec85 | **1,236 passed; 1 failed** in `tests/unit/{application-platform,standalone-application-host,agent-tools,e2e-helpers,runtime-management}` and `tests/architecture/others`. The only failure is the existing `node-access-boundaries.test.ts:117` NAS-83–89 coverage gap identified on the base in CRR-004. No guard disabled or changed for this gap. FU-006 (build-release, unrelated) was outside these groups. |
| IMP-21 extra consumers, types, boundaries | f4c69cec85 | 157/157 shared ACP, relay, catalog, availability and resolver tests passed. Package typecheck scripts passed, zero production errors, same server/web test baselines 773/85. Web and localization guards, literal audit, catalog and integrated cycles passed. Zero new pairs and the same four dispositions as IMP-19. No production file crosses 500 nonempty lines. |

IMP-22-render.txt and four PNGs: Nuxt dev on loopback with real row, Accounts cell and card, manager column rules and synthetic actions and responses. Inspected English and Simplified Chinese at 1280 × 960 and 390 × 844. Confirmed North and South remain visually distinct on the signed-out card, the pending account shows Checking instead of a dash, and known lines retain Switch while updates are checked. Pressed Switch and saw the working note. No browser errors or horizontal overflow. This preview did not use a provider or a real node. The restored vault component is covered by the settings spec, not a separate live vault interaction.

## Base integration and ownership

Merged origin/personal at 4f85e08da4 into 7c0fa0c126, not the reverse. IMP-17 lists the 22 conflicts. Kept upstream version and with-account check scopes and generation guards, DeepSeek-only `key`/`readKey`, process-group termination and the Save transition lane. Preserved member termination announcements except when quietly moving before the next input. Kept the auth choice, auth setting, key-refusal hook, API-key notice, previous-version action and key-vault-runtime-tool probe **removed**. Reconciled harness conflicts against the new base, not as proof of the new scenarios. Regenerated the client. Merged-base reruns were limited to intersecting paths; unrelated prior lane evidence remains historical.

## Reviewed behavior implementation trace

Server paths are relative to `autobyteus-server-ts/src`; UI to `autobyteus-web`. Scope Guardrail and Change Scope respected.

| UC / acceptance | Outcome and owner | Implementation evidence |
| --- | --- | --- |
| 001, 009, 010 / AC-001, 002, 013 | `runtime-management/runtime-accounts`: RuntimeAccountsFile stores one atomic account list. Identity fields and equality have one owner. RuntimeAccountReadings and the GraphQL types return the four modes. Non-local reads bypass the file. The Settings row and its consumers tolerate no active line. Check activity is independent of the last sign-in readings (IR-008, IMP-23/24). Grok reads identity by release line without sending a prompt (IR-009, IMP-25). | 7f6c9511bf, caeab0c9c8, e1411a36ce; IMP-18 status, strategies, discovery and mounted page |
| 002, 011, 012 / AC-003, 015, 016 | RuntimeAccountActions and RuntimeSignInTerminal run login argv without a shell, retain bounded in-memory output and wait for group exit before reading, signing out or removing. Pending Add is not a selection. The node-gated WebSocket shares the terminal codec. AgentRuntimeSignIn uses xterm with shared appearance/transport; setup targets the current id. | baf9e418c7, caeab0c9c8, e1411a36ce, 4bd2b0db0b, 1eb9c3de02; IMP-18/20. End-to-end gate and vendor checks remain. |
| 003–005 / AC-004–006 | AgentRuntimeStatusService checks the target before selection. **Stopping and continuing: see IR-011.** IR-010 preserves application binding and stream across replacement (IMP-26). Codex shares by account, sign-in revision and canonical folder, including leases first created by a status read. | 5e886fbf00, 4bd2b0db0b, 181ceedbda, 4996fcd8b8; IMP-17/18 owner tests |
| 006, 008 / AC-007, 008, 010 | Each backend stamps the generating process at terminal ERROR for late classification. Only `account_identity_id` (optional) follows a failure into presentation, memory, history and replay. AvailableAgentRuntimesService isolates a targeted reading. TurnFailureSegment resolves the email after the reading, uses nodeRuntimeReading.resetOf and the shared nodeAccountIdentities lookup; signed-out guidance depends on the selected line. | 5e886fbf00, e1411a36ce; IMP-18 server failure/stream tests, contract build, web matching and cards; IMP-20 |
| 007 / AC-009; AC-012, 014 across 002–005 | Removal checks protected lines, stops the runs left on the account (IR-011), signs out and deletes. It cannot remove a signing-in line. The settings policy remains from SR-006; shared history links are gone. | 7f6c9511bf, caeab0c9c8, cad9c89b11; IMP-18 disposable homes. Real cross-account continuation is not established by these checks. |
| All / AC-011 | Account homes separate; credentials remain vendor-managed. No login transcript stored. Settings and card identity lookups, not trace fields, carry email. Agent-visible notices do not get account names or paths. | IMP-18; independent leak sweep and remote validation still required |

## Design health, compatibility and stored data

- Feature / No Design Issue Found / No Refactor Needed confirmed. No new design deviations or dead-code follow-ups. Credential variable lists remain single owners; the stopper replaced the mover (IR-011). The status service delegates the terminal, mutations and readings. GLOSSARY, server agent-runtime docs and web Settings updated at f5b10da7b1.
- AR-019: advance identity revision only after save; unreadable selection rejects the next input without ending the conversation. AR-020: used corrected process account, slot key, platform and cycle contract. AR-021: added `everyGroupMemberEnded` and tests in utils/process-tree; earlier table API unchanged. Linux command PTY holds the slave through exit and stops its child on hold-open failure. Windows server means WSL Linux, not a native Windows PTY.
- **Directly Usable — No Migration** (design Data Contract). No account file means the user's own sign-in. Existing traces without an id remain readable; a record without an identity cannot borrow a reset from a several-account reading. No migration for the unreleased shapes, no rename/label readers, per-account usage, copied command or compatibility shims. Dead superseded production paths removed; the old API/E2E fixtures are not a production compatibility path.
- Rechecked the project design and source limits. IMP-19: max 500 effective lines; split the member failure type without importing the live-run class into support. Three churn signals reviewed: RuntimeAccounts delegates persistence and strategies, the Accounts cell delegates terminal transport, and useTerminalSession shrank. At IR-006 no new reciprocal pairs, unchanged file groups; see IMP-26 for IR-010. Four existing folder-group advisories retained for one-way owner calls; see dispositions in IMP-19.

## IR-006 test impact plan

Resume under SR-009–011 / ARCH-REV-008, Large / High, with the Linux amendment subject to review. Integrate 4f85e08da4 by merge first. Recheck both sides at the runtime status/generation, launcher/relay, standalone transition, member quiet end/announcement, Settings/key, setup and GraphQL boundaries. Search direct and indirect users of the retired flags, labels, account IDs, sign-in lifecycle and terminal session APIs across packages. Cover storage safety, revision/identity, argv, terminal exit/drain, commands, close and expiry with synthetic identities, disposable directories and stand-ins only. Exercise failure contracts through memory, stream, replay and web presentation; check Settings renders, interaction, locale and widths against the approved redesign. Re-run generation, build/type checks, integrated module cycles and catalog. Reuse earlier non-intersecting evidence; API/E2E retains independent validation and live evidence.

SR-012 accepted (ARCH-REV-009). Added terminal, process-tree and Linux hold cases. Existing catalog groups and search decisions in the historical appendix apply except as superseded here. Rechecked affected tests with repository searches (`rg` over tests, __tests__, specs and probes) for retired names, strategies and all changed owners. Tests remain in their feature groups.

| Groups / affected names | Decision |
| --- | --- |
| runtime-management, agent-runs, codex-runtime, claude-runtime, grok-runtime, antigravity-runtime, acp-runtime, collaboration, teams, orgs, app-runtime / processAccount, beginAcquire, endIfNotCurrent, resolveInputReadyAgentRun, startForInput | Needs Update: explicit environments, new revisions, typed backends and lane fixtures. Add lifecycle, active/unknown, duplicate, save failure, interrupted Add, different-line removal and revision coverage. Keep nonintersecting control/turn scenarios. |
| terminal, server-lifecycle, node-access / PtySession, whenEnded, process-tree, terminal codec and transport | Still Valid: shell and workspace checks. Add group state, one-command end/drain, multi-window detach, timeout, cancellation and mocked Linux open failure. Independent WebSocket gate tests to API/E2E. |
| settings, updates, app-pages, web-shell, build-release, phone / account, supportsAccounts, rename, signInCommand, cancelAgentRuntimeSignIn, auth, key, readKey | Replace obsolete hint/label tests with account actions, modes, terminal and bilingual note cases. Update notification mocks, generated client, localization and demo inventory. No resurrected auth tests. |
| streaming, stream-contracts, memory, run-history, conversation-view / account_label, account_id, account_identity_id, resetOf | Replace label propagation checks with opaque identity checks. Update failure, parser, classification and card fixtures; retain no-id records. |
| others / catalog, cycles, shared dist | Still Valid; rerun against integrated HEAD. Earlier groups not touched by these changes retain their original decisions. |

## Checks run and limitations

Local macOS arm64, Node 22.23.1 / pnpm 10.28.2; temporary homes and stand-ins. No installed real vendor sign-ins, sign-outs or identity reads. No new dependency. Build-created untracked SDK output and the other owners' ticket artifacts were left alone. All counts below are separate runs, **not additive**. Exact commands, selected paths, outputs and revisions in `evidence/`:

| ID | Coverage | Result |
| --- | --- | --- |
| IMP-17-merge.txt | e7372ed79c check scopes, discovery, GraphQL, members/lanes, Settings and updates | 218 + 23 server and 44 web passed; generation/build and integrated cycle check passed |
| IMP-18-checks.txt | Four strategies, store, terminal and backend paths; activated accounts and failure data; typed client, UI, demo and contracts | 785 server across 60 files; affected subset reruns 123, 60 and 52 passed. 143 terminal package tests and 13 on the amended PTY file passed. 144 web passed. Server and web baseline gates passed (0 production errors; existing test baselines 773/85). Codegen, contract dist, catalog, guards, icons and demo build (283 operations) passed. |
| IMP-19-structure.txt | `git diff --check` and integrated `pnpm check:module-cycles` at 4996fcd8b8 | Pass, 0 new pairs, 4 reviewed folder advisories. Removed interim file-group growth. |
| IMP-20-preview.txt and PNGs | Real Nuxt components, synthetic responses in headless Chrome | English and Simplified Chinese, 1280 × 960 and 390 × 844; no browser errors or horizontal overflow |

### Frontend rendered-result check

Used the approved redesign's row and account cell, manager container columns, adjacent Settings controls, existing workspace terminal appearance and failed-turn presentation. In Nuxt dev on loopback, inspected relative emphasis, email wrapping, status dots, in-use and signed-out lines, Sign in, unreadable fallback, failed-turn name, Switch and the working note. Opened Remove, verified confirmation focus and refusal, dismissed with Escape, started Add, sent Enter to xterm, resized and closed. Confirmed one input frame and terminal disappearance. An initial isolated harness omitted the manager's grid variables; restored the actual scoped rules in the harness and verified aligned desktop columns and stacked phone layout. Mock actions, GraphQL and WebSockets only; this does not prove a live browser redirect, desktop shell, full Settings navigation or device keyboard.

## Independent coverage still required

- Independent source review of IR-012 first, then API/E2E: API-13k again on the real accounts, API-05c's journal assertion and the stand-in Claude's answer to a stopped tool. The rest of this point is from IR-011. API-REV-001 (`api-e2e-execution-coverage-report.md`, `api-e2e-revision-record.md`) remains Fail until revalidated. Recheck API-05a on the installed application under IR-011's rules: a working and an idle agent at Switch, later messages, Continue, delayed subscription, Stop/Remove, failed restore and reopen. Include the application's Team (API-05b) and remaining applicable runtime/platform checks. No independent pass or delivery authorization inferred.
- DEC-010's two fenced Grok lines passed separately in the API/E2E checkpoint f762d9aa61. Reuse unchanged results only. DEC-009, ASM-001/002 remain the user's checks together with API/E2E, after automation and only with the user ready. Antigravity multi-account remains disabled outside macOS (ASM-003).

---

## Historical validation appendix (IR-001–005 only)

The earlier test inventory and receipts below preserve what was run; they do not specify today's behavior. See the revision record for previous findings. IR-006 above overrides all old scope, copy, routing and pending integration statements.

### Prior test impact plan

Initial inventory before code edits at 37759a4616. TESTING.md / TEST-CATALOG.md; search across all layers, including gated and UI tests (rg -l on *.{test,spec}.* outside archived tickets, mapped to catalog folders). Design SR-005.

| Picked groups | Reason / cross-cutting kind |
| --- | --- |
| runtime-management, claude-runtime, codex-runtime, acp-runtime, grok-runtime, antigravity-runtime, autobyteus-runtime, deepseek-runtime, app-config | Strategy/availability and launch inputs, backends, key routes (1, 3, 10) |
| agent-runs, runtime-switch, collaboration, teams, orgs, app-runtime, background-tasks, restart-resume, llm-providers, work-journal, skills | New dependencies, restore and quiet endings, model router (1, 4) |
| streaming, stream-contracts, conversation-view, run-history, phone, memory, ts-memory, projects, user-files, context-files, migrations | Failure label, stored trace and replay (4, 6) |
| settings, updates, web-shell, app-pages, build-release, server-lifecycle, remote-collaboration, node-access | GraphQL, iOS demo, update checks, startup composition, relay (3, 5, 9) |
| run-settings, token-usage, composer, computers, workspaces, mcp-and-tool-lists, agent-tools, ts-other, compaction, agent-packages | Additional name hits; check indirect fixtures for changed dependencies |
| others | Always, including cycles, tracked imports and codegen |

Unpicked: memory-sync, agent-definitions, file-explorer, terminal, app-catalog, app-sdks, remote-access, extensions, ios-app, android-app, desktop-shell, message-gateway, ts-llm, ts-tools, ts-agent: no changes to those features or boundary clients identified.

| Search terms / hit families | Decision | AC / reason |
| --- | --- | --- |
| AgentRuntime{Account,Status,SignIn,Strategy,Operation}, account, accountState, start/cancelAgentRuntimeSignIn, START/CANCEL_AGENT_RUNTIME_SIGN_IN, start/cancelSignIn, readSignIn, readUsageLimits, holdClient, runRuntimeCommand, RuntimeProcessOperation, AvailableAgentRuntimes, runtimeAvailabilityStore, AgentRuntimeRow, updateNotificationsStore, updateAutomationStore, UpdateChecksCard | Needs Update: status service, strategy, resolver, availability, AgentRuntimesManager, readOnly, update and runtime GraphQL fixtures expecting one account or old signatures; Add temp-home account lifecycle, mode, refusal, inherited env, page actions and statuses | 001–004, 009–013 |
| AgentRunBackend, RuntimeNotSignedIn, beginAcquire, CodexAppServerClientManager, CodexThread, ClaudeSdkClient, ClaudeSession, AcpSessionLauncher, AgyAgentRunBackend, listAntigravityModels, runAcpExtensionRequest, listModels, readUsage | Needs Update: client, thread, session and launcher test constructors/calls; Add slot separation, cleanup, per-launch account; Still Valid: existing user skills, relay, process and renewal guarantees | 004–006, 009–013 |
| StandaloneRootMessageDelivery, AgentRunManager, StandaloneAgentRunRoot, AgentRunCommandCoordinator, AgentRunService, AgentRunLifecycle, LiveAgentRoot, ConfiguredAgentExecutionHandle, TeamMemberRuntimeSwitch, RootTeamRun, ApplicationConversationRuns, ApplicationExecutionScope, ModelRouterAgent, buildStudioServer, resolveAgentRun, resolveCommandReadyAgentRun, BusyRun, BackgroundWork | Needs Update: direct constructors and input stubs; Add mover, concurrent team input, id resolution and Remove through roots; Still Valid: live-only notice and activation tests | 004–006, 008–009 |
| TURN_FAILED, TurnFailure, key_problem, AgentRunCanonicalFailureObserver, ExternalRuntimeMemoryWriter | Still Valid: unlabeled failures, saved traces. Add labeled standalone/member live, replay, continuation and card cases | 007–008, 010 |
| Remaining picked tests and incidental search hits | Still Valid: no change to unrelated functionality or prior semantics outside changed signatures | All |

First check: IMP-01, new-store first conversation vs existing-store control, from E-20 folder prototype. No real sign-in, sign-out or usage reads. Broad executable and API tests belong to API/E2E.

### SR-006 / IR-002 Test Impact Plan update

Same groups and search as IR-001. Add AC-014 to the runtime-management and CLI group checks above. First: IMP-02 (MP-004), real agy with throwaway home, fresh Default, account symlinks, no real credentials, local Gemini responder. Inspect creation of the database and both sidecars by path metadata only. Also check the existing-store control. If confirmed, cover shared directories, missing DB, concurrent preparation, wrong links, refusal before ending runs, and initial conversation resume before/after Remove. Existing settings-link behavior stays valid.

IR-002 additional search: nodeRuntimeReading, readNodeRuntimes, resetOf, forgetNodeRuntimeReading, TurnFailureSegment. conversation-view: Still Valid for legacy trace, scope, model and unknown cases. Add IMP-03, same runtime/model with distinct blocked deadlines in two accounts, immediate Continue and replay. No frontend or wire-format recovery beyond approved design until the owner settles the reset source.

### SR-007 / IR-003 Test Impact Plan update

Same groups as IR-002. Search for nodeRuntimeReading, availableAgentRuntimes, turn_failure, turnFailureHandler, TURN_FAILED, AgentRuntimeStatusService (81 matching test files before this delta). Still Valid: old records and entries without ids, explicit picker refresh, existing relay and Model Routing choices. Needs Update: status and action fixtures, cache and presentation payload assertions where signed-in; Add: AC-007/008 identity match across the raw trace and card (mismatch, forced read deduplication, Use invalidation, old records and API/relay), AC-013 stored list without vendor action. Cover size and cycle fixes from IMP-05. No real accounts.

IR-003 addition — settings: VaultName is the approved shared rename control. Its useVault dependency supplies only useLocalization.t but throws without the Vault panel. Keep KeyVault.spec.ts Still Valid and add AgentRuntimesManager coverage in its own tree. No changes to key operations, state or behavior. Agent-tools and remote-collaboration: keep existing AC-009 non-disclosure assertions on actual local/peer tool results, while testing the new reset selector separately on the UI report.

IR-003 final: Add mover tests in agent-runs and account folder/operation tests in runtime-management. Needs Update: demo/graphql/unreachable-operations.json for the four new desktop-only mutations (build-release and phone); no native iOS edit. Existing demo source test Still Valid. Constructor/call fixtures updated where needed to compile tests, including six server E2E support sites. No E2E scenarios executed or authored. Legacy E2E queries and assertions needing API/E2E work are listed below.

### SR-008 / IR-004 Test Impact Plan update

CRR-001 CR-001–009: same inventory as IR-003. Additional search: isModelBlocked, processAccountId, account_label, endAgentIfQuiet, endIdleRunsOn, useAccount, UseAgentRuntimeAccount, RuntimeAccountRunMover, accountForRead. Needs Update: runtime-management, agent-runs, compositions, available-agent-runtimes, Settings fixtures for new reading/count. Add failure stamping at backend exit, unavailable metadata and repair, shared-history default symlinks, active/inactive/removed late reads, working/idle/unavailable counts and rendered note. Add root quiet-end, standalone input and member projection checks. Still Valid: API-key bypass, handoff and routing, replay, generated types check, demo inventory, release guards. No credential or real-account actions.

### CRR-002 / IR-005 Test Impact Plan update

Settings: search for AgentRuntimeAccounts, switchedWorking and account-switch-note. Needs Update: AgentRuntimesManager.spec.ts checks the English third sentence by substring. Assert the exact joined English note and add the full zh-CN case (REQ-006, UXJ-005, VIS-021). Still Valid: existing zero/null counts, localization catalog and all other IR-004 checks. Recheck the rendered note with the isolated browser fixture. No schema, backend, catalog, or vendor actions.

### Prior checks run

| Check | Command / commit / environment | Scope | Result and evidence |
| --- | --- | --- | --- |
| IMP-01 | `bash /tmp/ra498/probe.sh` (full command in evidence), 37759a4616 + E-20, Darwin arm64, Node 22.23.1, codex-cli 0.179.0 | DS-002/004/007 folder contract, REQ-006/008 AC-005/009; no app or provider accounts | Fail, exit 1. evidence/IMP-01-first-conversation.mjs and .txt, commit 139ad22cb5. Compare `"rolloutPreserved":true` vs `"rolloutPreserved":false`. |
| IMP-02 | `env -i PATH="$PATH" python3 tickets/in-progress/runtime-accounts-498/evidence/IMP-02-agy-history.py`, fd3d09f28c, Darwin arm64, agy 1.6.1 | MP-004 SQLite placement only, disposable home, synthetic configuration | Probe exit 0. evidence/IMP-02-agy-history.txt: `"linkIntact":true`, DB, -wal and -shm in Default, Work empty for missing and existing targets. Unlinked control in Work. CLI exited 1 before model call; no turn success claimed. |
| IMP-03 | `node tickets/in-progress/runtime-accounts-498/evidence/IMP-03-reset-source.cjs`, fd3d09f28c, Darwin arm64, Node 22.23.1 | Card lookup, real web module, stub Apollo; same model, two accounts | Fail exit 1. evidence/IMP-03-reset-source.txt: rows with `"queries":1` on Work and `"queries":3` on Default show opposite deadlines. |
| IMP-04 | `bash tickets/in-progress/runtime-accounts-498/evidence/IMP-04-codex-first-use.sh`, 4e001802ed, Darwin arm64, Node 22.23.1, codex-cli 0.179.0 | Strict isolated TS compile of manager and IMP-01 session driver with production folder code and local responder | Pass exit 0. evidence/IMP-04-codex-first-use.txt: `"resumeAfterRemove":"found","rolloutPreserved":true` for both initial states. DI-001 resolved at this boundary. |
| IMP-05 | `pnpm check:test-catalog`, `pnpm check:module-cycles`, `pnpm check:module-cycles --ticket`, nonblank line counts; 3183d9647a vs 37759a4616, Darwin arm64 Node 22.23.1 pnpm 10.28.2 | Catalog and source checkpoint | evidence/IMP-05-checkpoint.txt: 3665 tests OK; integrated comparison exit 2 (origin/personal 673baca1f7 not contained in HEAD). Ticket-only exit 0, `new reciprocal folder pairs: 0`; four advisory groups and three size overruns above. |
| IMP-06 | Web Vitest selection and `pnpm -C autobyteus-web typecheck`, 0a56b8d4cb | Settings, localization, Vault, automation, live/legacy failures, matching, retry sharing and cache invalidation | IMP-06-web.txt: 7 files, 111 passed. Production 0, test baseline unchanged 85/35; gate PASS. |
| IMP-07 | `bash /tmp/ra498/show`, 0a56b8d4cb, Nuxt dev, Chrome, macOS 2026-12-21 | Render and interact with production rows and replay card, synthetic data | IMP-07-browser.txt, IMP-07-preview-inputs.txt, IMP-07-{desktop,refused,narrow}.png. Widths match, `browser errors: []`. |
| IMP-08 | Isolated Vitest (full selection and wrapper in evidence) c8a9778d1c; affected tests and `pnpm -C autobyteus-server-ts typecheck` c51c13ee88 | Manager, launch, status, tool filtering, failures, movement and ownership | IMP-08-server.txt: 815 passed, four 5 s timeouts in team-remote-delegation during parallel checks. Same suite alone 16/16 passed, no timeout increase. Transition/mover selection 5 files 134/134 passed (overlap, do not add). Production 0; baseline 840/272 unchanged, gate PASS. |
| IMP-09 | `pnpm check:test-catalog`, module checks, diff and nonblank counts c51c13ee88 | Source boundaries and catalog | IMP-09-boundaries.txt: 3667 test files OK, no whitespace errors, ticket 0 new pairs, integrated exit 2. |
| IMP-10 | `DOTENV_CONFIG_PATH=/dev/null pnpm -C autobyteus-web codegen:check` c8a9778d1c; both contract packages `pnpm -C … test` c51c13ee88 | Generated web schema and contracts | IMP-10-contracts.txt: graphql.ts is current, presentation 32/32 and team stream 12/12 passed. |
| IMP-11 | IMP-04 command on c51c13ee88 after shared path rechecks | Production account folder code, disposable Codex 0.179.0 with loopback responder | IMP-11-codex-recheck.txt: both initial states `"resumeAfterRemove":"found","rolloutPreserved":true`. |
| IMP-12 | mobileBuildChecks before 69a9672f6f and after d24cbfee51; demo build, guards and module checks on latter | Desktop schema impact on phone; localization, icons and final ticket comparison | IMP-12-demo-guards.txt: four missing operations corrected, 8 passed, 283 compiled operations covered. Four guards exit 0. `pnpm check:module-cycles` exit 2 as origin/personal 673baca1f7 is not contained; `--ticket` exit 0, same four dispositions as IMP-09. |
| IMP-13 | Disposable server unit selections 60b7081827 and d75f6ba97c, exact Vitest wrapper/arguments in IMP-13-failure-and-movement.txt | CR-001–006, 009, routing isolation and affected suite rerun | 23 files/361 and 4 files/38 passed. Red switch-back reproduction 60b7081827 + pending case, then 13 affected files/183 passed at d75f6ba97c. Overlapping rerun, not additive. |
| IMP-14 | Settings Vitest and web typecheck 912ba682dd, `bash /tmp/ra498/v8/show` 8b9bede8b3, web guards, codegen:check and demo build 60b7081827, macOS arm64 2026-12-21 | CR-004 note, generated schema and inventory | IMP-14-switch-note.txt, IMP-14-preview-inputs.txt, IMP-14-working.png and IMP-14-working-narrow.png. 42 tests passed, typecheck PASS (unchanged baseline), 283 demo operations covered. |
| IMP-15 | d75f6ba97c server typecheck and catalog; 5919333af6 tsc, import checks, focused Vitest, diff and both module comparisons | CR-006–009, cumulative boundaries | IMP-15-structure.txt: typecheck PASS (0 production, 840/272 test baseline), catalog 3667 OK; final production compile and 57 tests passed. Optional noUnused exit 2 only outside changed files. Integrated module check exit 2: origin/personal f32c94c351 not integrated. Ticket exit 0: 0 new pairs, same four dispositions. |
| IMP-16 | 79e2a672d3 + regression test, then a54de9833e. Nuxt Vitest, zh-CN Nuxt dev preview, localization guards, catalog, cycles (macOS arm64, 2026-12-21) | CRR-002 CR-004 exact note joining | Evidence 7ee2c79acb, IMP-16-note-locales.txt and IMP-16-zh-{wide,narrow}.png. Before: `它。 正在`. After: `它。正在`. 37/37 passed, no browser errors, guards and catalog OK. Ticket comparison 0 new pairs, same four dispositions. Integrated check still exit 2 pending base integration. |

IR-005 was a local copy fix. No broad suite, typecheck, codegen or server rerun; no schema, dependency, locale catalog, or API change. Earlier checks below the UI boundary reused.

IR-003 evidence committed 69a9672f6f (06–11) and f1a5dbb9b3 (12) in evidence/. Excerpts include commands, commits and full log locations. Earlier failed probes and IMP-05 describe prior checkpoints, not current results. No merge performed: Delivery to rerun integrated cycles after base integration and recheck changed intersections, not every passing suite.
