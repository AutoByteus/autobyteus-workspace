# Handoff: Grok 2.x agent runs (autobyteus-882, second part)

- Package: `grok-update-channels-882`; current revision SR-007 (requirements SR-006)
- Classification: `Architecture Design Complete`; task size `Medium`, architectural risk `High`
  (reasons: [design-spec.md](design-spec.md#task-size-and-architectural-risk))
- Route: independent architecture review, `/architecture_reviewer`
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`), Task autobyteus-882
  in Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`
- Approval: requirements SR-006, by the user on 2026-12-20, quoted in the requirements' Document Status
- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/grok-2-agent-runs-882` (no `pnpm install` yet)
- Branch: `codex/autobyteus-882-grok-2-agent-runs`; base `origin/personal` @ `d82f742a4e`; finalization target `origin/personal`
- The ticket folder moved back from `tickets/done/` to `tickets/in-progress/`. The worktree `grok-update-channels-882` is the
  finished first part's; don't use it

## What And Why

The first part is merged: the Grok row names its channel and offers **Switch to 2.0.25**. Before the beta, the release smoke
check showed that no AutoByteus agent starts on Grok 2.x: AutoByteus waits for a Grok message that 2.x never sends. The user
decided to fix it in this ticket, and that testing must include such runs from now on.

The fix: a Grok run is ready when our own tool server has answered its tool list request. The comparison of both real versions
also found: instructions lost when a 1.x conversation continues on 2.x, the chosen reasoning effort ignored, token counts of
zero, and a removed usage-limits question. Everything else works on 2.x as it is.

## Constraints

- Never touch the founder's installed tools, `~/.grok`, accounts, settings or sessions. No paid calls.
- Signed-in Grok checks before the merge only with the founder's word (DEC-013, asked). Everything required runs without an account.
- The shell has a real `GROK_API_KEY`: run every real Grok under `env -i` in a throwaway home.
- **Nothing is released from `personal`** until this part is merged and its checks passed. Then one beta for both parts (REQ-008).
- No stored column, no migration. The Task's screenshots are private.
- Heavy runs only under the load limit in `TESTING.md`.

## Open Risks

- The plan's usage limits on 2.x: the answer's form is unknown until a signed-in read. No guessing (REQ-014, DEC-013).
- Grok 2.x against the real xAI service was not run by us beyond opening a session; the signed-in check or the release smoke
  check shows it.

## For The Review

The points where I would look first: the moment the tool list read is taken (DS-001, reopen), what removing the Grok message
does to 1.x, and the rule that decides between call numbers and turn totals.

## Files

[requirements-doc.md](requirements-doc.md) · [investigation-notes.md](investigation-notes.md) · [design-spec.md](design-spec.md) ·
[solution-revision-record.md](solution-revision-record.md) · [follow-ups.md](follow-ups.md) · [probes](probes/grok-2-agent-runs/) ·
[evidence](evidence/grok-2-agent-runs/)

## Next

Review the design against SR-006, then implementation by the team's rules.
