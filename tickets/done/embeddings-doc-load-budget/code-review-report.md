# Code Review Report — autobyteus-147 `embeddings-doc-load-budget`

## CRR-001: Implementation Review of IR-001 (latest authoritative result)

### Review Round Meta

- **Review entry point:** `Implementation Review`, round 1.
- **Scope:** `Full Review` of `150b52b217..8d5178bc72` outside this ticket's folder. That is doc commit `d072f808b5`: one bullet in `autobyteus-server-ts/docs/modules/embeddings.md`, +4 −1.
- **Trigger:** the user's standing rule requires independent review. ARCH-REV-001 passed at 9.75, and the wording-only SR-003 resolved AR-001 and AR-002.
- **Classification:** Small / Low. Confirmed: documentation only, with no executable change.

### Use Cases And Behavior Basis

- **UC-001 / REQ-001.** The module doc now states the gated load test's real checks, per host. The old text said "budget 1 s" for every host.
- **AC-001, exact text.** The bullet in the committed doc contains the second `md` block of design-spec "Intended Change" exactly (string match). The diff shows +4 −1 because the bullet's first line is unchanged.
- **AC-002, each statement against the merged test code** (`project-task-index-status-load.integration.test.ts`):

| Doc statement | Test code | Match |
| --- | --- | --- |
| Outside a container, the first poll after a restart takes under 1 s | `else expect(first.ms).toBeLessThan(FIRST_LOAD_BUDGET_MS)` with `FIRST_LOAD_BUDGET_MS = 1000`, after `shutdown()` and `startSearch()` | Yes |
| In a container (`runsInContainer()`), three restarts each read the Projects list, then poll once | `CONTAINER_RESTARTS = 3`. The first restart runs `projectsListRead()` and then `poll()`, and the `while (container && …)` loop repeats restart, list read, poll | Yes |
| The median poll may take up to the greater of 1.25 × the median list read and that median + 50 ms | `toBeLessThanOrEqual(Math.max(listMs * 1.25, listMs + 50))` on `median(firstLoads)` | Yes ("up to" means ≤) |
| On every host, each later refresh takes under 300 ms | `expect(Math.max(...runs)).toBeLessThan(300)` over the 10 refreshes, outside the host branch | Yes |

- **No assertion on the fixture's states (AR-001).** The doc correctly leaves out the `states` assertion: it checks the test's own setup, not the load budget.
- **No QR-001 reference (AR-002).** The doc does not cite the requirement ID.
- **The rest of the doc is unchanged.** The bullets before and after are untouched, and the flag name `RUN_PROJECT_INDEX_STATUS_LOAD=1` is kept.
- **Worktree state:** the working tree is clean apart from ignored paths. Neither of the two unrelated paths the handoff mentions is in the committed diff.

### Candidate Finding And Mechanism Gate

| ID | Observation | Disposition | Reason |
| --- | --- | --- | --- |
| C-1 | The doc repeats the test's numbers (1 s, 3, 1.25, 50 ms, 300 ms), so they can drift from the constants | Reject | A module doc states the budget a reader relies on; the old line already said "budget 1 s". The bullet names the test file, and the constants sit together in its header. Anyone who changes a constant changes this one bullet with it |
| C-2 | autobyteus-146 FU-003 (the container allowance margin) may later change 1.25 | Reject for this ticket | That is a possible future change, owned by the requirement's owner in another ticket. The doc matches today's code, and a change to the allowance would update the bullet then |

### Structural Checks

- **Runtime correctness (category 1): Pass.** Every statement matches the merged assertions.
- **Categories 2–5: N/A.** No code, data, spine, owner or dependency changes.
- **Interfaces, files and naming (categories 6–8): Pass.** The bullet stays in its module doc's test list, in the same style as the bullets around it.
- **Legacy and cleanup (categories 9–10): Pass.** The outdated single "budget 1 s" claim is gone.
- **Tests and readiness (category 11): Pass.** Nothing to run. IMP-01 records the text and line checks.

### Review Scorecard

All 11 categories score 10 (categories 2–5 are N/A). Overall **10/10**, `Pass`. No findings, no Low.

### Follow-ups

None added.

### Recipient

`/api_e2e_engineer` (primary). `/implementation_engineer` (informational).
