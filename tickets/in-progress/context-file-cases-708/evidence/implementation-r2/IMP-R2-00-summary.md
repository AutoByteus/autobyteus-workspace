# Round 2 implementation evidence (autobyteus-708)

Base `76954a6776` (origin/personal, Round 1's delivery), merged into the branch at `5e3c05c0a9`. Round 2's commits:
`c5d1d9562d` (R2-a runner, R2-b repair migration), `c38e933483` (E2E cases, FU-001 evidence keys),
`fc549d793d` (R2-c audit), `c198aff3e9` (the audit gives every registry listing its own temp root; it had left one empty root per pair). `04a9ab356e` (K4, SR-006): the repair converts a moved task run's own Team-route links. The source changed last at `04a9ab356e` (K4); the server was rebuilt at it
(`IMP-R2-14-server-build.log`) for IMP-R2-14 and IMP-R2-15.

E2E runs: `env -i PATH HOME=<temp> TMPDIR=<owned temp> USER NO_COLOR=1 RUN_CONTEXT_FILE_PROCESS_E2E=1
[CONTEXT_FILE_E2E_EVIDENCE_DIR=<IMP folder>] node_modules/.bin/vitest run --no-watch --maxWorkers=1
tests/e2e/runtime/context-file-storage-runtime.e2e.test.ts [-t <case>]`, after the server's prebuild and build
(`setup-server-build.log`). Synthetic data only; no Docker; no user data root.

| File | What | Commit | Look for |
| --- | --- | --- | --- |
| `IMP-R2-01-runner-spec-red.txt` | runner spec, new and rewritten tests on the base runner | base runner + new spec | `4 failed` |
| `IMP-R2-01-runner-spec-green.txt` | the same on the new runner | `c5d1d9562d` | `34 passed` |
| `IMP-R2-02-repair-spec.txt` | the repair migration's spec | `c5d1d9562d` | `9 passed` |
| `IMP-R2-03-boundaries-and-order.txt` | sealed-area boundaries and registry order | `c5d1d9562d` | passed |
| `IMP-R2-04-gated-file.txt`, `IMP-R2-04/` | the whole gated E2E file (8 cases); per-case server logs | `c38e933483` work tree | `7 passed`; the byte-identical case failed (fixed, IMP-R2-05) |
| `IMP-R2-05-byte-identical.txt`, `IMP-R2-05/` | the byte-identical case after its fix | `c38e933483` | `1 passed` |
| `IMP-R2-06-base-red.txt` (+ build, install logs) | case 2, the repair case and the byte-identical case on the base (throwaway worktree at `76954a6776`, removed) | base | the three fail |
| `IMP-R2-07-specs.txt` | runner, registry order, record repository, summary formatter, repair spec, audit (50), 461's and 29's late-predecessor specs, 677's spec | `fc549d793d` | `9 passed (9)`, `109 passed (109)` |
| `IMP-R2-08-boundaries.txt` | sealed-area boundaries | `fc549d793d` | `3 passed` |
| `IMP-R2-09-narrow-tsc.txt` | `tsc` of every `.ts` file the round changed, under `tsconfig.tests.json` | `368b78561f` | one pre-existing baseline error (`:445`, `dd8d688fba`); none in the round's code |
| `IMP-R2-11-audit.txt` | the audit after its temp-root fix, leftover roots counted before and after | `c198aff3e9` | `50 passed (50)`; 0 and 0 |
| `IMP-R2-12-k4-red.txt`, `IMP-R2-12/` | the new K4 E2E case before K4: the stored Team-route link of the moved task answers 404, and the repair converts nothing ("Scanned 1; migrated 0; skipped 1") | `c198aff3e9` + the new case, its build | `1 failed`; the failure is at the ledger line, after the 404 checks passed |
| `IMP-R2-13-specs.txt` | the spec set: runner, registry order, record repository, formatter, repair spec (with K4), audit, 461's, 29's and 677's specs, boundaries | `04a9ab356e` | `113 passed (113)`; leftover audit roots 0 |
| `IMP-R2-14-server-build.log` | the server's prebuild and build | `04a9ab356e` | `exit 0` |
| `IMP-R2-14-gated-file.txt`, `IMP-R2-14/` | the four Round 2 E2E cases (K4, case 2, the repair, byte-identical) | `04a9ab356e` | `4 passed \| 5 skipped (9)` |
| `IMP-R2-15-gated-file.txt`, `IMP-R2-15/` | the other five E2E cases (Round 1's) | `04a9ab356e` | `5 passed \| 4 skipped (9)` |
| `IMP-R2-16-server-unit.txt` | the server's whole `test:unit` after CR-001 (the pinned migration lists) | `0bc3bd009f` | `9640 passed \| 9 skipped (9649)` |
| `IMP-R2-17-custom-provider-e2e.txt` | the custom-provider start-up E2E file after CR-002 (the RUNNING-record case to the resume-first rule) | `182ddfc860` | `5 passed (5)` |
| `IMP-R2-18-k5-probe.txt` | DEL-O05: stored Org-route links after an ordinary upgrade (a throwaway probe case) | server at `04a9ab356e` | Org units 200; delegated runs 404 |
| `IMP-R2-19-k5-red.txt`, `IMP-R2-19/` | the K5 E2E case before K5 | `182ddfc860` + the case | `1 failed`, at the conversion |
| `IMP-R2-21-startup-cost.mjs`, `.txt` | guideline §9: the repair's start-up cost on 8.6 GB synthetic data, a built server and the runner | `de4503a0af` build | health 23.9 s (first) and 2.8 s (unchanged); runner 15.9 s, 0.03 ms, 6.8 s, 6.5 s |
| `IMP-R2-22-release-bisect.mjs`, `.txt` | the first release where a retained task's stored link answers 404 on an ordinary upgrade | tags v1.5.0-beta.1 … v1.5.15-beta.8, 469's merge and parent, this branch | first 404: v1.5.13-beta.5 (`1ee1ea61cf`) |
| `IMP-R2-23-server-build.log` | the server's build | `de4503a0af` | `exit 0` |
| `IMP-R2-24-gated-file.txt`, `IMP-R2-24/` | the whole gated E2E file, K5 included | `de4503a0af` | `10 passed (10)` |
| `IMP-R2-25-specs.txt` | the spec set | `de4503a0af` | `151 passed (151)` |
| `IMP-R2-26-sr007-red.txt`, `IMP-R2-26/` | SR-007: the S-5 case and AC-R2-3b on the earlier K5 | `de4503a0af` build | `2 failed`: the unit rewritten; the fresh install "migrated 1" |
| `IMP-R2-27-server-build.log` | the server's build | `368b78561f` | `exit 0` |
| `IMP-R2-28-gated-file.txt`, `IMP-R2-28/` | the whole gated E2E file after SR-007 | `368b78561f` | `10 passed (10)` |
| `IMP-R2-29-specs.txt` | the spec set after SR-007 | `368b78561f` | `151 passed (151)` |
| `IMP-R2-10-gated-file.txt`, `IMP-R2-10/` | the three Round 2 E2E cases (case 2, the repair, byte-identical) on the final tree; run narrowly under the load rule (load 48–60) | `fc549d793d` | `3 passed \| 5 skipped (8)` |

## The audit's pair table (R2-c, AR-004; `late-predecessor-audit.test.ts`)

48 pairs: each candidate P × each reshaping family S registered after it (no S waits for its P). Each pair runs P's
synthetic input twice through the real registry: in order, and late (P fails once; at the next start P and every
migration that waits for it run). The repair's three prerequisites run in every pair, so the outcome is the same for
every S; it depends on P:

| P | Pairs | Outcome | Where |
| --- | --- | --- | --- |
| `20260814_team_run_execution_tree_v1` | 6 | fine | its input has no tree; `20261111` leaves it alone |
| `20260823_repair_team_agent_memory_layout` | 6 | **lost (DI-R2-1)** | late, its held `20260824` fails: "The exact V1 tree could not be transformed deterministically" |
| `20260824_team_run_execution_tree_v2` | 6 | **lost (DI-R2-1)** | the same |
| `20260901_agent_org_flat_team_families_v1` | 6 | **lost (DI-R2-1)** | "rootTeam has unsupported or missing field(s)" |
| `20260905_agent_org_history_first_message_summary_v1` | 6 | **lost (DI-R2-1)** | "rootOrg is missing required field(s): taskExecutions" (the Org's history summary stays empty) |
| `20260926_team_context_file_execution_locators_v1` | 6 | repaired | by `20261203_old_team_member_attachment_links_v1`: late, the old links (K2 for the task run, K1 for the member); in order, the task run's Team-route link after `20261017` moved it (K4). Both end the same |
| `20261015_collaborators_to_delegated_runs_v1` | 5 | fine | |
| `20261017_task_agent_own_run_v1` | 4 | fine, with inert residue | Team/Org trees keep `taskExecutions` lists, the hub keeps `collaboration/collaboration_tree.json` (no current reader), the hub's `run_metadata.json` lacks `address` (written again on restore, `agent-run-service.ts:335`); every own run is the same |
| `20261019_delegated_copy_own_file_complete_v1` | 3 | fine | |

**DI-R2-1** is out of this ticket (SR-006): autobyteus-713. **Its cause**, isolated by the audit's last test: `20261111_delegated_runs_own_runs_v1` alone. It has no
prerequisites, so it runs while P is FAILED. It rewrites the Team and Org trees still in P's input shape without
their `taskExecutions`, and P's frozen reader (or that of P's held dependent) then rejects them at every later start.
The run's data stays in its old place and shape, and the migration stays FAILED. This is case 2's mechanism (an
interrupted `20260926`); since R2-a an interrupted migration resumes first, so only a migration that really FAILS
(for example an I/O or database error) is late now.
