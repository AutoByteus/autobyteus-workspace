# Handoff: Solution Designer → Implementation Engineer

- Result: `Architecture Design Complete`, SR-005, `task_size=Small`, `architectural_risk=Low`. Route: direct implementation, no architecture review (a small web-only change on an existing query and live list).
- Package: `autobyteus-1068-chat-package-hint`; Task autobyteus-1068 in Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`, requested by `/project_task_manager` for the user.
- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1068-chat-package-hint`, branch `codex/autobyteus-1068-chat-package-hint`, base `origin/personal` at `ab1bd81e79`, finalization target `origin/personal`, which has moved on since.
- Ticket folder: `tickets/in-progress/autobyteus-1068-chat-package-hint/` in the worktree.
- The pause is over: go on from your commit `d1d89fc715`.

## The request

The user wants New chat, the first page, to tell someone without the AutoByteus agent package that he has not imported it yet, and to lead him to the import in Settings. He rejected the row under the field and approved this version himself on the running design.

## What changes against SR-003

- `ChatPackageHint.vue`: two centred lines in the Agent Builder's look, 20 px, blue links, no button. New words and keys.
- `ChatNewSurface.vue`: the hint stands at the top of the page, above the title, in the free height there; also while a message is starting.
- Unchanged: recognition, `readOnce`, `autobyteusPackageMissing`, the route in the utility, the Builder's own markup.

Words, rules and criteria: `requirements-doc.md` (REQ-001, REQ-002, REQ-005, AC-001, AC-006 changed). Files, owners and decided details: `design-spec.md`. Look: design commit `f94beac0` in `/Users/normy/autobyteus_org/autobyteus-web-design` (`git show f94beac0:components/chat/ChatPackageHint.vue`, and `ChatNewSurface.vue`, `localization/messages/*/chat.ts` there). Specification and pictures: `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/chat-package-hint-1068/ui-ux-spec.md`, `visual-references/` VIS-101 to VIS-114 (integrated `9ec2f303`).

## Good to know

- Two untracked `dist/` folders (`autobyteus-application-sdk-contracts`, `autobyteus-application-backend-sdk`) are build output: stage files by name.
- Approval: the user, 2027-01-01: "Approved. For this ticket we need to release a new beta version."
- **Release requested: a new beta version** after the merge, by the delivery engineer with `RELEASE.md`. Carry this line in every handoff.
- `origin/personal` merges without conflicts on 2027-01-01.
- Open risks, blockers and follow-ups: none.
- Next: implementation with its own checks, then the configured route.
