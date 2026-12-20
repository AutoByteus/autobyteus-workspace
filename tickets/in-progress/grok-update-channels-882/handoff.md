# Handoff: Grok 2.x agent runs (autobyteus-882, second part)

- Package: `grok-update-channels-882`; current revision SR-017 (requirements SR-017)
- Classification: `Architecture Design Complete`; task size `Medium`, architectural risk `High`
  (reasons: [design-spec.md](design-spec.md#task-size-and-architectural-risk))
- Route: independent architecture review of the difference SR-016 to SR-017, `/architecture_reviewer`
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`), Task autobyteus-882
  in Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`
- Approval: requirements SR-006 by the user; SR-008, SR-010 and SR-017 by the Solution Designer within the direction, user informed. All in the
  requirements' Document Status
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

The user then asked to try Grok's official SDK and to switch in this ticket if it is much easier. Tried; it is not (DEC-014), so the
ACP design goes on. The user confirmed ACP. ARCH-REV-001 and 002 are resolved; the tables in the revision
record's SR-009 and SR-011 say where.

## Constraints

- Never touch the founder's installed tools, `~/.grok`, accounts, settings or sessions. No paid calls.
- Signed-in Grok: the founder allowed the check (DEC-013). One small turn and reads of the limits, plan quota only, no settings changed.
- The shell has a real `GROK_API_KEY`: run every real Grok under `env -i` in a throwaway home.
- **Nothing is released from `personal`** until this part is merged and its checks passed. Then one beta for both parts (REQ-008).
- No stored column, no migration. The Task's screenshots are private.
- Heavy runs only under the load limit in `TESTING.md`.

## Open Risks

- The plan's usage limits on 2.x: read. Open until after a signed-in turn: that `usedPercent` runs to 100 (U-3).
- A signed-in Grok 2.x was not run by us beyond opening a session. Open until then: does it accept an agent's instructions (U-6), and
  do recorded tokens equal its total (U-4). The signed-in check or the release smoke check shows both, before the beta.

## For The Review

AR-010 (ARCH-REV-006): a message sent while a goal runs could wait without end. The revision record's SR-017 answers each point. New in the requirements: AC-022, DEC-018. New in the design:
under Data Contract "A message joins Grok's own turn" and "What one turn holds, and when it ends", with validation rows; DS-006; `AcpTurnPrompts` in ownership, files and tests; the removal rows; the walk.
Names, notes and the repeated cancel are as reviewed. Nothing of CR-004 is implemented yet; a prototype with server cases is in `probes/grok-2-agent-runs/join-own-turn-prototype.patch`.
The plan's usage limits (SR-014) are implemented, in the same worktree.

## Files

[requirements-doc.md](requirements-doc.md) · [investigation-notes.md](investigation-notes.md) · [design-spec.md](design-spec.md) ·
[solution-revision-record.md](solution-revision-record.md) · [follow-ups.md](follow-ups.md) · [probes](probes/grok-2-agent-runs/) ·
[evidence](evidence/grok-2-agent-runs/)

## Next

Review the difference against REQ-012 and AC-022, then implementation, source review and API/E2E. Nothing is released from `personal` meanwhile (REQ-008).
