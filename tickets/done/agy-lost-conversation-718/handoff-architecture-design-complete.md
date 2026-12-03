# Architecture Design Complete — agy-lost-conversation-718 (Project Task autobyteus-718)

- From: Solution Designer, 2026-12-03 · To: `/implementation_engineer` (direct route: `Small` / `Low`)
- Requested by: `/project_task_manager` (Task autobyteus-718: FU-007 of 706, a product defect, red first)
- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/agy-lost-conversation-718` · Branch: `codex/agy-lost-conversation-718` · Base: 706's held branch `codex/agy-live-model-706` @ `156d677c8e` · Target: `origin/personal`, after 706 merges and the freeze ends
- Ticket folder: `tickets/in-progress/agy-lost-conversation-718/` — requirements (Approved), investigation notes, design spec (Ready), revision record; `evidence/IMP-agy-unknown-conversation-probe-706.txt`

## The request

On agy 1.5.22, restoring an Antigravity run whose CLI conversation is gone fails with a generic error; the autobyteus-599 renewal never starts. Fix it (product, small, red first), update `agy-restore-live`'s last step, add a scripted case, run live once, say what the person sees before and after (standalone and member), and list other CLI drift of this kind (events now arriving before `init`).

## What to build (design spec)

- `agy-stream-process.ts`: a pre-init `result` fails the start as a startup refusal carrying the CLI's `status` and `error` (`AGY_STARTUP_REFUSED: <error>`); other pre-init event kinds stay `AGY_STREAM_BEFORE_INIT`; first failure wins.
- `agy-agent-run-backend-factory.ts` `launch`: for a restore of `expectedId`, a refusal whose reason is exactly `conversation "<expectedId>" not found` → `SavedRuntimeSessionMissingError(ANTIGRAVITY_CLI, expectedId, { cause })`; other refusals rethrown; keep the agy 1.5.14 branch (DEC-001).
- Fixture `agy-failure-cli.mjs`: a 1.5.22 not-found mode emitting the probe's exact shape and exit 1.
- Tests: unit (stream process; factory: exact ID, another ID, another pre-init event), red first; built-server scripted cases on the 1.5.22 shape for standalone and member (LS-01..03 unchanged); `agy-restore-live` last step expects the missing-session error (remove 706's "red until 718" comment); `lost-session-renewal-live` gets AGY case LC-04 (DEC-003: after era 1, replace the run's own saved conversation ID with a never-used one in the test-owned data root; never touch the user's agy folder).
- Answers: the person's error text before (base) and the 599 notice after, standalone and member; probes without inference of other pre-init refusals (retired model, signed out, bad `--add-dir`, unknown `--agent`), listed; release-note line (draft in the requirements).

## Constraints

- RELEASE FREEZE: nothing merged into or pushed to `personal`. No live or heavy run while the release's pre-tag smoke runs; I relay the PM's signals. Live runs: two, one at a time, load ≤ 40, AGY host login (adds to the user's agy history: say so).
- TESTING.md, DESIGN.md; `env -i`; evidence only in `evidence/`; delete only your own files by exact name; no Docker; no release. One result per round then stop; stop background tasks before routing.

## Route

- 2026-12-03: `Architecture Design Complete` → `/implementation_engineer`.
