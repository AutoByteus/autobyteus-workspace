# Investigation Notes · autobyteus-147 · embeddings-doc-load-budget

## Initial Request And Clarifications

- Task **autobyteus-147** from /project_task_manager: standalone, IN_PROGRESS 2026-12-21. It comes from autobyteus-146 FU-004.
- Direction: "align the doc with the test as merged (the wording above is a suggestion; the team words the doc)". The 1.25 allowance stays unless the user changes it (FU-003).
- Constraints: documentation only; no rule file; no release or tag; no node touched.
- Done when: merged on personal; the doc matches the merged test, checked by reading both; ticket, worktree and branch cleaned up.
- Worktree `/home/autobyteus/workspace/.codex/worktrees/embeddings-doc-load-budget`, branch `codex/embeddings-doc-load-budget`, created right after `git fetch origin personal` from origin/personal `150b52b21745708b5e42f8e78aff4304d7d7a32c`.

## Evidence

| ID | Finding | Source |
| --- | --- | --- |
| E1 | The doc's entry for the suite reads: "the gated load check of one Settings status poll at 20 Projects × 1,000 Tasks (`RUN_PROJECT_INDEX_STATUS_LOAD=1`; budget 1 s)." | `autobyteus-server-ts/docs/modules/embeddings.md:206–207` |
| E2 | The merged suite (autobyteus-146, `ca78080e8d`) is `tests/integration/projects/project-task-index-status-load.integration.test.ts`. | `:33–44`, `:113–145` |
|  | Defaults: 20 Projects × 1,000 Tasks. `FIRST_LOAD_BUDGET_MS = 1000`, `REFRESH_BUDGET_MS = 300`, `CONTAINER_RESTARTS = 3`, `CONTAINER_FIRST_LOAD_ALLOWANCE = 1.25`, `CONTAINER_NOISE_FLOOR_MS = 50`. | |
|  | After a restart it reads the Projects list once and polls once (the first load), then polls 10 more times (refreshes). | |
|  | With `runsInContainer()`, it restarts until there are 3 (Projects list read, first load) pairs, and asserts median first load ≤ max(median list × 1.25, median list + 50). | |
|  | Otherwise it asserts first load < 1000 ms. | |
|  | On every host: max refresh < 300 ms, and the states are 17 ready and 3 needing an update. | |
| E3 | QR-001: "Every status refresh after the first returns within 300 ms. The first load (opening the section) returns within 1 s on the desktop host. On a Docker node it is no slower than the existing Projects list for the same backlog…" (DEC-012). | `tickets/done/search-model-settings/requirements-doc.md:164` |
| E4 | No other tracked doc names the suite or its budget. | `git grep -n "RUN_PROJECT_INDEX_STATUS_LOAD\|index-status-load" -- . ':!tickets'`: only the doc lines and the test |
