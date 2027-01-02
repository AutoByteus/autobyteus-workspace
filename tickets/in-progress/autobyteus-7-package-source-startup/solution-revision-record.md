# Solution Revision Record — autobyteus-7

## SR-001 to SR-007 — Requirements rounds before the user's answer

2026-11-21 to 2026-12-03. Phase: requirements. Baselines R1 and R2, never approved. They proved the collision at older heads (also
with real Codex), proposed a saved record of link ownership, stricter rules for dead and user-made links, and recorded a merge hold.
2026-11-30: the user asked whether removing a package could drop the links to it; that became approved behavior 3.
Their documents and probes are replaced by R3 and today's evidence.

## SR-008 — Requirements R3 approved

2027-01-02. Phase: requirements. Prior: SR-007 (R2).
- Trigger: the user's "Yes, start it now." to three behaviors, through `/project_task_manager` (also in the Task's comments); urgent.
- Base refreshed to 6db0e7a26c. Mechanism re-checked and reproduced there (E1); the historical incident found in the user's log
  (E2); real leftovers measured (E3). None of the three behaviors is moot or wrong.
- Changed: R3 written around use cases UC-001 to UC-006. The saved record is gone (E3: it would miss the links that hurt). R2's extra
  rules (old DEC-004, DEC-006) are dropped; today's behavior stays there. Merge hold closed; beta release added.
- Approval: user, for the three behaviors. DEC-004 to DEC-007 decided within them; the user is told in the same message as the design.

## SR-009 — Design

2027-01-02. Phase: design. Prior: SR-008.
- `design-spec.md` written and walked against UC-001 to UC-006. Central class tried out (E10). Size Medium, risk High.
- Requirements unchanged.

## SR-010 — Design corrected after ARCH-REV-001

2027-01-02. Phase: design. Prior: SR-009 (Fail, Design Impact, 9.4/10).
- AR-001: only a link with an absolute target can be an old link; the collision error's `found` is null for a relative one, in shared folders too.
- AR-002: `uses` tells what an agent really reads. New step `settle` after an acquisition and after each mid-run add; a start still being made counts only with the source it asked for.
- AR-003: `point` stays as it is (MP-003 accepted as a named limit). AR-004: the existing workspace list and temporary-folder path are reused; no new method. AR-005: the cycle statement corrected.
- Trial extended to 12 tests, both review cases turned around (E11).
- Requirements: R3 unchanged in behavior; UC-001, UC-003, AC-006 and AC-007 spell the cases out. No new approval needed. Size and risk unchanged.
