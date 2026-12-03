# Round 2 implementation evidence (autobyteus-708)

Base `76954a6776` (origin/personal, Round 1's delivery), merged into the branch at `5e3c05c0a9`. Round 2's commits:
`c5d1d9562d` (R2-a runner, R2-b repair migration), `c38e933483` (E2E cases, FU-001 evidence keys),
`fc549d793d` (R2-c audit), `c198aff3e9` (the audit gives every registry listing its own temp root; it had left one empty root per pair). The source (`autobyteus-server-ts/src`) has not changed since `c5d1d9562d`; the server
build used by the E2E runs is newer than every source file.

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
| `IMP-R2-09-narrow-tsc.txt` | `tsc` of every `.ts` file the round changed, under `tsconfig.tests.json` | `c198aff3e9` | `exit 0` |
| `IMP-R2-11-audit.txt` | the audit after its temp-root fix, leftover roots counted before and after | `c198aff3e9` | `50 passed (50)`; 0 and 0 |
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
| `20260926_team_context_file_execution_locators_v1` | 6 | repaired | by `20261203_old_team_member_attachment_links_v1` (the task run's link, own-run form) |
| `20261015_collaborators_to_delegated_runs_v1` | 5 | fine | |
| `20261017_task_agent_own_run_v1` | 4 | fine, with inert residue | Team/Org trees keep `taskExecutions` lists, the hub keeps `collaboration/collaboration_tree.json` (no current reader), the hub's `run_metadata.json` lacks `address` (written again on restore, `agent-run-service.ts:335`); every own run is the same |
| `20261019_delegated_copy_own_file_complete_v1` | 3 | fine | |

**DI-R2-1's cause**, isolated by the audit's last test: `20261111_delegated_runs_own_runs_v1` alone. It has no
prerequisites, so it runs while P is FAILED. It rewrites the Team and Org trees still in P's input shape without
their `taskExecutions`, and P's frozen reader (or that of P's held dependent) then rejects them at every later start.
The run's data stays in its old place and shape, and the migration stays FAILED. This is case 2's mechanism (an
interrupted `20260926`); since R2-a an interrupted migration resumes first, so only a migration that really FAILS
(for example an I/O or database error) is late now.
