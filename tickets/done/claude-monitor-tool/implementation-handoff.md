# Implementation Handoff — autobyteus-622 (`claude-monitor-tool`)

- Folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/claude-monitor-tool/tickets/in-progress/claude-monitor-tool/`
- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/claude-monitor-tool`
- Branch: `codex/claude-monitor-tool`, base `origin/personal` @ `0c7f18de9d` (the solution documents are at `ebcdc1af51`)
- Code commit: `fdcb4ab620`. The ticket documents and evidence are in the commit after it.
- Not pushed. No release.

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: `Architecture Design Complete`, `Small`/`Low`. Direct route; architecture review not selected.
- Requirements doc: `requirements-doc.md` (SR-001; the founder's decision DEC-001)
- Investigation notes: `investigation-notes.md` (Live probe section)
- Solution revision record: `solution-revision-record.md`
- Design spec: `design-spec.md` (SR-001, Ready; Data Contract section)
- Supplemental task artifacts: `probe/claude-monitor-taskstop-probe.mjs`, `evidence/probe-*.jsonl`
- Design review report: `N/A — not applicable`
- Architecture review revision record: `N/A — not applicable`
- Triggering rework report: N/A

## Current Implementation Summary

- `claude-sdk-client.ts`: `CLAUDE_BUILT_IN_TOOLS_ENABLED_BY_AUTOBYTEUS` gains `"Monitor", "TaskStop"`.
  - Its comment keeps "Re-verify on SDK upgrades" and adds why: the CLI's Bash directs waiting to Monitor; a monitor is a background task whose events are CLI-started turns, and TaskStop ends it; both get Bash's approval.
  - `disallowedTools` is unchanged.
- The data contract is as designed: the SDK `tools` option now is `[Bash, Read, Edit, Write, Glob, Grep, NotebookEdit, WebFetch, WebSearch, Skill, Monitor, TaskStop]`.
- No registry, lifecycle or approval change. The live e2e confirms the frames are those the registry handles (below).
- REQ-005, approval: only `Skill` is pre-allowed (`claude-session-tooling-options.ts` `resolveAllowedToolNames`). `Monitor` and `TaskStop` therefore reach `canUseTool` and the AutoByteus approval exactly as `Bash` does. With auto-execute on (the live harness), they run without a prompt, as Bash does.
- Tests:
  - the unit test's expected list (AC-001);
  - two registry unit cases (AC-003, AC-004): a monitor stopped by TaskStop's `killed`/`stopped` frames, and a running monitor ended `stopped`/`run_ended` by `clear()` when the run's process ends;
  - the new live e2e `tests/e2e/runtime/claude-monitor-tool.e2e.test.ts` (gate `RUN_CLAUDE_E2E=1`, machine's CLI login, haiku, every installed CLI):
    - **MON-01** (AC-002, AC-004):
      - the Monitor call (no "No such tool available", no failed tool);
      - a `shell` task with the monitored command, counted in `background_tasks_running` while it runs;
      - a CLI-started turn per event, the agent's replies with the ticks;
      - `running` → `completed`, and the count back to 0.
    - **MON-02** (AC-003): Monitor on an endless script, then TaskStop: `running` → `stopped`, count 0.
  - RSK-001: each case first reads the CLI's `system/init` tool list, by wrapping `ClaudeSession.handleFrame`. Without Monitor it fails with "Monitor is not among this Claude session's tools (…): either AutoByteus does not offer it, or Anthropic's flag tengu_amber_sentinel is off for this account". It never passes without Monitor. Optional `CLAUDE_MONITOR_E2E_EVIDENCE_DIR` keeps per-case JSON.
- Docs (`docs/modules/agent_execution.md`):
  - the offered built-ins list now names `Monitor` and `TaskStop`, with why and Anthropic's switch;
  - the command paragraph no longer says Monitor is off, and describes the monitor's frames and CLI turns (AC-005).
- Implementation cycle: `Initial`. Revision record: `implementation-revision-record.md`. Current revision: `IR-001`. Solution: `SR-001`. Other revision IDs: `N/A`. Triggering findings: `N/A`.

## Routing Classification (Mandatory)

- Task size: `Small`
- Architecture risk: `Low`
- Design classification reference: `design-spec.md` "Task Size And Architectural Risk"
- Classification confirmed or changed: `Confirmed`
- Evidence: one constant changed. The live e2e shows no frame the registry does not handle, no monitor task missing from the view, and no approval gap, so none of the escalation triggers fired.
- Selected route: `Direct API/E2E`
- Lightweight implementation self-review completed for the direct route: `Yes`. Checked:
  - the diff against the Final File Responsibility Mapping;
  - the comment keeps the upgrade rule;
  - the e2e's failure path names its reason;
  - the existing live background-task cases still pass with Monitor offered (IMP-05).
- New design impact or escalation trigger: `None`

## Reviewed Behavior Implementation Trace

| Behavior ID | Approved Change | Implemented Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| BEH-001 | Monitor offered; approval as Bash | `claude-sdk-client.ts` list → CLI init `tools` → `canUseTool` | IMP-01: missing on the base; IMP-03: offered, called and succeeded (both CLIs) |
| BEH-002 | Monitor events wake the agent (existing handling) | CLI `task-notification` turns → `drainForProviderTurn` notice | IMP-03 MON-01: three "Claude started a turn on its own." notices, replies "tick 1..3", then "Background task completed: tick counter (completed)" |
| BEH-003 | Monitor lifecycle (existing registry) | `ClaudeBackgroundTaskRegistry` | IMP-03: `shell` task with its command; running count `0 → 1 → 0`; `running` → `completed`. Unit: `run_ended` on the process end |
| BEH-004 | TaskStop offered | Same list | IMP-03 MON-02: `TaskStop {task_id}` → `stopped`; unit case on the `killed`/`stopped` frames |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`. The registry, approval, journal, `disallowedTools`, UI and other runtimes are untouched.

## Key Files Or Areas

- `autobyteus-server-ts/src/runtime-management/claude/client/claude-sdk-client.ts`
- `autobyteus-server-ts/tests/unit/runtime-management/claude/client/claude-sdk-client.test.ts`
- `autobyteus-server-ts/tests/unit/agent-execution/backends/claude/session/claude-background-task-registry.test.ts`
- `autobyteus-server-ts/tests/e2e/runtime/claude-monitor-tool.e2e.test.ts` (new)
- `autobyteus-server-ts/docs/modules/agent_execution.md`

## Important Assumptions

- **The first snapshot's command.** A monitor's first snapshot carries no command; the next one, at once, carries it. The live run shows this, and it is the documented order for a background Bash (`background_tasks_changed` before `task_started`). The e2e waits for the command, as the Bash case does.
- **No notice for a stopped monitor.** A monitor stopped by TaskStop gave no `SYSTEM_TASK_NOTIFICATION` in the live run, because the stop happened inside the agent's own turn. AC-003 asks only for `stopped` and the call's success, and the registry's notice rule is unchanged.
- **Endless script without events.** MON-02's endless script prints its first line after 60 s, so no event turn interleaves with the TaskStop message.

## Known Risks

- RSK-001: Anthropic's flag `tengu_amber_sentinel` gates Monitor. Where it is off, the CLI hides Monitor and the behaviour is as before. The e2e says so instead of passing.
- **FU-001, outside this ticket, marked urgent.** The AutoByteus Claude session's init frame also listed the account's claude.ai connector tools (`mcp__claude_ai_Claude_Docs__*`, including `delete`). The investigation notes said this came from the probe's options; it also happens with AutoByteus's own options, though not in every session (the base run had none). It is not caused by this change: `tools` governs only built-ins. Recorded in `follow-ups.md` with its evidence.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: `Bug Fix`
- Reviewed root-cause classification: `Local Implementation Defect` (a stale list)
- Reviewed refactor decision: `No Refactor Needed`
- Implementation matched the reviewed assessment: `Yes`
- If challenged, routed as `Design Impact`: `N/A`
- Evidence / notes: IMP-03; the registry needed nothing.

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`
- Legacy old-behavior retained in scope: `No`. The doc sentence "AutoByteus does not enable `Monitor`" is removed.
- Dead code in the touched files and modules removed: `Yes` (none found)
- Dead code found elsewhere, added to `follow-ups.md`: None. FU-001 is a behaviour finding, not dead code.
- Shared structures remain tight: `Yes`
- Canonical shared design guidance was reapplied during implementation: `Yes`. That includes Principle 17: the contract's one field change was validated live (IMP-03).
- Deviations from a design principle decided during implementation: `None`
- Changed source files within the size guardrails: `Yes`. One constant, +4 lines.

## Persisted Data Transition Check (When Applicable)

- Approved decision: `Not Affected`

## Environment Or Dependency Notes

- Fresh worktree setup: `pnpm install --frozen-lockfile`, then `pnpm -C autobyteus-server-ts prepare:source`. The tests resolve `@autobyteus/application-sdk-contracts` from its build.
- Live runs used the machine's Claude login (`CLAUDE_AGENT_SDK_AUTH_MODE` default `cli`) in a clean environment (`env -i` with the real HOME/USER/LOGNAME, as the test header says). They read no key from `.env` or the environment.
- The two installed CLIs are `path-claude` and `sdk-bundled-claude`.
- `autobyteus-application-backend-sdk/dist/` and `autobyteus-application-sdk-contracts/dist/` are untracked build leftovers, not staged.

## Checks Run

Evidence is in `evidence/impl/`. Environment: macOS arm64, Claude CLIs `path-claude` and `sdk-bundled-claude`, model haiku, on 2026-11-30.

| Check ID | Command Or Steps | Commit | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | Reproduction: `RUN_CLAUDE_E2E=1 vitest run tests/e2e/runtime/claude-monitor-tool.e2e.test.ts -t MON-01`, on the source before the change | base `ebcdc1af51` + the new test | `ClaudeSdkClient` options → live CLI | AC-001, AC-002, RSK-001 failure path | Fails as expected, both CLIs | `IMP-01-repro-base-MON-01.txt` | `Monitor is not among this Claude session's tools (Bash, Edit, Glob, Grep, NotebookEdit, Read, Skill, WebFetch, WebSearch, Write, mcp__autobyteus_agent_tools__search_memory)` |
| IMP-02 | `vitest run tests/unit/agent-execution/backends/claude tests/unit/runtime-management/claude` | `fdcb4ab620` | Client options, registry (incl. the two monitor cases), Claude session units | AC-001, AC-003/AC-004 (unit), AC-006 | Pass | `IMP-02-claude-unit.txt` | `Test Files  37 passed (37)`, `Tests  378 passed (378)` |
| IMP-03 | Live e2e `claude-monitor-tool.e2e.test.ts` with `CLAUDE_MONITOR_E2E_EVIDENCE_DIR` | `fdcb4ab620` (same source) | Real CLI + SDK → session → registry → AgentRun → websocket | AC-002, AC-003, AC-004 (running count), REQ-003 | Pass: 4/4 (MON-01, MON-02 × 2 CLIs) | `IMP-03-live-monitor-e2e.txt`, `IMP-03-live-monitor-e2e/MON-0*-*.json` | `Tests  4 passed (4)`. In the JSON: `offeredTools` includes `Monitor`, `TaskStop`; MON-01 `runningCounts` `…0, 1, …, 1, 0…`, notices ×3 "Claude started a turn on its own." + "Background task completed: tick counter (completed)"; MON-02 calls `Monitor`, `TaskStop`, statuses running → stopped |
| IMP-04 | `pnpm -C autobyteus-server-ts typecheck` | `fdcb4ab620` | All server source and tests | AC-006 | Pass | `IMP-04-server-typecheck.txt` | `production errors: 0; test-file errors: 972 in 299 files (baseline 972 in 299 files)`, `PASS` |
| IMP-05 | Existing live e2e `claude-agent-background-task.e2e.test.ts` (regression: Monitor offered beside background Bash) | `fdcb4ab620` (same source) | Background Bash lifecycle with the new tool list | AC-006, preserved behaviour | Pass | `IMP-05-live-background-task-regression.txt` | `Tests  12 passed (12)` |

- Not run:
  - `background-task-status-count.e2e.test.ts` BTS-04 (Claude idle count; IMP-03 covers the count while a monitor runs);
  - an approval prompt with auto-execute off (the path is shared with Bash; the harness runs with auto-execute on);
  - a restart of the server while a monitor runs (unit-level `run_ended`);
  - the full server unit suite.

## Frontend Rendered-Result Check (When Applicable)

`Not Applicable`: server only. The background-task view and notices are the existing ones, fed by the same frames.

## Downstream Coverage Hints / Suggested Scenarios

- Auto-execute off: Monitor asks for approval, as Bash does (AC-002 alternate).
- A Team member or Org member on Claude using Monitor (the same session path).
- The desktop or phone background-task view while a monitor runs, and after a reload (history shows the CLI-started turns).
- BTS-04 with a monitor instead of background Bash, if wanted.

## API / E2E / Executable Coverage Investigation And Execution Still Required

- Independent validation of AC-001..AC-006 and the confidence classification.
