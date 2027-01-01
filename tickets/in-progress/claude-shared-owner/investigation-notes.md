# Investigation Notes · Round 38 · claude-shared-owner

## Initial Request And Clarifications

- Task **autobyteus-163** (Round 38, part of autobyteus-98) from /project_task_manager, IN_PROGRESS. Re-read before this hand-off: unchanged, no comment.
- WHY NOW (Task text): the code reviewer suggested giving the two-way folder dependencies priority. The user: "Yeah, yeah, I think your suggestion is good. Give it more sweeps. It's not like we have to do it step by step."
- WHAT (Task text): "`agent-execution` imports `runtime-management` in 119 places; 4 files under `runtime-management/claude/client` import back, all from `agent-execution/backends/claude/claude-runtime-shared.ts` (small value helpers, a logger, the SDK module name). Give what they need its right owner, so that only one direction remains. Counted on 952947ea34 by reading imports; not trialled. Measure again at the start."
- CONSTRAINTS (Task text): "No behaviour change. Architecture review and code review. No release or tag. Do not touch the user's running agents or real data; do not restart or update a running node. Rule files: correct a statement this round makes wrong; a new rule comes to me with exact wording."
- DONE WHEN (Task text): "This pair is gone at depth 1, no new pair at any depth, typecheck at baseline, touched tests green, merged on `personal`, worktree and branch cleaned up, follow-ups recorded. Expected Small / Low."
- User, 2026-12-31, after a power cut: "Continue, that was the power off." The worktree had been half made; it was removed (no changes, no commits) and made again.
- Worktree `/home/autobyteus/workspace/.codex/worktrees/claude-shared-owner`, branch `codex/claude-shared-owner`, from origin/personal `751733192f`. `personal` had not moved when this was written.

## Evidence

C = `autobyteus-server-ts/src/runtime-management/claude/client`; A = `autobyteus-server-ts/src/agent-execution/backends/claude`. Line numbers are of the base.

| ID | Finding | Source |
| --- | --- | --- |
| E1 | 120 imports `agent-execution` → `runtime-management`. Back: 4 files, all from `A/claude-runtime-shared.ts`: `C/claude-sdk-client.ts:9–14`, `claude-sdk-control-query.ts:2`, `claude-sdk-model-normalizer.ts:6`, `claude-sdk-streaming-session.ts:1`. | `grep` |
| E2 | The file holds four value readers (`asObject`, `asString`, `asNonEmptyRawString`, `asArray`), the SDK's package name, the permission type, a `logger`, the type `ClaudeSessionEvent` and `toLowerTrimmed`. The client uses `asObject`, `asString`, the name, the type and `logger`. 13 files of the backend use the readers. | Read; `git grep` |
| E3 | `toLowerTrimmed` has no user in source, tests, web or scripts. The package name has one: `claude-sdk-client.ts`. | `git grep` |
| E4 | `C/claude-sdk-executable-path.ts:17` has its own, identical `asString`. | Read |
| E5 | The SDK exports `PermissionMode` (`sdk.d.ts:2411`): our four values plus `dontAsk` and `auto`. The product uses only `"default"`. With our type placed in `claude-sdk-client.ts`, the cycle check reported `claude-session-config.ts` as new in the 454-file import cycle; with the SDK's type there is no finding. | Read; cycle check on both trial versions |
| E6 | `A/claude-workspace-resolver.ts` and `A/session/claude-session-event-debug.ts` have private readers too; the second one's answer differently. About 60 such private helpers exist in the server. Not needed for this pair. | `grep` |
| E7 | The trial: pair gone at depths 1, 2 and 3; 75/217/248 → 74/216/247; 0 new; no finding. Both typechecks at baseline. Build passes. Unit 398 passed (before the new test file), integration 2 passed and 24 skipped, E2E 8 passed and 84 skipped (live gates), architecture 91 passed. No unused name in the touched source files. Emitted JavaScript differs as AC-002 says. | SD-02, SD-03 |
| E8 | Nine faults in the moved pieces: the existing tests catch six. Not caught, and not on the base either, as neither the code nor these tests changed: an array read as an object, a wrong SDK package name, a lost debug-log line. The new test catches the first. For the second, a probe loaded the real SDK with the built client, and the live suites would fail. The third is a line printed only under `DEBUG_CLAUDE_AGENT_SDK`. | SD-02 |

## Documents

- No doc, rule file or catalog entry names `claude-runtime-shared` or the moved pieces.

## Supplement Inventory

| File | What it is |
| --- | --- |
| `evidence/SD-01-trial.diff` | The whole change against the base |
| `evidence/SD-02-checks.log` | Results of every check |
| `evidence/SD-03-emitted-js.diff` | Emitted JavaScript, base against trial, per source file |
