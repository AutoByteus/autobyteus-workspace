# Design Spec: autobyteus-827, five failing tests

## Solution And Approval Basis

- Current solution revision ID: `SR-002`
- Approved requirements: `requirements-doc.md` at `SR-001`, approved by the Solution Designer within the direction, user informed 2026-12-29
- Behavior-defining supplements: none
- User approval of the design: `Not required`
- Design status: `Ready`
- Investigation notes: `investigation-notes.md` (evidence IDs `INV-*` below are its rows)
- Authorities read: `references/design-principles.md`, repository `DESIGN.md`, `TESTING.md`, 2026-12-29
- Conflicts with the project's principles: none

## Current-State Read

A person's message to a Team run asks `TeamRunService` for the running Team, or for a restored one (`agent-team-stream-handler.ts:182`). A Team that is **stopping** is not running, but it is still registered. `restoreForInput` hands back any registered Team (`team-run-service.ts:266`), so the message goes to a Team that refuses work, and is lost. The manager's `restoreTeamRun` one step further already does the right thing: it finishes the stop, then restores (`agent-team-run-manager.ts:201, 452`). The shortcut keeps callers from reaching it. `resolveManagedTeamRun` has the same shortcut (`:292`); a peer owner's message and an Org's Team unit use it.

The other four items are tests that no longer fit what they test (item 5 is already repaired on `personal`).

## Task Size And Architectural Risk (Mandatory)

- Task size: `Medium`
- Size rationale: two small product edits, and five test or probe files in the server, the web and the shared harness; all inside existing owners.
- Architectural risk: `Low`
- Risk rationale: messages are led to a wait that exists, is tested (`agent-team-run-manager-restore-self-heal.test.ts`) and is what a single agent's run does. There is no new lock, state, contract, stored shape or owner. Nothing in a Team's stop waits for such a message (investigation notes, Relevant Technical Facts). D-1 to D-3 were tried end to end and undone (INV-15 to INV-17).
- Escalation trigger: any need to change `AgentTeamRunManager`'s transition lane, the Org's stop, or a stored shape; or a stop that no longer answers success.

## Architecture Investigation Evidence

| Source | Observation | Decision supported |
| --- | --- | --- |
| INV-11, `team-run-service.ts:264-292` | A stopping Team is handed to the message | D-1 |
| INV-12 | With D-1 alone the message is answered, but an Org's Team would run on in an ended Org | D-1, D-2 |
| INV-15 to INV-17 | With D-1 to D-3: Team answered, Org unchanged, 2072 unit tests pass, 4 need their stand-in updated, typecheck passes | D-1 to D-3 |
| `team-run-service.ts:323-334`, `turn-failure-stops.ts:32-40` | The end is recorded after file work | D-3 |
| INV-14 | With a CLI that ends slowly, S19 fails on this Mac as it does on Linux: the message lands during the stop | D-4 |
| INV-25, INV-26 | The 912 rewrite and the mock removal work on current code | D-5 |
| INV-23, IMP-14 | 18, 18 and 11 findings of three kinds | D-6 |
| INV-41 to INV-44 | Only Chromium 145 lays the box out too low | D-7 |
| INV-20 | Item 5 passes | D-8 |

## Intended Change

| ID | Decision |
| --- | --- |
| D-1 | `restoreForInput` and `resolveManagedTeamRun` return at once only a Team that is **running**; for any other they restore, which waits for a stop in progress. |
| D-2 | An Org keeps today's behavior: it still takes a registered Team unit as it is and restores only one that is not registered. |
| D-3 | A Team's stop records its end before it notes failed turns, so the record is queued before a waiting restore records the start. |
| D-4 | The story's S19 waits until node B's history shows the Team's end, then the lead speaks. |
| D-5 | The message-history suite takes the 912 rewrite; the two stale mocks go. |
| D-6 | The demo check leaves out one exact quoted sentence, and accepts a short screen only when it shows an activity row or Messages' own "No messages yet"; the crawl requires at least one run with messages. |
| D-7 | The message box check uses the installed Chrome by default and refuses a Chromium older than 147. |
| D-8 | Item 5: no change. |

## Change Scope (Mandatory)

- In scope: UC-001 to UC-006; the files in Target Subsystem / Folder / File Mapping.
- Derived consumers: `N/A`, no stored or shared structure changes.
- Deliberately left alone: the Org's stop (FU-001); `resolveActiveTeamRun`, which answers "none" for a stopping Team on purpose; the same small window between end and start records of a single agent's run and of an Org, never seen; the demo's content; `agent-chat-view.ts` and `agent-chat-styles.ts` (autobyteus-930 works there); the Playwright version; three sibling probes that also default to Playwright's browser and pass; TESTING.md.
- Follow-ups: FU-001.

## Terminology

- **Running**: registered and `isActive()`. **Registered** ("managed" in the code): from start until the stop has finished. **Stopping**: registered, not running.

## Use Cases And Production Paths (Mandatory)

| UC ID | Status | Current path | Target path | Spine |
| --- | --- | --- | --- | --- |
| UC-001 | Changed | Team page -> `AgentTeamStreamHandler` -> `restoreForInput` -> the stopping root -> its gate refuses | The same to `restoreForInput` -> `restoreTeamRun` -> manager waits for the stop, restores -> the message runs | DS-001 |
| UC-002 | Changed | Peer owner's command -> `TeamRunAgentAccess.executeOwnerCommand` -> `resolveManagedTeamRun` -> the stopping root | The same to `resolveManagedTeamRun` -> `restoreTeamRun` -> as above | DS-002 |
| UC-003 | Passing through | Closure -> `DelegatedRunStateHandler` -> `stopForTaskClosure` | Unchanged; the test waits for it | DS-003 |
| UC-004 to UC-006 | Passing through | Unchanged | Unchanged; only their tests change | - |
| UC-007 | Passing through | Unchanged | No change at all | - |

## Relevant Supplemental Task Artifacts

The investigation notes' inventory. `probes/prototype-item-1.patch` shows D-1 to D-3 as tried; this spec decides.

## Task Design Health Assessment (Mandatory)

- Change posture: `Bug Fix`, with test repairs
- Current design issue found: `Yes`, local
- Structural triggers: duplicated policy ("which Team may take a message") exists in two methods of one service; both are corrected in place by the same expression. No other trigger fires: no new owner, boundary or file.
- Deliberate deviations: `None`
- Root cause: `Local Implementation Defect` (registered was taken for running)
- Refactor needed now: `No`. The two methods answer differently on refusal (a reason, or `null`) and stay separate.
- Intentional deferrals: FU-001. Until then an Org behaves as it does today.

## Data Contract

`Not Affected`: no stored or exchanged shape changes.

## Persisted Data / State Transition Decision

`Not Affected`. The history row's `terminatedAt` keeps its meaning and shape.

## Data-Flow Spine Inventory

| Spine ID | Scope | Use case | Attached at | Start | End | Governing owner |
| --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary End-to-End | UC-001 | - | The person's message | The agent's answer | `TeamRunService` decides which Team; `AgentTeamRunManager` orders stop and restore |
| DS-002 | Primary End-to-End | UC-002 | - | A peer owner's message | The member's answer | As DS-001 |
| DS-003 | Primary End-to-End | UC-003 | - | Task DONE on node A | Refused report on node A | `DelegatedRunStateHandler` |

**Area:** `AgentTeamStreamHandler`, `TeamRunAgentAccess`, the Org composition, `TeamRunService`, `AgentTeamRunManager`, `TeamRunHistoryCatalogService`.

## Primary Execution Spine(s)

- DS-001: `AgentTeamStreamHandler -> TeamRunService.restoreForInput -> AgentTeamRunManager.restoreTeamRun (waits for the stop, restores) -> TeamRunHistoryCatalogService.recordTeamRunRestored -> RootTeamRun.executeAgentCommand`
- DS-002: `TeamRunAgentAccess.executeOwnerCommand -> TeamRunService.resolveManagedTeamRun -> as DS-001`

## Return, Event And Local Spines

None change.

## Spine Narratives (Mandatory)

DS-001: a message arrives for a Team that is not running. The service checks that the stored run may be restored, then asks the manager. If the Team is stopping, the manager finishes that stop first; then it loads the Team, registers it, and the message goes to its agent. A second message that came meanwhile finds the first restore done ("already managed") and takes that running Team. If the stop cannot finish, the restore fails and the person gets today's refusal.

## Ownership Map

```text
TeamRunService (src/agent-team-execution/services/team-run-service.ts; existing, modified)
- Decides: which Team run a message goes to. Now: any registered one. After: a running one, else a restored one
- Holds or writes: nothing; asks the catalog to record start and end
- Used by: UC-001, UC-002, UC-003
- Does not own: the order of stop and restore (AgentTeamRunManager), what an Org does while it stops (the Org container)

compose-agent-org-containers.ts (src/agent-org-execution/container/; existing, modified)
- Decides: that an Org takes a registered Team unit as it is (written there now, was inside TeamRunService)
```

`AgentTeamRunManager` and the catalog are unchanged.

## Thin Facades, Off-Spine Concerns, Reuse

- No facade or new helper. The wait is `completeStoppingRoot`, reused through `restoreTeamRun`.

## Ownership Overlap Check (Mandatory)

| Pass | Item | Owners | Verdict | What changes |
| --- | --- | --- | --- | --- |
| 1 | "May this Team take the message?" | `TeamRunService` (2 methods), the root's gate | One owner for the choice; the gate stays the last guard | D-1 |
| 1 | Waiting for a stop | Team manager; standalone agent manager | Separate owners: each its own kind of run | Nothing |
| 2 | Nothing new | | | |

## Ownership Boundaries And Dependency Rules

No import is added or removed. Callers keep going through `TeamRunService`; none reads the manager's registered Teams to choose a Team for a message.

| Contract | Owner | Files | Spine |
| --- | --- | --- | --- |
| None | | | |

Process-wide bindings added: `None`.

## Interface Boundary Mapping And Check

| Method | Now | After |
| --- | --- | --- |
| `restoreForInput(teamRunId)` | Registered Team, else restored, else refusal | Running Team, else restored once any stop has finished, else refusal |
| `resolveManagedTeamRun(teamRunId)` | Registered Team, else restored, else `null` | Running Team, else restored once any stop has finished, else the Team a concurrent restore made, else `null` |

Signatures stay. Each keeps one subject (a Team run) and one identity (`teamRunId`).

## File Responsibility And Shared Structures

No shared structure is added. The demo's rule stays in the one support file all demo checks use.

## Applied Patterns

None.

## Target Subsystem / Folder / File Mapping

Server paths are under `autobyteus-server-ts/`, web paths under `autobyteus-web/`.

| Path | Change | Responsibility and edit |
| --- | --- | --- |
| `src/agent-team-execution/services/team-run-service.ts` | Modify | D-1, D-3; correct the two methods' comments ("the running run", "waits for a stop in progress") |
| `src/agent-org-execution/container/compose-agent-org-containers.ts` | Modify | D-2 |
| `src/agent-team-execution/services/agent-team-run-manager.ts` | Keep | |
| `src/agent-team-execution/services/team-run-agent-access.ts` | Keep | |
| `src/services/agent-streaming/agent-team-stream-handler.ts` | Keep | |
| `src/run-history/services/team-run-history-catalog-service.ts` | Keep | |
| `tests/unit/agent-collaboration/execution/services/root-restore-admission.test.ts` | Modify | The stand-in manager answers `getActiveTeamRun`; new cases below |
| `tests/e2e/runtime/antigravity-runtime/agy-stop-waiting-messages.e2e.test.ts` | Modify | New case below |
| `tests/e2e/projects/collaboration/collaboration-contract-stories.e2e.test.ts` | Modify | D-4 |
| `../test-support/native-input-history/README.md`, `native-accepted-input-history.integration.test.ts` | Modify | D-5 |
| `components/runList/__tests__/RunListRow.agent.spec.ts`, `components/workspace/history/__tests__/AgentRunTaskRowsDisclosure.spec.ts` | Modify | D-5: only the mock of `agentRunCollaborationChildHydration` goes |
| `tests/e2e/helpers/mobile-demo-probe-support.mjs` | Modify | D-6 |
| `tests/e2e/phone/mobile-demo-crawl-probe.mjs` | Modify | D-6: some runs have messages |
| `tests/e2e/app-pages/application-chat-message-box-probe.mjs` | Modify | D-7 |

## Legacy Removal Policy And Plan (Mandatory)

- Compatibility wrappers or fallbacks kept: `None`

| Item to remove | Why | Replaced by |
| --- | --- | --- |
| The registered-Team shortcut in both methods | It is the fault | The running-Team check |
| The suite's old fixture and hydration use, and its `NATIVE_INPUT_CAPTURE_DIR` output | They drive removed modules | The run's stream |
| Two mocks of a removed module | Dead: the module does not exist | Nothing |

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Decision |
| --- | --- |
| Refuse with a clearer sentence and keep the shortcut | `Rejected`: the message would still be lost |
| Allow 1 px in the message box check | `Rejected`: 1 px is the fault it looks for, and where scrollbars take no width nothing else shows it |

## Concrete Examples / Shape Guidance

D-1, D-3 (`team-run-service.ts`):

```ts
const active = this.getActiveTeamRun(normalized);
if (active) return active;
const refused = await this.restoreRefusal(normalized);
if (refused) return refused;
try { return await this.restoreTeamRun(normalized); }                       // waits for a stop in progress
catch (error) { return this.getActiveTeamRun(normalized) ?? unrestorableRoot({ … }); }

// resolveManagedTeamRun
return this.getActiveTeamRun(normalized)
  ?? this.restoreTeamRun(normalized).catch(() => this.getActiveTeamRun(normalized));

// terminateTeamRunAsOwner, after an accepted stop: first the end, then the failed turns
await this.catalog.recordTeamRunTerminated({ teamRunId });
if (!unit) await this.turnFailureStops.record({ kind: "agent_team", runId: teamRunId });
```

D-2 (`compose-agent-org-containers.ts`): a registered unit is taken as it is; `restore` applies only to one that is not registered.

```ts
team: async (teamRunId, restore) => input.teamRuns().getManagedTeamRun(teamRunId)
  ?? (restore ? await input.teamRuns().resolveManagedTeamRun(teamRunId) : null),
```

Its comment says why: the Org is still live while it stops, so a unit restored then would run on in a stopped Org.

D-4: after `update_task`, poll node B's `memory/team_run_history_index.json` until the row of `research_team_77aa` has a `terminatedAt`, at most 30 s, failing with a sentence that names the Team. That row is the last thing the stop writes. No known difference is added.

D-6 (`mobile-demo-probe-support.mjs`):
- The one sentence is written out whole in the support file, with its source: "When you finish, or need something you can't get yourself, tell that agent using send_message_to". It is taken out of the text before the words are looked for. `can't` stays in `BAD`. If the sentence changes, the check reports it again.
- A text under 40 characters is a finding unless the page shows `[data-testid="mobile-run-activity-row"]` or `[data-testid="mobile-messages-empty"]`.
- The crawl counts runs whose Messages view shows `[data-testid="mobile-team-message-row"]` and expects at least one, so the demo cannot lose all its messages unseen.

D-7: the default is the installed Chrome, found as `mobile-demo-probe-support.mjs` finds it; `--browser-executable` and `PLAYWRIGHT_CHROME_EXECUTABLE_PATH` still come first and Playwright's browser last. After the launch the probe reads `browser.version()`; below 147 it stops with "needs Chromium 147 or newer (found …): older ones draw the box one device pixel too low at 0.91; the desktop app ships 148". The header's Prerequisites say so.

## Tests

| Where | Case | Proves |
| --- | --- | --- |
| `root-restore-admission.test.ts` | A registered Team that is not running: `restoreForInput` restores and returns the new Team, never the stopping one | AC-001 |
| The same | The same for `resolveManagedTeamRun`; and when a concurrent restore won, the Team it made | AC-002 |
| The same | The stop records the end before it notes failed turns | AC-001 |
| `agy-stop-waiting-messages.e2e.test.ts` (its CLI ends slowly already) | A Team is ended and, while it is ending, two messages are sent: both are answered in the same run, no error frame, one program at a time, the stop succeeds, the row has no end time | AC-001 |
| `probes/message-while-stopping.probe.ts`, Org cases, run once | The same answers as on the base (INV-11) | D-2. No lasting test: it would hold on to the fault that FU-001 repairs |

- The new cases must fail on the base code (run them once without D-1).
- D-6: plant the three faults of AC-006 once and record that each is reported; do not commit them.
- Group Evaluation (TESTING.md) for each group these files belong to.

## Change / Refactor Sequence

1. The failing unit and end-to-end cases, then D-1 to D-3.
2. D-4, then story §5.1 with the ordinary CLI and with `probes/slow-stop-agy.sh`.
3. D-5, D-6, D-7, each with its command. 4. The migration tests once, unchanged (D-8).

## Key Tradeoffs

- A message to a stopping Team is not acknowledged until the stop ends (some seconds with a slow program), as in a single agent's run today.
- The driver now fixes the order in S19, so the race itself is covered by the new cases, not by the story.

## Risks

- A stop that never ends keeps the message waiting; the server already kills a program that does not end in time.
- The story was not run on the Linux computer; the slow CLI stands in for it.

## Design Walk (Mandatory)

| Walk | Result | Notes |
| --- | --- | --- |
| UC-001, normal | `Pass` | INV-12 |
| UC-001, two messages | `Fixed` | The second restore is refused with "already managed"; both methods then take the running Team. Without that, `resolveManagedTeamRun` would answer `null` |
| UC-001, the stop fails | `Pass` | The restore tries the stop again, then today's refusal |
| UC-001, interrupt or approval while stopping | `Pass` | `getActiveTeamRun` answers none; nothing is restored |
| UC-002 | `Pass` | One method, same rule; `interrupt` and `terminate` do not use it |
| UC-003 | `Pass` | Closed in the index before the stop; the lead's message restores the Team, its report is refused |
| An Org that stops | `Fixed` | D-1 alone changed it (INV-12); D-2 keeps it (INV-15) |
| End and start records | `Fixed` | D-3 |
| UC-004 to UC-007 | `Pass` | INV-25, INV-26, INV-44, INV-20; D-6 by its planted faults |
| Overlap, dependencies, removals | `Pass` | |

## Guidance For Implementation

- Reproduction: `probes/message-while-stopping.probe.ts` (run as its header says; its clean-up line exits 1 by itself) and `probes/slow-stop-agy.sh`.
- Item 2: apply only the `test-support/native-input-history/` part: `git apply --include='test-support/native-input-history/*' <patch>`, the Task attachment `ctx_9a110359b730__baseline-fixes-not-in-912.patch`. The patch's other parts belong to other tickets.
- Run server-starting checks through `probes/check.sh`. `pnpm build:mobile-web --demo` precedes the demo command.
- The build leaves untracked `dist/` folders and `autobyteus-web/test-results/`; do not commit them.
