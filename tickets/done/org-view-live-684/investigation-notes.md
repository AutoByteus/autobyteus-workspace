# Investigation Notes — autobyteus-684 Org started from its own view: the composer stays locked

- Worktree `autobyteus-worktrees/org-view-live-684`, branch `codex/org-view-live-684`, base `origin/personal` `b835c56f5c` (2026-12-01).
- Test servers are only the probe's own (built from the worktree, temp data roots), run under `env -i HOME=<tmp> PATH TMPDIR` (autobyteus-623/675 rule). Nothing touched the founder's app, nodes or data.

## 1. The premise corrected

The Task (from my autobyteus-654 FU-003) says the view "shows nothing live". **That was wrong.**

- It came from the stop probe's frame capture, `stop-generation-wire.mjs`, whose `KEEP` filter (:33) leaves out `ROOT_EXECUTION_EVENT` frames.
- The server does relay the member's live turn, and the phone shows it: "planner · Running" and the held `run_command · sleep 600 # HOLD_T…` step (evidence SD-05).
- **The real defect:** the member's composer stays read-only, so Stop is disabled (MSP-82) and Send never comes back (MSP-87).

## 2. Who and when (Reproduced)

| Run | Result | Evidence |
| --- | --- | --- |
| MSP-82 on the base `b835c56f5c` | Fail ("did not start a turn") | SD-01 |
| MSP-82 on `cb5e1c80f3` = `dc9df13941^1` | **Pass** | SD-02 |
| MSP-82 on `dc9df13941` (merge of `org-teams-follow-definition`) | **Fail** | SD-03 |

Each commit was built in a detached worktree (`pnpm install --frozen-lockfile`, `pnpm -C autobyteus-server-ts build`, `pnpm -C autobyteus-web build:mobile-web`) and run with `node tests/e2e/mobile-shell-probe.mjs --cases=MSP-82`.

## 3. The mechanism (Measured: temporary logging, removed, never committed)

1. **Server (SD-04):** the Org (a live container from its creation) gets the message.
   - The member's unit root registers: liveness, then `composition_changed`. The Org view session takes an **in-band snapshot** at base 1, within ~5 ms of the send and **before** the send's acknowledgement.
   - Every frame of the member's turn is relayed and sent (`agent_presentation` seq 2…19).
   - Before the container merge, the Org root published no `composition_changed`, so no snapshot arrived mid-send.
2. **Phone (SD-06):**
   - the stream stages that snapshot in 10 ms and publishes a new Org context;
   - `accessFor` is re-evaluated during the pending send → `read_only` (`sub=true`);
   - the ack is then processed (`ack processed phase=ready`), and `submit`'s `finally` deletes the pending key;
   - **`accessFor` is never re-evaluated again:** the last logged value stays `read_only sub=true`.
3. **Why it is never re-evaluated** (Read):
   - `stores/agentOrgContextsStore.ts:50`: `const submissions = new Map<…>()`, a plain Map that Vue does not track. `accessFor` (:297-305) reads it, and `activeContextStore.activeWorkspaceTarget` (:51) is a computed over `activeTargetFor`.
   - The computed re-runs only when tracked state changes (`contexts`, `operations`). The in-band snapshot (a tracked change) made it run while the send was pending. The send's end changes only the untracked Map, so the target stays `read_only`.
   - The composer disables its button when `target.access === 'read_only'` (`AgentUserInputTextArea.vue:150-151`, `ChatComposer.vue:118`).

## 4. Desktop and Team

- **Desktop** (Read): the desktop composer reads the same `activeContextStore.activeWorkspaceTarget` and the same `agentOrgContextsStore`, so the same lock applies. API/E2E verifies it on the desktop.
- **Team** (Read + earlier evidence): Team targets take their access from `team.view.getFocusedAgentAccess()` (`activeContextStore.ts:104`), not from a plain Map. `agentTeamContextsStore`/`agentTeamRunStore` hold no such map. The Team stop case MSP-81 passed in the autobyteus-654 whole-phone runs. **Not affected.**

## 5. Supplements

`evidence/SD-01…SD-06`. The bisect worktrees `bisect-684-cb5e1c80f3` and `bisect-684-dc9df13941` are removed at the end of investigation.
