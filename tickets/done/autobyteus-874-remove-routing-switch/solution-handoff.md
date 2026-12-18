# Solution handoff: autobyteus-874 round 2, one Model Router run

- **Result:** Architecture Design Complete. `task_size` Small, `architectural_risk` Low. Route: `/implementation_engineer` (no independent design review).
- **Package:** autobyteus-874 round 2, current entry SR-007.
- **Request, in the founder's words (2026-12-18):** "there should only be one model router in agent instance"; "So we don't remove the switch … we definitely should fix the bug. Yeah, put the bug in this ticket."
- **Goal:** changing the router's model any number of times keeps the same Model Router run.
- **Workspace:** `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-874-remove-routing-switch`, branch `design/autobyteus-874-remove-routing-switch`, base `origin/personal` `cb2d159339`. The folder and branch names come from the dropped switch removal; use this worktree. Dependencies are installed. The ticket documents are uncommitted.
- **Finalization target:** `personal`.
- **Documents (this folder):** requirements-doc.md (approved), design-spec.md, investigation-notes.md ("One router run"), solution-revision-record.md, follow-ups.md. Do not build anything from `not-built-switch-removal/`.

## Part 2, added 2026-12-18 (SR-011)
- **The founder:** "the global enable is enable the whole feature. And then only after you enable, then you can configure it. So this is the correct order."
- **Goal:** on Settings → Model Routing the switch comes first; the router's model can be chosen only while it is on. Nobody's routing starts or stops because of the update.
- **Design:** design-spec.md, "Part 2". Requirements: UC-9…13, REQ-7…9, AC-9…13.
- **State:** part 1 is implemented and committed. API/E2E is paused, and its part 1 results stay valid. Part 2 goes through implementation, then straight to API/E2E (the configured Small / Low route; no independent source review was asked for). That handoff ends the pause. Then one beta with both parts.

## Revision SR-013: two findings from testing (CRR-001)
- **F-874-01:** a fresh node refuses the first Codex router model, because the router's folder doesn't exist yet. Make it before the check.
- **F-874-02:** saved auto-approve shows as off while the switch is off. The status now reports the saved value; what is approved doesn't change.
- **Design:** design-spec.md, Part 2, the two new headings under "Server", and "Tests". Report: code-review-report.md.

## Limits
- **Release (added 2026-12-18, REQ-6):** the founder wants this ticket released. Delivery publishes the next beta after the merge, following RELEASE.md. No stable release.
- No changes to the founder's nodes or live settings, no paid calls. Never test against his running AutoByteus or `~/.autobyteus`.
- Test servers only as isolated instances. One heavy suite at a time.

## Watch for
- The tests for AC-1…3 must use the real switch and commit code. Today's fake hid this bug.
- `same_launch` keeps the run. Without it, one case still starts a second run (prototype P-2).

## Open
- Nothing needs the founder. FU-002 (startup steps' settings edits are seen only after a restart) stays a follow-up.
- Next: implementation and its checks, then the normal team route.
