# Solution Handoff · autobyteus-162 · application-folder-reinstall

- **Result:** Architecture Design Complete, SR-003 (after ARCH-REV-001). task_size Small, architectural_risk Low.
- **Original request:** Task autobyteus-162, from /project_task_manager, and Ryan's message of 2026-12-30. Both are quoted in investigation-notes.md, "Initial Request And Clarifications".
- **Goal:** installing an installed application folder again asks and then replaces it, never loses it; Reload of a missing folder names it and changes nothing; the container suite passes in a container.
- **Look first at:** the answers to AR-001 to AR-003 below; DEC-008 (a new decision of Ryan, its own Task autobyteus-165).
- **Approval basis:** requirements Approved by the Solution Designer within Ryan's direction. No user decision is open.
- **Workspace:** worktree `/home/autobyteus/workspace/.codex/worktrees/application-folder-reinstall`, branch `codex/application-folder-reinstall`, base origin/personal `9e355bd872`.
  - The branch holds only the ticket's documents. The change is `evidence/SD-01-trial.diff`; local branch `trial-162-local` holds it as commits (never push it; delete it at cleanup).
  - Installed and prepared. Untracked `dist/` folders are build output, never commit them. `autobyteus-server-ts/dist` holds the trial's build: rebuild before an E2E run.
  - Finalization: target `personal` on `origin`, `--no-ff` merge, re-fetch first. No release or tag.
- **Artifacts:** in `/home/autobyteus/workspace/.codex/worktrees/application-folder-reinstall/tickets/in-progress/application-folder-reinstall/`: `requirements-doc.md`, `investigation-notes.md` (supplement inventory), `design-spec.md`, `solution-revision-record.md`, `follow-ups.md`, `evidence/`.
- **Constraints:**
  - Ryan's standing rules: architecture review, then code review; finalization without asking. No rule-file change.
  - No user node or real data; no running node restarted or updated. No real provider call with the user's keys without his yes. One heavy job at a time, `--maxWorkers=2`. E2E under `env -i`.
  - Do not disturb `codex/user-file-stale-etag` or its worktree, or `app-data-migrations/frozen/`.
  - `PATH=/root/.local/bin:$PATH scripts/check_secrets.sh origin/personal..HEAD` before any push; without that PATH it scans nothing.
- **For the implementer:** apply SD-01, then write the docs of design-spec.md, "Docs".
- **For API/E2E:** the dialog in a browser (AC-003); the unreadable folder as a user who is not root (AC-007).
- **Known failures that predate this:** autobyteus-827 B and C; `server-package-contents`; `node-vocabulary`; E-002 and E-004 of the built-in project-task-manager startup test as root.
- **Open risks:** Windows and macOS were not run. The cause of 161's "transition and rollback failed" text is unknown (E3, FU-001). So is the trigger of the reviewer's one test failure (E13, FU-003).
- **Next expected action:** /architecture_reviewer reviews; on a pass it hands off to /implementation_engineer.

## Answers To ARCH-REV-001

- **AR-001, accepted.** `validateApplicationPackageRoot` throws `ApplicationPackageError`; the route test is in `ALL-162-02`; `application_backend_api_gateway.md` is in "Docs".
- **AR-002, accepted.** As in your fix, but the filter by package sits in the transition: `listApplicationIds()` of the storage owner, `parseCanonicalApplicationId` in `ApplicationCatalogTransitionService`. The new edge has its disposition in design-spec.md, "Dependencies". New unit test; `oldInvalidApplicationIds` is now `oldUnlistedApplicationIds`.
- **AR-003, accepted.** UC-004 names a direct call; the contract row is limited to an application the catalog lists.
- **Your one test failure:** not seen again in 12 runs; recorded as E13 and FU-003.

## Route Record

- Small/Low matches the direct rule to /implementation_engineer. Ryan's standing rule ("in the future all the designs should go through architecture reviewer and the code reviewer") overrides it, as for autobyteus-153 and -158. Sent to /architecture_reviewer only, 2026-12-30.
- SR-003 after ARCH-REV-001: back to /architecture_reviewer, 2026-12-30.
