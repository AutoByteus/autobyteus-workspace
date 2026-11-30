# Handoff — Architecture Design Complete, Round A (test-maintenance-546, SR-002)

- From: Solution Designer, 2026-11-30 · To: `/implementation_engineer`
- Task: Project Task `autobyteus-546` (delegated by `/project_task_manager`), Round A of three
- Worktree / branch: `/Users/normy/autobyteus_org/autobyteus-worktrees/test-maintenance-546`, `codex/test-maintenance-546`; base `origin/personal` @ `0fdf69b620`; finalization target `origin/personal`. Installed and prepared (install, prebuild, `test:integration:prepare`, `nuxi prepare`, server `build`). Ticket documents uncommitted.
- Classification: `task_size` Medium, `architectural_risk` Low → direct implementation route.

## Package (`tickets/in-progress/test-maintenance-546/`)

- `requirements-doc.md` (approved within the direction), `investigation-notes.md` (the verification table: what is already fixed, with proof), `design-spec.md` (Round A work items A1–A15), `solution-revision-record.md`, `evidence/SD-verify/`

## In short

Fix the test, probe, fixture and asset items A1–A15; drop the already-fixed ones (recorded). Two new failures (A1 request-origin 403, A2 OT-1) need their cause found first; a product defect stops and is reported to me before the product changes. Isolated data only. Rounds B (remove the test-only GraphQL fields) and C (Team ACK, Codex zero-turn thread, idle lifetime under load, live Codex restart probes) come later on their own branches.
