# Implementation handoff: autobyteus-725 Round C

Author: implementation engineer. Branch `codex/small-reds-725-round-c`, base `origin/personal` @ `464bda0e9b`.

## Phase C-1 (design-side, no product change): ready, except the diagnostics build

The diagnostics build waits for the 688 Part B merge freeze to end (the SD, 2026-12-03), then a refresh onto the new head.

| # | Item | State | Evidence |
|---|---|---|---|
| 1 | DEC-C1 rule tests, red first, both owners, injectable timers | Done. 4 red / 16 green, red exactly where DEC-C1 differs from today. | `evidence/C1/IMP-C1-01-rules-red-first.log` |
| 2 | RC-12 log-only diagnostics (DEC-C2), never committed | Patch written. A dry apply at base matched every anchor, then was reverted (src clean). **Not built**, held by the freeze. | `evidence/RC12/RC12-apply-diagnostics.py`, `evidence/RC12/RC12-diagnostics.diff` |
| 3 | D1: skill-update-notice-live expectations to the inline-code wording | Edited (L202, L342). Live run in the window. | the diff in the commit |
| 4 | The four live-gate headers cite 701 DEC-005 | Edited (comments only). | the diff in the commit |
| 5 | FU-002 design note (DEC-C3) | Written. | `evidence/design-note-turn-started-origin.md` |

### 1. The rule tests

- `tests/unit/standalone-agent-run-root/delegated-run-idle-shutdown-rules.test.ts` (agent copy).
- `tests/unit/agent-team-execution/delegated-team-idle-shutdown-rules.test.ts` (Team copy; "a change into quiet" is read
  per member).
- Each uses a time-aware fake clock on the owners' existing `timers` seam. No product source change.
- Red today, in both owners:
  - rule 1 "quiet after quiet does not restart": deadline 1600 instead of 1000. The canonical idle before every backend
    event re-arms.
  - rule 3 "a not-quiet fire arms one more grace period": no deadline. Today a not-quiet fire does nothing and waits for
    a later quiet signal. This is the candidate RC-12 cause.
- Green today: start arms; running/initializing cancel; task end arms (rule 2); a failed shutdown does not re-arm (rule 4);
  a shut-down copy is not re-armed.
- C-2 makes the red ones green. If RC-12's run changes DEC-C1, these tests change with it.

### 2. RC-12 diagnostics (DEC-C2)

- Prefix `[725-RC12]`, with an ISO time on every line. It logs:
  - every Team event the Team schedule sees: member agentRunId and address, event, status, task id, and running-task
    count per member and in total;
  - ARM (with grace) / CANCEL (with status) / FIRE / FIRE-RESULT of both idle owners;
  - on a fire, the quiet chain. That is the root's skip reason (termination / not admitting) and the Team manager's
    (preparing / lifecycle). It also gives **which member answered not quiet**, and inside that member which guard
    refused:
    - `construction`, `readiness`, `activation`;
    - the manager's `existing` / `attempt-in-flight`;
    - `preparing`;
    - `input-dispatch`, `interrupt`, `active-turn:<kind>`, `pending-command`, `running-tasks:<n>`, `admission`.
- Log-only. The AgentRun guard keeps its order: admission (which has a side effect) is still asked last, and only when
  no other guard refused.
- Eight src files. The script asserts each anchor's match count and prints the paths to revert with
  `git checkout -- <paths>`.
- Both nodes of the two-server file run this worktree's `dist/app.js` (test header L25-26), so one build serves alpha and
  beta.
- **Before the window, after the freeze and refresh** (none of it is a window run):
  1. Re-apply the patch on the new head. 688 changes Team and Org member streams, so an anchor may move; the script fails
     loudly if one does.
  2. Typecheck.
  3. `pnpm -C autobyteus-server-ts build` and `test:integration:prepare` (Brief Studio's package), at load ≤ 40.
  4. Keep src patched and uncommitted until the window's runs end, then revert.

### Window runs (load ≤ 20 at start, one at a time)

| Run | Command (env -i allowlist) | Minutes |
|---|---|---|
| R1: RC-12, the whole two-server file with diagnostics | `RUN_AGY_FAILURE_E2E=1 REMOTE_E2E_EVIDENCE_DIR=<evidence>` … `vitest run tests/e2e/remote-collaboration/remote-delegation-two-server.e2e.test.ts` | ~6-7 (Round A's clean run ~5) |
| R2: confirm only if R1 leaves doubt | the same | ~6-7 |
| R3: D1 live | `RUN_SKILL_NOTICE_E2E=1 SKILL_NOTICE_E2E_RUNTIMES=claude_agent_sdk` … `skill-update-notice-live.e2e.test.ts` | ~1-2 (Round B: ~35 s) |
| Margin | reading the logs between runs, load checks | ~5-8 |
| **Total** | | **~20-25** (25 if R2 runs) |

- R3 uses the host's Claude login. It needs no vault key.
- No AGY live run is in this window. The two-server file uses the scripted AGY CLI, with no provider inference.

### D3 (REQ-C6, SR-003): the AGY Solution Designer Org probe

- `autobyteus-web/tests/e2e/agy-actual-solution-designer-skill-org-probe.mjs`:
  - The precondition checks the two principle links in `references/`. Today's package passes it: both are links that
    resolve inside the Team, to `shared/`.
  - The Team lookup now uses "Product Team", the package's rename (`autobyteus-agents` `a3f0699`). Counts are still
    6, 2, 6.
  - `node --check` passes.
- The capsule assertions now follow the link design (the SD's DEC-C6 / SR-004, option (a) of
  `evidence/proposals/D3-capsule-assertions.md`). One helper, `linkedSkill(label)`, runs after the first turn and again
  after the restore. It checks:
  - the capsule's `skills/solution-designer` is a directory link whose realpath is the source skill folder;
  - both principle files read through it match the source sha256;
  - the source links are still links.
- The manifest and workspace checks are unchanged. Evidence fields: `firstTurn.linkedSkill`, `restore.linkedSkill`,
  `restore.sameLink`.
- An offline simulation passed: a directory link to today's skill folder satisfied the helper, and the simulation folder
  was then removed.
- The live run comes after the freeze, at load ≤ 40, with the shared AGY model, outside RC-12's window. It uses the host
  AGY login and adds to the agy history. About 5-8 minutes: a backend, a Nuxt dev server, one AGY turn, a restart, and a
  second turn.

### Not done, and why

- The diagnostics build, typecheck and integration prepare: held by the 688 merge freeze ("no builds").
- No live or E2E run (C-1 is design-side, and the freeze).

### Left in the worktree, not committed

- `autobyteus-application-backend-sdk/dist/` and `autobyteus-application-sdk-contracts/dist/` from the setup prebuild.
  They are build output.
- `/tmp/impl-725c/` (my guard runner and dry-apply output) is kept for the window. I delete it by exact name at the round's end.
