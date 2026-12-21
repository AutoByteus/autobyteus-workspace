# Solution Handoff · autobyteus-149 · update-notifications-image-host

- **Result:** Architecture Design Complete. SR-002. task_size Small, architectural_risk Low.
- **Original request:** Task autobyteus-149 (standalone, urgent: tests that fail on the base commit), from /project_task_manager, widened to three suites. Direction and done-when: investigation-notes.md.
- **Goal:** add one test helper, `tests/e2e/helpers/user-install-node-facts.ts`. It pins the agent-runtime node policy's host facts to user installs, not temporary. Each of the three update-pass e2e suites uses it through one `vi.mock`. On an AutoByteus image host the suites then pass and reach only 127.0.0.1. With the facts flipped to an image node they fail as on base. The exact text is in design-spec.md and evidence/SD-10-fix.diff.
- **Approval basis:** requirements Approved (SR-001), by the Solution Designer within the Task's direction.
- **Workspace:**
  - worktree `/home/autobyteus/workspace/.codex/worktrees/update-notifications-image-host`, branch `codex/update-notifications-image-host`;
  - base origin/personal `61c1561f6d370ae21e0aa6a6a2f0b1ee5e169848`, fetched right before;
  - installed and prepared (`prisma generate`, `prepare:shared`). The SDK `dist/` folders are untracked build output: never stash or commit them.
- **Finalization:** target `personal` on `origin`, `--no-ff` merge, re-fetch first. Tell the Project Task Manager the merge commit. No release.
- **Artifacts:** in `/home/autobyteus/workspace/.codex/worktrees/update-notifications-image-host/tickets/in-progress/update-notifications-image-host/`: `requirements-doc.md`, `investigation-notes.md`, `design-spec.md`, `solution-revision-record.md`, `follow-ups.md` (FU-001, for the Project Task Manager to triage), `evidence/`.
- **Constraints:**
  - standing user rules: architecture review, then code review; finalization without asking; no release, publish, version or tag;
  - test setup only: no production change; no assertion, time limit or case changed, weakened or skipped;
  - bounded testing: one suite at a time; no node touched; nothing against the user's node or real data;
  - never commit `dist/`; do not disturb `codex/user-file-stale-etag`.
- **Predating failures (not this Task):** NAS-80 (autobyteus-827 B); seven app-data-migration registration-order tests (autobyteus-827 C).
- **Open risks:** none known. Timings on this host depend on load. The fixed suites no longer wait on the network (API-04 took 106 ms).
- **Next expected action:** /architecture_reviewer reviews; on a pass it hands off to /implementation_engineer.

## Route Record

- Small/Low matches the direct rule to /implementation_engineer. The user's standing rule (every design goes to /architecture_reviewer first) overrides it, 2026-12-21.
