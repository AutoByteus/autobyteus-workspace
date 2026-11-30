# API/E2E Coverage Investigation — test-maintenance-546, Round B

## Investigation Meta

- Requirements Doc: `tickets/done/test-maintenance-546/requirements-doc.md` (archived Round A ticket; REQ-009, REQ-015; SR-001/SR-003)
- Design Spec: `tickets/in-progress/test-maintenance-546-round-b/design-spec.md` (SR-004)
- Solution Revision Record: `tickets/in-progress/test-maintenance-546-round-b/solution-revision-record.md`
- Design Review Report / Architecture Review Revision Record: `N/A — not applicable` (direct route, Medium/Low)
- Implementation Handoff: `tickets/in-progress/test-maintenance-546-round-b/implementation-handoff.md` (IR-001)
- Implementation Revision Record: `tickets/in-progress/test-maintenance-546-round-b/implementation-revision-record.md`
- Code Review Report / Revision Record: `N/A — not applicable`
- API/E2E Revision Record: `tickets/in-progress/test-maintenance-546-round-b/api-e2e-revision-record.md`
- Current API/E2E Revision ID: `API-REV-B01`
- Current Investigation Round: 1 (Round B)
- Trigger: implementation handoff IR-001
- Prior Investigation Reviewed: Round A's (`tickets/done/test-maintenance-546/`), for the context of the probes and FU-003
- Latest Authoritative Investigation: this file

## Current Requirement And Design Basis

- **REQ-009:** the test-only GraphQL fields `restoreAgentRun` and `agentRunCollaborationMemberProjection` are removed, along with their payload types and `StandaloneRootMemberViewProjectionService`. Callers move to product paths or a service-level helper, and the docs are updated.
- **REQ-015:** the file-preview probe opens the delegated copy as its own Team run, and N-001..N-009 pass on a packaged build.
- **Design rule (SR-004):**
  - In-process suites restore through `AgentRunService.restoreAgentRun`, using one shared helper.
  - Built-server suites and probes restore with the user's message.
  - Local children are read by their own run; peer children through `/ws/peer-run`.
  - No caller loses the purpose of its check.

## Changed Behavior Summary

| Boundary | Change Type | Coverage Consequence |
| --- | --- | --- |
| GraphQL schema (two fields and two types removed) | Removed | prove no reference is left (repository-wide grep); `codegen:check`; the resolver unit test |
| `StandaloneRootMemberViewProjectionService` and its wiring | Removed | grep; the suites that load the composition |
| ~45 test/probe callers | Changed (tests) | review each case whose meaning moved; rerun every changed suite that can run here |
| `tests/e2e/helpers/restore-agent-run.ts` | Added | the in-process half is only correct if each user's server runs in the test's process; the message half starts a turn, so check the cases that assert something afterwards |
| file-preview probe journey | Changed | rerun N-001..N-009 on the packaged build |

## Review Findings Before Execution (diff and code)

- **Repository-wide search:** no reference to either field, either type or the service is left outside `tickets/`. The exceptions are FU-B01's mock (an already-broken harness) and the service-level `RestoreAgentRunResult` in `agent-run-service.ts`, which stays. I used `git grep -w`; `\b` does not work in `git grep -E` here.
- **In-process helper users:** all 21 build the app in the test's process. The only `spawn` calls start a probe and a CLI wrapper, not a server. A user with a separate server would restore through the wrong service.
- **Strength of the moved assertions:**
  - `stopped-run-model-config`: was `{success, runId}`; now `accepted`, followed by the same `isActive` and editability checks.
  - `removed-remote-provider`: the same refusal texts, now carried by the rejected ack.
  - `deepseek-scripted`: the same `KEY_MISSING_TEXT`.
  - RC-37 (beta down): `until` requires an `ERROR` frame within 25 s, and no snapshot is allowed. Before, the check was an error or `null`, so it is equivalent or stricter.
  - restart-reminder: the 10 restores were each followed by the case's own message, which now restores the run. The cases' assertions are unchanged, and the old `restore` check is implied by the input reaching the model.
  - projects: the agent-root branch could only throw before, and now throws plainly. No case reaches it.
- **Meaning shifts to execute rather than accept:**
  - (a) `restoreAgentRunByMessage` starts a "Continue." turn. Its users are `built-studio-roots.restoreRoot` (closed-run-attachments, open-task-tree-upgrade-startup), `delegated-copy-project-folder` and `stopped-run-model-config`.
  - (b) claude-agent-effort-only-live now counts the session start that the restoring message makes.
  - (c) The tree probe's `restoreRoot` for an agent root is now a message. The implementation's second full run failed BR-015 later than base did, with "agent: browser errors after the second restart". That could come from the change, so I rerun it.

## Project Execution Discovery

- Worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/test-maintenance-546-round-b`, branch `codex/test-maintenance-546-round-b`, HEAD `495990a2ee`, base `445f5f2c9f`. The working tree is clean.
- Builds:
  - The server `dist` was built at 14:10; no product source file is newer, and it holds none of the removed names.
  - The packaged app was built at 14:02; no product source file is newer either. The file-preview probe runs with `--skip-build`.
- `TESTING.md` rules that apply: `env -i` with a fresh HOME; suite gates; one heavy run at a time; isolated data. For live keys, the test vault (READY: Anthropic, DeepSeek).

## Planned Cases

| Case ID | Criteria | Kind | Command / Steps | Why |
| --- | --- | --- | --- | --- |
| API-B00 | REQ-009 | Static | repository-wide `git grep -w`; `codegen:check`; resolver unit (`agent-run.test.ts`) | removal complete, client current |
| API-B02 | REQ-009 | Rerun | built-server suites restored by message: stopped-run-model-config, removed-remote-provider, append-only-message-logs-startup, task-agent-own-run-startup | meaning shift (a) |
| API-B03 | REQ-009 | Rerun | `built-studio-roots` users: closed-run-attachments, open-task-tree-upgrade-startup; delegated-copy-project-folder | meaning shift (a) |
| API-B04 | REQ-009 | Rerun | restart-reminder-built-server (`RUN_RESTART_REMINDER_E2E=1`) | 10 restores now by the case's message |
| API-B05 | REQ-009 | Rerun | in-process helper users (AGY fake, scripted DeepSeek, native tool search, large-run timing, delegation-forest-restore, mcp cleanup, work-journal, own-stream, package live refresh) | helper half 1 |
| API-B06 | REQ-009 | Rerun | the 10 projects suites | reads moved; FU-B02/B03 must be the only failures, the same as on base |
| API-B07 | REQ-009 | Rerun | remote-delegation-two-server | peer reads through `/ws/peer-run`; RC-37 |
| API-B08 | REQ-009 | Live | claude-agent-effort-only-live (`RUN_CLAUDE_E2E=1`, vault, api-key mode, private config); autobyteus-anthropic-stored-config-resume; deepseek-harness-live | (b), and the helper on real providers |
| API-B09 | REQ-015 | Rerun | file-preview probe `--skip-build`, 2 runs | N-001..N-009 |
| API-B10 | REQ-009 | Rerun + investigate | projects-left-navigation (full); task-closure-tree BR-012..BR-016, repeated, with the BR-015 errors read | (c) |

- Test progress log needed: `Yes`

## Not Tested / Deferred

| Behavior / Boundary | Reason | Risk | Follow-Up |
| --- | --- | --- | --- |
| Grok live suites, agent-runtime-graphql (Codex, LM Studio), agent-semantic-memory-live, search-memory, skill-links, agy-compaction-live | Grok runs on the user's login; the vault's OpenAI/Codex key expired (2026-11-30); no LM Studio key. Each changed only by the mechanical helper call, which the in-process reruns and the Anthropic/DeepSeek live runs exercise | Low | — |
| mobile-shell full probe | one removed read that only ever threw for local children; the implementation ran it (MSP-03/06/07/33/124 cover `storedHas`); the eight failures are FU-B05, also failing on base | Low | FU-B05 |

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: `Yes`, decided during execution. `claude-agent-effort-only-live` reads frames through `agentStreamFramesOf`: its `turn()` has been stale since autobyteus-461 (`SEGMENT_CONTENT_BATCH`), and Round B's change to that file can only be proven live with the fix.
- Reroute Required: `No` (so far)
