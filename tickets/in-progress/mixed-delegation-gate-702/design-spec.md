# Design Spec

## Solution And Approval Basis

- Current solution revision ID: `SR-002` (DEC-007: UC-002's red proof)
- Approved requirements: `requirements-doc.md` SR-001 (REQ-001..009, AC-001..012), Solution Designer within the direction, user informed 2026-12-02
- Supplements: Collaboration Model §2.3 (CM-1..CM-13)
- User approval of the design: `Not required`
- Design status: `Ready`
- Investigation notes: `tickets/in-progress/mixed-delegation-gate-702/investigation-notes.md`
- Authorities read (2026-12-02): `references/architecture-design.md`, `references/design-principles.md`, `DESIGN.md`, `TESTING.md`
- Conflicts or discrepancies: none

## Current-State Read

The suite builds Team roots whose coordinator delegates to its own members (refused, CM-1), waits for a removed event, and asserts pre-461 shapes (root-tree `taskExecutions`, root-stop cascade, Team-stream replies). 701 built a helper that makes one real delegated copy of a catalog agent and reads it the way clients do. The product rules this suite targets are the copy's own: idle shutdown (`DelegatedRunIdleShutdown`, `delegated-team-idle-shutdown.ts`), the quiescence check (`AgentRunTermination.tryPrepareIfQuiescent`, which counts pending approval as work through the input/command state), the related-run wake (CM-5) and the not-running refusal (CM-13). Nothing in the product changes.

## Task Size And Architectural Risk (Mandatory)

- Task size: `Medium` — one 935-line suite rewritten and split (≥ 2 files, each < 500 lines), small extensions to 701's helper, one doc section; several files within existing test ownership.
- Architectural risk: `Low` — test code only; existing public surfaces; mutations temporary and never committed.
- Escalation trigger: a product-caused red on unmutated code (REQ-008: stop, report urgent); an assumption (ASM-001/002) false; a mutation that leaves a case green (Design Impact, as 701's M2).

## Architecture Investigation Evidence

| Source | Path | Observation | Decision | Uncertainty |
| --- | --- | --- | --- | --- |
| Suite | `mixed-task-delegation.e2e.test.ts` (see notes) | Defects and superseded assertions | Rewrite to CM rules | — |
| Helper | `tests/e2e/helpers/delegated-copy-live-gate.ts` | One delegator → one copy, configurable runtimes | Reuse; extend narrowly | — |
| Precedent | `delegated-run-outlives-delegator-live.e2e.test.ts` | AutoByteus copy on DeepSeek via vault | AutoByteus runtime on DeepSeek | — |
| Contract | `collaboration_model.md` CM-5, 7, 8, 13 | Current lifecycle | Assertions | Exact refusal code (implementer reads it) |

## Intended Change

Replace the suite with files that build each case from 701's helper (standalone Claude delegator, catalog workers on Codex, Claude and AutoByteus/DeepSeek, a catalog Team for UC-003), assert the current contract per runtime, gate each runtime separately, prove reds by reading the base and by one mutation per case group, record a verdict per runtime, and correct `codex_integration.md`.

## Change Scope (Mandatory)

- In scope: UC-001..UC-005. `autobyteus-server-ts/tests/e2e/runtime/mixed-task-delegation*.e2e.test.ts` (rewrite/split), `tests/e2e/helpers/delegated-copy-live-gate.ts` (extensions), `autobyteus-server-ts/docs/modules/codex_integration.md` (Validation Notes entry).
- Derived consumers: `N/A`.
- Deliberately left alone: product source; AGY suites (706); `task-copy-idle-lifetime` (scripted, current); `delegated-run-outlives-delegator-live` (its own ACs); 701's two gates except where a helper extension needs a call-site edit (keep their behavior identical, typecheck).
- Follow-ups: none at design time.

## Relevant Behavior And Production-Path Map (Mandatory)

| BEH | Kind | REQ / AC | Trigger | Existing | Change | Spine |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001 | Contract | REQ-001 / AC-001 | `delegate_task` | Refused inside own Team | Catalog targets | DS-001 |
| BEH-002/003 | System/Contract | REQ-002 / AC-002..004 | Quiet copy; messages | CM-5, 7, 13 | Proven live per runtime | DS-002 |
| BEH-004 | System | REQ-003 / AC-005 | Approval pending | Not shut down | Proven live | DS-002 |
| BEH-005 | System | REQ-004 / AC-006, 007 | Team copy quiet; grandchild message | CM-5, 7 | Proven live | DS-003 |
| BEH-006 | User | REQ-005 / AC-008 | Delegator stopped and restored | CM-7, CM-5 | Proven live (replaces LIVE-005) | DS-002 |

## Task Design Health Assessment (Mandatory)

- Change posture: `Bug Fix` (test).
- Current design issue found: `Yes` (test code): a 935-line file over the 500-line limit with its own socket/wait/tool-call plumbing duplicating what the helper now owns, and assertions of replaced behavior.
- Structural triggers: **Responsibility overload / size** (Principle 12; ticket-scope "a file the change takes over"): split by case group, each < 500 lines. **Reusable structure** (Principle 11): copy creation and reads live in 701's helper; the suite's own `startTeam`, `callToolVia`, `waitForMessageAfter`, `normalizeOrgFrame` go. **Several kinds** (Principle 1): three runtimes, and an Agent and a Team copy: the helper serves an Agent or Team worker; per-runtime gates. **Empty indirection**: no new wrapper; helper extensions are options of its one capability.
- Deviations: none.
- Root cause: `Legacy Or Compatibility Pressure` (test written before autobyteus-461).
- Refactor needed now: `Yes` (the rewrite).

## Terminology

- **Delegator**, **copy**, **worker definition**: as in 701. **Grandchild**: a copy delegated by a copy's agent (here the Team copy's coordinator). **Unrelated run**: a run with no Task relation to the copy (CM-5), here a second standalone run.

## Legacy Removal Policy (Mandatory)

- Removed: Team-root setup and member-addressed delegation; `TASK_EXECUTION_STARTED`; `rootTeam.taskExecutions` and task-record-file assertions; `checkpointHasOpenWork` if it reads a superseded root shape; root-stop cascade (LIVE-005's first half); `TEAM_COMMUNICATION_MESSAGE` reply detection; `normalizeOrgFrame`; the all-three-at-once gate; LM Studio default. Retired task-surface checks (`submit_task_result`, `review_task_result`, `SYSTEM_TASK_NOTIFICATION` counts) stay only if the implementer finds a current reader of that behavior; otherwise removed (unit tests own tool lists).
- Compatibility kept: `None`.

## Data Contract / Persisted Data

`Not Affected` (tests read existing shapes; temp data roots).

## Data-Flow Spine Inventory

| Spine | Scope | BEH | Start | End | Owner | Why |
| --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | BEH-001 | Test tells the delegator to delegate | Copy known, streams open | Helper | A real copy |
| DS-002 | Primary | BEH-002..004, 006 | Copy replies / waits / delegator stops | Offline, refusal, wake, reply | Product; observed | The rules |
| DS-003 | Primary | BEH-005 | Team copy and grandchild | Team offline as a whole; wakes | Product; observed | Team and nesting |

## Primary Execution Spine(s)

- DS-001: `Case → startDelegatedCopy(worker: Agent or Team on runtime R) → delegator delegate_task(/catalog) → copy → runTree row → /ws/agent/<copy>, /ws/run-status`
- DS-002: `copy reply (delegator's own stream INTER_AGENT_MESSAGE) → copy idle → grace → offline → unrelated run send_message_to(copy) → refused → delegator send_message_to(copy) → wake → reply with recall`
- DS-003: `Team copy quiet → all members offline → message to coordinator run ID → wake; grandchild send_message_to(coordinator) while the Team is offline → wake`

## Spine Narratives

| Spine | Narrative | Owner |
| --- | --- | --- |
| DS-001 | The helper creates the delegator and the worker (an Agent, or for UC-003 a Team definition whose coordinator has `delegate_task` and a grandchild worker in the catalog), delegates once and finds the copy. | Helper |
| DS-002 | Each runtime's case reads replies on the delegator's own stream, statuses on `/ws/run-status`, and drives a second standalone run (also through the helper's GraphQL, without a copy) for the unrelated message. UC-004 stops the delegator (its own Stop), checks the copy's statuses are unaffected by it, restores the delegator by a message, and has it wake the idle-shut-down copy. | Case files |
| DS-003 | The Team copy's member statuses come from `/ws/run-status` for the Team copy's run; its coordinator delegates the grandchild on the instruction in its Task; the grandchild later messages the coordinator by run ID (the ID is in the grandchild's first message). | Case file |

## Ownership Map

- **Helper** (`delegated-copy-live-gate.ts`): one capability, "a delegated copy of a catalog worker on a given runtime, made by a standalone delegator, and its reads". Extensions allowed in this ticket, each an option of that capability: (1) the worker may be a catalog **Team** (members with their own default launches; the copy is the Team run, with its coordinator's run ID and members' IDs from the run tree); (2) the delegator's `autoExecuteTools` may be `false` (UC-002) and the helper exposes the approval command for a copy's pending tool call; (3) a delegator may make more than one copy (one helper call per copy is also acceptable; the implementer chooses the smaller change); (4) a bare standalone run without a copy (the unrelated sender), or the case creates it with the same GraphQL. No case-specific assertions in the helper.
- **Case files**: runtime selection, instructions, timings, assertions, evidence JSON per case.

## Removal / Decommission Plan (Mandatory)

| Item | Why | Replaced By |
| --- | --- | --- |
| `startTeam`, `defineTeam`, `memberConfig`, `callToolVia`, `waitForMessageAfter`, `toolResult`, `invocationId`, `normalizeOrgFrame`, `readRootTree`, `checkpointHasOpenWork` (if superseded), `expectNoRetiredTaskSurface` (unless a current reader exists) | Team-root era plumbing and replaced shapes | Helper and current reads |
| LM Studio default model and all-three gate | DEC-002, per-runtime gates | `RUN_CODEX_E2E`, `RUN_CLAUDE_E2E`, `RUN_DEEPSEEK_E2E` (or the project's current DeepSeek gate) |
| Root-stop-cascade assertion | Replaced by CM-7 | UC-004 |

## Off-Spine Concerns

| Concern | Serves | Responsibility |
| --- | --- | --- |
| Credentials | Case files | Vault (`initializeLiveServerVault`, `requireLiveCapability` for `provider.anthropic.api-key` and `provider.deepseek.api-key`), throwaway `CLAUDE_CONFIG_DIR` + `api-key` mode, throwaway `CODEX_HOME` with a link to the user's `auth.json`, `CODEX_APP_SERVER_APPROVAL_POLICY` only if a case needs it (restore after) |
| Grace setting | Case files | `TASK_EXECUTION_IDLE_SHUTDOWN_GRACE_SETTING_KEY` = 60 000 |

## Dependency Rules

Case files → helper → existing helpers → public server surfaces. Collaborators passed as arguments (Principle 16).

## Interface Boundary Mapping

| Interface | Subject | Identity |
| --- | --- | --- |
| `startDelegatedCopy(input)` (extended) | One delegated copy (Agent or Team) of one catalog worker | Agent run IDs; for a Team copy its team run ID, coordinator and member agent run IDs |

## Existing Capability Reuse Check

| Need | Existing | Decision |
| --- | --- | --- |
| Copy creation/reads | 701 helper | Extend |
| Run tree | `run-tree-delegated.ts` | Reuse |
| AutoByteus on a vault provider | precedent suite's model pick | Reuse the pattern |

## Final File Responsibility Mapping

| File | Concern |
| --- | --- |
| `tests/e2e/runtime/mixed-task-delegation.e2e.test.ts` | UC-001 (per runtime), UC-004 |
| `tests/e2e/runtime/mixed-task-delegation-approval-and-team.e2e.test.ts` (name is the implementer's) | UC-002, UC-003 |
| `tests/e2e/helpers/delegated-copy-live-gate.ts` | Extended helper |
| `docs/modules/codex_integration.md` | Validation Notes entry (UC-005) |

Each test file < 500 lines; split further if needed.

## Concrete Examples

| Topic | Good | Avoided |
| --- | --- | --- |
| Per-runtime gate | `const runtimes = [codex && "codex", claude && "claude", deepseek && "autobyteus"].filter(Boolean)`; `describe.skipIf(runtimes.length === 0)`; each runtime's `it` skips with its reason | One gate needing all |
| UC-004 | stop the delegator (`terminateAgentRun` or the product's Stop) → copy's `/ws/run-status` shows no status change caused by it → wait for the copy's idle shutdown → message the delegator (restores it) telling it to `send_message_to` the copy by run ID → copy wakes and replies with its recall code | "root stop stops every child" |
| Mutations (temporary, one per group, Claude runtime) | M-A (UC-001): idle shutdown never shuts down a quiet copy; M-B (UC-001 refusal): an unrelated message wakes a stopped run; M-C (UC-002): superseded by DEC-007 (no approval-specific owner exists: IMP-16..18); M-D (UC-003): the Team copy is not shut down as a whole (or a related message does not wake it); M-E (UC-004): stopping the delegator stops its copies. The implementer finds each rule's owning line; each diff in `evidence/`, reverted | A mutation in test code |

## Backward-Compatibility Rejection Log

| Candidate | Decision |
| --- | --- |
| Keep a Team root and only change the target | Rejected: Team-root reads change under 688 and add nothing a copy rule needs |
| Keep LM Studio as default | Rejected: touches the founder's models (DEC-002) |

## Change / Refactor Sequence

1. Helper extensions; 701 gates still typecheck unchanged in behavior.
2. Rewrite UC-001/UC-004 file; typecheck; live per runtime (Claude first, then Codex, then AutoByteus/DeepSeek).
3. UC-002/UC-003 file; live (Claude; UC-002 also Codex and AutoByteus where approval applies).
4. Mutations M-A..M-E on Claude, one at a time; reverted.
5. Doc (UC-005); verdict per runtime in the handoff; LM Studio "not run: needs the founder's OK to JIT-load `qwen3.6-35b-a3b` into his LM Studio and unload it after".

Live runs one at a time, each started at a 1-minute load ≤ 40, `uptime` before/after; no wait loops; a timing failure is diagnosed (Rule 9/12).

## Key Tradeoffs

- Standalone delegator for every case: the copy rules are the copy's own (CM-7), and the delegator's root kinds are covered by scripted suites.
- Mutations on one runtime: the rules are server code shared by all runtimes; greens prove each runtime.

## Risks

- Model nondeterminism (DeepSeek, Codex): exact instructions; failures carry the delegator's and copy's last frames.
- Cost and time: about 3 runtimes × 2 files + 5 mutation runs; each run includes 60 s grace periods.
- 706 later touches AGY suites; no overlap here.

## Guidance For Implementation

- Reproduction: the base suite cannot start without LM Studio; its first delegation is refused (CM-1), reproduced for the same pattern by 701 IMP-02 (`/Users/normy/autobyteus_org/autobyteus-delivery-records/agy-background-gate-701-20261202/archive/evidence/IMP-02-claude-base-red.log`).
- Product-caused red on unmutated code: stop, report to the Solution Designer (urgent product defect), no fix.
- Founder's rules: one result per round then stop; stop every background task before routing; one committed tree per validation round in the validating stage's own checkout; no Docker against the real daemon.
