# Data Migration Guideline

The single canonical policy for production app-data migrations. Read it before
designing a migration and answer the checklist in section 2 in the task's design
spec.

This guideline holds policy only. Implementation technique is learned from the
existing migrations listed in section 10. Task-specific schemas, algorithms,
measurements and delivery status belong in their owning code and tickets. The
guidance is normative; it does not claim that every released migration already
complies.

## 1. Critical Rule: Historical Data Must Not Lock Users Out

**Reject any design that makes application startup or new work depend on
successfully loading or migrating all historical data.**

An unreadable old run is a data-availability problem, not proof that the
application cannot operate. Preserve and exclude unusable history. Open the
application and allow new work even when **no** historical run is usable. For
example, a missing Team execution tree prevents loading that Team; it does not
prevent creating an unrelated conversation.

Lockout is severe because it removes every workflow at once, including the
in-app update path users need to install a corrected release. "We can ship
another version" does not justify a startup-blocking migration.

- **Preserve.** Never delete incomplete history, guess its ownership, expose it
  as valid, or reset the database to get an empty working application.
- **Gate narrowly.** Gate only the run or capability whose current prerequisites
  cannot validate.
- **Keep status and admission separate.** A `FAILED` attempt does not mean
  startup failure. A success label proves neither that every directory is current
  nor that every reference is usable.
- **Prove platform prerequisites.** An application-wide prerequisite is only
  valid when its owner names the concrete dependency and shows that a narrower
  gate cannot work. A missing old tree or an empty history list is never such a
  prerequisite. Never bypass current schema or security invariants, and never
  add legacy runtime readers to make the platform look ready.

## 2. Mandatory Design and Review Checklist

Record concise answers in the task design. Do not build a new framework to
answer them.

1. **Need:** is a migration needed at all? Can a tolerant reader absorb the
   change (section 3)? Migrate only for a change of meaning, a stored name that carries a wrong or
   second meaning (section 3, "Stored names follow the code"), or a new required
   fact that only old data can supply.
2. **Availability:** can users open the application, create new work and reach
   recovery when all history is unavailable? Identify any real platform
   dependency separately.
3. **Source and target:** which released source shapes did you actually
   inspect? Include predecessor migrations' skipped, warning and preserved items,
   and representative released data. Which owner admits the fixed target?
   Record the result as a **shape inventory** in the ticket: every source shape
   found (by reading real user data read-only and the released code), with how
   many exist, rare and old shapes included. Map every shape in the inventory to
   the test fixture that covers it (section 9). A shape without a fixture is an
   untested shape: the migration would run on it for the first time on a user's
   machine. Fixtures may be much smaller than real data, but never simpler in
   structure.
4. **Disposition:** what happens to each converted, already-current, excluded,
   dependent and failed item? Why does the aggregate status stay separate from
   current admission?
5. **Commit and retry:** which existing transaction, atomic writer or marker is
   sufficient? Justify every backup, hash and journal. Preserve released
   originals and supported partial states.
6. **Current-only boundary:** where does legacy interpretation end? Confirm that
   the migration uses frozen copies of its source shapes (section 4). Verify
   schema ordering, source retirement and same-ID versus new-migration
   applicability. Place the migration at the end of the registry, and classify
   every earlier migration that can run after it (section 4, "Registry order
   and late predecessors").
7. **Cost:** which files, bytes, passes and syncs are required? Does another
   consumer repeat a proof that is already established? Confirm that startup and
   new work do not audit every historical trace.
8. **References:** which typed references cross package or feature boundaries
   into or out of the changed data, and where is each validated?
9. **Evidence:** which tests (section 9) prove the intended behavior? What
   remains unverified?
10. **Lessons and review:** which existing migrations and lessons (section 10) did
   you consult, which rejected mechanisms did you avoid, and who independently
   reviews the risk?

Stop and revise if an answer requires guessing identity, deleting retained data,
fabricating success, adding old-runtime fallbacks or causing unnecessary
whole-application lockout.

## 3. Persisted Formats: Avoid Migrations by Design

Most format changes should not need a migration. Design persisted formats so
that ordinary evolution is absorbed by the reader.

- **Read tolerantly.** A reader requires the fields it actually uses, validates
  their types and invariants, and ignores unknown or obsolete fields. Parse into a
  projection of known fields, so unknown fields never reach memory or later
  writes.
- **Write exactly.** A writer emits the exact current shape. Tests assert the
  written key set.
- **No schema version fields** in new or changed formats. Recognize a shape by
  its structure (required fields, enum values, identity invariants), not by a
  number. Old files may still contain a version field; readers ignore it.
- **Compatible changes need no migration:**
  - adding an optional field, provided its absence has a truthful meaning;
  - removing an obsolete field, which is ignored on read and dropped on the next
    ordinary save.
- **Stored names follow the code** (`DESIGN.md` rule 10). When a rename
  removes a wrong or second meaning, the stored field, file or key name is
  renamed by a registered migration in the same change. Current code then reads
  and writes only the new name; it never maps an old stored name to a new code
  name. Stored values (IDs, folders named after an ID) keep their values. A
  rename that changes no meaning is not applied to stored data. Client-side
  stores (the desktop shell's files, the window's browser storage, the phone
  apps) follow the same rule with their own sealed migration step, kept apart
  from current code in the same way as `src/app-data-migrations/`.
- **Never reuse a field name with a different meaning.** Add a new field instead.
  Two cases do justify a migration:
  - a change of meaning;
  - a new required fact that only old data can supply.
- **Tolerant reading is not a compatibility branch.** Current code must not
  contain old-shape decoders, version switches or fallback reads of other files.
- **Released migrations keep strict classifiers.** A released migration that uses
  a validator to tell shapes apart ("is this already current?") must use a frozen
  strict copy of the validator it was released with, never the current tolerant
  reader.
- **Convert strict readers when you touch them.** Some existing readers still
  require exact keys and versions. When a change touches one of those formats,
  convert its reader in the same change rather than adding a migration.

## 4. Deterministic Scope and Current-Only Runtime

### Known source to one fixed target

- Map investigated, supported released source shapes to one fixed current
  target. The same validated input must always produce the same target, or the
  same explicit unsupported outcome.
- Inspect predecessor skips, warnings and retained data, not just the happy-path
  schema.
- Leave unsupported source data intact and give it a truthful disposition.
- **Moving stored folders:** files often store absolute paths into the folders
  they lie in. A migration that moves them lists every such field with its
  writer and reader, and corrects each one or says why it is kept. What was said
  is not rewritten. Test that no unlisted value still names an old folder, over
  files the real writers wrote
  ([paths a run stores about itself](../modules/agent_memory.md#paths-a-run-stores-about-itself)).
- **Supported upgrade range:** every released source shape from the minimum
  upgrade-from version on stays supported. `RELEASE.md`, "Oldest Version That
  Updates Directly", declares that version. Only raising it allows migrations
  for older shapes to be retired.

### Current-only runtime

- Old schemas, selectors, file decoders, classification and transformation live
  only inside registered migrations. Current services, repositories and readers
  use only current contracts. That rules out:
  - reading the old shape when the new one is missing;
  - dual readers or writers;
  - legacy SQL adapters or optional old columns;
  - runtime reconciliation against historical storage.
- **Freeze source shapes inside the migration area.** A migration's source
  types, validators and helpers are frozen, migration-owned copies (see
  "Sealed migration area" below). A migration never imports current code, not
  even to validate its output: validation uses frozen validators.
- The boundary is:

  `current schema expansion → migration-owned conversion and validation → current runtime`

- **Deployment order:** in this repository the Prisma schema is deployed before
  app-data migrations run. Dropping migration inputs first can make conversion
  impossible, so verify the order before retiring source fields.
- Availability comes from scoped admission, never from restoring an old-runtime
  compatibility path.

### Sealed migration area

Migration code and application code never share code. This is how mature
frameworks keep old migrations safe: Django gives each migration frozen
"historical models" rebuilt from the migration history, never the application's
current models; Rails guides tell a migration not to use the application's
current model classes and to define what it needs inside the migration. When a
migration uses current code, every later change to that code can break it, and
retiring it means untangling it first.

- **Layout.** All migration code lives in `src/app-data-migrations/`:
  - the **runner contract**: `app-data-migration-runner.ts`,
    `app-data-migration-registry.ts`, `domain/` and `repositories/`;
  - one folder per migration under `migrations/<name>/`, holding the code only
    that migration uses;
  - one shared **frozen layer**, `frozen/`, holding what several migrations use:
    frozen copies of application, `autobyteus-ts` or other workspace-package
    code, limited to the members the migrations use
    (`frozen/<package>/<original path>`: `frozen/server/`,
    `frozen/autobyteus-ts/`, `frozen/application-sdk-contracts/`), and the
    released data shapes (`frozen/released-*`). Only migrations import it.

  Each migration's tests live in one folder named after it.
- **Imports, in both directions.**
  - Migration folders and `frozen/` import only `domain/` (contract types and
    ports), `config/prisma-client-factory.ts` (the database client: the Prisma
    schema is deployed before app-data migrations, so the current schema is the
    contract), node APIs and third-party libraries. Never application code,
    never `autobyteus-ts`, never another workspace package (`autobyteus-*`,
    `@autobyteus/*`).
  - Application code imports only the runner contract, never a migration
    folder or `frozen/`.
  - The registry is the one wiring point: it reads configuration and passes
    paths, ports and live inputs into each migration's constructor. A port is
    an interface in `domain/` that carries data or an action, never a current
    class. Ports are the only way a migration reaches live process state or
    current data that only production can answer: the secret store's removal
    port, definition names, run-history cache invalidation.
  - A migration folder imports no other migration folder. A prerequisite is
    named by its id as a string literal; code several migrations share goes to
    `frozen/`. Deleting one migration's folder must not break another.
  - `tests/architecture/others/app-data-migration-boundaries.test.ts` fails on any
    import that breaks these rules.
- **Copy what you use, not whole services.** Copying a current service drags
  in most of the application. Freeze the members a migration uses. Where it used
  a deep service, write a small frozen reader or writer for exactly the files or
  rows it touches. The migration's tests, with unchanged assertions, prove the
  result is the same. Copy the source files whole into
  `frozen/<package>/<original path>`, then prune them with
  `node scripts/prune-frozen-layer.mjs` (in `autobyteus-server-ts/`): it keeps
  exactly the members migrations and their tests use, leaves already-pruned
  files unchanged, and drops copies no migration reaches.
- **Application code never asks about a migration.** It never checks whether
  migration X succeeded. A migration that must hold back a feature until it has
  succeeded declares a **capability** (`holdsBackCapabilities`, for example
  `token_usage_history`). The runner answers which capabilities are ready, and
  one startup owner applies the answer. Application code names the capability.
  It never names the migration, and it gates only that feature, never the
  whole startup (section 1).
- **Retiring migrations** (only below the minimum upgrade-from version, see
  "Supported upgrade range"):
  1. Retire exactly the IDs that the new minimum's tag records in
     `released-migration-order.json`
     (`git show vX.Y.Z:autobyteus-server-ts/src/app-data-migrations/released-migration-order.json`).
     Never derive the list from the dates in the IDs: each migration expects its
     predecessors' output, and the registry order is dependency order.
  2. Delete each one's folder, test folder and registry line, and remove its ID
     from `released-migration-order.json` and from the remaining migrations'
     `prerequisiteMigrationIds` and predecessor files. The remaining IDs keep
     their order.
  3. Delete the tests, fixtures and `domain/` ports only they used, then the
     `frozen/` files the boundary test reports as used by no remaining
     migration, and run `node scripts/prune-frozen-layer.mjs`.
  4. Remove each capability that no remaining migration declares, with its gate
     and its refusal code and text. A new migration that holds a feature back
     adds its own value and gate.
  5. Data older than the minimum is not converted: no start-fresh path, no
     detection and no reader for it. It is opened once with a release that
     still has the migrations, and `RELEASE.md` names that release.

  Application code changes only where a removed capability had a gate.
- **New migrations follow the same rules from the start.** A design or review
  that adds an import across the boundary, or a check of a migration's status
  in application code, fails.

### Rolling back after a migration

A rollback means reverting the merge and releasing the older code again (see
`RELEASE.md`, "Rollback"). Users keep their data as the newer build left it.

- **A release with a migration normally cannot be rolled back.** The migration
  converts every user's existing data in place, and the code moves forward with
  it, so an older build usually meets data it was never written for. Do not
  engineer rollback support: making older builds read converted data would need
  old code that predicts future formats, or kept copies of the original data.
  Instead:
  - the design checks whether the older build happens to work with the
    converted data unchanged, for example when the migration only added data the
    older build ignores;
  - the release notes say whether rolling back is possible. When it is not,
    they tell users who need to go back to contact support instead of
    installing an older version;
  - when it is not, a problem in the release is fixed forward, with a newer
    release, not by reverting it.
- **Ordinary writer changes need nothing for rollback.** Changing what new code
  writes touches only data saved after the upgrade. Do not keep fields, dual
  writes or old-format writers for older builds. After a rollback, the older
  build may ignore files written in the newer shape.

### Registry order and late predecessors

These rules are hard rules. A design or review that breaks one fails.

- **The registry is append-only.**
  - Released entries never move. Their order is dependency order, not date
    order, and an installation upgrading from an old release runs them in that
    order.
  - A new migration goes at the end of the registry, and its ID's date is later
    than the last released entry's.
  - A new migration never runs ahead of a released one. Data that has not yet
    run the released migration would otherwise meet the new one in a shape no
    released build left it in.
  - `tests/unit/app-data-migrations/app-data-migration-registry-order.test.ts`
    checks the released prefix and that new entries are appended. The released
    order is `src/app-data-migrations/released-migration-order.json`, which
    `scripts/desktop-release.sh` records (`migrations:record-released`) and
    commits in each release commit (autobyteus-500 G-1).
- **An earlier migration can run after yours.**
  - The runner continues past a failure. A migration that is `FAILED` and
    retried, or `NOT_RUN` while it waits behind a failed prerequisite, runs on
    a later start, after newer migrations have finished for good.
  - A new migration that converts shapes earlier migrations write or read
    therefore classifies **every** earlier migration as one of:
    - a **writer**: it writes a shape yours converts, including address and
      path shapes;
    - a **reader**: it selects items by a shape yours changes;
    - a **rebuilder**: it rebuilds from the current files;
    - **none**.
  - Each writer and each reader gets a **follow-up migration**. The follow-up:
    - has that predecessor and yours as its prerequisites;
    - is `requiredOnStartup`, with no `holdsBackCapabilities`;
    - is idempotent by structure;
    - converts what the predecessor produces when it finishes late.

    For a reader, your migration also leaves the items the reader may still
    select untouched while the reader is not terminal. The follow-up converts
    them afterwards.
  - Check each classification against the code, not against names: a migration
    that looks like a rebuilder may drop rows it does not recognize.
  - The new migration's test fails on an unclassified earlier migration
    (`application-short-folders` shows the shape). One parameterized definition
    serves every follow-up. Reference implementation: autobyteus-461
    (`delegated-runs-own-runs-v1`, SR-078 and SR-079), at the v1.5.21 tag.
  - Until the runner orders and re-runs migrations by itself, this is each new
    migration's job.
- **A migration of run folders covers every memory home** (autobyteus-978): the
  node's `memory/` and every `applications/<folder>/memory/`. A run in an
  application's home is not a deleted run: a migration that rebuilds a run
  history index keeps its row.

## 5. Operating Assumptions and Reachability

A normal attempt may assume:

- one migration writer;
- a stable process and device;
- sufficient permissions and storage;
- normal SQLite and filesystem behavior.

User Quit, process kill, OS shutdown and power loss are one category: an
unfinished attempt. Handle it with the established commit boundary and ordinary
restart and idempotence (section 7), not a separate state machine per label. This
is not a promise to repair arbitrary physical corruption or violations of storage
guarantees.

Any extra backup, fallback, repair or recovery branch needs an independent basis:
a supported user or system action, or an approved operational or security
contract. Trace the path from that trigger to the persisted state and its
consequence:

| Reachability | Required response |
| --- | --- |
| Reachable | Add only the smallest necessary mechanism. |
| Not reachable | Add no machinery and no dedicated failure matrix. |
| Unclear | Investigate or get a scope decision. Do not invent a fallback. |

Hypothetical hostile tampering, compromised processes, adversarial writers,
arbitrary corruption and kernel or device failures do not by themselves justify
new migration infrastructure. A proposed recovery mechanism cannot justify
itself.

## 6. Dispositions, Admission and Residue

Determine **two outcomes separately**:

1. whether the migration completed its defined work; and
2. which current operations have independently valid prerequisites.

| Migration result | Meaning | Runtime consequence |
| --- | --- | --- |
| `SUCCEEDED` | The required target and validation completed with no warnings. | Conversion is complete; don't re-audit it at startup. Normal operation-specific checks still apply. |
| `SUCCEEDED_WITH_WARNINGS` | The work completed with explicit, bounded, nonfatal dispositions, and every admitted target validates. | Preserve and exclude incomplete history. Allow independent work, even when all old runs are excluded. |
| `FAILED` | A required transformation or commit did not establish its target. | Record actionable evidence and isolate the affected operations. Don't infer a global startup failure. |

Rules for choosing the status:

- A known missing historical tree is a preserved exclusion (a skip), not a failed
  transformation. An otherwise completed attempt with such exclusions is a warning
  success.
- Never decide the status by majority, and never require a minimum number of
  valid old runs.
- The migration's explicit aggregate policy decides the outcome, not a substring
  of an item diagnostic or a raw count.
- Never fabricate a successful ledger record, and never turn every exception
  into a warning.

### Run and reference admission

- **A discovered directory is only a candidate.** Reuse current structural
  validation. Exclude incomplete packages from usable lists **and** from direct
  load, restore and file paths.
- **Evaluate admission from current data**, not from old ledger or log results.
- **Don't validate history at startup.** Startup and unrelated new work must not
  wait for exhaustive validation of historical references. Validate a historical
  operation when it is actually requested.
- **Check both ends of a typed reference.** For a reference A → B, leaving out B
  doesn't prove A is usable. Validate the exact owner, execution scope and
  physical file; a matching filename or the referring author is not ownership.
  Isolate the dependent operation or package, but don't block an independent
  package C.
- Interpreting legacy selectors happens only inside the migration. Never accept a
  success label or stale, unvalidated cached evidence in place of current proof.

### Residue

Classify residue by the final state and its actual readers:

- **Inert residue:** a validated target plus inert, nonrequired old columns,
  files or attributes may succeed with warnings. Nullable data is acceptable only
  when the current contract explicitly allows it. Never fill gaps from an old
  runtime field.
- **Rolled-back cleanup:** if cleanup rolled back target creation, the target
  was not established.
- **Ambiguous residue:** if discovery can see both shapes, or could duplicate or
  ambiguously choose ownership, the residue isn't inert. Isolate the affected
  capability.
- **Removal obligations:** security, privacy, retention and storage-removal
  obligations still apply; a valid target does not waive them.
- **Approved exception:** observable residue is acceptable only when the product
  explicitly approves it. The current example is nested Team-memory repair under
  Memory Sync v1's replace-only mirroring: the canonical target validates and
  every semantic reader selects it. This does not authorize generic residue,
  legacy readers, tombstones, remote cleanup or migration-status sync gates.

## 7. Persistence and Proportionate Retry

Writing the target is not the same as creating a backup or a journal.

| Persistence | Purpose and boundary |
| --- | --- |
| Target | The existing SQLite transaction, atomic file writer or same-filesystem rename establishes current state. |
| Runner audit | The existing migration record and attempt log report the execution. They are not a second data store. |
| Original preservation | Only for a demonstrated transition or rollback contract, not "copy everything just in case". |
| Progress journal | Exceptional. Justify why source/target recognition plus ordinary retry cannot resolve the real multi-step state. Interruption alone is not a justification. |

- **Databases:** prefer transactional commit and rollback.
- **Files:** use atomic replacement per file. Keep sources unchanged until the
  target validates. On retry, recognize already-current files and re-derive
  targets from the remaining sources.
- **Multi-file packages:** an atomic rename does not make a coupled multi-file
  package transactional. Identify its real admission or marker boundary.
- **Validate before any destructive cleanup.** A temporary replacement file or
  domain manifest is not a backup journal.
- **Justify every backup, hash or progress record** by its reader, the supported
  retry state it serves, why existing primitives are insufficient, and its cost
  in bytes, passes and syncs. Repeated validation must prove a distinct required
  invariant.
- **No speculative machinery:** no bespoke restoration engines, parallel recovery
  formats, per-syscall matrices or infrastructure-failure simulation without an
  approved, reachable need.
- **Originals:** retain existing originals; never overwrite them with newer
  history or restore them over later writes.
- **Don't copy by default:** don't reuse a mechanism from an older migration just
  because it exists.

**Retry example:** file A was atomically converted before an interruption and
file B was not. The next eligible attempt leaves the current A unchanged and
converts B. There is no restore from a saved original and no journal. If the
runner already recorded terminal completion, neither file is reprocessed.

### Completed means completed

- Once a migration has completed its conversion and validation, ordinary startup
  skips that work. Do not rerun its proof under another name, such as
  "readiness", "integrity check" or "post-migration validation".
- A terminal warning success is also terminal. Preserved exclusions are not a
  reason to re-audit the whole corpus.
- Checks for a specific requested read, write or import are still separate:
  completion is not blanket authorization for any later access.

### Correcting a released migration

- A same-ID repair to an app-data definition fixes pending or failed
  installations. Terminal `SUCCEEDED` / `SUCCEEDED_WITH_WARNINGS` records stay
  skipped.
- Don't reset the ledger or force successful users to replay a conversion.
- If successful installations need another persisted transformation, decide that
  as a separate new migration.
- Repairing a skipped converter does not remove recurring runtime validation
  cost; fix that runtime path separately.
- None of this permits rewriting already-applied Prisma SQL history. Coordinated
  client/server and stopped-writer requirements belong in the task's rollout
  plan. Keeping a backup does not grant rollback authority.

## 8. Use the Runner's Contracts

The migration runner already owns:

- status, the summary sentence and attempt counts;
- the attempt log;
- execution policy and recovery actions: manual retry versus restart-to-retry.

A migration definition returns its aggregate counts and item details. It does not
format status text, add persisted count fields, or put item arrays, source rows
or exception dumps into database, API or UI status fields; full details belong in
the attempt log. Group warnings with counts and capped examples. Clients show
the recovery action the runner provides and must not infer it. For the exact
formats, read `src/app-data-migrations/app-data-migration-runner.ts` and
`src/app-data-migrations/domain/app-data-migration-types.ts`.

Database values must be validated through the real driver. A TypeScript type on a
raw query does not convert or validate the returned value. Section 10 lists the
example to learn from.

## 9. Performance and Acceptance Evidence

### Measure the real cost

- Record candidate and changed counts, bytes, largest file, and the full-file
  read, parse, transform, hash and write passes and sync operations. A tiny
  locator edit can still cost a whole-trace rewrite.
- Measure first conversion, failed-attempt retry and startup after a terminal
  migration separately. A skipped migration does not imply cheap readiness.
- Reuse established same-process validation while its authority is still valid.
- Before replacing redundant work with a persistent cache or index, show why a
  simpler bounded pass or the existing owner is not enough. Don't answer a
  removed scan with a background audit, new journal or longer startup timeout
  without a demonstrated, approved need.
- Changes to validation timing, admission or freshness need explicit behavior
  approval.
- Compare before and after on the same data. Don't invent a universal
  millisecond target.

### Acceptance for historical-run migration or startup work

1. **Released shapes:** known predecessor shapes and warnings; valid history
   alongside empty and nonempty missing-tree roots; and **all historical roots
   excluded, with new work still usable**.
2. **Identity and dependencies:** exact identity, unavailable cross-root
   dependencies next to independent runs, across listings, direct-ID load and
   restore, and applicable synchronous file reads.
3. **Retry:** ordinary retry and idempotence, supported partial commits, and
   already-terminal ledger cases. Originals are preserved and non-target content
   is unchanged.
4. **Startup:** the real startup entrypoints, and repeat startup. For a desktop
   startup issue, verify the desktop boundary, not just browser access to a warm
   server.
5. **Released data:** faithful released-data fixtures committed with the
   migration's tests, including predecessor residue: small hand-built records
   that mimic exactly what the released app wrote, covering every shape that
   exists, older ones included. Learn the shapes by reading real user data
   read-only, or what a released build wrote, and check that the fixtures have
   the same keys and shapes. Never copy real user data into a test, and never run
   a migration, startup or conversion on real user data or a copy of it
   ([TESTING.md](../../../TESTING.md), "Migrations and upgrades are tested on
   small synthesized data").
6. **Recovery and user verification:** actual recovery and update
   accessibility, and explicit user verification before any delivery recovery
   claim. Never bury an untested required boundary under test totals or
   confidence percentages.

These don't count as evidence:

- a current-generated fixture with old field values (not released-data
  fidelity);
- a copy with problem roots removed (that is diagnosis, not acceptance);
- migration-only success (that is not startup success).

Keep real current-platform controls so that "availability" cannot turn into
"ignore every failure".

## 10. Learn From Existing Migrations and Past Mistakes

Before designing, read the closest existing migration. The examples below are
lessons, not templates. Reuse only the mechanisms your actual data needs. Paths
are relative to `src/app-data-migrations/migrations/` unless prefixed `tickets/`.
The code in the first table has been retired: read it at the v1.5.21 tag
(`git show v1.5.21:autobyteus-server-ts/<path>`).
For those, read the final ticket decisions; rejected drafts are evidence of
mistakes, not approved designs.

### Existing migrations to learn from

| Source | Lesson |
| --- | --- |
| `team-run-execution-tree-v2-app-data-migration.ts` | Known old/current/missing classification, atomic replacement and a current reread. `SKIPPED_MISSING` doesn't promise the next migration a tree. |
| `agent-org-flat-team-families-v1/agent-org-history-candidate-plan.ts` and its migration entry | Explicit missing-tree warnings preserve sources. A prerequisite's warning success certifies its stated outcomes, not every directory. A frozen released schema lives in `released-team-run-v2-schema.ts`. |
| `src/app-data-migrations/frozen/` (formerly `legacy/`) | The shared frozen layer: strict copies of released shapes (Team tree v2, Org tree v1, task-records v1, Org state-package v1) and frozen copies of the application code migrations use. It lets released migrations keep their classifiers after current readers changed. Application code never imports it (see "Sealed migration area"). |
| `agent-org-flat-team-families-v1/agent-org-context-file-locator-transition.ts` | Cross-root references need exact ownership proof and physical file proof. |
| `token-usage-run-records-v1/token-usage-run-records-v1-app-data-migration.ts` | A bounded fold in one SQLite transaction, with coverage and totals validated before source deletion. An empty-source retry is a no-op. |
| `token-usage-run-records-v1/legacy-token-usage-row.ts` | Real-driver value handling: SQLite values arrived as decimal strings after leading `NULL` rows. Validate exactly, test through the production adapter, and never use permissive coercion. |
| `team-agent-memory-layout-app-data-migration.ts` | Rename the directory instead of copying and rehashing history. Explicit dispositions for preserved conflicts and residue. |
| `team-run-execution-tree-v1/team-run-v1-package-promoter.ts` | Coupled authority files use retained predecessor files plus a promotion marker, not a per-trace journal. |
| `raw-trace-rotation-layout-migration-run.ts` | Preserve pending segments, publish and validate the domain manifest, then clean up the old layout. |
| `remove-external-messaging-data-migration.ts` | Deletion without a backup followed an explicit feature-removal approval. It is not general permission to delete history. |
| `team-run-metadata-member-tree-migration.ts`, `remove-global-skill-discovery-mode-migration.ts`, `team-communication-projection-address-migration.ts` | These back up changed files before replacing them. That records past behavior; it is not a default for similar rewrites. |
| `delegated-run-own-attachment-links/` (autobyteus-500) | A stored link with a wrong owner name: the link's own folder and its file prove the owner, not the name it carries (it named an ancestor in half the founder's data). Scan exact folder depths so a predecessor's not-yet-moved data waits for the follow-up; a byte pre-check keeps the one-time pass at about 10 s for 8.7 GB. Its per-file backup is the founder's explicit rule for this rewrite (D-8), not a default. |

### Mistakes not to repeat

| Where it happened | Lesson |
| --- | --- |
| v1.4.87 attachment migration: `tickets/done/team-attachment-exact-execution` (API-REV-002 incident) | **Critical lockout.** The migration read every discovered Team tree unconditionally, although predecessors had legitimately preserved roots without trees. Both startup entrypoints then required aggregate `SUCCEEDED`. Two false assumptions (source shape and global dependency) combined into a user lockout. Review and a current-generated "upgrade" fixture didn't catch it. The fix is disposition plus narrow admission (sections 1 and 6), not a catch-all warning or deleting roots. |
| Same ticket, D1/D2 and DR-007/009; correction in `tickets/done/startup-performance` | Whole-file `.original` copies, repeated hashing and multi-pass transforms, per-file manifests, and a post-migration scan of all history at startup made one-time upgrade work into a large permanent startup cost. The correction: convert each source once, replace atomically, recognize the current shape, and check a reference only when it is used. |
| `tickets/done/canonical-identity-startup-recovery` (SR-011–013) | The user rejected hash/phase records, restoration and per-syscall recovery, and later also rejected fatal-only handling. Simplify without reintroducing lockout. |
| `tickets/done/token-usage-one-row-per-agent-run` (SR-004–006) | Speculative recovery and runtime legacy-overlap machinery were replaced by current-only admission and a transactional conversion. |
| autobyteus-461 CR-461-048 (`tickets/done/delegated-copies-outlive-delegator-461`) | **Data loss.** A new migration was inserted beside a related one, ahead of four released migrations. On data that had not run `20261020_remove_skill_improvement_data` yet, the new migration converted a delegated copy, and the released one then took the converted copy for a helper run and deleted it. Append new migrations at the end, and keep the order test (section 4, "Registry order and late predecessors"). |
| autobyteus-461 CR-461-074 (same ticket) | **Half-converted data.** A migration assumed its predecessors had finished. `20260901_agent_org_flat_team_families_v1`, waiting behind a failed prerequisite, ran after it on a later start and wrote a list the new migration had removed everywhere else. Classify every earlier migration, and give writers and readers follow-ups. |
| `tickets/done/org-history-startup-latency` | Warm tests missed a cold-start duplicate readiness rebuild. Reusing the established in-process result fixed it without weakening admission. |
| autobyteus-508 (`tickets/done/member-runtime-lost-508`) | **Lost choice.** The 461 conversion turned a saved Settings edit into the run's own launch but copied only the edit's model and settings, so a member the user had switched to Codex started on its old runtime with the new model and could not start. The released rule combined three fields (`selection.runtimeKind ?? started.runtimeKind`, model, settings); the fixtures' edits changed only the model, so nothing showed the loss. Map a released value from the released rule's whole input, and give the fixture an edit that changes every field of it (TESTING.md, migrations and upgrades). The fix kept the migration ID (section 7, "Correcting a released migration"): installations that had not converted yet were corrected, and the ones that had keep their data. |
