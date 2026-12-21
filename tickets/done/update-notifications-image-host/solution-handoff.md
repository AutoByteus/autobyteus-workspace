# Solution Handoff · autobyteus-149 · update-notifications-image-host

- **Result:** Architecture Design Complete, revised. SR-003 answers ARCH-REV-001 AR-001 and adds REQ-005; SR-004 is wording; SR-005 answers delivery DR-001 (Design Impact) with REQ-006, the runtime suite's own vault on the new base. task_size Small, architectural_risk Low.
- **Original request:** Task autobyteus-149 (standalone, urgent: tests that fail on the base commit), from /project_task_manager, widened to three suites. Direction and done-when: investigation-notes.md.
- **Goal:**
  - Add one shared test helper, `tests/helpers/user-install-node-facts.ts`. It pins the agent-runtime node policy's host facts to user installs, not temporary.
  - Each of the three update-pass e2e suites uses it through one `vi.mock`.
  - In `agent-runtime-update-notifications`, `nextTick` waits until no runtime check runs before it moves the fake clock. Without the wait, a tick can fire a running version read's 10 s limit, and API-22 then fails about half the time (REQ-005).
  - Result: on an AutoByteus image host the suites pass reliably and reach only 127.0.0.1. With the facts flipped to an image node they fail as on base.
  - On the integrated base, `agent-runtime-update-notifications` opens the node's own empty vault before its server starts, as server startup does, and closes it afterwards (REQ-006).
  - The exact text is in design-spec.md, evidence/SD-15-fix.diff (it supersedes SD-10) and evidence/SD-19-vault-fix.diff (SR-005, on top of the implemented change).
- **Approval basis:** requirements Approved (SR-001, revised SR-003), by the Solution Designer within the Task's direction; the Project Task Manager is informed of REQ-005.
- **Workspace:**
  - worktree `/home/autobyteus/workspace/.codex/worktrees/update-notifications-image-host`, branch `codex/update-notifications-image-host`;
  - base origin/personal `61c1561f6d370ae21e0aa6a6a2f0b1ee5e169848`, fetched right before; delivery integrated origin/personal `37759a4616` (merge `4414cd4cd7`, DR-001);
  - installed and prepared (`prisma generate`, `prepare:shared`). The SDK `dist/` folders are untracked build output: never stash or commit them.
- **Finalization:** target `personal` on `origin`, `--no-ff` merge, re-fetch first. Tell the Project Task Manager the merge commit. No release.
- **Artifacts:** in `/home/autobyteus/workspace/.codex/worktrees/update-notifications-image-host/tickets/in-progress/update-notifications-image-host/`: `requirements-doc.md`, `investigation-notes.md`, `design-spec.md`, `solution-revision-record.md`, `follow-ups.md` (FU-001 to FU-005, for the Project Task Manager to triage), `design-review-report.md` and `architecture-review-revision-record.md` (ARCH-REV-001), `evidence/`.
- **Constraints:**
  - standing user rules: architecture review, then code review; finalization without asking; no release, publish, version or tag;
  - test setup only: no production change; no assertion, time limit or case changed, weakened or skipped;
  - bounded testing: one suite at a time; no node touched; nothing against the user's node or real data;
  - never commit `dist/`; do not disturb `codex/user-file-stale-etag`.
- **Predating failures (not this Task):** NAS-80 (autobyteus-827 B); seven app-data-migration registration-order tests (autobyteus-827 C).
- **Open risks:** none known. Timings on this host depend on load. The fixed suites no longer wait on the network (API-04 took 106 ms). The runtime suite passed 6 of 6 runs with the tick wait, at load averages up to 7.8.
- **Next expected action:** /architecture_reviewer reviews SR-005; on a pass it hands off to /implementation_engineer, then the standing route to delivery.

## Route Record

- Small/Low matches the direct rule to /implementation_engineer. The user's standing rule (every design goes to /architecture_reviewer first) overrides it, 2026-12-21.
