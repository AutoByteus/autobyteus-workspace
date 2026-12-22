# Code Review Report — runtime-accounts-498

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md` (SR-010 to SR-018)
- Investigation Notes Reviewed As Context: `investigation-notes.md`, through the design's evidence rows
- Solution Revision Record Reviewed As Context: `solution-revision-record.md`; SR-013 to SR-016 and DEC-010 read in full, SR-009 to SR-012 not line by line
- Design Spec Reviewed As Context: `design-spec.md` (SR-018)
- Supplemental Task Artifacts Reviewed As Context: approved redesign UI spec, `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/runtime-accounts-redesign-498/ui-ux-spec.md`; `evidence/` IMP-27 to IMP-31 for this round
- Relevant Solution Revision IDs: SR-009 to SR-018
- Design Review Report Reviewed As Context: `design-review-report.md`
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: ARCH-REV-007 to ARCH-REV-013
- Implementation Handoff Reviewed As Context: `implementation-handoff.md`
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: IR-006 to IR-012
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-014`
- Current Review Round: 10
- Review Scope: `Targeted Delta Review`. The change stays with CR-018: how a stopped Claude call reads in the work journal, and one sentence in the hand-over message (SR-018). No spine, interface or stored shape changes. The rest stands from `CRR-010`
- Review Scope Evidence (round >1): `15e135ac89..35d8507f31` changes 121 files outside `tickets/`. It replaces how an account switch reaches running agents and how a conversation continues, for single agents, Team members, applications and four runtimes. All structural checks and scores were done again for the running-agent part; the sign-in terminal, the failure card and the identity reading did not change and carry over
- Trigger: `/implementation_engineer`, IR-011 (SR-015, SR-016)
- Prior Review Round Reviewed: 8 (`CRR-009`, Pass)
- Latest Authoritative Round: 9
- Coverage Investigation Reviewed As Context: `api-e2e-coverage-investigation.md`
- Execution Coverage Report Reviewed As Context: `api-e2e-execution-coverage-report.md`
- API/E2E Revision Record Reviewed As Context: `api-e2e-revision-record.md`, API-REV-004
- Failure Evidence Paths: `evidence/DEC-009-real-accounts.txt`, `evidence/DEC-009-claude-continue.mjs`; earlier: `evidence/API-05a-app.sh`, `evidence/API-05a-failure.txt`
- Delivery fields: N/A

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: none. 273 changed files outside `tickets/`; account storage, process launch and four runtimes' restore paths.

## Review Scope

- Changed implementation reviewed: `7520383ca2..8ea9e3270e`, commits `36049fb2f2` (CR-018) and `8ea9e3270e` (SR-018). SR-017's commit and its revert cancel exactly: the code after both equals `36049fb2f2`. After `8ea9e3270e` only ticket documents changed.
- Read: every changed source, test and document line; where Claude's approval reasons are made and recorded; every place that reads Claude's results in the journal; other readers of the removed outcome and of the hand-over text.
- Not touched: any sign-in, email, real chat, the user's data, or the test app `iso-55051-a1ae`.
- Checks run by me: none beyond searches. IMP-32 to IMP-34 ran on the reviewed code: 4,550 unit and architecture tests, 91 end-to-end cases, types, catalog and module cycles. The two red architecture tests are the known ones (NAS-83 to 89, FU-006).

## Use Cases And Behavior Basis

- Approved requirements basis understood: yes
- Design spec's use cases and production paths verified against the implementation: yes
- Design review report and round confirmed: ARCH-REV-013, Pass
- Behavior-basis status: `Confirmed`
- Changed or newly discovered behavior, if any: SR-015 changed UC-003 to UC-007 on the user's decision: a Switch stops the agents, and the next message goes on in a new conversation from the work journal
- Remaining material ambiguity, if any: none

"Current Status" says whether the approved behavior basis holds. The findings say where the code does not produce it.

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Or Newly Discovered Evidence |
| --- | --- | --- | --- |
| UC-001 | Confirmed | `AgentRuntimeStatusService.list/check` → `RuntimeAccountReadings` → `RuntimeAccounts.list` → GraphQL → Accounts cell. Grok's email: `whoami` on 2.x, `_x.ai/auth/info` on 1.x | — |
| UC-002 | Confirmed | Add → `.pending` folder → vendor login in a PTY → confirm by reading → identity compared → stored or discarded | — |
| UC-003 | Confirmed | Switch → live reading → `accounts.use` saves first → every outdated run is stopped at once by its owner, interrupt at most 10 s → the answer carries the stopped and not-stopped counts | — |
| UC-004 | Confirmed | Next message → `accountForConversation` refuses another account's conversation before any program starts → the existing renewal starts a new one whose first input points to the work journal → one line in the chat. The same account resumes | — (CR-018 resolved) |
| UC-005 | Confirmed | A working agent is interrupted too; its unsent queued input is cancelled as with Stop. A sign-in on the line in use stops the runs from before it | — (CR-018 resolved; the rerun on real accounts is open) |
| UC-006 | Confirmed | Process identity → `ERROR` / `TURN_FAILED` → trace, replay, member, web. Only the opaque identity id is stored | — |
| UC-007 | Confirmed | Stop what is left on the account → sign-out → delete, with cleanup resumed after an interruption. A run that can't be ended refuses Remove with `ACCOUNT_AGENTS_NOT_STOPPED` | — |
| UC-008 | Confirmed | Signed-out failure → card looks up the email and the account in use | — |
| UC-009 | Confirmed | The user's own sign-in keeps its unchanged environment | — |
| UC-010 | Confirmed | A relayed node reads `STATE_ONLY`; no account environment is applied | — |
| UC-011 | Confirmed | Sign in on a line → same terminal → new revision; another identity gives a new identity id, and the first reading that finds it also stops the runs started since the sign-in | — |
| UC-012 | Confirmed | The terminal session belongs to the node; windows attach and detach with replay; 10-minute limit; the process group is ended | — |

How the handoff's points were judged this round:

1. **`AgentActivationFence.runHoldingInputs`: correct.** `inputs` is set in the same step in which the stop is asked, so no input slips in between. `startForInput` waits before anything is posted. A pending start is awaited once, before the fence is taken, so stop and start can't wait for each other. An input that already joined that start posts to a run the start has checked as current. With two stops in a row, the first one's end doesn't free the inputs of the second. After a failed stop, the input reaches the still-live run, which refuses it with the reason (AR-026).
2. **A repeated start that can't release its first run** refuses the message, and nothing was posted.
3. The three differences from the design's wording keep its rules: the account is still asked before any program starts, and the moved code has the same owner.
4. The Org container's refusal is right: each unit's root stops its own agents.
5. The repeated-start loops end: only a user's Switch or sign-in makes a run outdated again, and each start reads the current values.
6. AR-026's text and 它们 stay as approved.
7. The stand-in now answers as the real programs do in E-43 to E-45.

## Supported Product Scenario And Reachability Gate

| Scenario ID | Related IDs | Kind | Actor / Initiator | Goal Or Governing Event | Entry Surface / Event | Shape | Forward Path / Lifecycle | Expected Outcome | Independent Evidence | Validity | Review Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S-6 | UC-006, UC-008, REQ-002, AC-010 | User | User with one email in two Claude organizations | One of them ends or reaches its limit; the other is in use | The failed-turn card | Explicit Edge | Failure → card → identities look-up → name and guidance | Both names show the organization | REQ-002; UI spec L-1, L-17 and line 219 | Supported Explicit Edge Scenario | Use |
| S-7 | UC-001 | User | User | See which account runs now, some minutes after the node started | Settings → Agent Runtimes, first opening | Normal | Background version check has run → page opens → full check | The known email, or "Checking…" | UI spec L-7; design-spec 371 | Supported Normal Scenario | Use |
| S-8 | Prior ticket's AC-016, kept by its guard test | Contract | Project | The shared ACP layer names no particular agent | `acp-layer-neutrality.test.ts`; `acp-agent-launch-profile.ts` "never assumes a particular agent" | — | — | No Grok name in the shared layer | Both files on the base branch | Engineering contract | Use |
| S-9 | UC-001 | System, then User | The node's server restarts, for example for its update | The page is open in a window meanwhile | The page's own polling; Check again | Explicit Edge | Restart → rows unread → background version check after 1 to 2 minutes → page shows the rows | Check again reads the sign-ins | `docs/settings.md`: rows are read every 10 s when nothing is checked; the page has offered Check again in this state since before the ticket | Supported Explicit Edge Scenario | Use |
| S-11 | UC-004, AC-005, REQ-006 | User, through an installed application | User who switches accounts between two messages to an application's agent | Keep working in the same conversation on the account in use | The application's own page; Settings → Agent Runtimes → Switch | Normal | Application starts an agent and subscribes to it → turn ends → Switch → next message → the run moves | The binding stays open and the application receives the turn | UC-004 and AC-005; design-spec 603 and 1125 name Application agent runs | Supported Normal Scenario | Use |
| S-12 | UC-007 | User | User removes an account that an idle application agent ran on | The account goes; the conversation goes on | Remove | Normal | Remove → idle runs end → next message in the application | "its next message restores cleanly" | design-spec 1132, 1152 | Supported Normal Scenario | Use |
| S-13 | UC-001, REQ-002 | User | User with a signed-in Grok 1.x | See the account without using his plan | The Agent Runtimes page; its checks | Normal | Check → sign-in and email reading | No prompt is sent | REQ-002; SR-013, E-41 | Supported Normal Scenario | Use |
| S-14 | UC-003 to UC-005, AC-005, AC-006 | User | User with several agents of one runtime, some working | Use another account from now on | Settings → Agent Runtimes → Switch | Normal | Selection saved → all stopped → next message → new conversation | Work goes on from the work journal; the chat stays whole | SR-015, the user's decision; requirements UC-003 to UC-005 | Supported Normal Scenario | Use |
| S-15 | UC-004, SR-016 | User | User sends a message, then switches while the agent is still starting | The message is answered once, on the account in use | Chat, then Settings | Explicit Edge | Start → Switch → the start is ended and made again → message posted | One arrival | SR-016; E-45 | Supported Explicit Edge Scenario | Use |
| S-16 | UC-004, UC-005, REQ-006, AC-005, AC-006 | User | User whose Claude agent is running a command | The other account goes on with the interrupted task | Settings → Agent Runtimes → Switch, then a message in the chat | Normal | Command running → Switch → run stopped → next message → new conversation reads the work journal | The agent knows that its work was interrupted and continues it | AC-006 "interrupted … each continues"; six runs on the user's real accounts | Supported Normal Scenario | Use |
| S-10 | UC-001 | User | User opens the notification panel while it lists runtime updates | See what can be updated | Notification Center | Normal | Panel → `NotificationRuntimeReader` → `useAgentRuntimes` | A read every 10 s when nothing runs; it never starts a check | `docs/settings.md` "Data flow"; `NotificationRuntimeReader.vue` comment | Supported Normal Scenario | Use |

### Candidate Finding And Mechanism Gate

Earlier candidates keep their dispositions (`CRR-001` to `CRR-003`). R8-1 to R8-4 judged code that IR-011 replaced; they stay as history. R7-1 is fixed in IR-010. R4 rows are round 4's; those promoted are fixed in IR-007. R5 rows are round 5's; R5-1 is fixed in IR-008.

| Candidate | Observation | Scenario / Contract | Trigger | Path / Consequence | Evidence | Disposition | Scope | Reason / Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| R4-1 | The card's guidance drops the organization; the card's separator differs from the spec | S-6 | A failure on one of two accounts with the same email | "alex@gmail.com (Northwind)" fails and the card says "Agents now use alex@gmail.com" | `TurnFailureSegment.vue:189`, `nodeAccountIdentities.ts:33-38`; probe | Promote | This ticket | CR-010 |
| R4-2 | After a background version check the cell shows "–" | S-7 | The first opening of the page | Known email and Switch are hidden until each reading ends | `agent-runtime-status-service.ts` `check`; probe | Promote | This ticket | CR-011. The base had the same flicker for its single state; this ticket sets the cell's contract |
| R4-3 | Seven test files fail | AC evidence | Running the affected groups | 12 cases red | Runs above | Promote | This ticket | CR-012 |
| R4-4 | Grok's name in the shared ACP launcher | S-8 | — | The layer's guard test fails | `acp-session-launcher.ts:123` | Promote | This ticket | CR-013 |
| R4-5 | `VaultName.vue` still changed for the removed rename | Principle 17 | — | Its comment names a use that no longer exists | Diff | Promote | This ticket | CR-014 |
| R4-6 | Ending a process group can race with a process that just exited | UC-012 | A signal to an already reaped group | — | — | Reject | — | No independent scenario |
| R4-7 | After the time limit with an unreadable sign-in, the note says "Couldn't confirm" | UC-012 | — | Wording only, and true | UI spec L-11 | Reject | — | Not a defect |
| R4-8 | A vendor's own browser closing on a Linux desktop | UC-002 | — | — | design-spec 1104 | Reject | — | Accepted risk |
| R4-9 | Start refusals of Grok and Antigravity have no card | UC-008 | — | — | AC-010: "A start that is refused names the runtime only" | Reject | — | By design |
| R5-1 | `checking` now also means "never read", with no check running, but its web readers take it as "a check is running" | S-9, S-10 | Background version check before any page check | Check again stays disabled; reads every 2 s | Probes; `useAgentRuntimes.ts:31-35`, `AgentRuntimesManager.vue:114` | Promote | This ticket | CR-015 |
| R5-2 | `checkAll` turns a running version check into a full one, so sign-ins are read only after the newest version is known | S-7 | The page opens during the background check | A short extra "Checking…" | `agent-runtime-status-service.ts:129-131, 305-309` | Reject | — | Correct, and better than skipping the reading, as the base did |
| R5-3 | The launcher takes the runtime kind from the relay contract | S-8 | — | Grok true, DeepSeek false; the same kind as the run's | Both launch profiles | Reject | — | Correct |
| R9-1 | A conversation without a known identity is resumed after somebody else signs in on the same line | UC-011 | A conversation from before this ticket, or from before the first reading | The new person's account opens the old conversation, as it does without this ticket | `conversation-account.ts` `mayReopen`; its test | Reject | — | Decided: design-spec "May this conversation be reopened", rows 1 and 3; the requirements keep conversations from before this ticket as today. Named under Residual Risks |
| R10-1 | A Claude command that a Switch stopped reads "rejected by the user" in the journal | S-16 | Switch during a command, then a message | The new conversation believes the person refused; it asks instead of continuing | `claude-translation.ts:37,49`; API-13k, 6 of 6 journals, 4 of 6 agents | Promote | This ticket | CR-018. The mapping is older than this ticket, but it keeps AC-006 from passing, and since SR-015 the journal is all that the new conversation knows |
| R10-2 | The chat shows the same stopped command as "failed" | S-16 | The same | A wrong word on the page; the agent doesn't read it | FU-009 | Reject | Follow-up | Already recorded as FU-009; not needed for AC-006 |
| R10-3 | A refused approval in AutoByteus reads "failed: Tool execution denied by user." in the journal | — | The user refuses a command | The reason is there and true | `claude-session-tool-use-coordinator.ts`; `result-envelopes.ts` | Reject | — | Older, true, and not in the way of a criterion |
| R11-1 | A person's refusal whose reason is word for word one of the three stop reasons would read as interrupted | — | The person types "Tool approval interrupted." as the reason | — | — | Reject | — | Contrived |
| R11-2 | `tool-approval-stop-reason.ts` lies in the shared domain, and one of its texts names Claude | Principle on placement | — | None: the journal needs the list, and importing it from Claude's own folder would tie the journal to that folder | The journal already reads `agent-execution/domain`; IMP-34: 0 new pairs | Reject | — | Right place |
| R11-3 | An approval that timed out reads `failed: Tool approval timed out.` | — | No answer from the person in time | True, and as before | Its test | Reject | — | Not an interruption |
| R11-4 | A killed server records nothing for the open call, so its line says `no result in this file` | S-16 | A crash or forced quit | True, and no word of a refusal | Implementation handoff, point 4 | Reject | — | As on every runtime |
| R9-2 | A conversation whose account file could not be written is resumed on the user's own sign-in | — | A failed write to disk on an added account, then a switch back | A possible wrong resume; the failed write is logged | `recordConversationAccount` | Reject | — | No supported scenario for the write failure |
| R9-3 | A message a moment before the stop reaches the live run and is refused | S-14 | Message and Switch at the same moment | A visible reason; the user sends again | AR-026 | Reject | — | Accepted in the design |
| R9-4 | Remove during an overtaken start that still uses the removed account | S-15 | Three actions within one start | — | — | Reject | — | Contrived |
| R9-5 | Three source files are now at 500 lines | File size | — | The next change must move code first | Size table | Reject | — | The limit is over 500 |
| R8-1 | A Stop queued in the lane could wait for itself | S-12 | Stop of an application's run | None: `terminateRunAgent` takes no lane, and no caller of the owner's Stop holds one | `standalone-agent-run-lifecycle-service.ts` `terminateAsOwner`; callers in the scope and `model-router-agent.ts:91` | Reject | — | Not reachable |
| R8-2 | Stop now waits while a message starts the agent | S-11 | Stop during a slow start | Stop takes as long as the start, then ends the run | Before, it found no run, answered "not found" and the run came up afterwards | Reject | — | Better than before, and decided in SR-014 |
| R8-3 | An end check could report an old run after a new one is live | S-11 | The 1 s check during a move | None: it waits for the lane, then compares the observed run with the current one | `agent-run-lifecycle-observer.ts` `checkEnd` | Reject | — | Handled |
| R8-4 | Remove right after an idle shutdown was prepared is refused as "working" | S-12 | Both at the same moment | The user removes again a moment later; nothing is lost | ARCH-REV-011's walk | Reject | — | Accepted in the design |
| R8-5 | The server now has several ways to follow a run by its id | Principle 10 | — | A new holder can still pick the wrong one | FU-007; design-spec 1116 | Reject | Follow-up | Already recorded as FU-007 |
| R7-1 | A quiet account move ends the application's binding, and the application's event stream stays on the ended run | S-11, S-12 | The next message after Switch, a repeated sign-in, or Remove | `BINDING_ENDED`, no events of the accepted turn, then HTTP 500 | `agent-run-service.ts:256-325`; `application-agent-stream-runtime-source.ts:27-33`; `application-run-observer-service.ts:305-328`; API-05a | Promote | This ticket | CR-016 |
| R7-2 | The email reading can hold Grok's sign-in answer up to 15 s although `models` has answered | S-13 | A slow or silent ACP process | The line shows "Checking…" longer, then the right state | `grok-agent-runtime-strategy.ts` `readSignIn` | Reject | — | AR-022 decided the shared limit; the state stays right |
| R7-3 | A 2.x build whose version text lacks `[unified]` gets the ACP request | S-13 | — | No email if the method is unknown; never a prompt | `readIdentity`; test "2.0.25 unmarked" | Reject | — | By design, the safe side |
| R6-1 | `checkInProgress` could stay true after a check that another one replaces | S-9 | — | Every check sets `row.checking`, and the latest one always ends in `finishCheck` | `agent-runtime-status-service.ts` `check`, `finishCheck` | Reject | — | Not reachable |

## Structural / Design Checks

| Check | Cat. | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness | 1 | Pass | A stopped call → Claude's answer, the closed process or the ended approval → recorded → `interrupted`; a real refusal → its own reason; the hand-over text after a changed account, a lost session and a changed runtime | — |
| Matches approved behavior-defining supplements | 1 | Pass | Notes and refusal in English and Chinese as in the design; IMP-31 | — |
| Data contract followed | 2 | Pass | `conversation_account.json` holds ids only, one file per run, written whole; revisions stay in memory | — |
| Persisted-data decision followed | 2 | Pass | Directly usable: a run without the file counts as begun on the user's own sign-in | — |
| Reusable owned structures | 2 | Pass | `runtime-account-identity.ts` is the one place that knows vendor fields | — |
| Shared structures tight | 2 | Pass | — | — |
| Data-flow spine preserved | 3 | Pass | Save, then stop, then answer; refuse, then renew, then post | — |
| Off-spine concerns | 3 | Pass | Followers are told before the first input; a failing follower stops neither the run nor the others | — |
| Design health assessment preserved | 4 | Pass | — | — |
| Ownership boundaries | 4 | Pass | `RuntimeAccounts` alone says what is outdated; each run's owner ends it; the start's owner repeats it | — |
| Existing capability reuse | 4 | Pass | The renewal, the exact release and the hand-over text that were there before | — |
| Repeated coordination | 4 | Pass | `isOnOutdatedAccount` and `accountForConversation` are the one check for all callers | — |
| Unjustified duplication | 4 | Pass | The single agent's and the member's repeat are short loops in two different owners of a start | — |
| Empty indirection | 4 | Pass | — | — |
| Authoritative Boundary Rule | 4 | Pass | — | — |
| Dependency graph | 5 | Pass | IMP-30: 0 new pairs; the same five notes as in IR-010, already accepted | — |
| Visible dependencies | 5 | Pass | The mover is gone from every constructor; the stopper is bound once, before the server listens | — |
| Interface clarity | 6 | Pass | `stopForAccountChange` takes one run and says whether it ended | — |
| Separation of concerns | 7 | Pass | — | — |
| File placement | 7 | Pass | — | — |
| Flat versus over-split | 7 | Pass | — | — |
| Naming | 8 | Pass | — | — |
| Patch-on-patch | 9 | Pass | The quiet end, the move at a message and the shared history are removed, not kept beside the stop | — |
| Test scenarios and assertions | 11 | Pass | The end-to-end cases enter by HTTP and WebSocket and count arrivals of a message, new conversations and lines in the chat | — |
| Fixtures and helpers | 11 | Pass | The stand-in names the messages an interrupted turn answered and answers every held interrupt | — |
| Stale or compatibility tests | 11 | Pass | The three assertions of the wrong reading are corrected; the outcome `rejected` has no reader left | — |
| Test plan: tests outside the picked groups | 11 | Pass | The changed tests lie in the picked groups | — |
| Test plan: folder and name of added tests | 11 | Pass | — | — |
| Test plan: catalog | 11 | Pass | Check OK | — |
| API/E2E readiness | 11 | Pass | See Residual Risks for what nobody ran | — |

## Source File Size And Structure Audit

Files over 400 effective lines or over 220 changed lines, against 4f85e08da4. No changed source file ends over 500.

| Source File | Before | After | `>500` | `>220` Delta | SoC / Ownership | Placement | Classification | Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `runtime-management/runtime-accounts/runtime-accounts.ts` | 0 | 219 | Pass | 246, checked: the one owner of accounts | Pass | Pass | — | None |
| `autobyteus-web/components/settings/agent-runtimes/AgentRuntimeAccounts.vue` | 0 | 239 | Pass | 254, checked: one cell with its actions | Pass | Pass | — | None |
| `autobyteus-web/composables/useTerminalSession.ts` | 237 | 58 | Pass | 221, checked: the transport moved to its own file | Pass | Pass | — | None |
| `agent-team-execution/domain/root-team-run.ts` | 498 | 500 | Pass | Pass | Pass | Pass | — | None |
| `agent-execution/runtime/process-run-supervisor.ts` | 499 | 500 | Pass | Pass | Pass | Pass | — | None |
| `agent-collaboration/execution/backends/configured-agent-execution-handle.ts` | 494 | 499 | Pass | Pass | Pass | Pass | — | None |
| `agent-execution/backends/claude/session/claude-session.ts` | 484 | 500 | Pass | Pass | Pass | Pass | — | None |
| `agent-execution/services/standalone-agent-run-lifecycle-service.ts` | 498 | 498 | Pass | Pass | Pass | Pass | — | None |
| `agent-execution/domain/agent-run.ts` | 480 | 481 | Pass | Pass | Pass | Pass | — | None |
| `compositions/build-studio-server.ts` | 463 | 473 | Pass | Pass | Pass | Pass | — | None |
| `agent-execution/services/agent-run-manager.ts` | 365 | 402 | Pass | Pass | Pass | Pass | — | None |
| `runtime-management/agent-runtimes/agent-runtime-status-service.ts` | 459 | 433 | Pass | Pass | Pass | Pass | — | None |
| `standalone-application-host/start-standalone-application-host.ts` | 417 | 419 | Pass | Pass | Pass | Pass | — | None |
| `available-agent-runtimes/available-agent-runtimes-service.ts` | 375 | 408 | Pass | Pass | Pass | Pass | — | None |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms | Pass | — |
| No legacy old-behavior retention | Pass | No history link, quiet end or mover is left |
| Dead code removed | Pass | — |

## Dead / Obsolete / Legacy Items Requiring Removal

None.

## Docs-Impact Verdict

- Docs impact: `Yes`, and the branch already updates `GLOSSARY.md`, `autobyteus-server-ts/docs/modules/agent_runtimes.md` and `autobyteus-web/docs/settings.md`.
- Files or areas likely affected (delivery): none found beyond these.

## Additional Material Premise Validation

- SR-015 rests on E-43 (a conversation of another account can fail at every message) and E-44 (what a stop does to a working program); SR-016 on E-45 (a Switch during a start). ARCH-REV-013 confirmed all three. The code relies on nothing beyond them.
- New or reclassified premises: S-14 and S-15 added, both supported. S-11 and S-12 hold; the way they are met has changed.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Runtime Correctness And Behavioral Fidelity | 10 | — |
| 2 | Data Contract And Data-Model Tightness | 10 | — |
| 3 | Data-Flow Spine Clarity And Preservation | 10 | — |
| 4 | Ownership Clarity And Boundary Encapsulation | 10 | — |
| 5 | Dependency Graph And Direction | 10 | — |
| 6 | API / Interface / Query / Command Clarity | 10 | — |
| 7 | Separation Of Concerns And File Placement | 10 | — |
| 8 | Naming Quality And Local Readability | 10 | — |
| 9 | No Backward-Compatibility / No Legacy Retention | 10 | — |
| 10 | Cleanup Completeness | 10 | — |
| 11 | Tests And API/E2E Readiness | 10 | — |

Overall: 10 / 10 (average, for the summary only). Every category meets the 9.2 bar. Judged again for this change: 1, 4, 5, 7, 8, 10 and 11; the others stand from `CRR-010`.

## Findings

No open findings.

### Prior Findings Verified

| Finding | Status | Evidence in the current code |
| --- | --- | --- |
| CR-010 | Resolved | Both card names come from `nameOfIdentity`, now "email · Organization". The new test has two accounts with one email; IMP-22 shows it in both languages |
| CR-011 | Resolved | An installed runtime that was never read is `checking`. A page opened during the background check gets its reading. Its side effect was CR-015 |
| CR-012 | Resolved | The seven files assert the new contract, with the exact account; all pass in IMP-21 |
| CR-013 | Resolved | `acp-session-launcher.ts` uses `launchProfile.relay?.hasOwnSignIn`; the unchanged guard test passes |
| CR-014 | Resolved | `VaultName.vue` equals the base |
| CR-015 | Resolved | `list()` returns `checkInProgress: row.checking !== null`; `isRowChecking` uses only that, for Check again, the 2 s reading and the announcement. An unread account alone reads every 10 s and leaves the button usable. The notification panel starts no check, and the background check still reads no sign-in |
| CR-016 | Resolved | Still so with the new way of switching, see below |
| CR-018 (High) | Resolved | See below |

How CR-016's four outcomes are met now:

1. **The binding stays and the stream goes on.** `followRun`, the lifecycle observer and the application's stream are as in IR-010. A Switch stops the bound run and starts it again in the same lane turn, so the observer waits and finds the new run.
2. **Remove** finds the application's run already on the account in use. What is left is stopped the same way.
3. **Both holders** still follow the run by its id.
4. **A real end or a failed restore** still ends the binding; the Switch stands, and the binding can be reopened.

IMP-28 has ten application cases for this, two of them also with a Team.

How CR-018's five outcomes are met (`CRR-013` in the revision record has the finding):

1. **Interrupted, for every kind of tool.** All Claude lines go through one rule in `claude-translation.ts`. The new test takes eight kinds of call, for a single agent and a Team member, from Claude's frames to the journal's line. It also covers a closed process and a call that still waited for approval.
2. **Calls recorded before.** The rule reads the stored call, and the revision is 7. A test makes a closed journal of revision 6 again and leaves the raw file as it was.
3. **A real refusal stays a refusal.** It is recorded with AutoByteus's own reason, and Claude's later answer is not recorded. The test passed before the fix too, which confirms the reading in CR-018.
4. **No order to stop is passed on.** Both of Claude's texts are covered, the first also with its "Correction". The rule matches only an answer that starts with the text, so command output that quotes it keeps its own reading.
5. **Tests and the journal's document** say the new reading.

SR-018: the sentence stands once, last, in every hand-over message, and nothing in the message names an account.

CR-001 to CR-009 were resolved before (`CRR-002`, `CRR-003`).

## Follow-ups

- Follow-ups this review added: None in this round. FU-012 was added after `CRR-013`, at the user's request. FU-007 and FU-008 are the Solution Designer's. Round 4 added FU-006, which is one of the two red architecture tests.
- Already recorded in other tickets, not repeated here: `node-access-boundaries.test.ts` fails because no test names NAS-83 to NAS-89 (Key Vault sharing). The base has the same rows and no such test.

## Classification

N/A: the review passes. Task size `Large` and architectural risk `High` are unchanged.

## Recommended Recipient

- `/api_e2e_engineer`: Claude's Switch and Remove again on the real accounts (API-13k), after its stand-in Claude answers a stopped tool as the real one does. Delivery's DR-001 stays held until then.

## Residual Risks

- Not run in my review rounds: an Org's units end to end, Linux. I judged these from the code and their unit tests.
- The check on real accounts (DEC-009) passed for Codex, Grok 2.x and Antigravity. Antigravity on Linux (ASM-003) is unproven.
- The real Claude has not run with this fix. API-13k must run again with Switch and Remove.
- The new sentence after a lost session and after a changed runtime has unit tests only; the built-server suites for them were skipped, because they need the scripted Antigravity program.
- The test app `iso-55051-a1ae` runs the old build. API/E2E decides how the fix gets into it with its data kept.
- Whether an agent continues is the model's own choice. A true journal line removes the wrong reason to stop; only the real rerun shows whether it is enough.
- Accepted in the design: if somebody else signs in on a line, a conversation from before its identity was known is resumed there, as today. If the provider refuses it, the agent can fail at each message.
- Accepted in the design: a second Switch can wait for a start that the first one overtook.

## Latest Authoritative Result

- Review Decision: `Pass`
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 10/10; no category below 10
- Failure Origin: N/A
- Recommended Recipient: `/api_e2e_engineer`
- Notes: this Pass covers the code up to 8ea9e3270e. CR-001 to CR-018 are resolved and no Low finding remains.
