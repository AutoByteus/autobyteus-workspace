# Implementation handoff: autobyteus-725 Round C

Author: implementation engineer. Branch `codex/small-reds-725-round-c`. Base `origin/personal` @ `464bda0e9b`, refreshed
onto `76049d5fe1` (688 Part B).

## Round C result (2026-12-03): closed without R2 (DEC-C8)

- **Product source:** no change. The tree holds tests, probe and doc edits only. The RC-12 diagnostics are reverted, and
  `dist` was rebuilt clean (0 `[725-RC12]` in dist).
- **C1 rule tests:** in the tree, and **expected red until C1 is built**. See "How the red rule tests stay out of the way"
  below.
- **RC-12 (DEC-C8):**
  - Status: "passes at low load (R1 61/61, RC-12 152 s at 15.58; Round A at 11); fails in 219's runs at loads 12-80
    (cause unseen)".
  - C1's rule 3 is the **candidate cause, not proven**.
  - The console.warn diagnostics patch stays in `evidence/RC12/` for a later C1 validation run that meets the (20, 40]
    band naturally.
- **D1 live PASS, D3 live PASS** (below). The four headers and the FU-002 note are done.
- **D5 (REQ-C7, DEC-D5)**, test-only: `tests/architecture/application-framework-boundaries.test.ts` "guards the exact
  SR-011 host definition and public/general run authority" approves a fifth ambient `getAgentRunService` importer,
  `src/services/agent-streaming/agent-run-follower.ts`, with the SD's comment.
  - Checked against the code before adding:
    - `nodeAgentRunFollowSources()` has one caller, `createAgentStreamHandler` (`agent-stream-handler.ts:529`), beside its
      own `getAgentRunService()`;
    - an unbound service throws "The process AgentRunService is not initialized."
  - **The whole `tests/architecture` folder: 14 files, 73 tests, all PASS; no other red**
    (`evidence/D5/IMP-D5-01-architecture-folder.log`).
  - **Deviation:** that run started at a 1-minute load of **44.62**, above the Task's bound of 40. I had already deleted
    the guard runner and did not check first. The run took seconds, and nothing else of mine ran.
- **The two-server file** (`remote-delegation-two-server.e2e.test.ts`) is not edited anywhere in this tree, so there is
  no overlap with autobyteus-16.
- **Next:** C1's product change goes to design review and the founder before any build (the SD).

### How the red rule tests stay out of the way (personal stays green)

- Both rule files are in the default server unit suites: `pnpm -C autobyteus-server-ts test:unit` (`tests/unit`), and
  `vitest.config.ts` includes `tests/**/*.test.ts`.
- The four red cases are marked **`it.fails`** (vitest 4.1.12), each with a comment:
  - agent owner: "rule 1: quiet after quiet …" and "rule 3: a fire that finds the copy not quiet …";
  - Team owner: "rule 1: a member's quiet after its own quiet …" and "rule 3: a fire that finds the Team not quiet …".
- `it.fails` runs the case and passes while its assertion fails. Today's run: **16 passed | 4 expected fail, exit 0**
  (`evidence/C1/IMP-C1-03-rules-marked-expected-fail.log`).
- The moment an owner follows the rule, the case turns red. So C-2 must change `it.fails` back to `it`, and nothing goes
  green silently.
- No skip, no env gate. The other 12 rule cases are plain `it` and green today.

### RC-12 window runs

- **R1** (GO from the PM): started 23:10:00 at a 1-minute load of **15.58** (my check at 23:09:54: 15.98). The result was
  **61/61 PASS** in 13.5 min, and RC-12 passed in 152 s (`evidence/RC12/IMP-RC12-04-R1-*`).
  - The file has grown to 61 cases, so the ~6-7 min estimate was low.
  - **Beta printed no diagnostics.** The two-server file starts beta with `LOG_LEVEL=WARN` (its L290/L296; only alpha gets
    INFO, L919), so console.info never reached beta's log.
  - Alpha's lines show the patch works on the agent owner (FIRE → QUIET-GUARD quiet → FIRE-RESULT prepared=true →
    FIRE-FINISH accepted).
- **The patch now logs with console.warn.** It was re-applied (no anchor moved) and rebuilt
  (`IMP-RC12-05-rebuild-warn-diagnostics.log`).
- **R2 (DEC-C7, one catch attempt at a natural load in (20, 40]):** never started. My readings were 60.74 (23:27),
  16.25 (23:32) and 9.24 (23:42), none in the band. The SD closed without R2 (DEC-C8).
- Two earlier GOs were not started, because my own reading was above 20: 25.06 at 22:47:20 and 20.07 at 23:08:48.
- **Afterwards:** diagnostics reverted (src clean). Clean rebuild PASS (`IMP-RC12-06-clean-rebuild.log`). No process
  left. The test's temp root was already removed.

## Phase C-1 (design-side, no product change)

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

### After the 688 Part B freeze: refreshed onto `76049d5fe1`

- **Rebase:** my three commits applied cleanly onto `origin/personal` @ `76049d5fe1`.
  - Part B changed two of my files on other lines, so no conflict:
    - `skill-update-notice-live.e2e.test.ts`: the history read moved to `agentRunHistoryPage` frames.
    - the AGY Org probe: member history moved to `agentRunHistoryPage` with a root; the `memberAddress` assertion is gone.
  - No dependency changes.
- **Rule tests after the refresh:** the split is unchanged, 4 red / 16 green, with the same four red
  (`evidence/C1/IMP-C1-02-rules-after-refresh.log`).
- **Diagnostics re-applied:** every anchor matched. Part B's small edits to `root-team-run.ts` and `agent-run-manager.ts`
  are on other lines, and the idle owners are unchanged.
  - The Team idle owner now receives events through `publisher.observe`: "every event of the run, its members'
    conversations too" (688 C-6). So member statuses still reach it, and the run's EVENT lines will show it.
- **Typecheck with diagnostics:** PASS. 0 production errors; test-file errors at baseline (925 in 291 files)
  (`evidence/RC12/IMP-RC12-01-typecheck-with-diagnostics.log`).

- **Build with diagnostics:** PASS (`evidence/RC12/IMP-RC12-02-build-with-diagnostics.log`).
  - `dist` carries the `[725-RC12]` lines.
  - The first attempt was refused at a 1-minute load of 79. Two single wait timers later, it ran at 11.
- **Integration prepare:** PASS. Brief Studio's importable package is generated
  (`evidence/RC12/IMP-RC12-03-integration-prepare.log`).
- **The src diagnostics are applied and uncommitted** in 8 files. Revert them with the PATHS line of the script after the
  window's runs. Untracked build output (`applications/brief-studio/dist/`, the two SDK `dist/`) is left out of commits.

### Live runs after the freeze (outside the RC-12 window)

- **D3 live: PASS** (`evidence/D3/IMP-D3-01-*`; the probe's evidence.json, logs and screenshots are in `IMP-D3-01-probe-out/`).
  - It ran at load 13.6, with the shared model `gemini-4-hydrogen-medium`, in 80 s.
  - fullOrg: 1 root, 3 Teams, 14 agents.
  - firstTurn: the marker is visible, the manifest lists `solution-designer`, and `linkedSkill.capsuleLink` is true with
    realPath = the source skill folder. Both `references/` files match the source sha256.
  - restore: a new backend pid, the same provider binding, the old and new markers visible, and `sameLink` true.
  - Cleanup: all three owned processes exited 0, and the temp data and workspace were removed.
  - The host AGY login was used: **2 turns of one disposable AGY conversation were added to the host agy history.**
  - The backend was this worktree's diagnostics build (log-only). No `[725-RC12]` line fired, because the probe's Org is
    not a delegated copy.
- **D1 live (Claude): PASS, 2/2 in 91 s** (`evidence/D1/IMP-D1-01-skill-notice-live-claude.log`).
  - It ran at load 22.8 on the host Claude login, with no vault key.
  - The handoff allows it at load ≤ 40, so it no longer needs window time.
  - It also exercises Part B's new history read in that file: 2 notices, and restore saw the record within 1 ms of the
    turn's end.
- All logs were scanned for credentials, email, and GCP project numbers: none found.

### Updated window (load ≤ 20)

| Run | Minutes |
|---|---|
| R1: RC-12, the whole two-server file with diagnostics | ~6-7 |
| R2: confirm only if R1 leaves doubt | ~6-7 |
| Margin (reading the logs, load checks) | ~5 |
| **Total** | **~12-20** (D1 already ran) |

(Superseded: the window ran R1 only. See "RC-12 window runs" at the top.)

### Not done, and why

- R2: no natural load in (20, 40] was found. Closed by DEC-C8.
- C1's product change: it goes to design review and the founder first.

### Left in the worktree, not committed

- Build output (untracked `dist/` folders of the application SDKs and `applications/brief-studio/dist/`).
- src is clean.
- `/tmp/impl-725c/` is deleted by exact name. The guard runner is kept as `evidence/setup/guard-runner-run.sh`.
