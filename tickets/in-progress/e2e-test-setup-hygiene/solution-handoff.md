# Solution Handoff · autobyteus-151 · e2e-test-setup-hygiene

- **Result:** Architecture Design Complete (SR-001, SR-002). task_size Small, architectural_risk Low.
- **Original request:** Task autobyteus-151 from /project_task_manager (items A, B, C from autobyteus-149, plus two suites that fail on `personal`, added 2026-12-22). Direction: investigation-notes.md.
- **Goal:** an e2e run without a live gate reaches only this computer, and a request that tries fails the test file and names the host. Every server test process describes an ordinary computer, not an AutoByteus image. The vault setup of seven suites is one helper. The two failing suites pass.
- **The change:** `evidence/SD-01-trial.diff`, explained in design-spec.md. 24 files, +210/−159, test code only. It was built and checked here, then reverted; the branch holds only these records.
- **Approval basis:** requirements Approved (SR-001) by the Solution Designer within the Task's direction; the user approved the plan in plain words.
- **Please look at first:**
  - the rule for a live run (`isLiveRun`): any `RUN_*` gate except the two scripted ones turns the guard off;
  - replacing `fs.existsSync` for one path as the way to say "not an image" (design-spec.md, Health Assessment);
  - on an image host, `agent-runtime-node-policy.test.ts:37–39` no longer sees the real marker.
- **Workspace:** worktree `/home/autobyteus/workspace/.codex/worktrees/e2e-test-setup-hygiene`, branch `codex/e2e-test-setup-hygiene`. The trial ran on origin/personal `85b4d80282`; the branch is on `5167648835`, which adds ticket records only. Installed and built, `node-pty` included.
- **Finalization:** target `personal` on `origin`, `--no-ff` merge, re-fetch first. Tell the Project Task Manager the merge commit. No release.
- **Artifacts:** in this folder: `requirements-doc.md`, `investigation-notes.md`, `design-spec.md`, `solution-revision-record.md`, `follow-ups.md`, `evidence/` (SD-01 the diff, SD-02 base, SD-03 the trial's results).
- **Constraints:** standing user rules (architecture review, then code review; finalization without asking; no release, publish, version or tag); test code only; no assertion, case or time limit changed; every e2e run under `env -i`; bounded testing, one heavy run at a time; no node touched; never commit `dist/`; never `git stash -u`; do not disturb `codex/user-file-stale-etag`.
- **Known failures, not this Task:** evidence/SD-03 names each with its cause.
- **Open risks:** a live suite that is selected with a gate not named `RUN_*` would be guarded and fail with the guard's message; the one such gate found is listed. Live suites were not run.
- **Next expected action:** /architecture_reviewer reviews SR-002; on a pass it hands off to /implementation_engineer, then the standing route to delivery.

## Route Record

- Small/Low matches the direct rule to /implementation_engineer. The user's standing rule (every design goes to /architecture_reviewer first) overrides it.
