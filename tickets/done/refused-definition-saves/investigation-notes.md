# Investigation Notes

## Investigation Meta

- Package identifier: `refused-definition-saves` (autobyteus-158)
- Workspace root: `/home/autobyteus/workspace/.codex/worktrees/refused-definition-saves`; `Git`
- Branch: `codex/refused-definition-saves`; base `origin/personal` `1afe212b18`; finalization target `origin/personal`
- Bootstrap: install, node-pty, typecheck (712 test-file errors in 242 files, the baseline) and `test:integration:prepare` passed
- Current solution revision ID: `SR-001`
- Authorities read: `references/requirements-engineering.md`, `references/finding-the-cause.md`, `references/ticket-scope.md` (its update of 2026-12-29 too), 2026-12-29
- Status: complete

## Initial Request And Clarifications

- Original request: Task autobyteus-158, with its comment: "also decide in the design what happens to staging folders already left on a node".
- Input evidence: autobyteus-152's `follow-ups.md` (FU-003, FU-005), `API-04-05-summary.txt`, `SD-06-parse-errors.log`.

## Source Log

| Source | Finding |
| --- | --- |
| `src/collaboration-definition-admission/providers/definition-package-transaction.ts` | F1–F3 below |
| `src/agent-org-definition/{services/agent-org-definition-service.ts,providers/file-agent-org-definition-provider.ts}`, the Team pair | F4, F5 |
| `src/agent-package-definitions/{services,providers,monitor,domain}` | F6, F7 |
| `src/api/graphql/types/{agent-org-definition,agent-team-definition}.ts` | F8 |
| `autobyteus-web/components/agentOrgs/AgentOrgExperience.vue`, `components/definitions/DefinitionProblemsNotice.vue` | F8, F9 |

## Findings

(Paths under `autobyteus-server-ts/src` unless said otherwise. `Reproduced`, `Measured` or `Read`.)

- **F1 (Reproduced). Cause of the leftover.** `commit` creates `<path>.stage.<pid>.<uuid>`, writes the files there and validates it, and only then writes the journal. On an error it calls `recover`, which returns at once when there is no journal. So whatever fails before the journal leaves the folder. A failing copy (`fs.cp`) runs before the `try`, so it leaves one too (Read).
- **F2 (Read).** After the journal is written, `recover` finds and removes or finishes the staging folder. That part works and is not touched.
- **F3 (Measured, `scan-*` tools over the four files).** Dead code in the files this change touches: `DefinitionPackageTransaction.read` has no caller; `DefinitionRevisionConflictError.expectedRevision` and `.actualRevision` are never read; its `export` is unused; `existing.ownershipScope ?? "shared"` (`agent-team-definition-service.ts:397`) can never be null.
- **F4 (Reproduced). Cause of the wrong conflict.** When a file breaks, the app keeps the last working version, with its revision. The draft's revision matches it, so the service lets the save through. `commit` then hashes the broken files on disk, finds another revision, and reports a conflict. The same for Teams.
- **F5 (Read).** A Team or AgentOrg from an agent package writes its files only when their text changes; a personal-only save never calls `fileStore.update`.
- **F6 (Read).** The app already classifies a broken file: `reloader.reloadFoldersNow(kind, [id])` reads the folder again, and `store.getEntry(kind, id).issue` has the code, the reason and the file (`DefinitionLoadIssue`). It is what the card's badge shows. No second reader of broken files is needed.
- **F7 (Reproduced).** The watcher may not have reported the break when the save comes (the reproduction runs without a watcher). So a check before the write, on what the store knows, would miss it; and it could refuse a save that works today, when a file was fixed and not yet re-read. Reading again after a refusal has neither problem.
- **F8 (Read).** GraphQL passes the error's message and `code` on; `AgentOrgExperience.vue` shows the message. The web has no code that reads `DEFINITION_REVISION_CONFLICT` (search over `autobyteus-web`: no hit).
- **F9 (Read).** The notice on the AgentOrgs and Teams pages lists every definition without a working version, with its reason and its path. A leftover of a refused save failed validation, so it is always in that list.
- **F10 (Read).** An org-owned Team is stored inside its AgentOrg's folder: `store.folderLocation("agent_team", id)` is null for it, as for an application-owned Team. Their saves keep today's refusals.

## Runtime, Probe, Or Reproduction Findings

| Command | Scenario | Observation | Established | Evidence |
| --- | --- | --- | --- | --- |
| `vitest run …/refused-definition-saves.test.ts` on `1afe212b18` | Blank name (create, update) and a broken file (md, config), AgentOrg and Team | 8 of 10 fail for the expected reasons; the 2 conflict cases pass | Reproduced | `evidence/SD-01-refused-definition-saves.test.ts`, `evidence/SD-01-base.log` |
| The same with the trial | same | 10 of 10 pass | Measured | `evidence/SD-02-trial.patch` |
| Trial: typecheck, module cycles, eight test folders | – | Baseline 712 in 242; no new folder pair; 404 passed, 3 skipped | Measured | `evidence/SD-02-trial.log` |

- Temporary diagnostics: none left; the trial was reverted.
- Reproduction for implementation to start from: `evidence/SD-01-refused-definition-saves.test.ts` (place it in `autobyteus-server-ts/tests/unit/collaboration-definition-admission/`).

## Supplemental Artifact Inventory

| Path | Purpose | Status |
| --- | --- | --- |
| `evidence/SD-01-refused-definition-saves.test.ts` | Reproduction | Final |
| `evidence/SD-01-base.log` | Its result on the base | Final |
| `evidence/SD-02-trial.patch`, `evidence/SD-02-trial.log` | Trial of the design and its checks | Final; not normative |

## Assumptions, Unknowns, And Risks

| ID | Type | Description | Resolution |
| --- | --- | --- | --- |
| R1 | Unknown | A leftover appears for a moment in the watched folder during a refused save, as it does during a valid one; the list on a running server afterwards was not run | AC-003 |
