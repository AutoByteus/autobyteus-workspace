# Design Spec

## Solution And Approval Basis

- Current solution revision ID: SR-002
- Approved requirements baseline: SR-001, approved by the Solution Designer within the direction (user informed, 2026-12-25)
- User approval of the design: `Not required`
- Design status: `Ready`
- Investigation notes: `investigation-notes.md`
- Authorities read (2026-12-25): `references/design-principles.md`; the repository's `DESIGN.md` and the form of `docs/design-cases.md`
- Conflicts with the general principles: none

## Current-State Read

The page keeps one context and one stream per open run. The stream tells the run's status, its events and its end. Every 5 s the page also reads the run list, and `reconcileDiscoveredActiveRuns` (`autobyteus-web/stores/runHistoryLoadActions.ts:281`) brings the open contexts in line with it. It asks one question, "is this run listed as active?", and treats every No as "stopped": it closes the stream and writes Offline. But No has two reasons: the list says the run is not active, or the list does not hold the run at all. An application's run is normally not held.

## Task Size And Architectural Risk (Mandatory)

- Task size: `Small`. One rule in one function, one small shared helper, tests and docs, all in `autobyteus-web`.
- Architectural risk: `Low`. No contract, stored data, security, server or ownership change; the rule becomes what Teams and Orgs already follow; tried on the real system (R1-R6).
- Escalation trigger: a need to change what the server lists or what a stream sends, or a run that ends without its stream saying so.

## Architecture Investigation Evidence

| Source | Observation | Design Decision Supported | Remaining Uncertainty |
| --- | --- | --- | --- |
| Investigation notes, R1-R6 on the base | The refresh turns working, unlisted runs Offline and closes their streams | The rule is the cause | None |
| Same, trial patch | Skipping unlisted single runs makes R1, R3, R4 right and leaves R2, R5, R6 as they were | D-1 | None |
| `agent-stream-handler.ts:271-284`, `application-run-stream-sessions.ts:59` | A stream reports its run's end | An unlisted run does not need the list to turn Offline | Shown by AC-003 |
| `runHistoryLoadActions.ts`, Team loop | An unlisted Team without a connected stream is written Offline | D-2 | Read, not reproduced |

## Intended Change

The run list decides only about the runs it holds. An open run or Team that is missing from the read keeps its status and its stream; its own stream tells its state.

## Change Scope (Mandatory)

- In scope: UC-001, 002, 004, 005, 006; the refresh rule in `runHistoryLoadActions.ts`, one helper, their tests, two docs, one design case.
- Derived consumers: N/A, no structure changes. The list's rows read the contexts' status and so become right with them.
- Deliberately left alone: the server and which runs it lists; the streams and their reconnection; the opening of runs; the row's controls (Stop is approved, autobyteus-80 REQ-007); the other places that flatten one group's run IDs.
- Follow-ups: FU-001, FU-002.

## Terminology

*Listed*: held by the run list's last read (`store.workspaceGroups`), active or not.

## Use Cases And Production Paths (Mandatory)

| UC ID | Status | Current Production Path (Evidence) | Target Production Path | Spine IDs |
| --- | --- | --- | --- | --- |
| UC-001, 002, 006 | Changed | open -> context + stream; refresh -> not listed as active -> stream closed, Offline (R1, R3, R4) | refresh -> not listed -> left alone; the stream goes on | DS-001, DS-002 |
| UC-003 | Passing through | run ends -> its stream sends the stopped status -> Offline | Same; now the only path for an unlisted run | DS-002 |
| UC-004 | Changed | open again -> the stream's snapshot; the next refresh writes Offline | open again -> snapshot; the refresh leaves it | DS-001, DS-002 |
| UC-005 | Changed | refresh -> not listed -> stream connected: left; otherwise Offline | not listed -> left alone in both | DS-001, DS-002 |
| UC-007 | Passing through | refresh -> listed, not active -> stream closed, Offline or Error | Same | DS-001 |
| UC-008, 009 | Passing through | activation pending, delegated and new runs are skipped; active ones are loaded and connected | Same | DS-001 |

## Relevant Supplemental Task Artifacts

`probes/app-run-status-repro.mjs` and `evidence/` (investigation notes, inventory).

## Task Design Health Assessment (Mandatory)

- Change posture: `Bug Fix`
- Current design issue found: `Yes`
- Structural triggers:
  - Behavior by absence (Principle 8) fires: "missing from the list" counts as "stopped". Response: the rule names the listed runs and acts only on them.
  - Derived data (Principle 14) fires: the listed run IDs are already computed in `topLevelRunSources.ts:17-18`. Response: one helper for the agent runs, beside the one that exists for Teams.
  - Ruled out: data contract, persisted data, new owner, new dependency.
- Deliberate deviations: `None`
- Root cause classification: `Missing Invariant`. The owner is right; it did not keep to what its source can say.
- Refactor needed now: `No`. The file is at 496 lines and stays within 500.
- Evidence: R1, R3, R4 and the trial patch.

## Data Contract

`Not Affected`: nothing stored or exchanged changes.

## Persisted Data / State Transition Decision

`Not Affected`.

## Data-Flow Spine Inventory

| Spine ID | Scope | Use Case(s) | Attached At | Start | End | Governing Owner | Why It Matters |
| --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary End-to-End | all | - | The 5 s list read | The open contexts of listed runs | `reconcileDiscoveredActiveRuns` | Holds the fault |
| DS-002 | Return-Event | UC-001 to 006 | the open run | The run on the node | Its context's status and messages | The run's stream (`AgentStreamingService`, `TeamStreamingService`) | The source for an open run |

**Area:** `runHistoryLoadActions.ts`, `runHistoryStoreSupport.ts`, `topLevelRunSources.ts`, `agentRunStore.ts`, `agentTeamRunStore.ts`, `delegatedRunsStore.ts`.

- DS-001: `List read -> store.workspaceGroups -> reconcileDiscoveredActiveRuns -> agentRunStore / agentTeamRunStore -> context`
- DS-002: `Run on the node -> stream session -> streaming service -> context -> header and list row`

## Spine Narratives

| Spine ID | Short Narrative | Governing Owner |
| --- | --- | --- |
| DS-001 | After each read, a listed run that is active is loaded and connected; a listed one that is not active is closed and reads Offline. An open run the read does not hold is not touched. | `reconcileDiscoveredActiveRuns` |
| DS-002 | The stream's snapshot sets the status at each connect, each change follows, and the run's end sends the stopped status. A lost connection comes back by its own reconnection. | The run's stream |

## Ownership Map

```text
reconcileDiscoveredActiveRuns (autobyteus-web/stores/runHistoryLoadActions.ts; existing, modified)
- Decides: Now: that every open run not listed as active has stopped.
           After: what happens to open runs the list holds; nothing about others.
- Holds or writes: Offline/Error on listed runs that are not active
- Starts: streams of listed active runs
- Does not own: the state of a run the list does not hold (its stream)

flattenWorkspaceAgentRuns (autobyteus-web/stores/runHistoryStoreSupport.ts; planned)
- Decides: which agent runs a list read holds, beside flattenWorkspaceTeamRuns
- Used by: reconcileDiscoveredActiveRuns, topLevelRunSources
- Does not own: which of them are active, or shown
```

## Existing Capability / Subsystem Reuse Check

| Need | Existing Holder Found | Decision |
| --- | --- | --- |
| Listed Team run IDs | `flattenWorkspaceTeamRuns`, `runHistoryStoreSupport.ts:10` | Reuse |
| Listed agent run IDs, whole list | Inline in `topLevelRunSources.ts:17` | Extract beside the Team one, used by both |
| Proof that a run stopped | The retired-runs store | Not usable: switching "Show application runs" off retires a run that still works |

## Ownership Overlap Check (Mandatory)

| Pass | Item | Owners | Verdict | What Changes |
| --- | --- | --- | --- | --- |
| 1 | Status of an open, unlisted run | The refresh, and the run's stream | One owner: the stream | The refresh no longer writes it |
| 1 | Status of an open, listed run | The stream; the refresh when the row is not active | Unchanged, as autobyteus-541 and -461 decided | - |

## Dependency Rules

`runHistoryLoadActions.ts` and `topLevelRunSources.ts` import `runHistoryStoreSupport.ts`, as they do now. No new edge.

## Interface Boundary Mapping

| Interface | Subject | Responsibility | Identity |
| --- | --- | --- | --- |
| `flattenWorkspaceAgentRuns(groups)` | Agent runs of a list read | Returns the rows; no filter | rows with `runId` |

## Target Subsystem / Folder / File Mapping

| Path (under `autobyteus-web/` unless said) | Change | Responsibility |
| --- | --- | --- |
| `stores/runHistoryLoadActions.ts` | Modify | D-1, D-2; at most 500 lines |
| `stores/runHistoryStoreSupport.ts` | Modify | `flattenWorkspaceAgentRuns` |
| `stores/topLevelRunSources.ts` | Modify | Uses the helper |
| `stores/__tests__/collaboration/delegatedRunsNotListed.spec.ts` | Modify | Third test to the approved behavior |
| `stores/__tests__/run-history/runHistoryReconcileUnlistedRuns.spec.ts` | Add | The rule, both kinds (cases below) |
| `docs/agent_execution_architecture.md` | Modify | The rule, at "A history refresh of a run or Team whose context already exists changes no status" |
| `docs/applications.md` | Modify | "Runs An Application Started": true status although the run is not listed |
| `docs/design-cases.md` (repository root) | Modify | Case 70, written with this design |
| `stores/agentRunStore.ts`, `agentTeamRunStore.ts`, `delegatedRunsStore.ts` | Keep | - |

## Legacy Removal Policy (Mandatory)

- Compatibility wrappers, dual paths or fallbacks kept: `None`

## Removal / Decommission Plan (Mandatory)

| Item To Remove | Why It Becomes Unnecessary | Replaced By |
| --- | --- | --- |
| The `runId.startsWith('temp-')` check in the single-run loop | A new, not started run is never in the server's list | The listed check |
| The inline flattening for `listedAgentRuns` in `topLevelRunSources.ts` | - | `flattenWorkspaceAgentRuns` |

## Backward-Compatibility Rejection Log (Mandatory)

`N/A`: a corrected rule, no old path.

## Concrete Examples / Shape Guidance

D-1, single runs. The delegated and activation checks stay as they are:

```ts
const listedAgentRunIds = new Set(flattenWorkspaceAgentRuns(store.workspaceGroups).map((run) => run.runId.trim()));
...
for (const [runId, context] of agentContextsStore.runs.entries()) {
  // The list speaks only about the runs it holds: any other open run's own stream tells its state (autobyteus-69).
  if (!listedAgentRunIds.has(runId) || activeAgentRunIds.has(runId)) continue;
```

D-2, Teams, with `flattenWorkspaceTeamRuns`: `if (!listedTeamRunIds.has(rootTeamRunId) || activeTeamRunIds.has(rootTeamRunId)) continue;`. The `isTeamStreamReady` check stays for listed Teams.

| Topic | Good | Avoided | Why |
| --- | --- | --- | --- |
| What a missing row means | "the list says nothing about this run" | "the run has stopped" | The list leaves runs out for six reasons, none of them "stopped" |
| Scope of the rule | Any unlisted run | A check for applications' runs | The user's own runs fail the same way (R4) |

Tests to add: an unlisted run and an unlisted Team (stream connected or not) keep status and stream; a listed run and Team that are not active read Offline, Error stays Error, and the run's stream is closed; a delegated run that is also listed as not active is left alone (its check now matters only then); a new `temp-` run is left alone.

## Change / Refactor Sequence

Helper and its two users, the rule, tests, docs. Then the probe R1-R6.

## Key Tradeoffs

- **Not chosen: keep every single run whose stream is connected, as for Teams.** It would also change listed runs: each run the list ever loaded would keep a connection after it stopped.
- **Not chosen: the server lists opened application runs, or answers for them.** It would undo the user's setting or need a new API, and the stream already answers.

## Risks

- **A connection that stays (accepted).** An unlisted run keeps its stream after it ended, until the page is loaded again. That needs a run the user opened from an application, or one that six newer runs pushed out while it worked. These are few, and Teams do so today.
- An unlisted run now depends on its stream to turn Offline. The server sends that for both kinds of run; AC-003 shows it.

## Design Walk (Mandatory)

| Walk | Result | What Failed And What Changed |
| --- | --- | --- |
| UC-001, 002, 004, 006 | Pass | Tried on the real system except UC-004's reopening (AC-004) |
| UC-003 | Pass | The end comes by the stream; the user's Stop writes Offline itself |
| UC-005 | Fixed | The Team loop still turned an unlisted Team Offline during a connection loss: D-2 added |
| UC-007, 008, 009 | Pass | The delegated check stays: it covers a delegated run that is also listed |
| "Show application runs" switched off while an application's run is open | Pass | The run leaves the list and stays right in its view |
| Overlap check, dependencies, inventory | Pass | - |

## Guidance For Implementation

- Reproduction to start from: `probes/app-run-status-repro.mjs`, command in the investigation notes. On the base R1, R3 and R4 show Offline while the run works; after the change all six must match.
- `autobyteus-application-backend-sdk/dist/` and `autobyteus-application-sdk-contracts/dist/` are build output in the worktree: do not commit them.
