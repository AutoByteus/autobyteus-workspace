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
