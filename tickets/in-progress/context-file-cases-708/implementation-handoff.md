# Implementation Handoff

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: Round 2 is `Large` / `High`, so architecture review was required and passed (`ARCH-REV-003`), and the package goes to `/code_reviewer`. IR-002 went to the Solution Designer as `Design Impact` (DI-R2-1); SR-006 decided it (below), and this is IR-003.
- Requirements doc: `tickets/in-progress/context-file-cases-708/requirements-doc.md` (REQ-R2-1…6, AC-R2-1…6).
- Investigation notes: `tickets/in-progress/context-file-cases-708/investigation-notes.md`.
- Solution revision record: `tickets/in-progress/context-file-cases-708/solution-revision-record.md` (SR-003…SR-006).
- Design spec: `tickets/in-progress/context-file-cases-708/design-spec.md` (Round 2: R2-a…R2-d, AR-003…AR-007, MP-001; "Round 2 decisions on implementation's IR-002 (SR-006)").
- Architecture review revision record: `tickets/in-progress/context-file-cases-708/architecture-review-revision-record.md` (ARCH-REV-003: Pass).
- Supplemental task artifacts: `round-2-proposal.md`, `follow-ups.md` (FU-001, folded into this round at the designer's request; FU-002, DI-R2-1, sent and filed as autobyteus-713).
- Triggering rework report: the architecture reviewer's Pass with R2-a…R2-d; the designer's two notes (FU-001's short evidence keys and the renames of Round 1's long logs; the merge of origin/personal); SR-006 (DI-R2-1 a follow-up; settle the in-order Team-route link, K4 if it is not served; the `memory/episodic/` exclusion accepted).

## Current Implementation Summary

- **R2-a, the runner** (`app-data-migration-runner.ts`):
  - `inFlight` is the only owner of "is it running" (MP-001: one live server process per data root). `DEFAULT_STALE_RUNNING_MS`, the `staleRunningMs` option and the time check are gone.
  - A `RUNNING` record that no run of this process holds is an interrupted run of a gone process. It runs again at once, in registered order, before later migrations. This holds for `runPending` and `runMigration` alike, and its log names the resume (`resumed=after an interrupted start`).
  - `classifyRecoveryAction`: `RUNNING` with an `inFlight` entry → `NONE`; without one → the `FAILED`/`NOT_RUN` answer.
  - `FAILED` still holds back only itself.
  - `docs/design/data_migration_guideline.md` §8 has one paragraph on MP-001 and the resume rule.
- **R2-b, the repair** `20261203_old_team_member_attachment_links_v1` (new folder `migrations/old-team-member-attachment-links-v1/`): frozen (imports only `domain/**`, `frozen/**`, its own folder and Node), registered and appended last.
  - **Owner proof (AR-003)** by the folder that holds the trace plus the file:
    - K1, a Team member, and K3, a Team unit of an Org: the selector names exactly one member of that Team's tree (current `members` and `formerMembers`), and the file is in that member's `context_files`. Result: `/rest/team-runs/<team>/agent-runs/<m>/context-files/<file>`.
    - K2, a run of its own (a 461 own run, or an Org agent unit): the file must be in the run's own `context_files`. Result: `/rest/runs/<run>/context-files/<file>`.
    - K4 (SR-006), a run of its own whose trace holds its own Team-route link `/rest/team-runs/<X>/agent-runs/<run>/context-files/<file>`: `20260926` wrote it while the task was in its Team's folder, and `20261017` then moved the task to `memory/agents/<run>/`. Today's server answers that link with 404 (IMP-R2-12). K2's proof (the file in the run's own `context_files`) gives `/rest/runs/<run>/context-files/<file>`. A Team-route link naming another run is not read; one whose file is missing is named as unprovable.
    - K5 (DEL-O05, SR-007): an Org member's delegated run.
      - **When it applies:** a run of its own whose `run_metadata.json` has `delegatedFrom` and no `containedIn`. The repair reads those two fields with its own frozen reader, `old-member-link-run-kind.ts`.
      - **What it converts:** the run's own Org-route link `/rest/agent-org-runs/<X>/agent-runs/<run>/context-files/<file>`. The v1.5.12 web stored it, and today's Org route answers 404 for a delegated run (IMP-R2-18). K2's proof gives `/rest/runs/<run>/context-files/<file>`.
      - **Never touched:** an Org agent unit (`containedIn`), whose Org-route link is the form today's app writes and serves.
      - **Missing or unreadable metadata:** the link is left and named in a `SKIPPED` detail.
      - **A Team unit's member:** it stays in its Team's folder, and its trace is never read for K5.
    - The old `<X>` proves nothing. A multi-match, no match, a missing file, a draft or absolute URL, or a bad file name is unprovable: the link stays, and the reason is named.
  - **Per file, the 677 backup rule:** a byte pre-check, then the frozen locator transform (only `media.*[]` and `file_attachments[].uri`), a backup copy, an atomic rewrite, a re-read, and removal of the copy. A failed rewrite or re-read restores the original and fails the attempt. A retry finds converted files current and never restores a leftover copy over them.
  - **Status (AR-005):** `scannedCount`, `migratedCount`, and one `SKIPPED` detail per unprovable link (`<file> line N.media.images[i]`, "left as it is: <reason>"). The record is `SUCCEEDED_WITH_WARNINGS` when any link is unprovable or any file unparseable.
  - **Prerequisites:** `20261017`, `20261111` and `20261122`, the migrations that place the run folders. Every earlier migration is classified in `old-team-member-attachment-links-predecessors.ts` (prerequisite, reader, relocator or none). `20260926` writes K4's source form, but only into a Team tree's members' traces; a run reaches `memory/agents/` only through the three prerequisites, so there is no writer and no follow-up.
- **R2-c, the audit** (`tests/app-data-migrations/late-predecessor-audit/late-predecessor-audit.test.ts`):
  - The pair table is 48 pairs: each candidate P × each reshaping family S registered after it; no S waits for its P.
  - Each pair runs P's synthetic input twice through the real registry: in order, and late (P fails once; at the next start, P and every migration that waits for it run).
  - The outcome depends only on P, because the repair's prerequisites run in every pair:
    - fine: `20260814`, `20261015`, `20261019`;
    - repaired here: `20260926`. Late, the repair converts the task run's old link (K2) and the member's (K1); in order, K4 converts the Team-route link `20260926` gave the task before `20261017` moved it. Both end the same;
    - fine, with inert residue: `20261017`;
    - **lost: `20260823`, `20260824`, `20260901`, `20260905` (DI-R2-1, below; autobyteus-713).** These pairs assert today's outcome; the test stays in the branch as 713's evidence.
  - Each pair asserts its decided outcome. All 48 pairs are in "The pair table" below.
- **R2-d, the proofs**, all on synthetic data under `env -i`:
  - case 2 passes as written (AC-R2-1);
  - the new repair case passes (AC-R2-2): converted, served over HTTP, no backup left, a second start changes nothing;
  - the new byte-identical case passes (AC-R2-3): fresh and fully migrated installs, the repair converting none;
  - all three fail on the base (IMP-R2-06);
  - the K4 case (SR-006): a task run moved by `20261017` after `20260926`: its stored Team-route link answers 404, the repair converts it, the converted link serves the task's bytes, and a second run changes nothing. Red before K4 (IMP-R2-12), green after.
- **FU-001 (the designer's note 1):**
  - the E2E file names each kept log by a short key (the first five words of the case's title);
  - Round 2's evidence uses short names;
  - the seven long Round 1 logs were renamed on the branch per delivery's `evidence/delivery/evidence-renames.txt` (in the merge commit).
- **The merge (the designer's note 2):** origin/personal `76954a6776` merged at `5e3c05c0a9`. The branch's versions of Round 1's design-spec, requirements-doc and solution-revision-record (the supersets) are kept, and so are delivery's new files.

### The pair table (R2-c, AC-R2-4): all 48 pairs

P is run late (FAILED once, then run at the next start with every migration that waits for it); S's family ran first. "fine": the same data as in order. "repaired here": this round's repair leaves the same data either way. "fine with inert residue": only fields and files today's server does not read differ. "lost": P cannot complete (DI-R2-1).

| # | P (run late) | S family (ran first) | Outcome |
| --- | --- | --- | --- |
| 1 | `20260814_team_run_execution_tree_v1` | `20261015_collaborators_to_delegated_runs_v1` | fine |
| 2 | `20260814_team_run_execution_tree_v1` | `20261017_task_agent_own_run_v1` | fine |
| 3 | `20260814_team_run_execution_tree_v1` | `20261019_delegated_copy_own_file_complete_v1` | fine |
| 4 | `20260814_team_run_execution_tree_v1` | `20261111_delegated_runs_own_runs_v1` (+ 20261114_*) | fine |
| 5 | `20260814_team_run_execution_tree_v1` | `20261119_delegated_run_own_attachment_links` (+ follow-up) | fine |
| 6 | `20260814_team_run_execution_tree_v1` | `20261122_agent_org_units_own_runs_v1` (+ follow-ups) | fine |
| 7 | `20260823_repair_team_agent_memory_layout` | `20261015_collaborators_to_delegated_runs_v1` | lost (DI-R2-1, autobyteus-713): its held 20260824 fails |
| 8 | `20260823_repair_team_agent_memory_layout` | `20261017_task_agent_own_run_v1` | lost (DI-R2-1, autobyteus-713): its held 20260824 fails |
| 9 | `20260823_repair_team_agent_memory_layout` | `20261019_delegated_copy_own_file_complete_v1` | lost (DI-R2-1, autobyteus-713): its held 20260824 fails |
| 10 | `20260823_repair_team_agent_memory_layout` | `20261111_delegated_runs_own_runs_v1` (+ 20261114_*) | lost (DI-R2-1, autobyteus-713): its held 20260824 fails |
| 11 | `20260823_repair_team_agent_memory_layout` | `20261119_delegated_run_own_attachment_links` (+ follow-up) | lost (DI-R2-1, autobyteus-713): its held 20260824 fails |
| 12 | `20260823_repair_team_agent_memory_layout` | `20261122_agent_org_units_own_runs_v1` (+ follow-ups) | lost (DI-R2-1, autobyteus-713): its held 20260824 fails |
| 13 | `20260824_team_run_execution_tree_v2` | `20261015_collaborators_to_delegated_runs_v1` | lost (DI-R2-1, autobyteus-713) |
| 14 | `20260824_team_run_execution_tree_v2` | `20261017_task_agent_own_run_v1` | lost (DI-R2-1, autobyteus-713) |
| 15 | `20260824_team_run_execution_tree_v2` | `20261019_delegated_copy_own_file_complete_v1` | lost (DI-R2-1, autobyteus-713) |
| 16 | `20260824_team_run_execution_tree_v2` | `20261111_delegated_runs_own_runs_v1` (+ 20261114_*) | lost (DI-R2-1, autobyteus-713) |
| 17 | `20260824_team_run_execution_tree_v2` | `20261119_delegated_run_own_attachment_links` (+ follow-up) | lost (DI-R2-1, autobyteus-713) |
| 18 | `20260824_team_run_execution_tree_v2` | `20261122_agent_org_units_own_runs_v1` (+ follow-ups) | lost (DI-R2-1, autobyteus-713) |
| 19 | `20260901_agent_org_flat_team_families_v1` | `20261015_collaborators_to_delegated_runs_v1` | lost (DI-R2-1, autobyteus-713) |
| 20 | `20260901_agent_org_flat_team_families_v1` | `20261017_task_agent_own_run_v1` | lost (DI-R2-1, autobyteus-713) |
| 21 | `20260901_agent_org_flat_team_families_v1` | `20261019_delegated_copy_own_file_complete_v1` | lost (DI-R2-1, autobyteus-713) |
| 22 | `20260901_agent_org_flat_team_families_v1` | `20261111_delegated_runs_own_runs_v1` (+ 20261114_*) | lost (DI-R2-1, autobyteus-713) |
| 23 | `20260901_agent_org_flat_team_families_v1` | `20261119_delegated_run_own_attachment_links` (+ follow-up) | lost (DI-R2-1, autobyteus-713) |
| 24 | `20260901_agent_org_flat_team_families_v1` | `20261122_agent_org_units_own_runs_v1` (+ follow-ups) | lost (DI-R2-1, autobyteus-713) |
| 25 | `20260905_agent_org_history_first_message_summary_v1` | `20261015_collaborators_to_delegated_runs_v1` | lost (DI-R2-1, autobyteus-713) |
| 26 | `20260905_agent_org_history_first_message_summary_v1` | `20261017_task_agent_own_run_v1` | lost (DI-R2-1, autobyteus-713) |
| 27 | `20260905_agent_org_history_first_message_summary_v1` | `20261019_delegated_copy_own_file_complete_v1` | lost (DI-R2-1, autobyteus-713) |
| 28 | `20260905_agent_org_history_first_message_summary_v1` | `20261111_delegated_runs_own_runs_v1` (+ 20261114_*) | lost (DI-R2-1, autobyteus-713) |
| 29 | `20260905_agent_org_history_first_message_summary_v1` | `20261119_delegated_run_own_attachment_links` (+ follow-up) | lost (DI-R2-1, autobyteus-713) |
| 30 | `20260905_agent_org_history_first_message_summary_v1` | `20261122_agent_org_units_own_runs_v1` (+ follow-ups) | lost (DI-R2-1, autobyteus-713) |
| 31 | `20260926_team_context_file_execution_locators_v1` | `20261015_collaborators_to_delegated_runs_v1` | repaired here (20261203: K2 late, K4 in order) |
| 32 | `20260926_team_context_file_execution_locators_v1` | `20261017_task_agent_own_run_v1` | repaired here (20261203: K2 late, K4 in order) |
| 33 | `20260926_team_context_file_execution_locators_v1` | `20261019_delegated_copy_own_file_complete_v1` | repaired here (20261203: K2 late, K4 in order) |
| 34 | `20260926_team_context_file_execution_locators_v1` | `20261111_delegated_runs_own_runs_v1` (+ 20261114_*) | repaired here (20261203: K2 late, K4 in order) |
| 35 | `20260926_team_context_file_execution_locators_v1` | `20261119_delegated_run_own_attachment_links` (+ follow-up) | repaired here (20261203: K2 late, K4 in order) |
| 36 | `20260926_team_context_file_execution_locators_v1` | `20261122_agent_org_units_own_runs_v1` (+ follow-ups) | repaired here (20261203: K2 late, K4 in order) |
| 37 | `20261015_collaborators_to_delegated_runs_v1` | `20261017_task_agent_own_run_v1` | fine |
| 38 | `20261015_collaborators_to_delegated_runs_v1` | `20261019_delegated_copy_own_file_complete_v1` | fine |
| 39 | `20261015_collaborators_to_delegated_runs_v1` | `20261111_delegated_runs_own_runs_v1` (+ 20261114_*) | fine |
| 40 | `20261015_collaborators_to_delegated_runs_v1` | `20261119_delegated_run_own_attachment_links` (+ follow-up) | fine |
| 41 | `20261015_collaborators_to_delegated_runs_v1` | `20261122_agent_org_units_own_runs_v1` (+ follow-ups) | fine |
| 42 | `20261017_task_agent_own_run_v1` | `20261019_delegated_copy_own_file_complete_v1` | fine with inert residue |
| 43 | `20261017_task_agent_own_run_v1` | `20261111_delegated_runs_own_runs_v1` (+ 20261114_*) | fine with inert residue |
| 44 | `20261017_task_agent_own_run_v1` | `20261119_delegated_run_own_attachment_links` (+ follow-up) | fine with inert residue |
| 45 | `20261017_task_agent_own_run_v1` | `20261122_agent_org_units_own_runs_v1` (+ follow-ups) | fine with inert residue |
| 46 | `20261019_delegated_copy_own_file_complete_v1` | `20261111_delegated_runs_own_runs_v1` (+ 20261114_*) | fine |
| 47 | `20261019_delegated_copy_own_file_complete_v1` | `20261119_delegated_run_own_attachment_links` (+ follow-up) | fine |
| 48 | `20261019_delegated_copy_own_file_complete_v1` | `20261122_agent_org_units_own_runs_v1` (+ follow-ups) | fine |

### DI-R2-1: out of this ticket (SR-006), autobyteus-713

- With `20260823`, `20260824`, `20260901` or `20260905` FAILED at a start, `20261111_delegated_runs_own_runs_v1` (no prerequisites) rewrites the Team and Org trees still in that P's input shape without their `taskExecutions`; P's frozen reader (or that of its held `20260824`) then rejects them at every later start. The run is not converted or admitted, and the Org's history summary stays empty.
- SR-006 made it an urgent follow-up Task, autobyteus-713 (`follow-ups.md` FU-002, sent to `/project_task_manager` 2026-12-03). The audit keeps the four "lost" pairs asserting today's outcome, and the test that isolates `20261111`; a fix flips them in `OUTCOMES`.

### Evidence round for the founder's merge decision (the PM, via the Solution Designer)

**1. First release where a retained task's stored link stops being served on an ORDINARY upgrade** (IMP-R2-22; driver `IMP-R2-22-release-bisect.mjs`, every line in `IMP-R2-22-release-bisect.txt`).
- **The base:** v1.5.0-beta.1 is the first tag whose registry has `20260926`. Its own server created the synthetic base, as its E2E fixture does: a Team run with member `/worker` and an attachment finalized for that member. Stopped, the base was staged as a release before `20260926` stored it, as that release's case 1 does:
  - a retained task of `/worker` in the tree's `taskExecutions`, with its own file in its folder;
  - the member's and the task's traces holding the old form `/rest/team-runs/<team>/members/%2Fworker/context-files/<file>`;
  - `20260926`'s record deleted.
- **The probe:** each release was built from a worktree at its tag. It started once, under `env -i`, on a fresh copy, so its migrations ran in order and uninterrupted. Then the link stored in the task's trace was fetched. The member's stored link is the control.

| Release (commit) | Task run's folder after the start | Task's stored link | Status | Member's link (control) |
| --- | --- | --- | --- | --- |
| v1.5.0-beta.1 (`12f92f057b`) | `agent_teams/<team>/retained-task` | `/rest/team-runs/<team>/agent-runs/retained-task/…` | 200 | 200 |
| v1.5.6-beta.1 (`fe6c696e9e`, first with `20261017`) | `agents/retained-task` | the same | 200 | 200 |
| v1.5.13-beta.4 (`1ca4be9bfb`) | `agents/retained-task` | the same | 200 | 200 |
| `bff4faa6f6` (469's merge's first parent) | `agents/retained-task` | the same | 200 | 200 |
| `1ee1ea61cf` (469's merge) | `agents/retained-task` | the same | **404** | 200 |
| **v1.5.13-beta.5** (`f35447286d`) | `agents/retained-task` | the same | **404** | 200 |
| v1.5.13 (`f7b4d68711`) | `agents/retained-task` | the same | 404 | 200 |
| v1.5.14 (`4b73fccae2`) | `agents/retained-task` | the same | 404 | 200 |
| v1.5.15-beta.8 (`0aa999bdc2`) | `agents/retained-task` | the same | 404 | 200 |
| this branch, `de4503a0af` (K4) | `agents/retained-task` | `/rest/runs/retained-task/…` (converted) | 200 | 200 |

- **The first release that answers 404 is v1.5.13-beta.5.** The change is 469's merge `1ee1ea61cf`: its first parent `bff4faa6f6` serves, the merge does not. This confirms delivery's reading.
- **`20261017` alone is not the cause.** It moved the task to `agents/` from v1.5.6-beta.1 on, and the Team route still served it until 469.
- **Every release from v1.5.13-beta.5 on answers 404:** the stables v1.5.13 and v1.5.14, and v1.5.15-beta.8. The betas between the probed tags were not each run. They contain `1ee1ea61cf` and no fix, and the probes on both sides of them agree.
- Every probe's migrations all succeeded.

**2. Start-up cost (guideline §9)** (IMP-R2-21; harness `IMP-R2-21-startup-cost.mjs`, output `IMP-R2-21-startup-cost.txt`).
- **The data root:** synthetic, 677's IMP-05 size: 7,514 trace files, 8.60 GB, largest 42.0 MB.
- **Links to convert:** 440 (K1, K2, K4 and K5 mixed), plus 26 files that are parsed and need nothing. Built server at `de4503a0af`.
- **Conditions:** warm cache (the files had just been written); cold not measured. The 1-minute load was 41–59 from other work throughout, so the times are on the high side.

| Start | Time | What runs |
| --- | --- | --- |
| Built server, every migration done but the repair, 440 links to convert | health at **23.9 s** after spawn; the repair's line at 23.2 s, "Server listening" at 23.7 s | the repair: 7,514 scanned, 440 converted |
| Built server, the next start (unchanged) | health at **2.8 s** | nothing pending (the empty root's first start: 3.3 s) |
| Runner in-process: first start, 440 links | **15.9 s** | `Scanned 7514; migrated 440` |
| Runner: unchanged second start (record `SUCCEEDED`) | **0.03 ms** | skipped by its record |
| Runner: resume of an interrupted (`RUNNING`) record, every file current | **6.8 s** | the full scan again, 0 converted (attempts 2) |
| Runner: an install with no link to convert | **6.5 s** | `Scanned 7514; migrated 0` |

- **The cost:** one full read of every trace file for the byte pre-check, about 6.5 s for 8.6 GB here. A file with a marker is parsed. Each converted file costs a backup copy, an atomic rewrite, a re-read and the copy's removal; that is about 9 s more for 440 files. No backup is left.

**What the app does meanwhile.** This is read from the code and confirmed by the run's own timestamps.
- **The server serves nothing until every pending migration has finished.**
  - `server-runtime.ts:172–190` awaits `runner.runPending()`, then capability readiness and the run-package readiness index. Only after that is the Studio server built and listening (`buildStudioServer`, `:200`).
  - In IMP-R2-21 the repair's completion line comes at 23.2 s, "Server listening" at 23.7 s, and the first health 200 at 23.9 s. Before 23.7 s every request is refused, because no port is open yet.
- **The desktop window opens at once, on a starting screen:**
  - `electronApplication.ts:443–447` opens the window, then starts the server in the background.
  - `app.vue` renders the app (`NuxtLayout`) only once the server's status is `RUNNING`, that is, when `/rest/health` answers.
  - Until then the window shows only `ServerLoading.vue`: "Starting AutoByteus..." and "Initial server startup may take a moment. Please be patient...", with an expandable "Backend service initializing..." detail and a health-check button.
  - Nothing else is usable: no runs, history or settings.
  - After 100 s without health (`baseServerManager.ts:47`, informational, not a deadline), the overlay adds "Startup is taking longer than usual. Waiting for the backend; see logs for details."
- **For this repair on 677's size:** roughly 15 to 25 s more on the starting screen at the first start after the upgrade, then nothing on later starts.

Revision references:

- Implementation cycle: Round 2
- Implementation revision record: `tickets/in-progress/context-file-cases-708/implementation-revision-record.md`
- Current implementation revision ID: `IR-007` (CR-003 under SR-007: K5 limited to an Org member's delegated runs; IR-006 was the evidence round and K5)
- Related solution revision IDs: SR-003, SR-004, SR-005, SR-006
- Related architecture-review revision IDs: ARCH-REV-003 (AR-003…AR-007)
- Related code-review, API/E2E and delivery revision IDs: delivery's FU-001 (Round 1)
- Commits: `c5d1d9562d`, `5e3c05c0a9` (merge), `c38e933483`, `fc549d793d`, `1f454b26cc` (documents), `c198aff3e9`, `04a9ab356e` (K4), `0bc3bd009f` (CR-001: the pinned migration lists), `182ddfc860` (CR-002: the custom-provider RUNNING-record E2E), `de4503a0af` (K5, DEL-O05), `368b78561f` (K5 limited to delegated runs, SR-007)
- Triggering finding IDs: R2-a…R2-d, FU-001; DI-R2-1 (now autobyteus-713); SR-006 (K4)

## Routing Classification (Mandatory)

- Task size: `Large`
- Architecture risk: `High`
- Design classification section / evidence reference: `design-spec.md`, Round 2 Task Size And Architectural Risk
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale: Round 2 changes the start-up migration runner and stored user data (a new registered migration).
- Selected route: `/code_reviewer` (Large/High).
- Lightweight implementation self-review for the direct route: not applicable (Large/High).
- New design impact or escalation trigger: none open (DI-R2-1 decided by SR-006).

## Reviewed Behavior Implementation Trace

| Behavior ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| R2-a / REQ-R2-1 / AC-R2-1 | An interrupted migration resumes first, in order; `inFlight` owns "running"; no time window | `app-data-migration-runner.ts` (`runDefinitionWithRecordLock`, `classifyRecoveryAction`, `writeLog`); guideline §8 | runner spec 34/34 (red 4 on the base runner); case 2 passes as written (IMP-R2-14) |
| R2-b / REQ-R2-2 / AC-R2-2 | Old Team member links converted to the served form, owner proven K1–K3; the 677 backup rule; AR-005 status | `migrations/old-team-member-attachment-links-v1/*` | spec 10/10; E2E repair case passes, red on the base (IMP-R2-06) |
| DEL-O05 / SR-007 K5 | Only a delegated run's (`delegatedFrom`, no `containedIn`) own Org-route link converted (K2's proof); an Org agent unit never; missing or unreadable metadata left and named | `old-member-link-conversion.ts` (`ORG_ROUTE`, `convertOwnCollaborationRouteLink`), `old-member-link-run-kind.ts` (frozen reader) | probe IMP-R2-18; spec K5 test; E2E S-5 and AC-R2-3b red on the earlier K5 (IMP-R2-26), green after (IMP-R2-28); audit's 20261017 pairs |
| SR-006 K4 | A moved task run's own Team-route link converted to its own-run link (K2's proof) | `old-member-link-conversion.ts` (`convertOwnTeamRouteLink`, `mayHoldConvertibleLink`) | spec K4 test; E2E K4 case red before (IMP-R2-12), green after (IMP-R2-14); audit's 20260926 pairs |
| REQ-R2-3 / AC-R2-3 | Fresh and fully migrated installs byte-identical | the same; E2E byte-identical case | passes (IMP-R2-28); `memory/episodic/` excluded (accepted, SR-006); each fixture holds an Org agent unit with a current Org-route link (AC-R2-3b, SR-007) |
| R2-c / REQ-R2-4 / AC-R2-4 | Each P × S pair run late, decided | `late-predecessor-audit.test.ts` | 48 pairs + table + cause test, 50/50; DI-R2-1 is autobyteus-713 |
| REQ-R2-5 / AC-R2-5 | Appended last, dated after every released entry | `app-data-migration-registry.ts` | registry-order test passes (IMP-R2-13) |
| REQ-R2-6 / AC-R2-6 | Release notes | delivery | not implementation's |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`. No released migration and no project rule file changed.

## Key Files Or Areas

- `autobyteus-server-ts/src/app-data-migrations/app-data-migration-runner.ts`
- `autobyteus-server-ts/src/app-data-migrations/app-data-migration-registry.ts`
- `autobyteus-server-ts/src/app-data-migrations/migrations/old-team-member-attachment-links-v1/` (five files)
- `autobyteus-server-ts/docs/design/data_migration_guideline.md` (§8)
- `autobyteus-server-ts/tests/unit/app-data-migrations/app-data-migration-runner.test.ts`
- `autobyteus-server-ts/tests/app-data-migrations/old-team-member-attachment-links-v1/old-team-member-attachment-links-v1-app-data-migration.test.ts`
- `autobyteus-server-ts/tests/app-data-migrations/late-predecessor-audit/late-predecessor-audit.test.ts`
- `autobyteus-server-ts/tests/e2e/runtime/context-file-storage-runtime.e2e.test.ts`

## Important Assumptions

- MP-001: one live server process per data root (the design's basis for removing the time window).
- The audit's in-order and late runs record every migration outside the pair's set as done, as on an install that has it. So a pair compares only what P, its held dependents, the family, the repair and its prerequisites do.

## Known Risks

- **DI-R2-1** is autobyteus-713 (SR-006): the four "lost" pairs.
- **The repair scans run traces only** (AR-003). An old link in a Team's task records or message logs is not converted; SR-006 put that question into autobyteus-713.
- **`20261017` run late** leaves inert residue: stale `taskExecutions` lists in trees, an unread `collaboration_tree.json`, and the hub's `address`, which is written again on restore. Recorded as fine.
- **K5 reads a delegated run's metadata** (SR-007): a delegated run whose `run_metadata.json` is missing or unreadable keeps its Org-route link (404), named in a `SKIPPED` detail.
- **The audit cannot make a delegated run of this Org:** in its harness `20261111` and `20261122` leave the Org in place. The audit asserts K5 by each run's metadata, and the E2E case runs the whole path.
- **K4 converts a run's own Team-route link whatever its Task's state.** For an open Task's run (still in its Team's tree), the Team route serves it too; the own-run link serves the same file. Only the moved, Task-less case is proven over HTTP (IMP-R2-14).
- **AC-R2-3's hash excludes `memory/episodic/`**, accepted by SR-006 (a derived catalog written asynchronously, autobyteus-493).

## Task Design Health Assessment Implementation Check

- Reviewed change posture: a runner change plus one frozen repair migration; audit before deciding further repairs.
- Implementation matched the reviewed assessment: `Yes`. The audit found DI-R2-1, decided by SR-006 as autobyteus-713; SR-006 added K4.
- Evidence / notes: `evidence/implementation-r2/IMP-R2-00-summary.md`.

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None` (the time window was removed, not kept beside `inFlight`).
- Legacy old-behavior retained in scope: `No`.
- Dead code in the touched files and modules removed: `Yes` (`isCurrentlyRunning`, `DEFAULT_STALE_RUNNING_MS`, the `staleRunningMs` option and its tests).
- Dead code found elsewhere, added to `follow-ups.md`: none.
- Shared structures remain tight: `Yes`.
- Canonical shared design guidance was reapplied during implementation: `Yes`.
- Changed source implementation files stayed within proactive size-pressure guardrails: `Yes`. The runner has 268 non-empty lines (+17/−22); the repair's largest file has 188 lines, its conversion file 83; the registry has 254 (+6).

## Persisted Data Transition Check (When Applicable)

- Approved decision: `Migration Required` (R2-b). The historical shapes stay in the migration's own folder and `frozen/`. No current service or repository reads old shapes.
- Ordering: appended last, with three prerequisites. Interruption and recovery: the 677 backup rule, retried by the next start. Status: AR-005.

## Environment Or Dependency Notes

- Every server-starting run was under `env -i` with an explicit allowlist, a temporary `HOME` and an owned `TMPDIR`, removed afterwards by exact path. Synthetic data only; no Docker; no `~/.autobyteus` root.
- The server was rebuilt at `04a9ab356e` for the E2E (`IMP-R2-14-server-build.log`).

## Checks Run

The round's code is at `04a9ab356e` (K4, the last source change). Details: `evidence/implementation-r2/IMP-R2-00-summary.md`.

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-R2-01 | runner spec on the base runner, then on the new one | base runner; `c5d1d9562d` (the runner unchanged since) | macOS, Node 22 | runner | R2-a | red 4/26; green 34/34 | `IMP-R2-01-runner-spec-*.txt` | `4 failed`; `34 passed` |
| IMP-R2-06 | gated E2E cases 2, repair, byte-identical on the base | `76954a6776` | env -i | the whole start-up | AC-R2-1…3 | 3 Fail (expected red) | `IMP-R2-06-base-red.txt` | `3 failed` |
| IMP-R2-12 | the new K4 E2E case before K4 | `c198aff3e9` + the new case | env -i | `20260926`'s output, `20261017`, the repair, HTTP serving | SR-006 | Fail (expected red); the stored Team-route link answers 404 | `IMP-R2-12-k4-red.txt`, `IMP-R2-12/` | the 404 checks pass; fails at the ledger line: `Scanned 1; migrated 0; skipped 1` |
| IMP-R2-13 | `vitest run --maxWorkers=2`: runner, registry order, record repository, formatter, repair spec, audit, 461's, 29's and 677's specs, boundaries | `04a9ab356e` | macOS | runner, repair, registry, sealed area | R2-a…c, K4, AC-R2-4, AC-R2-5 | Pass | `IMP-R2-13-specs.txt` | `113 passed (113)`; leftover audit roots 0 |
| IMP-R2-09 | `tsc` of every changed `.ts` file, `tsconfig.tests.json` settings | `04a9ab356e` | macOS | changed files | — | Pass | `IMP-R2-09-narrow-tsc.txt` | `exit 0` |
| IMP-R2-14 | the server's prebuild and build; then the gated E2E file, `-t` the four Round 2 cases (K4, case 2, the repair, byte-identical) | `04a9ab356e` | env -i | the whole start-up and HTTP serving | AC-R2-1…3, K4 | Pass | `IMP-R2-14-server-build.log`, `IMP-R2-14-gated-file.txt`, `IMP-R2-14/` | `4 passed \| 5 skipped (9)` |
| IMP-R2-15 | the gated E2E file, the other five cases (Round 1's) | `04a9ab356e` | env -i | uploads, serving, restart, case 1's upgrade | earlier cases | Pass | `IMP-R2-15-gated-file.txt`, `IMP-R2-15/` | `5 passed \| 4 skipped (9)` |
| IMP-R2-16 | the server's whole `pnpm run test:unit --maxWorkers=2`, after CR-001 | `0bc3bd009f` | env -i | every server unit, migration, architecture and work-journal test | CR-001, REQ-R2-5 | Pass | `IMP-R2-16-server-unit.txt` | `Tests  9640 passed \| 9 skipped (9649)` |
| IMP-R2-17 | `custom-provider-readable-id-startup-migration.e2e.test.ts` alone, `--maxWorkers=1`, after CR-002 (server built at `04a9ab356e`, the same source); `tsc` of the file | `182ddfc860` | env -i | the custom-provider start-up migrations and the resume-first runner | CR-002, REQ-R2-1 | Pass | `IMP-R2-17-custom-provider-e2e.txt` | `Tests  5 passed (5)`; tsc exit 0 |
| IMP-R2-18 | a throwaway probe case: the released Org of `writeReleasedDataRoot` with Org-route links, one start, each link fetched | server built at `04a9ab356e` | env -i | today's Org route after an ordinary upgrade | DEL-O05 | (a) Org units served; (b) delegated runs 404 | `IMP-R2-18-k5-probe.txt` | `c5-analyst … -> 404`; `director-o … -> 200` |
| IMP-R2-19 | the K5 E2E case before K5 | `182ddfc860` + the case, its build | env -i | the repair, HTTP serving | K5 | Fail (expected red) | `IMP-R2-19-k5-red.txt`, `IMP-R2-19/` | `Expected: "/rest/runs/c5-analyst/…"` |
| IMP-R2-23 | the server's prebuild and build | `de4503a0af` | macOS | — | — | Pass | `IMP-R2-23-server-build.log` | `exit 0` |
| IMP-R2-24 | the whole gated E2E file (10 cases, K5 included) | `de4503a0af` | env -i | the whole start-up and HTTP serving | AC-R2-1…3, K4, K5 | Pass | `IMP-R2-24-gated-file.txt`, `IMP-R2-24/` | `Tests  10 passed (10)` |
| IMP-R2-25 | the spec set: runner, registry order, record repository, formatter, repair spec (K4, K5), audit, 461's, 29's, 677's, 661's specs and the three pinned lists, boundaries | `de4503a0af` | macOS | runner, repair, registry, sealed area | R2-a…c, K4, K5, CR-001 | Pass | `IMP-R2-25-specs.txt` | `151 passed (151)`; leftover audit roots 0 |
| IMP-R2-09 (again) | `tsc` of every changed `.ts` file | `368b78561f` | macOS | changed files | — | Pass for the round's code; one pre-existing error in the typecheck baseline (see the file) | `IMP-R2-09-narrow-tsc.txt` | `exit 2`, the error at `:445` from `dd8d688fba` |
| IMP-R2-21 | start-up cost on 8.6 GB synthetic data (built server and runner) | `de4503a0af` build | env -i | the repair, the runner's resume | guideline §9 | measured | `IMP-R2-21-startup-cost.mjs`, `IMP-R2-21-startup-cost.txt` | the table above |
| IMP-R2-22 | the release bisect | the tags above; this branch | env -i | each release's upgrade and serving | PM | measured | `IMP-R2-22-release-bisect.mjs`, `IMP-R2-22-release-bisect.txt` | the table above |
| IMP-R2-26 | the S-5 E2E case and the byte-identical case (AC-R2-3b) on the earlier K5's build | `de4503a0af` build + the new tests | env -i | the repair on an Org agent unit | CR-003, AC-R2-3b | Fail (expected red) | `IMP-R2-26-sr007-red.txt`, `IMP-R2-26/` | director-o rewritten to `/rest/runs/…`; the fresh install "migrated 1" |
| IMP-R2-27 | the server's prebuild and build | `368b78561f` | macOS | — | — | Pass | `IMP-R2-27-server-build.log` | `exit 0` |
| IMP-R2-28 | the whole gated E2E file (10 cases; S-5 and AC-R2-3b included) | `368b78561f` | env -i | the whole start-up and HTTP serving | AC-R2-1…3b, K4, K5 (SR-007) | Pass | `IMP-R2-28-gated-file.txt`, `IMP-R2-28/` | `Tests  10 passed (10)` |
| IMP-R2-29 | the spec set (as IMP-R2-25, with SR-007's K5 test) | `368b78561f` | macOS | runner, repair, registry, sealed area | R2-a…c, K4, K5, CR-001 | Pass | `IMP-R2-29-specs.txt` | `151 passed (151)`; leftover audit roots 0 |

- Superseded, kept for history: IMP-R2-02…05, 07, 08, 10 and 11 ran on earlier trees of this round. IMP-R2-13 and IMP-R2-14/15 rerun them on `04a9ab356e`.
- Base merged this round: `Yes`, `76954a6776` at `5e3c05c0a9`. The base changed only 708's own Round 1 test files (identical to the branch's) and ticket documents, so no check reran for the merge.
- Not run, and why: the server's whole `pnpm typecheck` (the round's files are typechecked narrowly). The server's whole unit suite ran after CR-001 (IMP-R2-16); API/E2E owns the whole server E2E.
- SR-007 (`368b78561f`) changed the source again: the server was rebuilt (IMP-R2-27), and the whole gated E2E file (IMP-R2-28), the spec set (IMP-R2-29) and the narrow `tsc` reran at it. They supersede IMP-R2-13…15 and 23…25. IMP-R2-21 (cost) and IMP-R2-22 (bisect) ran on the `de4503a0af` build. SR-007 only narrows K5, adding one metadata read when a run of its own holds an Org-route link, so the cost figures stand. CR-002's custom-provider file (IMP-R2-17) does not reach the repair's conversion, so it stands.
- **Load rule:** one heavy run at a time on one worker, with no wait loop. The 1-minute load was 8–60 from other work. The E2E file ran in two parts; IMP-R2-15 ran at a load of 46–51 after the other work was done, and its start and end loads are in its file.

## Frontend Rendered-Result Check (When Applicable)

`Not Applicable`: server migrations and tests only.

## Downstream Coverage Hints / Suggested Scenarios

- The gated E2E file with `RUN_CONTEXT_FILE_PROCESS_E2E=1` after the server build: all nine pass at `04a9ab356e` (IMP-R2-14, IMP-R2-15).
- The audit file is autobyteus-713's evidence: a fix for DI-R2-1 turns the four "lost" pairs to "fine" or "repaired".

## API / E2E / Executable Coverage Investigation And Execution Still Required

- Code review, then API/E2E's own validation on the final commit.
