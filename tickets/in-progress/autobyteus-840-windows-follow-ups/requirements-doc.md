# Requirements — autobyteus-840: Windows follow-ups of autobyteus-792

- Status: **Approved** for part 1 (FU-792-14), by the Solution Designer within the direction (the Task's first priority; the founder 2026-12-14: "we needed to work on this back fix right now after it's fixed though then we can release a new beta"). Parts 2-5 are not yet engineered.
- Requested by: `/project_task_manager` (Task autobyteus-840, Project project_a1377344-25db-482a-97cc-ecfdb0fb495a), on the founder's word.
- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-840-windows-follow-ups`, branch `codex/autobyteus-840-windows-follow-ups`, base `origin/personal` `960f5cdd2f`; finalization target `personal`.
- Current solution revision: SR-001.
- Source: `source-follow-ups-792.md` (the 13 rows).

## Phasing

1. **FU-792-14 now** (this round), then a new beta (the founder's word above).
2. Later rounds of the same Task, in the Task's order: verification (FU-792-11 running; FU-792-12 before stable), the two small product bugs (FU-792-09, FU-792-13), the improvements (FU-792-01…06, 08), and FU-792-07 with the founder.
3. Defects the FU-792-11 run finds are part of this Task: they are what the run is for. They join the bugs round, not the beta after part 1.
   - **840-F1** (API/E2E, 2026-12-14, v1.5.17-beta.2): a typed Windows path (`D:\…`) in "Open another folder…" is accepted, then Send is refused with "Enter a full path, starting with a drive like C:\." The typed path reaches the Linux node unmapped; only Browse maps it. Not urgent; Browse works. Evidence: investigation-notes P-4.
   - **840-F3** (API/E2E, 2026-12-14, v1.5.17-beta.2; the founder saw it and disliked the wait): with Phone access set up (mirrored networking), Computers > Your AutoByteus is black for about 135 s after every start. Wider effect: inside Your AutoByteus, a connect to a closed 127.0.0.1 port hangs about 2 min instead of failing at once, which agents checking for a dev server or a local model also hit. First in the bugs round. Evidence: investigation-notes P-5.

## Part 1: "Restart now" on the Windows first start

| ID | Use case / requirement | Acceptance |
| --- | --- | --- |
| UC-1 | A Windows user whose WSL was off turns it on, then clicks "Restart now" | — |
| REQ-1 | "Restart now" restarts Windows at once, from the app as it runs (unelevated) | AC-1: on a real Windows PC with WSL just turned on, "Restart now" restarts the PC; after sign-in AutoByteus opens by itself and continues setup (RunOnce, unchanged) |
| REQ-2 | If Windows refuses the restart, the screen says so plainly and tells the user to restart from the Start menu; no raw "Error invoking remote method" | AC-2: with the restart call failing, the first-start screen shows the line and Copy details, keeps Restart now and Later, and the app keeps running |
| REQ-3 | Nothing else in the setup changes | AC-3: the existing setup tests pass unchanged |

Scope guardrail: only the restart call, its environment and its failure display. Not in scope: the RunOnce continuation itself (already working; verified by FU-792-11), the WSL install step, other setup steps.

## Decisions

| ID | Decision | Owner | Status |
| --- | --- | --- | --- |
| DEC-1 | A new beta after this fix | Founder 2026-12-14: "after it's fixed though then we can release a new beta they are no user for the beta" | Decided |
| DEC-2 | The failure line's wording (en, zh-CN), under 792's DEC-009 UI delegation: "Windows did not restart. Restart your PC from the Start menu; AutoByteus continues after you sign in." / "Windows 未能重新启动。请从“开始”菜单重新启动电脑；登录后 AutoByteus 会继续。" | Solution Designer | Decided |
| DEC-3 | Waive the Codex release smoke check for v1.5.17-beta.3 (Codex usage limit until 2026-12-19; beta.3 changes nothing about how a Codex run starts) | Founder 2026-12-14: "of course I waive codex" | Decided |
| DEC-4 | Fix the FU-792-11 findings in this Task as soon as the cause and fix are found; 840-F3 and 840-F1 next, for the beta after beta.3 | Founder 2026-12-14: "if you already found and you're able to find the solution fix it in the current ticket why not" | Decided |
