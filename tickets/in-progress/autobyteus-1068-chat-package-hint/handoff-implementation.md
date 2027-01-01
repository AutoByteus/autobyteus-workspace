# Handoff: Solution Designer → Implementation Engineer

- Result: `Architecture Design Complete`, SR-003, `task_size=Small`, `architectural_risk=Low`. Route: direct implementation, no architecture review (a small web-only change on an existing query and live list).
- Package: `autobyteus-1068-chat-package-hint`; Task autobyteus-1068 in Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`, requested by `/project_task_manager` for the user.
- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1068-chat-package-hint`, branch `codex/autobyteus-1068-chat-package-hint`, base `origin/personal` at `ab1bd81e79`, finalization target `origin/personal`, which has moved on since.
- Ticket folder: `tickets/in-progress/autobyteus-1068-chat-package-hint/` in the worktree.
- The pause is over: go on from your commits `7d1e5dda9a`, `eb1f0629f2` and `8c13f209a3`.

## The request

The user wants New chat, the first page, to tell someone without the AutoByteus agent package that he has not imported it yet, and to lead him to the import in Settings. He asked for the Product Team to design it; their design is approved.

## What changes against SR-001

- New chat's two-link line becomes `components/chat/ChatPackageHint.vue`: a sentence, the button "Import in Settings" and the grey link "View on GitHub". New words, hidden while a message is starting.
- `AutobyteusPackageLine.vue` goes. `BuilderPackage.vue` gets its own markup and test IDs back; only address and route come from the utility, which now also owns the route.
- Unchanged: recognition, `readOnce`, `autobyteusPackageMissing`, their tests, the removal of `BUILDER_PACKAGE_URL`.

Words, rules and criteria: `requirements-doc.md` (REQ-001, REQ-002, REQ-005, AC-001, AC-006 changed). Files, owners and decided details: `design-spec.md`. Look: `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/chat-package-hint-1068/ui-ux-spec.md` and its `visual-references/`; component to take over: `/Users/normy/autobyteus_org/autobyteus-web-design/components/chat/ChatPackageHint.vue`; running at http://127.0.0.1:4068/chat.

## Good to know

- Two untracked `dist/` folders (`autobyteus-application-sdk-contracts`, `autobyteus-application-backend-sdk`) are build output: stage files by name.
- Approval: requirements and the Product Team's design approved by the Solution Designer within the direction; the user is informed. No release is requested.
- Open risks, blockers and follow-ups: none.
- Next: implementation with its own checks, then the configured route.
