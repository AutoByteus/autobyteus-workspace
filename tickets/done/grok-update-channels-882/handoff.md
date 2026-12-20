# Handoff: Grok 2.x agent runs (autobyteus-882, second part)

- Package: `grok-update-channels-882`; current revision SR-019 (requirements' behavior SR-017)
- Classification: `Evidence Decision`; the design is complete; task size `Medium`, architectural risk `High`
  (reasons: [design-spec.md](design-spec.md#task-size-and-architectural-risk))
- Route: DEC-020, answer to `/delivery_engineer`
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
- Signed-in Grok: the founder allowed reading the limits (DEC-013). He also allowed the short signed-in check (DEC-019).
- The shell has a real `GROK_API_KEY`: run every real Grok under `env -i` in a throwaway home.
- **Nothing is released from `personal`** until this part is merged and its checks passed. Then one beta for both parts (REQ-008).
- No stored column, no migration. The Task's screenshots are private.
- Heavy runs only under the load limit in `TESTING.md`.

## Open Risks

- None open before the merge: U-3, U-4 and U-6 are proven on the signed-in 2.0.25 (API-15e).

## Now: the release check, DEC-020 (SR-019)

For Delivery. Everything before the merge is proven and reviewed (API-REV-005, CRR-008). On the commit to tag, once:

1. Read the limits: from a new temporary folder, `env -i HOME="$HOME" USER="$USER" LOGNAME="$USER" PATH=<node>:/usr/bin:/bin GROK_DISABLE_AUTOUPDATER=1 node
   <ticket>/probes/grok-2-agent-runs/usage-limits-signed-in.mjs <absolute grok>`. It costs no tokens. Go on only with a plan answer, no partial failure and `usedPercent` of at most 80.
2. The standard smoke check, then the signed-in instruction, tool and token check, run as in `evidence/grok-2-agent-runs/API-15e-signed.txt`.
3. Read the limits again: pay-as-you-go use has not grown.
4. A failed, skipped or missing result: no tag, back to the Solution Designer, no second attempt. Commit no account values.

## Files

[requirements-doc.md](requirements-doc.md) · [investigation-notes.md](investigation-notes.md) · [design-spec.md](design-spec.md) ·
[solution-revision-record.md](solution-revision-record.md) · [follow-ups.md](follow-ups.md) · [probes](probes/grok-2-agent-runs/) ·
[evidence](evidence/grok-2-agent-runs/)

## Next

Delivery: integrate, merge, the release check, one beta, check the published beta (REQ-008, AC-015, AC-016). The hold on other releases from `personal` ends with it.
