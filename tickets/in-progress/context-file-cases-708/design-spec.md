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

### Round 2 revision after ARCH-REV-001 (SR-004): this section replaces R2-a, R2-b and R2-c above where they differ

**MP-001, decided: one live server process per data root is the supported model.**
- The desktop never starts a second server on the same data (`electronApplication.ts:463–464`, autobyteus-284).
- A Docker node is one container per data volume.
- The standalone application host runs on its own `appDataDir` (`start-standalone-application-host.ts:165`).
- Studio's `runPending` (`server-runtime.ts:174`) runs at start-up, before the server serves.
- Two servers started by hand on one data root are not supported; they already share the database and every run folder. The guideline's module doc says so in one sentence.

**R2-a (revised): resume an interrupted migration at start-up, first.**
- In the start-up pass (`runPending`), a `RUNNING` record that this process is not running (`inFlight` has no entry for it) was left by a process that is gone, because of MP-001. `runPending` therefore **runs it again at once, in its registered order**, with no new field and no change to the record schema. `classifyRecoveryAction` already names `RUNNING` as `RESTART_TO_RETRY`.
- Later migrations run only after it has finished. If it ends `FAILED`, they run as today: FAILED holds back only itself.
- The 15-minute stale window stays only where two calls can meet within one live process: `runMigration` (Settings → Migrations) against a start-up pass. There, `inFlight` decides, as today.
- **Reporting:** nothing is held across a start any more. A resumed migration reports its normal result, and the migration log names it "resumed after an interrupted start".
- The founder's text says: "on restart, an interrupted conversion is finished first, before any later one".

**R2-b (revised): the repair migration is frozen (guideline §4; `app-data-migration-boundaries.test.ts`).**
- It carries frozen copies of what it reads and writes:
  - the record sources and the locator transform (the frozen `context-files/services/context-file-record-locators.js` that `20260926` uses);
  - a Team-tree member reader (`members[].address`, `agentRunId`);
  - the folder-owner rule and the two target forms of `20261119` (`attachment-link-conversion.ts:5–15`);
  - a stored-filename validator.
- It imports no current code. **Serving over HTTP is the E2E proof only.**

**AR-003, the owner proof per kind.** The old locator in every case is `/rest/team-runs/<X>/members/<selector>/context-files/<file>`. `<X>` is not used as authority, because it can be the pre-29 Org run or a pre-461 host. The folder holding the trace, and the file, prove the owner, as `20261119` does.

| Kind | Folder of the trace | Proof | Target |
| --- | --- | --- | --- |
| K1, a Team member in its Team tree | `memory/agent_teams/<team>/<run>/` | `<selector>` maps, in `<team>`'s tree, to exactly one member `<m>` (address forms as `20260926`: `/a`, `a`, the last segment), and `memory/agent_teams/<team>/<m>/context_files/<file>` exists with a valid stored name | `/rest/team-runs/<team>/agent-runs/<m>/context-files/<file>` |
| K2, a 461 own run | `memory/agents/<run>/` | `memory/agents/<run>/context_files/<file>` exists with a valid stored name (no tree: the folder's own run) | `/rest/runs/<run>/context-files/<file>` |
| K3, a Team under a 29 Org unit | `memory/agent_teams/<unitTeam>/<run>/` (the unit's own Team run in an Org container) | As K1, in the unit Team's tree | `/rest/team-runs/<unitTeam>/agent-runs/<m>/context-files/<file>` |

- **Cross-member references:** allowed in K1 and K3, through the Team tree and the file's presence in that member's folder. In K2, where there is no tree, a reference whose file is not in the run's own folder is **unprovable**: it is left and listed.
- Two members matching one selector is unprovable too.

**AR-004, the audit's selection rule, applied.**
- **The rule.** For each released migration **S** that reshapes run data (a tree's shape, a run's folder, or a locator form), every released **P** registered before S whose **frozen scan, validator or matcher requires a shape S changes** is a pair. A pair is fine when:
  - P is a prerequisite of S, so it can never run after S; or
  - P, run late on S's output, still does all its work.

  Otherwise it needs repair. The reshaping S in the released list: `20261015`, `20261017`, `20261019`, `20261111` (and its `20261114` follow-ups), `20261119` and `20261122` (and its follow-ups).
- **The candidate P**, those whose frozen code reads pre-461 shapes (`frozen/released-run-package-shapes/*-before-task-agent-own-run*`, `frozen/server/run-history/store/run-execution-tree-*`):
  - `20260905` (Org first-message summary);
  - `20260926`;
  - `20261015`;
  - `20261017`;
  - `20261019`;
  - and the tree-shape migrations before them: `20260814`/`20260824` tree v1/v2, `20260823` team layout and `20260901` Org flat families.
- **Applying it:** implementation builds the full pair table from these sets (each P × each later S whose output it would read), removes the pairs where P is a prerequisite of S (`prerequisiteMigrationIds`), and runs each remaining pair as a synthetic late run. The table records each pair as fine or repaired, and where it is repaired: in this repair migration or a second, named.
- **Known:** `20260926 × 20261111` loses work and is repaired here (K1–K3).

**AR-005, the status.** The record uses the runner's existing summary:
- `scannedCount` = trace files scanned;
- `migratedCount` = files rewritten;
- each unprovable reference is a `SKIPPED` detail with its reason;
- the record is `SUCCEEDED_WITH_WARNINGS` when any reference is unprovable, otherwise `SUCCEEDED`.

**AR-006, the byte-identical scope.** Hashed: the whole data root's user files (`memory/**`, the `.env`, `mcps.json`, `remote-collaboration/**`, `agents/**` definition folders). Excluded: the database (its new migration record row) and the migration log files the runner writes (`runner.ts:199–214`, `255–280`).

### Round 2 revision after ARCH-REV-002 (SR-005): one owner of "is it running"

**AR-007 is accepted.** Under MP-001, `inFlight` is the one owner of whether a migration is running. The time-based window decides no supported case:
- `runMigration` is GraphQL-only (`api/graphql/types/app-data-migrations.ts:111–115`);
- Studio serves only after `runPending` (`server-runtime.ts:172–180`);
- the standalone host has its own data root;
- within one process, `runDefinition`'s `inFlight` check (`runner.ts:121–123`) refuses a duplicate before the window is read.

**R2-a (final):**
- `runDefinitionWithRecordLock` runs a `RUNNING` record **again** when this process has no `inFlight` entry for it (an interrupted run of a gone process), in `runPending`'s registered order and through `runMigration` alike.
- `classifyRecoveryAction`:
  - `RUNNING` **with** an `inFlight` entry → `NONE`;
  - `RUNNING` **without** one → as an interrupted run: `ANYTIME` → `MANUAL_RETRY`; `STARTUP_ONLY` with `requiredOnStartup` → `RESTART_TO_RETRY`.

  This is today's answer for `FAILED` and `NOT_RUN`.
- **Removed:** `DEFAULT_STALE_RUNNING_MS`, the `staleRunningMs` option and `isCurrentlyRunning`'s time check.
- **Tests:** the runner tests that set the option (`app-data-migration-runner.test.ts:161, 275, 368`) are rewritten to the new rule, or deleted where they only pinned the window (DESIGN.md rule 11). New specs cover:
  - a `RUNNING` record without `inFlight` resumes at once, in order, before later migrations;
  - a concurrent `runMigration` for an id in `inFlight` is refused;
  - each recovery action.
- **Docs:** the module doc of the Data Migration Guideline states MP-001 and the resume rule in one sentence each.

### Round 2 decisions on implementation's IR-002 (SR-006)

- **DI-R2-1** (20260823, 20260824, 20260901, 20260905 lost when one of them is FAILED at a start and `20261111` runs):
  - **Out of this ticket: an urgent follow-up Task.** A fix is either a reconstruction of four distinct conversions' output from trees `20261111` already rewrote, or a hold of the sealed `20261111` behind FAILED tree-shape migrations, against the guideline's lock-out rule. Both need their own design and the founder's word. Since R2-a only a real failure (not an interruption) makes P late, so it is rarer than case 2.
  - The audit keeps those four pairs asserting **today's** outcome ("lost"), as documentation; a later fix flips them in `OUTCOMES`.
- **The unchecked item, ordinary upgrades** (`20260926` leaves a task run's link in the Team-route form; `20261017` then moves the task to its own run): **this round settles it.**
  - Check on a built server, synthetic data, whether the stored `/rest/team-runs/<team>/agent-runs/<taskRun>/context-files/<file>` link of a task run now in `memory/agents/<taskRun>/` is served (Round 1 saw that route answer 404 for a Task-less task).
  - **If it is not served:** add **K4** to the repair. A trace in `memory/agents/<run>/` holding `/rest/team-runs/<X>/agent-runs/<run>/context-files/<file>`, where `<run>` is the folder's own run and the file is in its `context_files/`, is rewritten to `/rest/runs/<run>/context-files/<file>`. This is the same folder-plus-file proof as K2, `<X>` is not authority, and it gets the same backup rule and status.
  - Add an audit pair and an E2E proof for it.
  - **If it is served:** record the evidence, and K4 is not needed.
- **AC-R2-3's hashed scope excludes `memory/episodic/`.** Accepted: it is a derived catalog written asynchronously (autobyteus-493) that differs between starts by itself. The exclusion narrows AR-006 by that folder only.
- **Not covered by the repair:** old links in Team task records and message logs (it scans traces, per AR-003). They go into the DI-R2-1 follow-up, so its design checks whether any such stored links exist and are read.

### Round 2 revision after CRR-007 (SR-007): K5, an Org member's delegated run only

**The basis** (IMP-R2-18): after an ordinary upgrade, an Org member's **delegated run**, a run of its own in `memory/agents/<run>/`, holds `/rest/agent-org-runs/<org>/agent-runs/<run>/context-files/<file>` links that today's server answers with **404** (`c5-analyst`, `c6-helper`). An Org **agent unit's** link in the same form is **served** (`director-o`, 200). Today's app still **writes** that form for Org units (`autobyteus-web/stores/agentOrgContextsStore.ts:338` `buildOrgMemberFinalContextFileOwner`; `context-file-owner-types.ts:162`).

**K5, the owner rule** (frozen in the repair):
- **When it applies:** a trace in `memory/agents/<run>/` whose own `run_metadata.json` has **`delegatedFrom`** and **no `containedIn`**, which marks a delegated run (`agent-run-metadata-store.ts:39–47`: a contained Org unit never has `delegatedFrom`).
- **What it does:** a link `/rest/agent-org-runs/<org>/agent-runs/<run>/context-files/<file>`, where `<run>` is the folder's own run and the file is in its `context_files/`, becomes `/rest/runs/<run>/context-files/<file>` (K2's proof; `<org>` is not authority). Same backup rule and status.
- **What it never touches:** a run with `containedIn` (an Org agent unit), or a run whose metadata is missing or unreadable. Those links stay, unchanged, byte for byte. An unreadable metadata file is a `SKIPPED` detail.
- The repair carries a frozen reader of those two `run_metadata.json` fields (guideline §4).

**Example S-5:** an Org member `/analyst` delegates a task. After an ordinary upgrade:
- the task's run `memory/agents/<t>/` has `delegatedFrom` set, and its trace holds `/rest/agent-org-runs/<org>/agent-runs/<t>/context-files/a.png`, which answers 404;
- the repair rewrites it to `/rest/runs/<t>/context-files/a.png`, which answers 200;
- `/analyst`'s own unit run `memory/agents/<u>/` has `containedIn`, and its served Org-route links stay unchanged.

**AC-R2-3 (extended):** the untouched-install fixtures (fresh and fully migrated) each include an **Org agent unit holding a current Org-route link**, and both still end byte-identical.

**Wording:** the migration's `description` names its cases correctly. It covers old member links (K1–K3), a moved task run's Team-route link (K4) and **an Org member's delegated run's** Org-route link (K5).
