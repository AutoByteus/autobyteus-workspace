# Handoff — autobyteus-863, SR-001: Architecture Design Complete (direct implementation)

- From: Solution Designer, 2026-12-16
- To: Implementation Engineer (`/implementation_engineer`), per the handoff rule for `Small`/`Low`
- Package: `autobyteus-863-model-submenu`; Task autobyteus-863 in Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`; requested by `/project_task_manager` for the founder ("immediate fix")
- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-863-model-submenu`, branch `codex/autobyteus-863-model-submenu`, base `origin/personal` `d3474a7b99`; finalization target `origin/personal`. No release (Task).
- Ticket folder: `tickets/in-progress/autobyteus-863-model-submenu/`
- Classification: `Architecture Design Complete`, `task_size=Small`, `architectural_risk=Low`. Route: direct implementation (no independent architecture review).
- Approval: requirements SR-001 approved by the Solution Designer within the direction; user informed. Product supplement: 729 DC-08/VIS-017/VIS-018, approved 2026-12-15 in the founder's name.

## Original request

Desktop: with the Runs and Activity panels open, select a stopped Team member, open Agent Configuration, then the model picker, then Codex App Server. The left-opening submenu disappears behind Runs, hiding model names and blocking selection. Make the full submenu readable and selectable without collapsing panels, including at narrower widths. Verify visually in the reported layout, including selection and dismissal, with regression coverage and evidence. Coordinate with autobyteus-729 and use one fix only. No release, and no pausing other teams.

## What to build (design-spec.md)

1. In `autobyteus-web/components/run-settings/RunSettingsCard.vue:59`, replace `:drill-in="nested || !!catalog"` with `drill-in` (always). This is exactly autobyteus-729 REQ-015 / Product DC-08.
2. Update the comments in `ChatModelMenu.vue:289` and `:327`, plus one sentence in `autobyteus-web/docs/settings.md` (Settings card paragraph).
3. Add a unit spec, `RunSettingsCard.modelMenu.spec.ts` (AC-001, AC-003, AC-004). It must fail on the base.
4. Add a browser probe, or a case in `tests/e2e/run-settings/existing-run-model-config-probe.mjs`, for AC-002…AC-004. Use the reported layout (Runs and Activity open, a stopped Team member in Agent/Team Configuration) at 1440×900 and 1024×768. Assert with bounding boxes that the menu and its model list stay inside the center panel, then pick a model, then go back, press Escape and click outside. Save screenshots in `evidence/`. Add one screenshot of a second card surface (ASM-001).
5. Run the checks in design-spec "Change / Refactor Sequence" step 5, including both typechecks.

Do not change `ChatModelMenu`'s flyout placement (one fix; FU-001 covers other surfaces). If AC-002 fails with drill-in, return a `Design Impact`.

## Coordination with autobyteus-729

729 designs this same change as REQ-015 / AC-023. It is Large/High in architecture re-review (SR-005), docs only on `codex/autobyteus-729-team-member-stop`. Its designer run was not active, so the PTM was informed and asked to note on 729 that 863 delivers it (DEC-002). Keep this change in its own commit, named "autobyteus-863 … (729 REQ-015/DC-08)", so 729's rebase recognizes it.

## Open risks

R-1 (729 re-applies the edit; mitigated by the PTM note), ASM-001, FU-001 (not urgent).

## Documents

- `requirements-doc.md`, `investigation-notes.md`, `design-spec.md`, `solution-revision-record.md`, `follow-ups.md` (this folder)
- Product spec: `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/team-member-stop-729/ui-ux-spec.md`; VIS-017/VIS-018 under `visual-references/`
- Founder screenshot: `/Users/normy/.autobyteus/server-data/projects/project_a1377344-25db-482a-97cc-ecfdb0fb495a/tasks/project_task_5b361175-94ec-414a-ae7e-6fd41e5b9bae/context/ctx_ac8afce92b74__ctx_783534f30eb0_image.png`

## Route

Handoff rule applied: "Architecture Design Complete with task_size=Small or Medium and architectural_risk=Low" → `/implementation_engineer`.
