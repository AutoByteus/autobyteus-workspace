# Test-Code Review — release v1.5.15-beta.9 (autobyteus-730): the smoke member-stream fix (CRR-002)

- Fix: `bc375a61c7` on `codex/autobyteus-730-smoke-member-streams` (parent `1fd5d41883`), tree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-730-smoke-member-streams`. Local, not pushed. Test code only: 2 files, +41/−16.
- Basis: CRR-001 (stale tests after 688 C-6). API/E2E round 2: **Pass**.

| Consumer | Verdict |
| --- | --- |
| `memberStream` helper (AGY file) | **Correct.** It opens `/ws/agent/<member>?root_kind=…&root_run_id=…` through the file's own `open`, which waits for `CONNECTED`, before each send. Commands stay on the root socket, as C-6 requires. Each member socket is closed. |
| E04 (lead) | **Correct.** The skill-failure checks stay on the Team socket. The lead's `TURN_COMPLETED` is read after `start` on its own stream, and the launch check is kept (renamed `leadLaunch`). |
| E05 (Org director) | **Correct.** It reads `TURN_COMPLETED` on the director's own stream with `root_kind=agent_org`, instead of `ROOT_EXECUTION_EVENT` on the Org socket. The run-id check is kept when the frame names a run (`?? directorRunId`), which is the right identity on a single-run stream. |
| E06 (coordinator) | **Correct.** `DELEGATED:` is read on the coordinator's own stream. The sent text `DELEGATE:{…}` cannot match it. The child-id regex, the "not the helper" check and both launch checks are unchanged. |
| E10 (designer) | **Correct.** The turn and text come from the designer's stream. "Failed to prepare agent run" is checked on both streams, which keeps the old assertion and adds the stream that now carries the conversation. |
| `workspace-skill-links-live` `ask(sender, runId, content, stream = sender)` | **Correct.** It sends on the Team socket and reads the designer's own stream, opened before the send. Single-run cases are unchanged through the default. The text, errors and tools all come from `stream`. |

- Assertions: none is weakened or removed. The identity checks relax to "when present" only where the frame is on the member's own stream.
- Determinism: each member stream is open before the send, so a fast turn cannot be missed.
- Nits (optional):
  - In `ask`, the comment "The Team socket coalesces text…" now also covers the member stream.
  - `ask` filters batch items strictly by `agent_run_id`, while E10 accepts items without one. Both pass, but they differ in style.
- Evidence:
  - `fix-agy.log`: 10/10, E04/E05/E06/E10 ✓ (before the fix 4 failed and 6 passed);
  - `fix-live-claude-codex-whole.log`: 6/6, the team-member case ✓ on Claude and Codex;
  - Grok not run (its quota; the PM). Delivery runs the full smoke after the merge.
- Follow-ups FU-730-01 and FU-730-02 stay as recorded.
- **Result: Pass.** No findings. Next: `/delivery_engineer`.
