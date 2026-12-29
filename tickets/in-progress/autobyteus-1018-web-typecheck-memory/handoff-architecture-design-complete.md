# Handoff: Architecture Design Complete (SR-001)

- Package `autobyteus-1018-web-typecheck-memory`; Task autobyteus-1018, from `/project_task_manager`. The user: "The web code check hit the memory limit. Let's work on this problem immediately."
- `task_size=Small`, `architectural_risk=Low`: direct implementation, no architecture review
- Worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1018-web-typecheck-memory`, branch `codex/autobyteus-1018-web-typecheck-memory`, base `origin/personal` at `6d2bf0d5a1`, target `personal`. No release
- Requirements approved by the Solution Designer within the direction (SR-001), user informed
- **Cause (proven):** Nuxt takes the outermost folder with a `pnpm-workspace.yaml` as the workspace, so in worktrees below `/Users/normy/autobyteus_org` it does not exclude the repository's own `node_modules`. The limit is also nearly used up in a clean checkout
- **Change:** `workspaceDir: '..'` in `nuxt.config.ts`; `NUXT_APP_HEAP_MB` 6144; the gate's runner reports no "fewer errors" after an unfinished compiler; its spec. Exact text in `design-spec.md`, Intended Change
- **Proven by prototype (removed):** the whole gate passes in this nested worktree. **Open:** AC-005, the build-only run on the release runners before the merge
- Other teams' worktrees are blocked by this: keep it to these four files and move it on quickly. The Project Task Manager wants to hear when it is merged; the Solution Designer reports that after delivery's receipt
- Next: implementation engineer builds it and shows AC-001, AC-002, AC-004, AC-006, AC-007
- Route applied: `/implementation_engineer` (Small, Low)
