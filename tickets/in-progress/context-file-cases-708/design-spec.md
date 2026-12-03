# Design Spec

## Task Size And Architectural Risk

- `task_size`: **Small–Medium**. Two gated cases, one setup line, and possibly a small migration-side fix.
- `architectural_risk`: **Low**, unless (A) holds.
- **(A) touches a released, sealed migration.** A released migration stays as released (the Data Migration Guideline). A fix for runs it no longer converts would be a **new** registered migration, or a reader that tolerates the old shape. That is a **Design Impact: stop and report it to me before building**.
- Route: **direct to implementation**.

## Design

1. **Case 2 first.**
   - Run it with the gate (`RUN_CONTEXT_FILE_PROCESS_E2E=1`, `env -i`), with the server log kept.
   - Find out whether migration `20260926_team_context_file_execution_locators_v1` runs on this trace at all: its record, its log, and the trace's `media.images` after a normal start.
   - Then tell (A) from (B):
     - **(A)** the migration does not convert the old locator in a Team member's trace on the current model (since which commit?). That is a product matter: report it at once to me, as urgent, with evidence. Do not build a fix; I design it (see the risk note).
     - **(B)** the migration converts it, but through code the wrapper does not patch (another path or module instance of the frozen writer). Make the wrapper patch the writer the migration really uses, so the crash is injected. Then the resume half runs and must pass.
   - Bisect between the suite's last green (`5b943f62ed`, 2026-11-01, or its creating ticket) and the base.
2. **Case 1.** Bring the setup to the current model: a retained task is a run of its own; no `taskExecutions`. Keep every assertion about conversion and serving files. Name the commit (autobyteus-461's merge `d5d4fc7c81` is the suspect).
3. **FU-707-03.** Remove the two lines; use `serverDatabasePath` if a path is needed.

## Change Scope

- **Changed:** `tests/e2e/runtime/context-file-storage-runtime.e2e.test.ts`, `tests/e2e/helpers/context-file-process-fixture.ts`, `tests/e2e/token-usage/token-usage-ledger-provider-semantics.e2e.test.ts`.
- **Not changed:** a released migration; project rule files.

## Round 2: the runner and the repair migration (SR-003)

### Task Size And Architectural Risk

- `task_size`: **Large**. A runner change, a new registered migration, synthetic multi-migration fixtures, and the audit of five predecessors.
- `architectural_risk`: **High**. It changes stored user data and the start-up migration order.
- Route: **architecture review** (`/architecture_reviewer`), then implementation on this branch. **The founder decides at merge time.**

### Data contract (rule 13: what is read and written)

- **Read:** run traces (`raw_traces_active.jsonl`, `raw_traces_*.jsonl`) and context records in **current-shape** run folders (`memory/agent_teams/<team>/<run>/`, own-run folders `memory/agents/<run>/`, Org units), and the current Team trees (`members[].address`, `members[].agentRunId`), read with the **current** readers, not the frozen pre-461 validator that skipped them.
- **Written:** only the locator strings that match the old member form, replaced in place by the current locator. Every other byte is identical. The backup, verify and remove sequence is per file. The migration record's statusSummary carries `scanned`, `converted`, `unprovable` counts and the unprovable list.
- **The current locator:** built with the **current** server's locator builder for the file's owner (a Team member's final locator; a delegated run's own-run form per autobyteus-500; an Org unit's per autobyteus-29), then validated by being **served**. A locator is replaced only when its target is proven, as `20260926` proves it (one owner by address, the file present).

### Design

**R2-a. Runner** (`app-data-migrations/app-data-migration-runner.ts` `runPending`). When a definition is skipped because of an active lease (`isCurrentlyRunning`, today `AppDataMigrationDuplicateRunError`, caught), stop the pass for every **later** definition in that start, and report them as waiting on it. `FAILED` keeps today's behavior.
- **The review decides** how a lease left by a crashed process is recognized at start-up: for example, an owner process id that is not alive. A restart soon after a crash must not wait the full 15 minutes, and two live servers on one data root must stay safe.

**R2-b. Repair migration** (new, dated after `20261201_peers_to_node_keys`, appended last; current code, not frozen).
- Scan as in the data contract.
- Map `members/<selector>` to the member run exactly as `team-context-file-locator-transition.ts:46–74` does (address forms, the file's existence, the trace's own folder as provenance).
- Build and validate the current locator.
- Rewrite with the 677 backup, verify and remove rule.
- Idempotent: a converted locator no longer matches.
- Unprovable references stay, and are named.

**R2-c. Audit.** For `20260905`, `20261015`, `20261017` and `20261019` (and 29's follow-ups), a synthetic "late predecessor" fixture: the predecessor `FAILED` or interrupted, `20261111` (and `20261122` for Org data) done, then the predecessor retried. Record whether its work is lost, and add a repair step for each that loses work, in R2-b or a second migration, named.

**R2-d. Proofs:** AC-R2-1…5, all on synthetic data under `env -i`. Never the founder's data root.

### Change Scope

- **Changed:**
  - `app-data-migration-runner.ts`;
  - a new migration folder and its registry entry;
  - `released-migration-order.json` (written only by the release script, not by hand: the order test covers registration);
  - the gated E2E (case 2 unchanged as a proof) and new specs;
  - docs: the Data Migration Guideline's module doc, if the runner rule needs a sentence.
- **Not changed:** released migrations (sealed); project rule files.
