# Requirements Document

## Document Status

- Status: `Approved`
- Current solution revision ID: `SR-002` (DEC-007)
- Package identifier: `mixed-delegation-gate-702`
- Request / ticket: Project Task `autobyteus-702` (Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`); urgent FU-001 of autobyteus-701, plus FU-005 of 701 (Task comment)
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`)
- Requirements owner: Solution Designer
- Date: 2026-12-02
- Approved by and reference: `Solution Designer within the direction (user informed)`; reference: the Solution Designer's message to the user, 2026-12-02 (SR-001)
- Exact approved requirements baseline: this document at SR-001 (REQ-001..009, AC-001..012)
- Behavior-defining supplements: the Collaboration Model (`autobyteus-server-ts/docs/design/collaboration_model.md` §2.3, CM-1..CM-13), the current authority for delegated-run lifecycle; the original suite's ACs (`tickets/done/task-delegation-resource-lifecycle/requirements-doc.md`, AC-001..AC-014) only where CM-1..CM-13 did not replace them

## Problem And Desired Outcome

- Problem: `autobyteus-server-ts/tests/e2e/runtime/mixed-task-delegation.e2e.test.ts` (935 lines, four live cases LIVE-001..LIVE-005) can never pass. Its Team coordinator delegates to `/${runtime}_worker`, a member of its own Team (refused, CM-1), and it waits for `TASK_EXECUTION_STARTED` (no emitter since autobyteus-461). Beyond the Task's two defects, it also asserts behavior autobyteus-461 replaced: copies stored in the root Team's tree (`rootTeam.taskExecutions`; CM-8: the delegating run stores nothing about its delegated runs), and "stopping the root stops every child" (CM-7: stopping a delegating run stops nothing it delegated to). Its gate also requires LM Studio, Codex and Claude all at once, so it never runs partially. The delegated-copy lifecycle on Codex, Claude and the AutoByteus runtime has no working live proof, and `docs/modules/codex_integration.md` (Validation Notes) presents the suite as a working proof.
- Desired outcome: the suite proves, live, the delegated-copy lifecycle the current contract defines, on each runtime the environment allows (named): delegate, reply, idle-shut-down after the grace period, an unrelated run cannot wake it, the delegator's message by run ID wakes it with its conversation; a copy waiting for tool approval is not shut down; a delegated Team copy idles out as a whole and is woken through its coordinator, and a grandchild wakes its shut-down delegator; stopping the delegator stops nothing it delegated to, and the restored delegator wakes an earlier copy. Each case is shown able to fail; a verdict per runtime is recorded; the doc says what the suite proves.
- Observable definition of success: green runs per named runtime; recorded reds (base by reading, mutations by run); verdict per runtime; doc corrected.

## Relevant Current And Desired Behavior

| Behavior ID | Kind | Scenarios | Current (evidence) | Desired | Preserved | Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001 | Contract | SCN-001 | Suite delegates inside its own Team → refused (CM-1); waits for a removed event | Delegate to catalog agents outside the delegator; find copies in its run tree | CM-1 | Suite 316-325, 494-505; `catalog-delegation.ts:102-108`; 701 IMP-02 |
| BEH-002 | System | SCN-001 | Quiet copy shut down after the grace period; delegator's message by run ID wakes it with its conversation (CM-5, CM-7) | Proven live per runtime | Yes | `delegated-run-idle-shutdown.ts`; CM-5, CM-7 |
| BEH-003 | Contract | SCN-002 | An unrelated run's message to a stopped copy is refused "not running" and wakes nothing (CM-13) | Proven live | Yes | CM-13 |
| BEH-004 | System | SCN-003 | Pending tool approval counts as running work: no idle shutdown (task-delegation-resource-lifecycle REQ-005/AC-006) | Proven live per runtime | Yes | original AC-006 |
| BEH-005 | System | SCN-004 | A delegated Team copy idles out as a whole; a message to its coordinator's run ID wakes it; a run it delegated (grandchild) wakes its shut-down delegator (CM-5 relation) | Proven live | Yes | `delegated-team-idle-shutdown.ts`; CM-5 |
| BEH-006 | Contract | SCN-005 | Stopping the delegating run stops nothing it delegated to (CM-7); the restored delegator's message by run ID wakes an earlier, idle-shut-down copy (CM-5 relation via the open Task) | Proven live; replaces the suite's superseded "root stop stops every child" | CM-7 | CM-7; `delegated-run-outlives-delegator-live.e2e.test.ts` (461 AC-001, DeepSeek) |

## Scope Guardrail (Mandatory)

### In-Scope Use Cases

| Use-Case ID | Use Case | Scenarios |
| --- | --- | --- |
| UC-001 | Live lifecycle of an Agent copy per runtime (Codex, Claude, AutoByteus): spawn, reply, idle shutdown, refused unrelated wake, wake by the delegator with conversation | SCN-001, SCN-002 |
| UC-002 | Live: a copy waiting for tool approval is not idle-shut-down | SCN-003 |
| UC-003 | Live: a delegated Team copy idles out as a whole, wakes through its coordinator; a grandchild wakes its shut-down delegator | SCN-004 |
| UC-004 | Live: stopping the delegator stops nothing delegated; the restored delegator wakes an earlier copy | SCN-005 |
| UC-005 | Verdict per runtime; `codex_integration.md` Validation Notes corrected (FU-005) | — |

### Out Of Scope

- Product source (a product-caused red: stop and report, REQ-008).
- Antigravity runtimes (autobyteus-706 owns the retired AGY models); LM Studio unless the founder agrees (DEC-002).
- Delegator root kinds Team and Org: the delegated-copy rules are the copy's own (CM-7); the delegator's root kind is covered by the scripted `task-copy-idle-lifetime.e2e.test.ts` (Agent, Team, Org roots).
- Peer nodes, Docker, sandboxes, release. FU-003/FU-004 of 701 (autobyteus-709).

### Non-Goals

- Re-proving removed behavior (task records, `submit_task_result`/`review_task_result`, root-tree `taskExecutions`, root-stop cascade).

### Preserved Behavior Boundary

- CM-1, CM-5, CM-7, CM-8, CM-13 as written; BEH-002..BEH-006.

### Prerequisites

None (catalog delegation, run tree, own streams and `/ws/run-status` exist; 701's helper is merged at `cfb4b74b04`).

### Review Authority

- Blocking findings cite an approved REQ/AC/BEH ID; new product behavior is a `Requirement Gap`; a product defect is reported, not fixed.

## Requirements

| ID | Requirement | BEH | Priority | Rationale | Feasibility | Source |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | Copies are made through supported delegation only: a standalone delegator delegates to catalog agents outside itself (CM-2), each with a default launch on its runtime; copies are found in the delegator's run tree and read on their own streams and `/ws/run-status`; no `TASK_EXECUTION_STARTED`, no Team-stream child reads | BEH-001 | Must | The suite must be able to run | 701's helper does this (merged) | Task |
| REQ-002 | Per runtime (Codex, Claude, AutoByteus): the copy replies to its delegator; once quiet it is shut down not before the grace period (60 s) and within its window; an unrelated standalone run's `send_message_to` by the copy's run ID is refused as not running and the copy stays offline; the delegator's message by run ID wakes it and its reply proves it kept its first message's content (a recall code) | BEH-002, BEH-003 | Must | UC-001 | — | original AC-001, 004, 007, 012; CM-5, CM-13 |
| REQ-003 | Per runtime: a copy whose tool call waits for approval past the grace period is not shut down; after approval it completes | BEH-004 | Must | UC-002 | — | original AC-006 |
| REQ-004 | A delegated Team copy (catalog Team) that is quiet for the grace period is shut down as a whole; a message to its coordinator's run ID wakes it; a grandchild (a copy its coordinator delegated) that messages its shut-down delegator wakes it | BEH-005 | Must | UC-003 | — | original AC-009, AC-010; CM-5 |
| REQ-005 | Stopping the delegator leaves its copies' statuses unchanged by that stop; after the delegator is restored, its message by run ID wakes an earlier, idle-shut-down copy with its conversation | BEH-006 | Must | UC-004; replaces superseded LIVE-005 | — | CM-5, CM-7 |
| REQ-006 | Assertions of replaced behavior are removed or rewritten to the current contract, each with its reason in the implementation handoff: Team-root tree `taskExecutions` and task-record files (CM-8), `TASK_EXECUTION_STARTED`, root-stop cascade (CM-7), `TEAM_COMMUNICATION_MESSAGE` reply detection (replies are read on the receiver's own stream, TESTING.md Rule 12), retired task-surface checks unless still current | — | Must | Tests follow the code (DESIGN.md rule 11) | — | ticket-scope.md "Existing tests assert behavior this change removed or replaced" |
| REQ-007 | Each case is shown able to fail: red on the base (by reading: CM-1 refusal at the first delegation, reproduced by 701 IMP-02) and, per case group, a temporary never-committed product mutation that breaks exactly the asserted rule turns it red (one runtime suffices for a mutation; the rules are runtime-independent server code) | — | Must | A gate that cannot fail proves nothing | — | Task |
| REQ-008 | A plain verdict per runtime: does the delegated-copy path work today. A product-caused red on unmutated code: stop and report to the Solution Designer as an urgent product defect, no product fix | BEH-002..006 | Must | Task | — | Task |
| REQ-009 | TESTING.md applies: `env -i` allowlist; Claude in `api-key` mode from the test vault with a throwaway `CLAUDE_CONFIG_DIR`; Codex with a throwaway `CODEX_HOME` linking the user's `auth.json`, model `gpt-6.1-terra` medium; AutoByteus on a test-vault provider; one live run at a time, started at a 1-minute load ≤ 40 (701 DEC-005), `uptime` before and after, no wait loops; each runtime has its own gate so a partial environment runs what it can and names what it skipped; each file stays under 500 lines; `codex_integration.md` Validation Notes say what the suite proves and which runtimes were run | — | Must | Isolation, cost, honesty | — | Task, FU-005 |

## Acceptance Criteria

| AC ID | REQ | BEH / SCN | Trigger | Expected | Failure | Verification |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001 | BEH-001, SCN-001 | Any case | Every copy is in its delegator's run tree with the expected runtime; no refusal | Refusal or wrong runtime fails with the delegator's steps | Live |
| AC-002 | REQ-002 | SCN-001 | Per runtime | Reply received by the delegator (its own stream); copy `offline` ≥ 58 s after its quiet streak began and within the window | Early or no shutdown | Live |
| AC-003 | REQ-002 | SCN-002 | Copy offline; unrelated standalone run sends by run ID | Refused (not running); no non-offline status of the copy for 5 s after | Delivered or woken | Live |
| AC-004 | REQ-002 | SCN-001 | Delegator sends by run ID | Copy wakes; its reply contains its recall code | — | Live |
| AC-005 | REQ-003 | SCN-003 | Copy (manual approval) waits on a tool call past grace | No `offline` while waiting (≥ grace + 15 s); after approval it completes and replies | Shut down while waiting | Live |
| AC-006 | REQ-004 | SCN-004 | Team copy quiet for grace | All its members `offline` as one shutdown; a message to the coordinator's run ID wakes it and the coordinator replies | Partial or no shutdown | Live |
| AC-007 | REQ-004 | SCN-004 | Team copy shut down; grandchild messages its delegator (the Team copy's coordinator) | The coordinator wakes and receives it | Refused | Live |
| AC-008 | REQ-005 | SCN-005 | Delegator stopped while a copy is idle or running | The copy's status is not changed by the stop; after restoring the delegator, its message by run ID wakes the (idle-shut-down) copy and the reply has its recall code | Copy stopped by the delegator's stop | Live |
| AC-009 | REQ-006 | — | Review | No assertion of replaced behavior remains; each removal reasoned | — | Review |
| AC-010 | REQ-007 | — | Base and mutations | Base red recorded by reading; one mutation red per case group (UC-001, UC-003, UC-004), diffs in evidence, reverted (`git diff -- autobyteus-server-ts/src` empty); UC-002 as DEC-007 says | A mutation that leaves it green: gate defect or wrong mutation point (Design Impact) | Runs |
| AC-011 | REQ-008 | UC-005 | Handoff | Verdict per runtime: Codex, Claude, AutoByteus (DeepSeek), LM Studio "not run" with what is needed | — | Report |
| AC-012 | REQ-009 | UC-005 | Review | Headers name gates, commands, cost, credentials; files < 500 lines; doc corrected | — | Review |

## Relevant Scenarios And Journeys

| ID | Kind | Initiator | Goal | Trigger | Start | Steps | Outcome | Alternate | Validity | Evidence | IDs |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SCN-001 | System | Delegating agent | Hand work to an independent agent and talk to it | `delegate_task` to a catalog agent | Delegator running | Copy starts → replies → quiet → grace → shutdown → delegator messages by run ID → wake with conversation | Work done; memory released; context kept | — | Supported Normal Scenario | CM-2, CM-5, CM-7 | REQ-001, 002 |
| SCN-002 | Contract | Unrelated run | — | `send_message_to` by run ID to a stopped run | Copy offline | Refused not running | Nothing woken | — | Supported Normal Scenario (refusal) | CM-13 | REQ-002 |
| SCN-003 | System | Copy | Wait for a person's approval | Tool call with manual approval | Copy running | Waits past grace | Not shut down | — | Supported Normal Scenario | original AC-006 | REQ-003 |
| SCN-004 | System | Delegating agent; grandchild | Team work, nested delegation | `delegate_task` to a catalog Team; its coordinator delegates | — | Team quiet → shut down as a whole → coordinator woken; grandchild wakes its delegator | — | — | Supported Normal Scenario | CM-5, CM-7 | REQ-004 |
| SCN-005 | User | Person | Stop the delegating agent, later continue | Stop, then a message | Copies exist | Delegator stopped; copies unaffected; restored delegator wakes a copy | — | — | Supported Normal Scenario | CM-7 | REQ-005 |

## UI, Interaction, And Experience Requirements

- Applicable: `No`. N/A — not applicable.

## Quality And Non-Functional Requirements

| ID | IDs | Area | Requirement | Conditions | Verification |
| --- | --- | --- | --- | --- | --- |
| QR-001 | REQ-009 | Operability | One live run at a time, started at a 1-minute load ≤ 40; each file < 500 lines | This machine | Evidence headers |
| QR-002 | REQ-009 | Security | No credential in any log or evidence; the user's `~/.claude`, `~/.codex` config, LM Studio models, app, data and nodes untouched | All runs | Review |

## Data Continuity And Acceptable Loss

- Persisted data affected: `No` (test code; temp data roots). Codex rollouts are written in the throwaway `CODEX_HOME`.

## External Contracts And Dependencies

| Dependency | Required | Evidence | Risk |
| --- | --- | --- | --- |
| Claude CLI (`api-key`, test vault) | tool calls, replies | 701 | Provider refusal = skip |
| Codex CLI (host `auth.json` via throwaway `CODEX_HOME`) | tool calls, approval | TESTING.md | ChatGPT quota |
| DeepSeek via the test vault (AutoByteus runtime) | tool calls | `delegated-run-outlives-delegator-live.e2e.test.ts` | Model nondeterminism |
| LM Studio | — | Running, no model loaded (2026-12-02 22:51) | Not used (DEC-002) |

## Assumptions

| ID | Assumption | Why | Validation | Status |
| --- | --- | --- | --- | --- |
| ASM-001 | A copy's manual approval comes from its launch base (the delegator's `autoExecuteTools: false`) | UC-002 | The run (701 ASM-002 held for `true`) | Open |
| ASM-002 | A catalog Team copy's coordinator can delegate a catalog agent (grandchild) with its own default launch | UC-003 | The run | Open |

## Decisions

| ID | Question | Why | Options | Reasoning And Recommendation | Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | Delegator shape | The old Team root is refused (CM-1) | Team root delegating outside / standalone delegator (701 helper) | Standalone Claude delegator through 701's helper (the Task asks to reuse it); a copy's lifecycle is its own (CM-7), and delegator root kinds are covered by the scripted `task-copy-idle-lifetime` | Solution Designer | Decided |
| DEC-002 | Runtimes and LM Studio | Task: LM Studio only without touching the founder's models | LM Studio JIT-load / DeepSeek for AutoByteus / skip AutoByteus | LM Studio runs on the founder's Mac with no model loaded; a run would load `qwen3.6-35b-a3b` (35B) into his LM Studio: that touches his models, so **not run: needs the founder's OK to load it just-in-time and unload after**. The AutoByteus runtime's copy path is runtime code, not model code, so it runs on DeepSeek from the test vault (precedent: `delegated-run-outlives-delegator-live`), model overridable by env. Codex and Claude as the Task says | Solution Designer | Decided |
| DEC-003 | Superseded assertions | Tests follow the code | Keep / rewrite / remove | REQ-006: rewrite to CM-5/7/8/13; remove what asserts removed behavior, with reasons; LIVE-005 becomes UC-004 (CM-7) | Solution Designer | Decided |
| DEC-004 | Red proof | The base suite cannot even start without LM Studio | Run base / read base + mutations | Base red by reading (CM-1 refusal at the first delegation; reproduced live by 701 IMP-02 on the same pattern); one mutation red per case group on Claude | Solution Designer | Decided |
| DEC-005 | Load bound | 701 DEC-005 applies (PM comment) | — | ≤ 40 at start, one run at a time | PM / 701 | Decided |
| DEC-007 | How is UC-002's ability to fail shown? (SR-002, implementation IR-001) | M-C stayed green twice (IMP-16..18): "a copy waiting for approval is not idle-shut-down" is the general rule "a turn in flight is work", held by three owners of different concerns: the idle schedule (a waiting turn reports `running`, which cancels the timer, `delegated-run-idle-shutdown.ts`), the termination guard (`activeTurn.kind !== "NONE"`, `agent-run-termination.ts:80`) and input admission (the delegated input stays claimed until its turn ends; settling throws otherwise, `agent-run-input-admission-state.ts:393-396, 430-433, 507-509`) | (a) one mutation across all three layers; (b) red on the base plus the shared observation; (c) a product question | (b). The Task's own bar is "a mutation or red-on-base": UC-002 is red on the base by reading, like every case. Its failure signal is the copy's `offline` on `/ws/run-status`, the same read M-A, M-D and M-E turned red, so the gate sees a shutdown when one happens. (a) would mutate the product in three places and may throw at settle instead of shutting down, so it would test the mutation, not the gate. (c) is not a defect: the three layers own different concerns (when to try, whether termination is safe, whether input is settled); defense in depth, recorded, no follow-up | Solution Designer (within the Task's bar; user informed) | Decided |
| DEC-006 | Doc (FU-005) | Task comment | — | Rewrite the Validation Notes entry: what the suite proves after the rework, gates, credentials, and the runtimes actually run | Task | Decided |

## Traceability

| REQ | UC | BEH | AC | SCN |
| --- | --- | --- | --- | --- |
| REQ-001 | UC-001..004 | BEH-001 | AC-001 | SCN-001 |
| REQ-002 | UC-001 | BEH-002, 003 | AC-002..004 | SCN-001, 002 |
| REQ-003 | UC-002 | BEH-004 | AC-005 | SCN-003 |
| REQ-004 | UC-003 | BEH-005 | AC-006, 007 | SCN-004 |
| REQ-005 | UC-004 | BEH-006 | AC-008 | SCN-005 |
| REQ-006 | all | — | AC-009 | — |
| REQ-007 | all | — | AC-010 | — |
| REQ-008 | UC-005 | all | AC-011 | — |
| REQ-009 | UC-005 | — | AC-012 | — |

## Architecture Phase Input

- Map SCN-001..005; reuse 701's helper; check ASM-001/002 in the run.
- Mutation points per case group are found by the implementer from the code that owns each rule (idle shutdown, the not-running refusal, approval-as-work, Team idle shutdown, wake on related message).

## Readiness Check

- Content ready for approval: `Yes`. Approval recorded: `Yes` (Solution Designer within the direction; user informed 2026-12-02). Ready for design: `Yes`.
