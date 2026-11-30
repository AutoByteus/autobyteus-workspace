# Design Spec

## Solution And Approval Basis

- Current solution revision ID: `SR-001`
- Approved requirements baseline: `requirements-doc.md` at `SR-001`, approved within the founder's direction (DEC-001)
- Behavior-defining supplements: None
- User approval of the design: `Not required`
- Design status: `Ready`
- Canonical investigation notes: `/Users/normy/autobyteus_org/autobyteus-worktrees/claude-monitor-tool/tickets/in-progress/claude-monitor-tool/investigation-notes.md`
- Authorities read (2026-11-30): `references/architecture-design.md`, `references/design-principles.md` (incl. Principle 17 and The Approach, updated 2026-11-23), `templates/design-spec-template.md` (updated); project `DESIGN.md` (rules 1, 5, 6, 11)
- Conflicts or discrepancies: `autobyteus-server-ts/docs/modules/agent_execution.md` L1043 says Monitor is not enabled. Updated by this change.

## Current-State Read

`ClaudeSdkClient` builds every Claude query's options (`claude-sdk-client.ts` L336-358 on base `0c7f18de9d`). `tools` is the explicit list `CLAUDE_BUILT_IN_TOOLS_ENABLED_BY_AUTOBYTEUS` (L95-97, autobyteus claude-sdk-builtin-tool-restriction, `12261026bd`). Built-in tool calls reach AutoByteus approval through `canUseTool` (`claude-session-query-options.ts` L71). The CLI's task frames feed `ClaudeBackgroundTaskRegistry`, which:
- shows each background task with its command;
- ends it from `task_updated` or `task_notification`;
- clears it when the process ends.

Turns the CLI starts itself get a notice through `drainForProviderTurn`. The probe shows Monitor and TaskStop use exactly these frames (investigation notes, Live probe).

## Task Size And Architectural Risk (Mandatory)

- Task size: `Small`. One constant in one source file changes, plus one unit test, one doc paragraph, and one live e2e test.
- Architectural risk: `Low`.
  - No new owner, contract, persistence or lifecycle: the registry already models these frames (probe). The tools pass the existing approval.
  - Anthropic's flag can switch Monitor off, but then Claude hides it itself (RSK-001).
- Escalation trigger: the live e2e shows a frame the registry does not handle, a monitor task missing from the view, or an approval gap. Any of these is a `Design Impact`.

## Architecture Investigation Evidence

| Source | Path | Observation | Decision | Uncertainty |
| --- | --- | --- | --- | --- |
| Code | `runtime-management/claude/client/claude-sdk-client.ts` L93-101, L345-346 | Explicit `tools` list; multi-agent `disallowedTools` | Add two names | None |
| Probe | `evidence/probe-monitor-events.jsonl` | Monitor = `local_bash` background task with `tool_use_id`; events = CLI turns with `origin.kind: task-notification`; end = `task_updated completed` + `task_notification` | No registry change | None |
| Probe | `evidence/probe-taskstop.jsonl` | TaskStop → `task_updated killed` + `task_notification stopped` | No registry change | None |
| Code | `claude-background-task-registry.ts` L37-48, L50-57, L67-72, L136-163, L206-210, L247-260 | Kind mapping, terminal statuses, command capture from any `tool_use` with `input.command`, provider-turn notice, `clear()` | Reused as is | None |
| Code | `agent-work-journal/rendering/runtimes/claude-translation.ts` L222, L239 | Journal renders both tools | None | None |

## Intended Change

Offer `Monitor` and `TaskStop` to Claude sessions, correct the doc, and prove the run in AutoByteus end to end with the real runtime.

## Change Scope (Mandatory)

- In scope: UC-001, UC-002.
  - `claude-sdk-client.ts`: the enabled list and its comment;
  - its unit test;
  - `autobyteus-server-ts/docs/modules/agent_execution.md` (L1040-1043 paragraph, and where it lists the offered built-ins);
  - one live e2e test for the Claude runtime.
- Derived consumers: `N/A`. No stored or shared structure changes.
- Deliberately left alone:
  - the background-task registry and its notices;
  - the approval flow;
  - the work journal;
  - `disallowedTools`;
  - the UI;
  - other runtimes.
- Follow-ups: None.

## Relevant Behavior And Production-Path Map (Mandatory)

| Behavior | Kind | REQ / AC | Trigger | Existing | Change | Path / Spine |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001 | System | REQ-001, REQ-005 / AC-001, AC-002 | Agent calls Monitor | Not offered | Offered; approval as Bash | DS-001 |
| BEH-002 | System | REQ-003 / AC-002 | Monitor event | n/a | CLI-started turn (existing handling) | DS-002 |
| BEH-003 | System | REQ-002 / AC-002, AC-004 | Monitor lifecycle | n/a | Existing registry | DS-002 |
| BEH-004 | System | REQ-004 / AC-003 | Agent calls TaskStop | Not offered | Offered | DS-001, DS-002 |

## Relevant Supplemental Task Artifacts

| Artifact | Purpose | IDs | Relationship | Status |
| --- | --- | --- | --- | --- |
| `probe/claude-monitor-taskstop-probe.mjs`, `evidence/probe-*.jsonl` | Real frames | AC-002..AC-004 | Premise of "no registry change" | Evidence |

## Task Design Health Assessment (Mandatory)

- Change posture: `Bug Fix`
- Current design issue found: `No`. The explicit list is the right owner. It missed two tools that the runtime later began to advertise.
- Structural triggers:
  - Data contract (17): fires narrowly. The `tools` option crossing to the CLI gains two values (below).
  - Ruled out: capability-area reuse (the registry is reused), empty indirection (nothing added), legacy cleanup (nothing kept).
- Deliberate deviations: None.
- Root cause classification: `Local Implementation Defect`. The list is stale against the SDK, as its own comment warns: "Re-verify on SDK upgrades."
- Refactor needed now: `No`.
- Evidence: investigation notes and probes.
- Design response: extend the list and keep its comment's rule.

## Terminology

**Monitor**: Claude's built-in that streams a script's output lines as events. **TaskStop**: Claude's built-in that stops a background task. No project glossary entry is needed.

## Legacy Removal Policy (Mandatory)

- Obsolete: the doc sentence "AutoByteus does not enable `Monitor` for Claude sessions". Compatibility kept: `None`.

## Data Contract (Mandatory When The Change Stores Or Exchanges Data)

- Contract location: this section. The `tools` option is AutoByteus → Claude CLI (SDK `query` options).
- Shown to the user: in the Solution Designer's result message of 2026-11-30 (no decision needed).

| Record / Message | Boundary | Field | Meaning | Written By | Read By |
| --- | --- | --- | --- | --- | --- |
| SDK `query` options | AutoByteus server → Claude CLI | `tools` | Built-in tools the session offers | `ClaudeSdkClient` from `CLAUDE_BUILT_IN_TOOLS_ENABLED_BY_AUTOBYTEUS` | Claude CLI (model's tool list) |

- Change: `tools` gains `"Monitor"`, `"TaskStop"`. No new record. The task frames they cause are existing shapes the registry reads.
- Example: `tools: ["Bash","Read","Edit","Write","Glob","Grep","NotebookEdit","WebFetch","WebSearch","Skill","Monitor","TaskStop"]`, `disallowedTools: ["AskUserQuestion","Agent","Task","Workflow","SendMessage","ListAgents"]`.

### Data Contract Validation

| Scenario | Step | Reads | Writes | Served? |
| --- | --- | --- | --- | --- |
| SCN-001 | Agent calls Monitor | `tools` | `task_started`/`background_tasks_changed` (local_bash, tool_use_id) | Yes (probe run 1, init listed both tools) |
| SCN-001 | Event | — | CLI turn, `origin.kind: task-notification` | Yes |
| SCN-001 | Stream ends | — | `task_updated completed`, `task_notification` | Yes |
| SCN-002 | TaskStop | `tools` | `task_updated killed`, `task_notification stopped` | Yes (probe run 2) |

- Checks run: the live probes with the real SDK and CLI (read-only, own temp folder). Evidence: `evidence/probe-*.jsonl`.
- Contract changes the validation caused: none.

## Persisted Data / State Transition Decision

`Not Affected`.

## Data-Flow Spine Inventory

| Spine | Scope | Behavior | Start | End | Owner | Why |
| --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | BEH-001, BEH-004 | Session start | Model sees Monitor/TaskStop; call approved and run | `ClaudeSdkClient` → CLI → `canUseTool` | Offer and approve |
| DS-002 | Primary | BEH-002..004 | CLI task frames | Background-task view, CLI-started turns | `ClaudeBackgroundTaskRegistry` | Lifecycle (unchanged) |

## Primary Execution Spine(s)

- DS-001: `run start → ClaudeSdkClient.buildQueryOptions (tools) → Claude CLI → model calls Monitor → canUseTool → AutoByteus approval → CLI runs the monitor`
- DS-002: `CLI task frames → session → ClaudeBackgroundTaskRegistry → BACKGROUND_TASK_UPDATED → view; CLI-started turn → drainForProviderTurn notice → agent turn`

## Spine Narratives (Mandatory)

| Spine | Narrative | Owner |
| --- | --- | --- |
| DS-001 | The only change: the offered list names the two tools. Everything after it exists. | `ClaudeSdkClient` |
| DS-002 | Unchanged. The probe shows the frames are those the registry handles. | Registry |

## Spine Actors / Main-Line Nodes

`ClaudeSdkClient`, Claude CLI, `ClaudeBackgroundTaskRegistry`.

## Ownership Map

- `ClaudeSdkClient` owns which built-ins are offered.
- The registry owns background-task state.

## Thin Entry Facades / Public Wrappers

N/A.

## Removal / Decommission Plan (Mandatory)

| Item | Why | Replaced By |
| --- | --- | --- |
| Doc sentence that Monitor is off | False after the change | Updated paragraph |

## Return Or Event Spine(s)

DS-002 is the event spine. No change.

## Bounded Local / Internal Spines

N/A.

## Off-Spine Concerns Around The Spine

None new.

## Ownership Boundaries

Unchanged.

## Boundary Encapsulation Map

N/A.

## Dependency Rules

Unchanged. Process-wide bindings: `None`.

## Interface Boundary Mapping

N/A. No interface changes.

## Interface Boundary Check

N/A.

## Main Domain Subject Naming Check

N/A. The tool names are Claude's.

## Existing Capability / Subsystem Reuse Check

| Need | Existing | Decision |
| --- | --- | --- |
| Monitor lifecycle | Background-task registry | Reuse |
| Approval | `canUseTool` coordinator | Reuse |

## Subsystem / Capability-Area Allocation

`runtime-management/claude/client` (extend one constant).

## Draft File Responsibility Mapping

As the final mapping.

## Reusable Owned Structures Check

N/A.

## Shared Structure Tightness Check

N/A.

## Final File Responsibility Mapping

| File | Change |
| --- | --- |
| `autobyteus-server-ts/src/runtime-management/claude/client/claude-sdk-client.ts` L93-97 | Add `"Monitor", "TaskStop"` to `CLAUDE_BUILT_IN_TOOLS_ENABLED_BY_AUTOBYTEUS`. Keep the comment's "Re-verify on SDK upgrades", and add why the two are offered (the CLI's Bash advice; background tasks). |
| `autobyteus-server-ts/tests/unit/runtime-management/claude/client/claude-sdk-client.test.ts` (~L29) | Expect the two names (AC-001) |
| `autobyteus-server-ts/docs/modules/agent_execution.md` (~L1040-1043, and the offered-tool list where documented) | Monitor and TaskStop offered. A monitor is a `local_bash` background task; its events are CLI-started turns. |
| A live e2e test under `autobyteus-server-ts/tests/e2e/runtime/`, next to the existing Claude background-task live tests (e.g. `tests/e2e/runtime/claude-agent-background-task.e2e.test.ts`, `claude-self-started-turn-lifecycle.e2e.test.ts`) | AC-002..AC-004, behind the Claude live gate (TESTING.md) |

## Applied Patterns

None.

## Target Subsystem / Folder / File Mapping

As above.

## Folder Boundary Check

N/A.

## Concrete Examples / Shape Guidance

See the Data Contract example.

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Decision |
| --- | --- |
| Keep Monitor off and add instructions (option B) | Rejected (DEC-001) |

## Derived Layering

N/A.

## Change / Refactor Sequence

1. Constant and unit test.
2. Live e2e (Monitor events and completion; TaskStop; running count while active).
3. Docs.

## Key Tradeoffs

- Each monitor event costs a model turn. That is the runtime's design and the agent's choice, the same as in Claude Code.

## Risks

- RSK-001: Anthropic's flag `tengu_amber_sentinel` gates Monitor. When it is off, Claude hides Monitor and does not block `sleep`, so behavior is as before.
  - If the e2e meets an account with the flag off, Monitor will not be in the session's tool list. The test must then report that, not pass silently.

## Guidance For Implementation

- Reproduction to start from: `probe/claude-monitor-taskstop-probe.mjs` shows the frames. Today an AutoByteus Claude run calling Monitor gets "No such tool available".
- Live tests: real Claude via the machine's CLI login, as the server's default auth (`CLAUDE_AGENT_SDK_AUTH_MODE` default `cli`), behind TESTING.md's live gate. Never read keys from `.env`.
- No release without the founder's word.
