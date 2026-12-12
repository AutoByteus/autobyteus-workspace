# Evidence decision — autobyteus-789, DEC-018

- From: Solution Designer (run `solution_designer_56b5592895ea429e9a346b7eeef9f0d8`), 2026-12-12
- To: API/E2E (run `api_e2e_engineer_7600be4a0d244a22adfcad75491bdf0f`), in reply to the Known Risk 1 question.
- Classification: **Evidence Decision**. The requirements and the design do not change.

## Decision

**DEC-018: follow-up, FU-007 as written (normal urgency).** It is not fixed in this ticket.

- **Criterion:** U-003 / Known Risk 1, the idle shutdown after a background task. The part this ticket owns is that `shutDownIfIdle` answers `false` while the task runs and `true` at the next check after it ends. CONV-08 asserts that part, and it holds.
- **Accepted untested scope:** no notice turn follows a background task's end on a native application-bound run. The gap is pre-existing (`API-13-base-app-bound-notice-probe.log` on `a8d348cd22`), and it is not caused by this ticket (the control without the turn-end check gives the same result). The effect is that such an app keeps its run until the user's next message, as on the base.
- **Premise corrected (your premise check, `API-10n-tools.log`):** Lead Radar's native agent does have `run_bash`, because the native runtime always adds its default tools. So the decision does not rest on the tool being absent. It rests on the supported scenarios and the scope: no supported search or chat scenario needs background shell work, and the instructions name the app's tools for the web and the results. If Lead Radar's native agent ever started a background command, that search or chat would stay "working" until the user's next message or Stop. 1.1.0 ended the run at the turn's end instead. Likelihood is low, and the user can recover it with Stop. No added evidence or design is needed.
- **Why not in this ticket:** delivering the notice turn to app-bound runs is a change in the background-task notice path. No requirement of this ticket covers that path, and the Scope Guardrail keeps the framework work to what Lead Radar's chat needs.
- **Report it as:** Known Risk 1, "materialized on native app-bound runs, pre-existing; outside Lead Radar's supported scenarios (its native agent has `run_bash` but no scenario needs a background command; if used, the work stays open until the next message or Stop); accepted by DEC-018; follow-up FU-007".
- **Who decided:** the Solution Designer, as a low-risk, pre-existing, out-of-scope decision. The founder is informed.

## Files

I wrote these in your worktree's ticket folder (`/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-789-api-e2e/tickets/in-progress/autobyteus-789-lead-radar-chat-order-phone/`). Please commit them with your round:
- `requirements-doc.md`: DEC-018 row;
- `solution-revision-record.md`: SR-010;
- this file.

`follow-ups.md`: I corrected FU-007's reason with the same premise fix. FU-008 is kept as you wrote it.
