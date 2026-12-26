# Design Spec — after an account switch, working agents continue by themselves (autobyteus-959)

Server paths are under `autobyteus-server-ts/src/`, web paths under `autobyteus-web/`, unless written in full. `E-n` = row of the investigation notes.

## Solution And Approval Basis

- Current solution revision ID: SR-006 (answers ARCH-REV-003: a person's Stop inside a Team or Org). SR-005 answered CRR-002, CR-002: which roots the finder looks into, and an Org that is not open. Implemented so far: SR-003
- Approved requirements baseline: SR-001 (the user, 2026-12-26, DEC-001 = yes); SR-002, SR-003, SR-005 and SR-006 change wording and one edge case (DEC-005)
- Behavior-defining supplements: none
- User approval of the design: `Not required`
- Design status: `Ready`
- Investigation notes: `tickets/in-progress/switch-continues-agents-959/investigation-notes.md`
- Authorities read (2026-12-26): `references/design-principles.md`, `DESIGN.md`, `references/design-examples.md` (Example 9, Case 8); for SR-005 also `docs/design-cases.md` (Cases 70, 71)
- Conflicts between project and general principles: none

## Current-State Read

`RuntimeAccountRunStopper` stops every live run of a runtime that is on an outdated account, each through its owner, and answers two counts (E-1, E-11). It starts nothing. The root of a stopped run stays loaded, and its next input starts it again: the old conversation is refused, a new one begins on the account in use, and the hand-over from the work journal rides that input.

`RestartResumer` has everything needed to start stopped runs in the right order and tell each one once, but it is private to a restart (E-10).

## Task Size And Architectural Risk (Mandatory)

- Task size: `Medium`
- Size rationale: about 15 server and 10 web source files plus texts and documents, all inside existing owners; six small new server files, two removed. SR-005 and SR-006 themselves: two new files, about ten changed.
- Architectural risk: `High`
- Risk rationale: it starts agents by itself while others are being stopped (concurrency, lifecycle), moves the wake used after every update, and removes one field of a GraphQL answer.
- Escalation trigger: a need to store anything new beyond the one small file of SR-006; a run that gets two automatic messages for one switch; a changed order or text of the wake after an update.

## Architecture Investigation Evidence

| Source | Observation | Design Decision Supported | Remaining Uncertainty |
| --- | --- | --- | --- |
| E-10 | The wake is general; only its notice is about a restart | Take it out as `RunWaker`, with the notice passed in | None |
| E-11 | The stop is connected after construction | Build the new owner late, with its stop | None |
| E-12, E-14 | Only a `present_as_notice` message carries the hand-over; the whole path works | Shape of the notice; nothing stored | None |
| E-13 | One owner for "one continue per failure" | Limit-stopped runs are claimed there | None |
| E-16 | Each run's folder names the account of its conversation | How limit-stopped runs of the left account are recognised, loaded or not | A run without the file is not continued (older than 498, or a relay) |
| E-21 | After a new sign-in by the same person the old conversation is opened again, so no hand-over exists | Notice text true for both; the invariant names the exception | None |
| E-22 | A pending hand-over is read from the traces, and only a `user` row ends it | The reader's rule | None |
| E-17 | Starting runs repeat their start themselves | They need no wake | None |
| E-25 | After a restart most roots are not loaded, and an Org's units never are. "Not loaded" says nothing about whether somebody stopped the run; the history lists do | The finder asks the history lists, not what is loaded | None |
| E-26, E-27 | With the history lists as the only source, the five kinds of E2E-02 continue; the search costs little | They replace both earlier sources | None |
| E-28 | A unit started while its Org is not open works unseen: the Org's page says stopped | `RunWaker` opens the Org first | None |
| E-29, E-30 | A Stop inside a Team stores nothing; a Stop of a whole Team or Org is stored in its row, which the next message to any of its agents clears | The Stop is kept with the failed turn it ended | None |

## Intended Change

One owner restarts a runtime's runs on the account in use: it stops those on another account, answers, and then wakes the ones that were working or had stopped at the limit, with the wake used after an update and a notice of its own.

## Change Scope (Mandatory)

- In scope: UC-001 to UC-007 as changed behavior, UC-004, 008, 009 preserved. Areas: `restart-resume/`, the account stop, the finder of failed turns, one place for the history of roots, what a person's Stop of a Team, a member or an Org records, the switch answer, two texts and one notice label in the clients, the documents that describe them.
- Derived consumers of the changed answer: the desktop note reads `workingAgentsStopped` today and stops doing so; the phone does not read it (E-18).
- Derived consumers of a new notice sender: memory recording (added), "continued" of a failed turn (added), the conversation row's label (added), the reader that says whether a hand-over is still to be delivered (rule widened, E-22). The runs' hand-over journal renders notices by type, not by sender: no change.
- Deliberately left alone: what a switch stops and how; the hand-over's structure; `restart-reminders.json` and the restart notice's text; the busy-run and running-run records; Continue and Model Routing's switch; queued messages at a stop (E-6, E-15); application runs.
- Follow-ups: FU-003 (an Org's working agents after an update) stays one, by AC-009. After SR-005 its fix is to give the restart's targets their Org as well.

## Terminology

- **Account change notice:** the message by which the platform continues a run after the account of its runtime changed (sender `system.account_change`). Added to `GLOSSARY.md`.
- **To wake a run:** start a stopped run with a platform notice as its first input. Used today in `restart_resume.md` for updates.

## Use Cases And Production Paths (Mandatory)

| UC ID | Status | Current Production Path (Evidence) | Target Production Path | Spine IDs |
| --- | --- | --- | --- | --- |
| UC-001 | Changed | Switch -> stop -> run stays stopped (E-1, E-3) | Switch -> stop -> answer -> wake -> turn on the new account | DS-001, DS-002 |
| UC-002 | Changed | same | same; the run counts as working because of its background task, asked for Codex | DS-001, DS-002, DS-004 |
| UC-003 | Changed | same, per member and delegated run | same; delegated runs before their delegators | DS-002 |
| UC-004 | Passing through | Stopped; next message continues it | same | DS-001 |
| UC-005 | Changed | Failed turn waits for Continue (E-4, E-5) | After the stops: found among all runs that nobody stopped, archived or deleted, loaded or not; claimed; woken, an Org's agent after its Org was opened | DS-003, DS-002 |
| UC-006 | Changed | The message starts the run with the hand-over | same; the automatic notice is refused, because it is only accepted as first input | DS-002 |
| UC-007, another person, or an account removed | Changed | A sign-in or a reading makes runs outdated -> same stop | same owner, so the same continue, with the hand-over | DS-001, DS-002 |
| UC-007, the same person signs in again | Changed | Same stop; the next message goes on in the old conversation, without a hand-over (E-21) | same stop; the wake goes on in the old conversation, and the notice tells the facts | DS-001, DS-002 |
| UC-008 | Passing through | — | The wake's checks before and after the restore | DS-002 |
| UC-009 | Passing through | `RestartResumer` -> its own wake | `RestartResumer` -> `RunWaker`, same behavior | DS-005 |

## Relevant Supplemental Task Artifacts

None.

## Task Design Health Assessment (Mandatory)

- Change posture: `Behavior Change`
- Current design issue found: `Yes`
- Structural triggers that fire:
  - *Second user of a private mechanism* (E-10): the wake would be written twice. Response: its own owner, `RunWaker`.
  - *Collaborator connected after construction* (E-11): `bindStop`. Response: the owner is composed once, late, with everything it needs.
- Deliberate deviations: None.
- Root cause classification: `Missing Invariant` ("a run the platform stops in the middle of work is continued by the platform" held for updates only)
- Refactor needed now: `Yes`, the two above, both in files this change must touch.
- Evidence: E-10, E-11.
- Refactor rationale: without it, two copies of ordering, limits and checks.
- Intentional deferrals: None.

## Data Contract (Mandatory When The Change Stores Or Exchanges Data)

- Contract location: this section
- Shown to the user: message of 2026-12-26 in the Solution Designer's conversation; no answer needed.

| Record / Message | Where | Field | Meaning | Written By | Read By |
| --- | --- | --- | --- | --- | --- |
| `AgentRuntimeAccountResult` (GraphQL answer of a switch) | node -> desktop, phone | `workingAgentsStopped` | **Removed.** Its only reader told the user to send messages | — | — |
| same | same | `agentsNotStopped` | Unchanged: how many agents could not be stopped | `agent-runtime-status-service.ts` | desktop and phone note |
| Conversation notice (existing event and trace row `system_task_notification`) | run's trace; live stream | `sender_id` | New value `system.account_change` | account change notice | memory recorder, failed-turn reader, conversation row |
| same | same | `preface` | Unchanged field, one new reader: the text read in front of this input that has no row of its own. Only the hand-over is such a text (`prefaceShownWithInput`) | the input's row | conversation; **`runtime-handover-reader.ts`** |
| same | same | `message_id` | `account-change:<ISO time of the change>:<agentRunId>`, the notice's one id | same | live and reloaded conversation, so it is shown once |

| `stopped_turn_failure.json` in the agent's own memory folder (**new**, SR-006) | node, on disk | `turnId` | Somebody stopped this agent while this failed turn was its last. The turn is not continued by itself any more | `TurnFailureStops`, at a Stop | `LimitStoppedRuns` |

No other record changes, `restart-reminders.json` untouched.

- **The new file.** Written whole, by a rename, when a Stop was accepted and the agent has an open failure; a later one replaces it. It holds only while the failure with this turn id is the open one, so nothing has to delete it: a message, Continue or any other new turn makes it meaningless. Missing or unreadable: not stopped. It goes with the folder when the run is deleted.

- Invariants: at most one account change notice per run and switch; it is only accepted as the first input of the started run; a limit failure is continued once, by whichever of Continue, Model Routing or the switch claims it first.
- **A hand-over is delivered** when, after the marker, the traces hold a `user` row or a notice row with a `preface`. Today only a `user` row counts, so a run continued by a notice would get the whole hand-over again at its next start (AR-002; already so after Continue). Rows without it (`turn_failure`, `system_instruction`, a notice without `preface`) still do not count. No stored shape changes; rows written before are read by the same rule.
- Why no pending notice is stored: when the account is another one, or belongs to somebody else, the old conversation is refused, so every input that starts the run carries the hand-over, and that tells what the notice would (E-12).
- The exception: the same person signs in again on the account in use. The old conversation goes on and there is no hand-over (E-21). The automatic notice tells the facts there. Should a message reach the agent in the moments between its stop and its wake, the agent goes on in its own conversation, which holds the interrupted step; it is not told separately that background tasks were stopped. That needs two coincidences (DEC-005), so nothing is built for it.

Example, working run that had delegated work:

```
[Platform notice — account change]

The account this agent runs on was switched or signed in again. You were stopped for it and now continue.
Your previous turn did not finish; check the results of any tool calls that were running before you repeat them.
If you started any background tasks, they were stopped. Check what you still need: restart it, or continue your work.
These runs you delegated continue too and are working: api_engineer (api_engineer_12ab).
```

Idle run that waited for a background task: without the second line. Stopped at the limit: with the second line. No delegated run continued: without the last line.

### Data Contract Validation

| UC ID | Flow Step | Reads | Writes | Served? |
| --- | --- | --- | --- | --- |
| UC-001, 002 | Switch, stop, answer | run status, background tasks | — | Yes |
| UC-001, 003 | Notice posted, shown, recorded, reloaded | sender, id | trace row | Yes (prototype) |
| UC-005 | Find a run stopped at the limit | `conversation_account.json`, `turn_failure` | — | Yes: runtime and account are both stored |
| UC-005 | Continue it once, also after a restart of AutoByteus | trace of the next turn | trace row | Yes, once the new sender counts as a continue sender |
| UC-005 | Know which runs exist, also when nothing is loaded | the three history lists (`terminatedAt`, `archivedAt`), an Org's container file for its units | — | No, at first: only loaded and delegated runs were looked at. Changed: DS-003 |
| UC-006 | Another message first | — | — | Yes: hand-over (prototype); the same person: DEC-005 |
| UC-001, 005 | Continued by the notice, later started again, then a message | notice row's `preface` | — | No, at first: the hand-over came again. Changed: the reader's rule |
| UC-007 | The same person signs in again while an agent works | — | trace row | No, at first: "changed ... the new one" was untrue. Changed: the text |
| UC-005 | Not one that somebody stopped, also a member of a Team or Org that runs again, also after a restart | `stopped_turn_failure.json` | the same, at the Stop | No, at first: only a whole run's Stop was known, and only until its next message. Changed: the new file |
| Refusal | An agent could not be stopped | `agentsNotStopped` | — | Yes |

- Checks run: prototype E-14 (built server, stand-in Codex program; agent, Team lead, message first); prototype E-26, E-28 (built server, limit, restart, switch); prototype E-30 (limit, Stop, switch).
- Contract changes the validation caused: the notice is a `present_as_notice` message, not the restart notice's shape, which could not carry the hand-over (E-12).

## Persisted Data / State Transition Decision

`Not Affected` for stored data: no shape changes, no migration. One new file (SR-006). An agent stopped inside a Team before this version has none and would be continued once; E-27 found no open limit failure in the user's data. Older traces simply have no row of the new sender. An older AutoByteus reading such a row after a downgrade shows it as "Platform notice".

## Data-Flow Spine Inventory

| Spine ID | Scope | Use Case(s) | Attached At | Start | End | Governing Owner | Why It Matters |
| --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | UC-001 to 005, 007 | - | Switch, finished sign-in, reading with another identity, Remove | The answer: runs stopped | `RuntimeAccountRestart` | Speed of the switch, D-8 |
| DS-002 | Primary | UC-001 to 008 | - | The runs to continue | A turn on the new account | `RunWaker` | The new behavior |
| DS-003 | Bounded Local | UC-005 | DS-002 at its start | Runtime kind | Runs stopped at the limit of another account | `LimitStoppedRuns` | Loaded or not, of every kind of root |
| DS-004 | Bounded Local | UC-002 | DS-001 before an idle run's stop | Idle run | Working or not | `RuntimeAccountRestart` | Codex tells only when asked |
| DS-005 | Primary | UC-009 | - | Server start after an update | The woken runs' turns | `RestartResumer` | Must stay as it is |

**Area:** the files of the Target Mapping below, plus, unchanged: `AgentRunManager`, `LiveAgentRoots`, the three roots, `RuntimeHandoverNoticeService`, `BusyRunRecorder`, `RunningAgents`, `runtime-accounts.ts`.

## Primary Execution Spines

- DS-001: `AgentRuntimeStatusService.useAccount / account actions / RuntimeAccounts.onOutdated -> RuntimeAccountRestart -> LiveAgentRoots or AgentRunService (stop) -> answer`
- DS-002: `RuntimeAccountRestart -> RunWaker -> CollaborationRootResolver (an Org first, then its unit) -> root (ensureAgentReady / postAgentUserMessage / executeAgentCommand) -> AgentRun input -> backend (new conversation, hand-over rides) -> vendor program`
- DS-005: `RunsBackAfterRestart -> RestartResumer -> RunWaker -> as DS-002`

## Return Or Event Spines

The notice's live event and trace row are the existing ones of a `present_as_notice` input. No new flow.

## Spine Narratives (Mandatory)

| Spine ID | Short Narrative | Main Domain Subject Nodes | Governing Owner | Key Off-Spine Concerns |
| --- | --- | --- | --- | --- |
| DS-001 | The account in use is already written. The owner takes the live runs of the runtime on another account. For each, in parallel: note its place; if it is busy, stop it at once; if it is idle, ask for background tasks (at most 1 s), read its status again, then stop it. When all stops ended, it answers how many failed and starts DS-002 without waiting | outdated run, account in use | `RuntimeAccountRestart` | Log |
| DS-003 | Takes every root that the history still has as present: its row is neither stopped nor archived, and a deleted run has none. These are the Agent and Team runs of the two lists, delegated ones included, and the units of each present Org, read from the Org's file (a unit has no row of its own). Whether a root is loaded is not asked. In each root: a run that is not live, whose conversation is of this runtime and of another account than the one in use, and whose latest turn failed at the usage limit of this runtime, is one to continue. The small account file is read first, the trace only when it matches. A failure that a Stop ended is left out (`isTurnFailureStopped`). An application's run is left out, by its stored owner, because a stopped run no longer shows one. One unreadable root, or Org, is logged and skipped | failed turn, root | `LimitStoppedRuns` | `RootHistory`; file reads |
| DS-002 | The runs are ordered so that delegated runs come before their delegators. At most 3 posts run at once on the node. Each run: skipped if live, if its Task is closed, if its root is archived, stopped or gone (a unit: its Org's history); for a unit its Org is opened first, so that the Org's page shows the work and its Stop reaches it; its root is restored, a single agent made ready, checked again; its notice is claimed; posted as first input only; then settled | run, root, notice | `RunWaker` | Notice text, log |
| DS-005 | As today; the reminder service stays the source of its notices | restart reminder | `RestartResumer` | — |

## Ownership Map

```text
RuntimeAccountRestart (restart-resume/runtime-account-restart.ts; planned; replaces RuntimeAccountRunStopper)
- Decides: which live runs are outdated; which of them were working; the order stop -> answer -> continue
- Holds or writes: nothing after a call ends
- Creates: the list of runs to continue, and their notices (AccountChangeNotices, same file as the text)
- Starts: the background continue of one change (never throws, logged)
- Publishes to: the caller (how many were not stopped)
- Used by: DS-001, DS-004
- Does not own: how a run stops (LiveAgentRoots, AgentRunService); how it is woken (RunWaker); which account is in use (RuntimeAccounts)

LimitStoppedRuns (restart-resume/limit-stopped-runs.ts; planned)
- Decides: which stopped runs ended at the usage limit of an account that is not in use
- Holds or writes, Creates, Starts, Publishes: none
- Used by: DS-003
- Does not own: which roots exist and are present (RootHistory); what an open failure is (turn-failure-records.ts); whether a conversation is on another account (conversation-account.ts); whether it may be continued (TurnFailureClaims); who owns a run and where its folder is (run-failure-facts.ts)

TurnFailureStops (agent-execution/turn-failures/turn-failure-stops.ts; planned in SR-006)
- Decides: which failed turns a Stop ended: the open failure of each agent that was stopped
- Holds or writes: `stopped_turn_failure.json`; `isTurnFailureStopped(folder, turnId)` in the same file is its only reader
- Used by: TeamRunService (Stop of a member, Stop of a Team), AgentOrgRunService (Stop of an Org); LimitStoppedRuns reads
- Does not own: what an open failure is; whether a person's Continue is allowed (TurnFailureClaims, which does not ask it)

RootHistory (restart-resume/root-history.ts; planned in SR-005; `stateOf` is moved out of a closure in restart-resume-composition.ts)
- Decides: what the history says of a root (`stateOf`: present, stopped, archived, gone), and which roots are present (`present()`), both by the same rule
- Holds, Creates, Starts, Publishes: nothing
- Used by: RootWakeRule and RunningRunRestorer (`stateOf`), LimitStoppedRuns (`present`)
- Does not own: the rows (the three history catalogs); an Org's units (the container directory)

RuntimeHandoverReader (agent-memory/services/runtime-handover-reader.ts; existing, modified)
- Decides: whether a run's hand-over is still to be delivered. Now: no `user` row after the marker. After: neither a `user` row nor a notice row with a `preface`
- Used by: RuntimeHandoverNoticeService, for every input of every run
- Does not own: the text, the marker

RunWaker (restart-resume/run-waker.ts; planned; moved out of RestartResumer)
- Decides: order, how many at once (one limit for the node), whether a run may still be woken, that an Org is opened before its unit, the outcome of each
- Holds: the concurrency limiter
- Starts: runs, through their roots
- Used by: DS-002, DS-005
- Does not own: which runs, why, and the notice

RestartResumer (restart-resume/restart-resumer.ts; existing, modified)
- Now: takes the previous session, prunes reminders, and wakes. After: the same without the wake's mechanics
- Decides: the cause of each entry; that only an update wakes
- Used by: DS-005

RootWakeRule (restart-resume/root-wake-rule.ts; planned; moved out of RestartResumer)
- Decides: why a root's runs must not be woken: its Task is closed, or its history says archived, stopped or gone
- Used by: RestartResumer (prune), RunWaker (before and after the restore)

TurnFailureClaims (agent-execution/turn-failures/turn-failure-claims.ts; existing, unchanged)
- Decides: one continue per failure
```

## Off-Spine Concerns Around The Spine

| Concern | Spine | Serves | Responsibility | Why It Exists | Risk If On Main Line |
| --- | --- | --- | --- | --- | --- |
| `account-change-notice.ts` | DS-002 | `RuntimeAccountRestart` | Text and message | Privacy rule QR-002 in one place | Text mixed into the sequence |
| `runtime-account-restart-composition.ts` | all | server file | Builds the owner from the process's services | `build-studio-server.ts` is at its size limit | — |
| Log | DS-001, 002 | all | One line per run and a summary per change: run id and reason, never the account | Support | — |

## Existing Capability / Subsystem Reuse Check

| Need | Search Terms | Places Searched | Existing Holder | Decision |
| --- | --- | --- | --- | --- |
| Wake a stopped run once, in order | resume, wake, onlyAsFirstInput | `src` | `restart-resumer.ts:114` | Extend: own class |
| Is a run working | busy | `src` | `agent-execution/services/busy-runs.ts` | Reuse |
| One continue per failure | claim, continued | `src` | `turn-failure-claims.ts` | Reuse |
| Conversation of another account | conversationAccount | `src` | `conversation-account.ts` (`mayReopen`, private) | Extend: export the question |
| Folders of a root's agents | MemoryDirs | `src` | `AgentMemoryLocationService.listRootAgentMemoryDirs` | Reuse |
| Application-owned, of a live run | isOutsideCollaboration | `src` | `RunningAgents` | Reuse, before the stop |
| Application-owned and folder, of a stopped run | applicationOwned | `src` | `compositions/run-failure-facts.ts:15` | Reuse, in the finder |
| Hand-over still to deliver | pending hand-over | `src` | `agent-memory/services/runtime-handover-reader.ts` | Extend its rule |
| Every run nobody stopped, archived or deleted | listCatalogRows, getCatalogRow | `run-history`, `restart-resume`, `compositions` | The three history catalogs; the rule is the `rootHistory` closure in `restart-resume-composition.ts` | Extend: `RootHistory` with `stateOf` and `present` |
| An Org's units as runs | placementsOf, orgUnitAgentsOf, storedUnitRuns | `src` | `OrgContainerPort.placementsOf` (current units, reads the file when the Org is not open) | Reuse |
| Somebody stopped this agent | terminatedAt, releaseRuntimeForUserStop, stopTeamRunMember | `src` | The history row, for a whole run until its next message; nothing for a member | New small file, by turn |
| Open an Org, or take the open one | resolveOrRestore | `src` | `CollaborationRootResolver`, also when two ask at once | Reuse |

## Main Domain Subject Naming Check

| Subject | Name | Natural? | Same Everywhere? | Drift Risk | Action |
| --- | --- | --- | --- | --- | --- |
| Stop and continue the runs after an account change | `RuntimeAccountRestart`, `restartOutdatedRuns` | Yes | Yes | `stopOutdatedRuns` would now say half | Rename the dependency in the status service |
| The notice | Account change notice | Yes | Yes | "account switch" is only the button; a new sign-in is one too | Glossary |

## Ownership Overlap Check (Mandatory)

| Pass | Item | Owners | Verdict | Owner / Reason | What Changes |
| --- | --- | --- | --- | --- | --- |
| 1 | Order, limit and checks of a wake | `RestartResumer`; new continue | One owner | `RunWaker` | Moved |
| 1 | "May this root be woken" | `RestartResumer.takePreviousSession` prune; `resumeOne` twice | One owner | `RootWakeRule` | Moved |
| 1 | The same for bringing idle runs back | `running-run-restorer.ts:85` | Separate owners | It also asks who started the run and does not ask about Tasks; it shares only the type `RootHistoryState` | Import path only |
| 1 | "This root is present" | The wake rule's closure; the finder's list | One owner | `RootHistory`: what the finder offers and what the wake accepts cannot drift apart | New file, closure removed |
| 1 | "Somebody stopped it" | `terminatedAt` in the history; `TurnFailureStops` | Separate owners | The row: the whole run is stopped now, nothing in it may start. The file: this failed turn was ended, for good, also when the run is used again | New |
| 1 | "The conversation is of another account" | `mayReopen`; new finder | One owner | `conversation-account.ts`, one comparison for both | New export |
| 1 | "One continue per failure" | `TurnFailureClaims`; new continue | One owner | `TurnFailureClaims` | The continue claims there |
| 1 | Working | `BusyRunRecorder`; `RuntimeAccountRestart` | Separate owners of a moment, one meaning | Both use `busyStatusOf` and `inspectBackgroundWork`. The recorder samples every 2 s into a file, the restart asks once | None |
| 1 | Tell the run what happened | Account change notice; hand-over | Separate owners | The hand-over is for every new session, whoever starts it; the notice only for the automatic message | One line in the hand-over |
| 2 | — | — | — | Nothing new | — |

## Ownership Boundaries

`restartOutdatedRuns(kind)` is the only way to stop runs for a changed account. `RunWaker.wake(targets, notices)` is the only way to wake; it never learns why.

## Boundary Encapsulation Map

| Boundary | Encapsulates | Callers | Forbidden Bypass | If Too Thin |
| --- | --- | --- | --- | --- |
| `RuntimeAccountRestart` | Stops, finder, notices, wake of one change | status service, account actions, `RuntimeAccounts.onOutdated` | Another caller of the owners' `stopAgent` for an account | Extend its answer |
| `RunWaker` | Resolver, order, limiter, first-input post | `RestartResumer`, `RuntimeAccountRestart` | Posting a wake notice to a root directly | Extend the target |

## Dependency Rules

| From | To | Used By | Allowed / Forbidden |
| --- | --- | --- | --- |
| `restart-resume/runtime-account-restart.ts` | `agent-execution/services/{busy-runs,outdated-account}.ts`, `run-waker.ts`, `limit-stopped-runs.ts`, `account-change-notice.ts`, type of `TurnFailureClaims` | DS-001, 002 | Allowed |
| `restart-resume/limit-stopped-runs.ts` | `agent-execution/turn-failures/turn-failure-records.ts`, `agent-execution/backends/shared/conversation-account.ts` | DS-003 | Allowed |
| same, and `agent-team-execution/services/team-run-service.ts`, `agent-org-execution/services/agent-org-run-service.ts` | `agent-execution/turn-failures/turn-failure-stops.ts` | DS-003 | Allowed |
| `agent-execution/turn-failures/turn-failure-stops.ts` | `turn-failure-records.ts`; given: `whenPersisted` of the memory recorder, `agentFoldersOf(root)` | DS-003 | Allowed; no import of `agent-memory` |
| same | type of `RootHistory` (`present`) | DS-003, the roots to look into | Allowed |
| same | `RunningAgents.liveRoots`, `DelegationIndex` | — | Forbidden: what is loaded is not what exists |
| `restart-resume/root-history.ts` | types of the three history catalogs (`listCatalogRows`, `getCatalogRow`) and of `OrgContainerPort` (`placementsOf`) | DS-002, DS-003 | Allowed |
| same | `agentFoldersOf(root)`, given: `AgentMemoryLocationService.listRootAgentMemoryDirs` | DS-003, agents and folders of a root | Allowed |
| same | `failureFactsOf(root, agentRunId)`, given: `createRunFailureFacts(...).of` | DS-003, stored owner and folder of a match | Allowed |
| same | `accountInUse(kind)`, given: `RuntimeAccounts.environmentOf` (prepares no folder) | DS-003, the comparison | Allowed |
| same | `RunningAgents.isOutsideCollaboration` | — | Forbidden: it knows live runs only |
| `compositions/runtime-account-restart-composition.ts` | `run-failure-facts.ts`, `AgentMemoryLocationService`, `RuntimeAccounts`, the two owners' stops | All given functions above | Allowed |
| `restart-resume/restart-resumer.ts` | `run-waker.ts`, `root-wake-rule.ts` | DS-005 | Allowed |
| `restart-resume/run-waker.ts` | `restart-notice.ts`, `restart-reminder-service.ts`, `account-change-notice.ts` | — | Forbidden (it does not know the reason) |
| `agent-execution/**`, `runtime-management/**` | `restart-resume/**` | — | Forbidden; they get functions from the composition |

Collaborators come through the constructor. Added late connections: none; `bindStop` is removed. The one kept is `RuntimeAccounts.onOutdated(listener)`, registered in the new composition; no run is live before it (E-11).

## Interface Boundary Mapping

| Interface | Subject | Responsibility | Identity | Notes |
| --- | --- | --- | --- | --- |
| `restartOutdatedRuns(kind): Promise<{ notStopped: number }>` | A runtime's runs | Stop, answer, then continue | Runtime kind | Settles after the stops, not after the wake |
| `RunWaker.wake(targets, notices, label): Promise<readonly WakeOutcome[]>` | Stopped runs | Wake each once | `{ root, agentRunId, place, org? }` | `label` only for the log |
| `WakeNotices.claim(target): Promise<{ message(continued: readonly string[]): AgentInputUserMessage; settle(delivered: boolean): void } or null>` | One run's notice | `null`: not to be told any more | the target | Two implementations: restart reminders (claim and settle of the reminder service) and account change (claims the limit failure, nothing to claim for a working run) |
| `LimitStoppedRuns.find(kind, besides: ReadonlySet<string>)` | Limit-stopped runs | See DS-003 | Runtime kind | Returns targets with the failed turn's id and folder (the folder from `failureFactsOf`, as for Continue) |
| `TurnFailureStops.record(root, agentRunId?): Promise<void>` | The agents of a stopped root, or one of them | Waits for each agent's records, then writes for each open failure | Root, optional member | Called after an accepted Stop and awaited; a failure is logged and never fails the Stop |
| `RootHistory.stateOf(root): Promise<RootHistoryState>` | One root with a row of its own | As the closure today | Root | |
| `RootHistory.present(): Promise<readonly RootExecutionIdentity[]>` | All roots that hold agents | Agent and Team runs that are present, and the units of present Orgs; each once, no Org itself | — | An Org whose file cannot be read is logged and left out |
| `isConversationOnAnotherAccount(kind, runFolder, account): boolean` | A stored conversation | Known to be of this runtime and of another account or identity | — | `false` when the file is missing or unreadable: not known |

## Interface Boundary Check

| Interface | Singular? | Identity Explicit? | Selector Risk | Action |
| --- | --- | --- | --- | --- |
| All above | Yes | Yes | Low | None |

## Subsystem / Capability-Area Allocation

| Area | Owns | Spines | Decision |
| --- | --- | --- | --- |
| `restart-resume/` | Continuing runs the platform stopped | DS-001 to 005 | Extend. Its document's title widens to "runs the platform stopped" |
| `agent-execution/` | Failed turns, account of a conversation, notice senders | DS-003 | Extend |
| `runtime-management/agent-runtimes/` | The switch itself | DS-001 | Extend (rename, one field less) |

## Draft File Responsibility Mapping

Same as the final mapping below; no file moved between the passes.

## Reusable Owned Structures Check

| Structure | File | Why Shared | Redundant Removed? | Overlap Removed? | Must Not Become |
| --- | --- | --- | --- | --- | --- |
| `WakeTarget` `{ root, agentRunId, place, org? }` | `run-waker.ts` | `BusyRunEntry` and the account change's targets both have it | Yes | Yes | A carrier of reasons |
| `RootHistoryState` and its words | `root-history.ts` (moved with its owner) | Resumer, waker, idle-run restorer | Yes | Yes | — |

## Shared Structure Tightness Check

`WakeTarget`: one meaning per field, no reason in it. `org` is the Org that holds the root as its unit, absent otherwise. It replaces the implementation's `historyRoot`, because it now answers two questions of one fact: whose history counts, and what is opened first. The account change's own target adds `interruptedTurn: boolean` and `failure: { turnId, memoryDir } | null`; low overlap risk.

## Final File Responsibility Mapping / Target Mapping

| Path | Change | Owner | Responsibility | Must Not Contain | Replaced By |
| --- | --- | --- | --- | --- | --- |
| `restart-resume/run-waker.ts` | Add | `RunWaker` | Wake. SR-005: `historyRoot` becomes `org`; after the first check and before the root's restore, `resolveOrRestore(org)`; none there: failed, logged | Notice text, reasons | |
| `restart-resume/root-history.ts` | Add (SR-005) | `RootHistory` | `stateOf`, `present`, `RootHistoryState` | Tasks, reasons | the `rootHistory` closure |
| `restart-resume/root-wake-rule.ts` | Add | `RootWakeRule` | May a root be woken | | |
| `restart-resume/runtime-account-restart.ts` | Add | `RuntimeAccountRestart` | DS-001, DS-004, start of DS-002 | Order of the wake | |
| `restart-resume/limit-stopped-runs.ts` | Add | `LimitStoppedRuns` | DS-003. SR-005: roots from `history.present()`; `roots()`, `running` and `delegations` go | Claims, what is loaded | |
| `agent-execution/turn-failures/turn-failure-stops.ts` | Add (SR-006) | `TurnFailureStops` | Writer and reader of the one file | Reasons, accounts | |
| `agent-team-execution/services/team-run-service.ts` | Modify (SR-006) | | `stopTeamRunMember`, accepted: `record(team, member)`. `terminateTeamRunAsOwner`, stopped: `record(team)`, beside `recordTeamRunTerminated` | | |
| `agent-org-execution/services/agent-org-run-service.ts` | Modify (SR-006) | | `terminate`, stopped: `record(org)`, beside `recordTerminated`; it covers units that are not live too | | |
| `agent-execution/runtime/process-run-supervisor.ts` | Modify (SR-006) | Composition | Builds the one `TurnFailureStops` and gives it to both services | | |
| `restart-resume/account-change-notice.ts` | Add | Notice | Text, message, `AccountChangeNotices` (its `WakeNotices`) | Account, email | |
| `compositions/runtime-account-restart-composition.ts` | Add | Composition | Wiring, `onOutdated` | Logic | |
| `agent-execution/services/runtime-account-run-stopper.ts` | Remove | | | | `runtime-account-restart.ts` |
| `compositions/runtime-account-run-stopper.ts` | Remove | | | | the new composition |
| `restart-resume/restart-resumer.ts` | Modify | `RestartResumer` | Without `resumeEntries`, `resumeOne`; its `WakeNotices` from the reminder service. Gives no `org` (FU-003) | Wake mechanics | `run-waker.ts` |
| `restart-resume/running-run-restorer.ts` | Modify | | Import of `RootHistoryState` | | |
| `compositions/restart-resume-composition.ts` | Modify | | Builds `RootHistory`, the rule and the one `RunWaker`; returns the waker and the history. Gets the Org history's `listCatalogRows` and the containers' `placementsOf` too | | |
| `compositions/build-studio-server.ts` | Modify | | Composes the restart right before the runtime status; loses stopper, `bindStop`; stays under 500 effective lines | | |
| `agent-execution/backends/shared/conversation-account.ts` | Modify | | `isConversationOnAnotherAccount`; one comparison shared with `mayReopen` | | |
| `agent-execution/turn-failures/turn-failure-records.ts` | Modify | | `CONTINUE_SENDER_IDS` with the new sender; comment | | |
| `agent-execution/domain/system-task-notification-senders.ts` | Modify | | `ACCOUNT_CHANGE_NOTICE_SENDER_ID` | | |
| `agent-memory/services/runtime-memory-event-accumulator.ts` | Modify | | Records the sender | | |
| `agent-collaboration/delegation/delegation-index.ts` | Back to the base (SR-005) | | `openLocalRuns()` and its test are removed: the Team and Agent lists hold the delegated runs | | |
| `agent-memory/services/runtime-handover-reader.ts` | Modify | `readPendingRuntimeHandover` | The rule for "delivered"; its comment, and the one in `runtime-handover-notice-service.ts` that repeats it | | |
| `runtime-handover-notices/services/runtime-handover-notice-builder.ts` | Modify | | One last line (below) | | |
| `runtime-management/agent-runtimes/{runtime-status-row,agent-runtime-status-service,runtime-account-actions}.ts`, `compositions/agent-runtime-status-composition.ts` | Modify | | `restartOutdatedRuns`, `{ notStopped }` | | |
| `api/graphql/types/agent-runtimes.ts` | Modify | | Without `workingAgentsStopped` | | |
| `graphql/mutations/agentRuntimesMutations.ts`, `generated/graphql.ts`, `composables/settings/useAgentRuntimes.ts` | Modify | | Without the field | | |
| `components/settings/agent-runtimes/AgentRuntimeAccounts.vue` | Modify | | Note: one sentence; "not stopped" as today | | |
| `components/conversation/segments/SystemTaskNotificationSegment.vue` | Modify | | Label of the new sender | | |
| `localization/messages/{en,zh-CN}/{agentRuntimesSettings,mobileAccounts,workspace}.ts` | Modify | | Texts below; key `note.working` removed | | |
| `components/mobile/accounts/MobileRuntimeAccounts.vue`, `MobileSwitchConfirm.vue`, `useMobileAccounts.ts` | Keep | | Same keys, new texts | | |
| `GLOSSARY.md`, `autobyteus-server-ts/docs/modules/{restart_resume,agent_runtimes,run_history}.md`, `autobyteus-web/docs/settings.md`, `docs/remote_access.md` | Modify | | Say what happens now | | |

`GLOSSARY.md` and the documents hold this behavior, so they change here. `DESIGN.md`, `TESTING.md`, `RELEASE.md`: not changed.

**Tests.** SR-005: `limit-stopped-runs.test.ts` (roots from the history), new `root-history.test.ts` (each kind; stopped, archived and deleted left out; an unreadable Org), `run-waker.test.ts` (Org opened first, two units of one Org at once, Org not there), `delegation-index.test.ts` (case removed). The red case of `runtime-account-switch-restart-built-server.e2e.test.ts` turns green and also asserts that the Org is active after the wake, and that a Team continues whose coordinator never ran. An Org the user stopped before the switch: its agent is not continued and the Org stays closed.

SR-006: new `turn-failure-stops.test.ts` (writes for an open failure only; replaced; made meaningless by a new turn; unreadable). In `runtime-account-switch-agents.e2e`: a member at the limit is stopped, then the switch: not continued; a whole Team is stopped, then used again through its lead, then the switch: the member is not continued; a message and Continue still start it; stopped, AutoByteus restarted, then the switch: not continued (restart file). In `...-org-units.e2e`: the same for a stopped Org used again. That a stop for the account change is not taken for a Stop is proven by the existing cases of a second switch.

Moved with their subject: `tests/unit/agent-execution/agent-runs/runtime-account-run-stopper.test.ts` -> `tests/unit/restart-resume/runtime-account-restart.test.ts`; the wake cases of `restart-resumer.test.ts` -> `run-waker.test.ts`. Changed expectations: `runtime-account-switch-{agents,every-runtime}.e2e.test.ts` and `tests/e2e/helpers/runtime-accounts-e2e-node.ts` (a working agent now continues; the field is gone), `runtime-handover-notice-builder.test.ts` (its end), `runtime-handover-reader.test.ts`, web `AgentRuntimesManager.spec.ts`, `SystemTaskNotificationSegment.spec.ts`, the phone's text checks. The field also goes from `runtime-account-switch-{org-units,restart-built-server}.e2e`, `runtime-accounts-graphql.e2e`, `runtime-accounts.test.ts`, `agent-runtimes-resolver.test.ts` and `tests/helpers/runtime-account-fixtures.ts`.

New cases besides the use cases: continued by the notice, then AutoByteus restarted (or the run stopped), then a message: no second hand-over; the same after Continue. The same person signs in again while an agent works: one notice, true text, old conversation. An application's Team member that stopped at the limit: not continued by the platform.

## Folder Boundary Check

| Path | Depth | Boundary Clear? | Risk | Justification |
| --- | --- | --- | --- | --- |
| `restart-resume/` | Main-Line Domain-Control | Yes | Low | 13 files plus 6, all about runs the platform stopped and brings back. No subfolder: each file has one owner and a plain name |

## Applied Patterns

One strategy: `WakeNotices`, with two implementations, so that `RunWaker` does not ask for the reason.

## Legacy Removal Policy (Mandatory)

- Obsolete in scope: the stopper and its composition, `bindStop`, `workingAgentsStopped`, `note.working` in both languages.
- Compatibility wrappers kept: `None`

## Removal / Decommission Plan (Mandatory)

| Item | Why | Replaced By | Notes |
| --- | --- | --- | --- |
| `RuntimeAccountRunStopper`, its composition | Stop and continue are one sequence | `RuntimeAccountRestart` | |
| `RestartResumer.resumeEntries`, `resumeOne`, `postedResult`, `describeState` | General | `RunWaker`, `RootWakeRule` | Same behavior |
| `DelegationIndex.openLocalRuns()`, `LimitStoppedRuns.roots()`, `WakeTarget.historyRoot`, the `rootHistory` closure (all but the last from this ticket) | They answered by what is loaded, or half of the question | `RootHistory`, `WakeTarget.org` | SR-005 |
| `workingAgentsStopped` (server, schema, client) | Told the user to message the agents | One sentence that is always true | |
| `settings.agentRuntimes.accounts.note.working` (en, zh-CN) | same | `note.switched` | |

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Why Considered | Decision | Clean-Cut Replacement |
| --- | --- | --- | --- |
| Keep `workingAgentsStopped` for an older desktop | It asks for the field | Rejected (`DESIGN.md` rule 9) | Removed |
| A new cause in `restart-reminders.json` | A stored pending notice | Rejected | The hand-over tells the facts where the conversation is a new one; the exception is DEC-005 |

## Concrete Examples / Shape Guidance

**Texts**

| Where | English | Chinese |
| --- | --- | --- |
| After a switch (`note.switched`, desktop and phone) | Agents now use {{who}}. Those that were working or had reached the usage limit continue by themselves. | 智能体现在使用 {{who}}。正在工作或已达到用量上限的智能体会自动继续。 |
| Phone, before, one | 1 running agent will stop. If it is working or reached the usage limit, it continues by itself. | 1 个运行中的智能体会停止。如果它正在工作或已达到用量上限，会自动继续。 |
| Phone, before, several | {{count}} running agents will stop. Those that are working or reached the usage limit continue by themselves. | {{count}} 个运行中的智能体会停止。其中正在工作或已达到用量上限的会自动继续。 |
| Label of the notice row | Account change | 账号变更 |
| Hand-over, new last line (agents only) | Background tasks started before this hand-over may have been stopped, and you will not be told when they finish; check any you still need. | — |

**The sequence**

```ts
async restartOutdatedRuns(kind) {
  const stops = await Promise.all(this.outdatedRuns(kind).map((run) => this.stopNotingWork(run)));
  void this.continueRuns(kind, stops.flatMap(({ target, stopped }) => stopped && target ? [target] : []));
  return { notStopped: stops.filter(({ stopped }) => !stopped).length };
}
```

| Topic | Good | Avoided | Why |
| --- | --- | --- | --- |
| Reason of a wake | `waker.wake(targets, notices)` | `waker.wake(entries, cause)` with an `if` per cause | A third reason would touch the waker |
| Busy run | Stopped at once | Asked for background tasks first | D-8: stops at once |
| Limit-stopped, claimed | `claim -> post -> markContinued / release` | Post, then look whether somebody else continued it | One continue per failure |

## Change / Refactor Sequence

1. `RootWakeRule` and `RunWaker` out of `RestartResumer`, tests moved; restart suites green, nothing else changed.
2. Notice sender, recording, "continued"; the notice, the hand-over's line, and the reader's rule for "delivered".
3. `RuntimeAccountRestart` with `LimitStoppedRuns`; composition; remove the stopper.
4. The answer's field, client texts, label.
5. Documents, glossary.
6. SR-005, on the implemented source: `RootHistory`; the finder on it; `openLocalRuns` removed; `org` in the waker; the tests above. With it CR-001: `docs/modules/agent_runtimes.md:258` still names the removed field, and `docs/modules/restart_resume.md:209-217` ("Who is continued") still describes loaded roots, open delegated runs and `WakeTarget.historyRoot`.
7. SR-006, in the same round: `TurnFailureStops`, its three callers, the finder's question; the file is named in `restart_resume.md` beside "Who is continued".

## Key Tradeoffs

- **No stored pending notice.** After an update it is stored because the next input would otherwise say nothing. Here the next input hands over, except after a new sign-in by the same person (DEC-005). Less state, one more line in every hand-over.
- **One limit of 3 for the node.** Today each group of returning runs has its own. One is stricter and simpler.
- **Runs without a known account are not continued after a limit.** Older than 498 or on a relay. The user can press Continue. Guessing could start work on the account that is still at its limit.
- **Every limit run that nobody stopped, archived, deleted or continued goes on, however old.** As approved (REQ-005). On the user's own data: 208 such roots, none with an open limit failure (E-27).
- **A small file, not a field in the traces.** The traces are the usual place for a failed turn, but a new field there needs changes in both packages, the writer and the reader of every record, for one question at one place. The file is keyed by the turn, so it cannot contradict them.
- **What does not count as a Stop.** The stop for an account change, closing a Task (its runs are not started while it is closed), and the stop inside a change of model settings: they do not say "do not go on".
- **All present roots are looked into at each change of account.** One small file per agent, the traces only for a match, after the answer was given. An index of failed runs would be new stored state for a rare action.

## Risks

| Risk | Handling |
| --- | --- |
| The wake after an update changes by the move | Step 1 alone, its suites unchanged in meaning; built-server restart test |
| Two switches close together | The second stops what the first started, as working, and continues it. No state between them |
| A run is started by somebody between stop and wake | Skipped as live, or refused as not first input |
| Many runs continue at once and reach the new account's limit | The card shows it. No loop: only a further change of account continues them |

## Design Walk (Mandatory)

| Walk | Result | What Failed And What Changed |
| --- | --- | --- |
| UC-001 | Pass | Prototype. The start fails on the new account: logged, status as today; next message hands over |
| UC-002 | Pass | Idle run asked before its stop; no second line in the notice |
| UC-003 | Fixed | A delegator that only waits is idle and not woken; the requirement's wording corrected (AC-003) |
| UC-004 | Pass | Idle, no background task, no limit failure: no target |
| UC-005 | Fixed | First without a claim: Continue and the switch could both have continued it, and a pending switch proposal stayed. Now claimed. Remove of an unused account: runs at the limit of the account in use are on the same account, so not found |
| UC-005 after a restart, by kind of root | Fixed (CR-002, AR-005) | Walked now with nothing loaded. Single agent, Team member (also with an idle coordinator), delegated run, run started by another computer: each has a row. An Org's agent and its Team's agent: found through the Org, and the Org is opened first (E-28). Stopped, archived, deleted: not present. Stopped inside a Team or Org, or a Team or Org stopped and used again: `TurnFailureStops` (AR-005). Closed Task: `RootWakeRule`. Application: stored owner |
| UC-006 | Fixed | The first idea stored a pending notice; the hand-over comes first and would have delayed it to a later message. Now the hand-over tells the facts |
| UC-007, another person | Pass | Same account, other identity: `identityId` differs, in the stop and in the finder |
| UC-007, the same person | Fixed (AR-001) | Stopped, then the old conversation goes on. The notice now is true for it; the invariant names it; message first: DEC-005. The sign-in did not succeed: the run is woken and its turn fails, shown on its card as any failed turn |
| After the wake: the run's next start | Fixed (AR-002) | The hand-over came again; the reader's rule changed |
| Application's agents | Fixed (AR-003) | The finder asked a fact only live runs have; now the stored one |
| UC-008 | Pass | `RootWakeRule` before and after the restore. The Org is opened only after the first check, so one the user stopped stays closed |
| UC-009 | Pass | Same order, texts and log words ("Restart resume ...") through the label |
| Overlap, dependencies, inventory | Pass | See above |

## Guidance For Implementation

- Reproduction to start from: `autobyteus-server-ts/tests/e2e/runtime/runtime-management/runtime-account-switch-agents.e2e.test.ts`, "stops an idle and a working agent": today the working one stays offline.
- The notice: SYSTEM sender, `sender_id`, `message_id`, the suppression key, `presentAsNoticeMetadata`; built like `buildContinueNotice`. Not `platformInputPrefaceMetadata` (E-12). Post options: `onlyAsFirstInput: true`.
- `placeOf` is read before the stop. A run without a place, or outside the node's collaboration, is stopped and never woken.
- A run that is both working and has a limit failure is one target: the working one; `find` gets the ids already taken.
- The Org container is not a root to look into for limit-stopped runs: its units are roots of their own.
- Log words in `RunWaker` fit both reasons; with the label of an update they read as today (UC-009).
- `continueRuns` catches everything; one line per change: how many continued, skipped, failed.
- Evidence for AC-001 to 003 on real programs without anybody's accounts: 498's fenced way (E-20). The user's own accounts only together with him.
