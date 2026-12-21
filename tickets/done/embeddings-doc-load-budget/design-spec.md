# Design Spec · autobyteus-147 · embeddings-doc-load-budget

## Solution And Approval Basis

- Requirements: requirements-doc.md, **Approved** SR-001 (UC-001, REQ-001, AC-001–002). Evidence: investigation-notes.md E1–E4. Design: SR-002, wording revised SR-003 (ARCH-REV-001 AR-001, AR-002), 2026-12-21 UTC, Solution Designer.

## Task Size And Architectural Risk (Mandatory)

- **task_size: Small.** One bullet in one module doc: 2 lines become 5.
- **architectural_risk: Low.** Documentation only.
- **Route:** Small/Low matches the direct rule. The user requires the Architecture Reviewer first, then code review.

## Intended Change

In `autobyteus-server-ts/docs/modules/embeddings.md`, replace lines 206–207:

```md
- `tests/integration/projects/project-task-index-status-load.integration.test.ts`: the gated load check of one
  Settings status poll at 20 Projects × 1,000 Tasks (`RUN_PROJECT_INDEX_STATUS_LOAD=1`; budget 1 s).
```

with exactly:

```md
- `tests/integration/projects/project-task-index-status-load.integration.test.ts`: the gated load check of one
  Settings status poll at 20 Projects × 1,000 Tasks (`RUN_PROJECT_INDEX_STATUS_LOAD=1`). Outside a container the
  first poll after a restart must take under 1 s. In a container (`runsInContainer()`) three restarts each read the
  Projects list and then poll once, and the median poll may take up to the greater of 1.25 times the median list read
  and that median plus 50 ms. On every host each later refresh must take under 300 ms.
```

Nothing else in the file changes. The lines stay under the file's usual width, and the list style is unchanged.

## Change Scope (Mandatory)

- That one bullet. No test, production or rule file.

## Use Cases And Production Paths (Mandatory)

- No production path. UC-001 is a reader of the doc.

## Task Design Health Assessment (Mandatory)

- The doc names the checks; the test holds the numbers. If FU-003 changes the allowance, the test and this bullet change together. The Project Task Manager comments on the Task.

## Legacy Removal Policy / Backward-Compatibility (Mandatory)

- The old "budget 1 s" wording is replaced, not kept beside the new text.

## DESIGN.md Rule 12 Obligations

- Not triggered: no build input.

## Design Walk (Mandatory)

Each sentence of the new bullet is read against the merged test's timing checks (E2). The state check at `:139` (17 ready, 3 needing an update, on every host) is a fixture check, not a budget; the bullet does not restate it.

| New text | Test |
| --- | --- |
| "20 Projects × 1,000 Tasks", `RUN_PROJECT_INDEX_STATUS_LOAD=1` | `:32–34` |
| "under 1 s" outside a container | `:144`, strict `<` |
| three restarts, each reading the Projects list and then polling once | `:113–115` (the first pair, before the 10 refreshes), then `:120–124` (2 more restarts) |
| "up to the greater of 1.25 times … and that median plus 50 ms" | `:141–142`, `≤ max(...)` |
| "each later refresh … under 300 ms" on every host | `:145` (outside the `if`) |

## Guidance For Implementation

- Edit by hand. Check with `git diff --stat` (1 file, besides the ticket records).
- No tests to run: no code changes. Docs-sync is the delivery check.
- No release, publish, version or tag. Never commit `dist/`. Do not touch `codex/user-file-stale-etag`.
