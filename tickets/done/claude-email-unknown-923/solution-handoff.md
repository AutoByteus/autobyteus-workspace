# Handoff: autobyteus-923, show the Claude account's email

- Classification: `Architecture Design Complete`; size `Small`, risk `Low`; SR-002 (SR-001 plus the beta release). Route: direct implementation
- Task: `autobyteus-923`, Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`; requested by `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`) for Ryan: "on my current phone it always show like email unknown"
- Worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/claude-email-unknown-923`, branch `codex/claude-email-unknown-923`, base `origin/personal` @ `0b243f0d3e`. Dependencies not installed; ticket documents not committed. Target: `personal`, then a new **beta** release (DEC-001, the user, 2026-12-23). No stable release.
- Cause: the node's settings hold an Anthropic API key; the sign-in check passes it to Claude, which then reports the key and no email. Agents drop the key first.
- Do: DD-1 in `design-spec.md`, its tests (red first) and the document row. AC-001 to AC-003 in `requirements-doc.md`.
- Constraints: the repository is public: no email address, no screenshot, no key in it. The user's settings and keys are not opened, his accounts not signed in, out or switched, his running app not touched. Capped workers, one heavy run at a time. Problems already on the base are follow-ups.
- Open: nothing. The user sees the email after installing the beta.
