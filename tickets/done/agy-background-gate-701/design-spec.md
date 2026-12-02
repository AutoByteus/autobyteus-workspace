# Design Spec

## Solution And Approval Basis

- Current solution revision ID: `SR-003` (DEC-005 start bound; M2 revised)
- Approved requirements baseline: `requirements-doc.md` SR-001 (REQ-001..007, AC-001..009), approved by the Solution Designer within the direction, user informed 2026-12-02
- Behavior-defining supplements: idle-shutdown-background-tasks requirements SR-003 (the original ACs, unchanged)
- User approval of the design: `Not required` (the Task does not ask for it; test code only)
- Design status: `Ready`
- Canonical investigation-notes path: `tickets/in-progress/agy-background-gate-701/investigation-notes.md`
- Authorities read (2026-12-02): `references/architecture-design.md`, `references/design-principles.md`, `DESIGN.md` (repository root), `TESTING.md`; `references/design-examples.md`: not used
- Project design-principle conflicts or discrepancies: none. One note (SR-002, DEC-005): TESTING.md's start rule (20) is for heavy runs (`test:unit`, an E2E folder, a build, a probe); a single gated live file is not one, so its start bound is the Task's 40.

## Current-State Read

Both live gates build a Team (Claude `/coordinator`, `/worker` on the gate's runtime) and have the coordinator `delegate_task` to `/worker`. Since autobyteus-461 a delegated copy is a run of its own and delegation to a member of one's own Team is refused (`catalog-delegation.ts:102-108`), so no copy is made; the gates also wait for the removed `TASK_EXECUTION_STARTED` and read the child from the Team stream (investigation notes, Source Log). The product rule itself sits in two places: `AgentRunTermination.tryPrepareIfQuiescent` refuses an idle shutdown while the backend reports a running background task (`agent-run-termination.ts:80-83`), and `DelegatedRunIdleShutdown.watch` re-arms the grace timer when a background task ends (`delegated-run-idle-shutdown.ts:50-53`). Nothing in the product changes here.

## Task Size And Architectural Risk (Mandatory)

- Task size: `Small`
- Size rationale: two gated live E2E files rewritten around one new test helper; no product source, contract, API, persistence or workflow.
- Architectural risk: `Low`
- Risk rationale: test code only; the gates read existing routes (`runTree`, `/ws/agent/<id>`, `/ws/run-status`); temporary mutations are never committed.
- Escalation trigger: a gate red on unmutated code for a product cause (REQ-006: stop, report urgent product defect); a premise ASM-001/ASM-002 false (the copy is not on the gate's runtime, or its tools need approval): report to the Solution Designer as a Design Impact before working around it.

## Architecture Investigation Evidence

| Source | Path | Observation | Decision Supported | Uncertainty |
| --- | --- | --- | --- | --- |
| Refusal | `catalog-delegation.ts:102-108` | Own-Team target refused before placement | Delegate to a catalog agent outside the delegator | None |
| Catalog placement | `catalog-delegation.ts:120-133`; `collaboration-root-harness.ts:29` | `/` + `segment(name)` of a listed definition makes a fresh copy | Address the worker by its catalog address | None |
| Launch base | `collaborator-launch-resolver.ts:367-370` | Copy's workspace and `autoExecuteTools` from the launch base | Delegator runs with `autoExecuteTools: true` and a temp workspace | ASM-002, asserted by the run |
| Runtime of the copy | `collaborator-entry-builder.ts:102` (`agentDefault` from `defaultLaunchConfig`) | A definition's default runtime and model feed the copy's launch | Worker definitions carry `defaultLaunchConfig` | ASM-001, asserted (AC-001) |
| Copy reads | `run-tree-delegated.ts`; `run-status-service.ts`; `task-copy-idle-lifetime.e2e.test.ts:122,348-349` | Tree row under the delegator; statuses on `/ws/run-status` by run ID | Reuse these reads | None |
| Rule points | `agent-run-termination.ts:80-83`; `delegated-run-idle-shutdown.ts:48-55` | The two halves of the rule | Mutations M1, M2 | None |
| Re-arm path (SR-003, IR-001) | `lifecycle-status-event-transformer.ts:53` (a canonical `AGENT_STATUS` before every backend event); `task-execution-idle-shutdown-schedule.ts` `arm` (replaces the pending timer); `delegated-run-idle-shutdown.ts:48-51` | A task's end reaches the idle schedule first as `AGENT_STATUS` idle (`background_tasks_running` 0), which re-arms; the `BACKGROUND_TASK_UPDATED` branch (52-55) re-arms a second time. Read; confirmed by IMP-11 (green under the first M2) | M2 must remove the re-arm on both paths | None |
| 688 overlap | `codex/conversation-order-688-api-e2e` (unmerged) | Same two files edited there; 688 changes Team/member streams | Standalone root so the gate does not read Team or member streams | Merge conflict (test-only) |

## Intended Change

Rewrite both live gates so that a standalone Claude agent (the delegator) delegates to a catalog worker agent on the gate's runtime, find the copy in the delegator's run tree, read the copy's own stream and its `/ws/run-status` statuses, keep the original assertions, and prove each gate red on base, green on the change, and red under mutations of the rule.

## Change Scope (Mandatory)

- In scope: UC-001, UC-002, UC-003. Test code under `autobyteus-server-ts/tests/e2e/`: the two gate files and one new helper.
- Derived consumers: `N/A` (no stored or shared product structure changes).
- Deliberately left alone: all product source (the two rule points are only mutated temporarily for AC-007/AC-008 and reverted); `task-copy-idle-lifetime.e2e.test.ts` (scripted proof, already current); the collaboration contract; 688's suites; 546 Round C.
- Follow-ups: FU-001 (autobyteus-702), FU-002 (autobyteus-706), FU-003 (redundant re-arm branch, product cleanup).

## Relevant Behavior And Production-Path Map (Mandatory)

| Behavior ID | Kind | Requirement / AC IDs | Trigger | Existing Behavior | Change / Preserved | Target Path / Spine |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001 | Contract | REQ-001, AC-001 | `delegate_task` | Own-Team target refused | Preserved; gates use a catalog target | DS-001 |
| BEH-002 | System | REQ-003, REQ-004, AC-002..AC-008 | Copy idle with a running background task; task ends | Kept while running; re-armed after end | Preserved; proven live | DS-002 |
| BEH-003 | Contract | REQ-002, AC-001 | Reading a delegated copy | Tree, own stream, run-status | Gates use them | DS-001, DS-003 |

## Relevant Supplemental Task Artifacts

| Artifact | Purpose | IDs | Relationship | Status |
| --- | --- | --- | --- | --- |
| Task context `FU-agy-delegated-background-self-target.log` | AGY red evidence | AC-006 | Red half of red-to-green for UC-001 | Evidence |

## Task Design Health Assessment (Mandatory)

- Change posture: `Bug Fix` (test defect: gates that cannot pass)
- Current design issue found: `Yes`, in test code: two near-identical live harnesses (≈100 lines each of server/run setup, socket collection, `until`, child status reads), both stale the same way.
- Structural triggers: **Repeated coordination / reusable structure** (Principle 11): the delegated-copy setup and reads repeat across the two gates and will change together (they broke together) → one helper file owns them. **Several kinds or forms** (Principle 1): two runtimes (AGY, Claude) with different background-task semantics (AGY: no turn after an exit; Claude: a turn after completion) → the helper owns only the copy's creation and reads; each gate keeps its runtime-specific steps and assertions. **Empty indirection**: the helper is not a wrapper of one owner; it combines GraphQL setup, the run tree, two sockets and the wait into one capability two gates use (not empty). Others (Data contract, Persisted data, Hidden dependency): do not fire, no product structure touched.
- Deliberate deviations: none.
- Root cause classification: `Legacy Or Compatibility Pressure` in test code (the gates kept the pre-461 delegation and event shape).
- Refactor needed now: `Yes` (the shared helper, within this change).
- Evidence: investigation notes Source Log rows 2-3.
- Design response: below.
- Intentional deferrals: none.

## Terminology

- **Delegator**: the standalone Claude agent run the test starts; it calls `delegate_task`. (Was "coordinator" in the old gates; there is no Team any more.)
- **Copy** / **delegated copy**: the delegated run of the catalog worker definition (Collaboration Model; GLOSSARY "delegated run").
- **Worker definition**: the catalog agent definition the delegator delegates to.

## Legacy Removal Policy (Mandatory)

- Obsolete paths in scope: the Team setup (`createAgentTeamDefinition`, `createAgentTeamRun`, `getTeamRunResumeConfig` member lookup), `TASK_EXECUTION_STARTED` waits, reads of the child from the Team stream, `TEAM_COMMUNICATION_MESSAGE` report detection, `/coordinator` addressing in both gates.
- Compatibility wrappers kept: `None`.

## Data Contract

`Not Affected`: test code reads existing shapes only.

## Persisted Data / State Transition Decision

`Not Affected`: no persisted product data; each run uses a temp app-data dir.

## Data-Flow Spine Inventory

| Spine ID | Scope | Behavior IDs | Start | End | Governing Owner | Why It Matters |
| --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary End-to-End | BEH-001, BEH-003 | Gate sends the delegation instruction | Copy's run ID known, its streams open | New helper | A real copy exists (AC-001) |
| DS-002 | Primary End-to-End | BEH-002 | Copy starts a background task and goes idle | Copy `offline` after the task end | Product (`DelegatedRunIdleShutdown`, `AgentRunTermination`); observed by the gate | The rule under test |
| DS-003 | Return-Event | BEH-003 | Copy's frames and statuses | Gate's collected frames | Helper | What the assertions read |

## Primary Execution Spine(s)

- DS-001: `Gate → GraphQL createAgentDefinition (delegator, worker with defaultLaunchConfig) → createAgentRun (delegator, Claude) → /ws/agent/<delegator> SEND_MESSAGE "call delegate_task {recipient_address: /<worker>}" → delegator's delegate_task → catalog placement → delegated copy → runTree(agent, delegator) row → /ws/agent/<copy> + /ws/run-status SUBSCRIBE`
- DS-002 (product, observed): `Copy's turn starts a background task → turn ends (status idle) → DelegatedRunIdleShutdown arms grace → fire → AgentRunTermination.tryPrepareIfQuiescent refuses (task running) → task ends (BACKGROUND_TASK_UPDATED completed) → re-arm → fire → shutdown (status offline)`

## Spine Narratives (Mandatory)

| Spine | Narrative | Main Nodes | Owner | Off-Spine |
| --- | --- | --- | --- | --- |
| DS-001 | The gate makes a delegator and a worker definition, starts the delegator, tells it to delegate exactly once, then waits until the delegator's run tree shows one delegated copy and checks that copy's runtime. It opens the copy's own stream and subscribes to its statuses. A failure message carries the delegator's tool steps (from the delegator's own stream). | Delegator, catalog placement, copy | Helper `delegated-copy-live-gate.ts` | Test vault, temp dirs |
| DS-002 | The copy's runtime reports a running background task; the copy goes idle; one grace period passes without a shutdown; the task ends; one grace period later the copy goes offline. The gate measures these times. | Copy, idle schedule, termination | Product | — |

## Spine Actors / Main-Line Nodes

Gate file (per runtime) → helper (copy creation and reads) → server (GraphQL, `/ws/agent`, `/ws/run-status`) → delegator run → copy run.

## Ownership Map

- **Helper `delegated-copy-live-gate.ts`**: owns DS-001 and DS-003: creating the two definitions (names unique per run), the delegator run, sending the delegation, finding the copy in the tree (asserting exactly one, delegator = the delegator's agent run, runtime = expected), opening and collecting the copy's stream frames (SEGMENT batches unpacked with `agentStreamFramesOf`) and its statuses from `/ws/run-status` (snapshot and changes, by its run ID, as `task-copy-idle-lifetime.e2e.test.ts:348-349` does), sending a message to the copy on its own stream, the delegator's frames (for its received report and failure messages), a labelled `until` with bounded limits (TESTING.md Rule 12), and closing its sockets and deleting the definitions it made.
- **Each gate file**: owns its server start and credentials (vault, `CLAUDE_CONFIG_DIR`, grace setting), its runtime-specific instructions, the background-task steps, timings, evidence JSON and assertions (REQ-003, unchanged in strength).

## Thin Entry Facades / Public Wrappers

None.

## Removal / Decommission Plan (Mandatory)

| Item | Why Unnecessary | Replaced By | Notes |
| --- | --- | --- | --- |
| Team definition/run setup and `getTeamRunResumeConfig` member lookup in both gates | No Team: standalone delegator | Helper `startDelegatedCopy` | Both files |
| `TASK_EXECUTION_STARTED` waits | Event removed by 461 (Dead: no server emitter; `grep -rn TASK_EXECUTION_STARTED src` finds none, check at implementation) | Run tree row | Both files |
| Child reads from the Team stream (`AGENT_STATUS`, `BACKGROUND_TASK_UPDATED` filtered by `agent_run_id`) | Copy is its own run | Copy's own stream + `/ws/run-status` | Both files |
| `TEAM_COMMUNICATION_MESSAGE` report detection (Claude gate) | No Team | The delegator's own stream: the received message from the copy containing the token (TESTING.md Rule 12: the receiver's own conversation) | Claude gate |
| Imports only the removed code used (`flattenE2eConfiguredAgentExecutions`, `E2E_TEAM_RUN_RESUME_CONFIG_DOCUMENT`, `useStandaloneClaudeCli` if the api-key mode makes it unnecessary) | Unused after the rewrite | — | Remove what becomes unused |

## Return Or Event Spine(s)

DS-003: `copy's AgentRun events → /ws/agent/<copy> frames (BACKGROUND_TASK_UPDATED, SEGMENT_CONTENT) and RunStatusService → /ws/run-status (RUN_STATUS_SNAPSHOT, RUN_STATUS_CHANGED) → helper collectors (receivedAt stamped) → gate assertions`.

## Bounded Local / Internal Spines

N/A.

## Off-Spine Concerns Around The Spine

| Concern | Spines | Serves | Responsibility | Why | Risk If Misplaced |
| --- | --- | --- | --- | --- | --- |
| Test vault and Claude isolation | DS-001 | Gate files | `initializeLiveServerVault`/`closeLiveServerVault`, `requireLiveCapability(ctx, "provider.anthropic.api-key")`, throwaway `CLAUDE_CONFIG_DIR`, `CLAUDE_AGENT_SDK_AUTH_MODE=api-key` (as `lost-session-renewal-live` and 688's version) | TESTING.md | In the helper it would hide per-gate gates |
| AGY process check | DS-002 | AGY gate | `agyPidsOf(copyRunId)` (existing) | AC-002 same process | — |

## Ownership Boundaries

The gates reach the product only through its public surfaces (GraphQL, WebSockets). The helper is the one place that knows how a delegated copy is found and read; gate files do not open sockets or read the tree themselves.

## Boundary Encapsulation Map

| Boundary | Encapsulates | Callers | Forbidden Bypass | Fix If Thin |
| --- | --- | --- | --- | --- |
| Helper `startDelegatedCopy` | Definitions, delegator run, delegation, tree lookup, sockets, status folding | Both gates | A gate opening its own copy socket or reading the tree beside the helper | Add the read to the helper |

## Dependency Rules

- Gates → helper → existing helpers (`run-tree-delegated.ts`, `agent-stream-frames.ts`, `websocket-command-helpers.ts`, `collaboration-root-harness.ts` `segment`) → server public surfaces. No import of product internals beyond what the gates already import (grace setting key, app config, server start).
- The helper receives the server URL, the GraphQL function and the runtime settings as arguments (Principle 16); no globals.

## Interface Boundary Mapping

| Interface | Subject | Responsibility | Identity Shape | Notes |
| --- | --- | --- | --- | --- |
| `startDelegatedCopy({ url, graphql, workspaceRootPath, delegator: { model }, worker: { runtimeKind, model, instructions }, delegation: { description } })` | A delegated copy of one catalog worker, made by one standalone delegator | DS-001 | Returns `{ delegatorRunId, copyRunId, copyFrames, copyStatuses(), delegatorFrames, sendToCopy(text), until(probe, label, ms), close() }` | Exact names are the implementer's |

## Interface Boundary Check

| Interface | Singular | Explicit Identity | Risk | Action |
| --- | --- | --- | --- | --- |
| `startDelegatedCopy` | Yes | Yes (agent run IDs only) | Low | — |

## Main Domain Subject Naming Check

| Subject | Name | Natural | Same Meaning Everywhere | Drift | Action |
| --- | --- | --- | --- | --- | --- |
| The test's root agent | delegator | Yes | Yes (Collaboration Model) | Old "coordinator" implied a Team | Rename in both gates |
| The delegated run | copy | Yes | Yes (both gates, 461 docs) | — | — |

## Existing Capability / Subsystem Reuse Check

| Need | Existing | Decision | Why |
| --- | --- | --- | --- |
| Find the copy | `run-tree-delegated.ts` `delegatedRunsTree` | Reuse | Product tree as every view reads it |
| Frame unpacking, CONNECTED | `agent-stream-frames.ts` | Reuse | — |
| Catalog address | `collaboration-root-harness.ts` `segment` | Reuse | — |
| Copy statuses | pattern in `task-copy-idle-lifetime.e2e.test.ts:348-349` | Reuse the pattern (inline in the helper) | Not exported today; extracting it from that suite is out of scope |
| Sending a message | `websocket-command-helpers.ts` `sendE2eSendMessageCommand` | Reuse | — |

## Subsystem / Capability-Area Allocation

| Area | Owns | Spines | Decision |
| --- | --- | --- | --- |
| `tests/e2e/helpers/` | Delegated-copy live harness | DS-001, DS-003 | Create one file |
| `tests/e2e/runtime/` | The two gates | DS-002 | Modify |

## Final File Responsibility Mapping

| File | Owner | Concern | Why One File |
| --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/helpers/delegated-copy-live-gate.ts` (new) | Helper | DS-001, DS-003 | One capability, two consumers |
| `autobyteus-server-ts/tests/e2e/runtime/agy-delegated-background-task.e2e.test.ts` | AGY gate | UC-001 assertions | Existing file |
| `autobyteus-server-ts/tests/e2e/runtime/claude-delegated-background-task.e2e.test.ts` | Claude gate | UC-002 assertions | Existing file |

Each stays well under 500 lines.

## Target Subsystem / Folder / File Mapping

As above; no folders added.

## Concrete Examples / Shape Guidance

| Topic | Good | Bad / Avoided | Why |
| --- | --- | --- | --- |
| Delegation target | delegator instruction: `Call delegate_task exactly once with {"recipient_address":"/<segment(worker name)>","description":"…"}` | `"/worker"` of the delegator's own Team | The refusal (BEH-001) |
| Finding the copy | `until(() => one(delegatedRunsTree(graphql, "agent", delegatorRunId).taskExecutions))`, then `expect(copy.launch.runtimeKind).toBe("antigravity_cli")` | Waiting for `TASK_EXECUTION_STARTED` | Removed event |
| Claude report | the copy sends with `send_message_to {"target_agent_run_id":"<delegatorRunId>","content":"<token>"}`; the gate waits for the token in the delegator's own stream frames | `TEAM_COMMUNICATION_MESSAGE` | Receiver's own conversation (Rule 12) |
| Mutation M1 (temporary) | `agent-run-termination.ts`: drop the `runningBackgroundTaskCount(...) > 0` clause | Committing it | AC-007; reverted, diff kept in evidence |
| Mutation M2 (temporary; revised SR-003) | `delegated-run-idle-shutdown.ts` `watch`: drop the `BACKGROUND_TASK_UPDATED` branch **and** make the status branch arm only on a change into a quiet status (keep the last normalized status; arm when the previous one was `running`/`initializing` or there was none; a quiet status after a quiet status arms nothing). Expected: AGY gate red at AC-003 (no `offline` after the daemon exits, because the exit arrives as idle after idle) | Dropping only the `BACKGROUND_TASK_UPDATED` branch (SR-001's M2): the canonical idle status before every backend event still re-arms, so the gate stays green (IMP-11) and the mutation proves nothing | AC-008 (AGY only: Claude's completion starts a turn, running → idle re-arms legitimately) |

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Why Considered | Decision | Replacement |
| --- | --- | --- | --- |
| Keep a Team root and only change the target to a catalog agent | Smaller diff | Rejected | A Team root makes the gate read the delegator through Team/member streams that autobyteus-688 is changing; the ACs concern the copy only. Standalone delegator keeps the gate independent |
| Keep `TASK_EXECUTION_STARTED` as an optional fallback | — | Rejected | Run tree only |

## Change / Refactor Sequence

1. Run the AGY gate's red evidence check (the Task's log already shows the refusal for AGY; on the base the gate fails the same way, also at the copy step). Run the Claude gate once on the base to record its red (AC-006). Record both commands, loads, outcomes.
2. Add the helper; rewrite the AGY gate; typecheck (`pnpm -C autobyteus-server-ts typecheck` scoped as the project does) and run it green (AC-001..AC-003).
3. Rewrite the Claude gate on the helper; run it green (AC-001, AC-004, AC-005).
4. Mutations, one at a time, never committed: M1 → AGY gate red (AC-002 part), Claude gate red (AC-004); revert. M2 as revised in SR-003 (Concrete Examples) → AGY gate red (AC-003 part); revert. IMP-11 (green under SR-001's M2) stays in evidence as the record of why M2 was revised. `git diff -- autobyteus-server-ts/src` must be empty after each revert. Keep the mutation diffs in `evidence/`.
5. Verdict (REQ-006) in the implementation handoff: works / does not work, per runtime, with the evidence JSON receipts (`DELEGATED_BACKGROUND_E2E_EVIDENCE_DIR`).
6. Headers (REQ-007): purpose, the `env -i` command, gate variables (`RUN_AGY_BACKGROUND_E2E=1 RUN_CLAUDE_E2E=1`, `AUTOBYTEUS_TEST_VAULT`), cost, that AGY runs on the host login and adds to the user's `agy` history.

Live runs: one at a time, none beside another heavy run of yours, each started when the 1-minute load is ≤ 40 (Task; requirements DEC-005, SR-002); record `uptime` before and after each. Never a loop that waits for the load.

## Key Tradeoffs

- Standalone delegator instead of a Team: loses nothing the ACs need, removes dependence on 688's stream change.
- Copy statuses folded inline in the helper (pattern from `task-copy-idle-lifetime`), not extracted from that suite: avoids touching a third suite.

## Risks

- **autobyteus-688 merge overlap:** its unmerged API/E2E branch edits the AGY gate (reads only; still delegates to `/worker`). Whichever lands second resolves a test-only conflict by taking this ticket's version of both gates. The Solution Designer tells the PM so 688's delivery knows.
- **Live variance:** model output (the delegator must call the tool once; the copy must start the step as a daemon). Instructions stay exact; a failure message carries the delegator's tool steps and the copy's last frames.
- **Load:** the shutdown window (58–75 s) is a product timing at the grace period; a miss under high load is diagnosed for its cause, not relabelled (Non-Goal).

## Guidance For Implementation

- Reproduction to start from: the AGY red log (Task context file) and, on the base, `env -i PATH="$PATH" HOME="$HOME" USER="$USER" LOGNAME="$LOGNAME" TMPDIR="$TMPDIR" AUTOBYTEUS_TEST_VAULT=~/.autobyteus-test/vault RUN_AGY_BACKGROUND_E2E=1 RUN_CLAUDE_E2E=1 pnpm -C autobyteus-server-ts exec vitest run tests/e2e/runtime/agy-delegated-background-task.e2e.test.ts --no-watch` (and the Claude file with `RUN_CLAUDE_E2E=1`). Note: the base gates read Claude from the host login; the rewrite moves Claude to the test vault.
- A gate red on unmutated code for a product cause: stop and report it to the Solution Designer (REQ-006, DEC-003); no product fix.
- Never print or store a credential; nothing of the user's `~/.claude` is read or written; the user's app, nodes and Docker are not touched.
