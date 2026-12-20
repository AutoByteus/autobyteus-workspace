# Handoff: Grok 2.x agent runs (autobyteus-882, second part)

- Package: `grok-update-channels-882`; current revision SR-018 (requirements' behavior SR-017)
- Classification: `Evidence Decision`; the design is complete; task size `Medium`, architectural risk `High`
  (reasons: [design-spec.md](design-spec.md#task-size-and-architectural-risk))
- Route: DEC-019, `/api_e2e_engineer`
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
- Signed-in Grok: the founder allowed reading the limits (DEC-013). A signed-in turn before the merge needs his new yes (DEC-019).
- The shell has a real `GROK_API_KEY`: run every real Grok under `env -i` in a throwaway home.
- **Nothing is released from `personal`** until this part is merged and its checks passed. Then one beta for both parts (REQ-008).
- No stored column, no migration. The Task's screenshots are private.
- Heavy runs only under the load limit in `TESTING.md`.

## Open Risks

- The plan's usage limits on 2.x: read. Open until after a signed-in turn: that `usedPercent` runs to 100 (U-3).
- A signed-in Grok 2.x was not run by us beyond opening a session. Open until then: does it accept an agent's instructions (U-6), and
  do recorded tokens equal its total (U-4). The signed-in check or the release smoke check shows both, before the beta.

## Now: evidence decision DEC-019 (SR-018)

For API/E2E, after CRR-007. The signed-in turn of API-15c failed and can't say why (APIF-002, CR-006).

1. Correct the check as CR-006 and DEC-019 say: instructions, tool call and recorded total reported separately, each also when another fails; facts without content.
2. Prove it with the real Grok 2.0.25 and the stand-in model, with all cases of `evidence/grok-2-agent-runs/review-signed-turn-control.txt`. No account.
3. Stop there. **No signed-in turn, and no reading of the failed session, until the Solution Designer passes on the user's yes.**

The design and source are reviewed (ARCH-REV-007, CRR-006); the real-Grok suite passes 41 of 41.

## Files

[requirements-doc.md](requirements-doc.md) · [investigation-notes.md](investigation-notes.md) · [design-spec.md](design-spec.md) ·
[solution-revision-record.md](solution-revision-record.md) · [follow-ups.md](follow-ups.md) · [probes](probes/grok-2-agent-runs/) ·
[evidence](evidence/grok-2-agent-runs/)

## Next

API/E2E corrects and proves the check; the Solution Designer brings the user's answer. Then the turn, source and test review, delivery. Nothing is released from `personal` meanwhile (REQ-008).
