# Application Storage

## Scope

Owns platform-created per-application storage roots, the protected split between platform-owned SQLite state and app-owned SQLite state, migration validation/execution, the global orchestration lookup database, and the runtime/log/status file layout used by the application engine.

## TS Source

- `src/application-storage`
- `src/application-orchestration/stores/application-run-binding-store.ts`
- `src/application-orchestration/stores/application-execution-event-journal-store.ts`
- `src/application-orchestration/stores/application-run-lookup-store.ts`

## Main Service And Supporting Owners

- `src/application-storage/services/application-storage-lifecycle-service.ts`
- `src/application-storage/services/application-migration-service.ts`
- `src/application-storage/stores/application-platform-state-store.ts`
- `src/application-storage/stores/application-global-platform-state-store.ts`
- `src/application-storage/utils/application-storage-paths.ts`
- `src/application-storage/stores/application-folder-store.ts`

## Storage Layout

Each application gets a platform-owned folder with a short name (autobyteus-732):

```text
<app-data-dir>/applications/<folder-name>/
```

- The folder name is record A, `__autobyteus_application_folders (application_id, folder_name UNIQUE)` in the global
  `orchestration.sqlite`, owned by `ApplicationFolderStore` (`src/application-storage/stores/application-folder-store.ts`).
  It is the only place that says where an application's folder is; nothing derives it from the `applicationId`.
- The name is allocated once, when an installed application's storage is first prepared: the application's local ID,
  lower-cased (`lead-radar`), when that matches `^[a-z0-9][a-z0-9._-]{0,63}$`, else `app`; a name already recorded or
  already on disk gets `-2`, `-3`, …. It is never renamed, and removing the application keeps the row, so a reinstall
  finds its data.
- Every read and allocation first requires the `application_storage` capability: nothing reads or allocates a folder
  before the app-data migration `20261204_application_short_folders` is terminal. That migration moves each folder from
  its released storage-key name to the short name and updates the runs and workspace folders that point into it (a
  failed rename records the long name and the application keeps working there).
- An A row means "the application has a folder", not "it has state": install writes it before the application has a
  `db/platform.sqlite`, and removal keeps it. The applications with persisted platform state are the A rows whose
  `db/platform.sqlite` exists (`ApplicationPlatformStateStore.listApplicationIdsWithPlatformState()`, autobyteus-732
  SR-011). Startup recovery, catalog reconciliation and pending-event resume read that list, so a removed application
  that was never opened leaves nothing to recover or quarantine.
- The public canonical `applicationId` does not change; transport boundaries and app-visible identity keep using it.
- Platform-owned storage metadata persists that canonical `applicationId` so availability reconciliation of the
  applications with platform state can recover the real app identity without depending on folder names.

Important children:

- `db/app.sqlite` -> app-owned schema/data
- `db/platform.sqlite` -> per-app platform-owned orchestration + migration metadata
- `logs/worker.stdout.log`, `logs/worker.stderr.log` -> what the application and its child processes print
  ([Worker Streams](application_engine.md#worker-streams)). A log that an earlier release appended to still holds that
  release's copies of the worker's messages, answers included; AutoByteus does not rewrite old logs.
- `runtime/engine-status.json`
- `runtime/engine.lock`
- `runtime/` -> where the engine and the application backend work
- `workspace/` -> the application's default folder for the agents and teams it starts (the Application workspace
  folder); a launch profile that keeps the app's default folder resolves to it
- `memory/` -> the application's [memory home](agent_memory.md#memory-homes-autobyteus-978): the run folders of the
  runs it started (and of its own agents' runs), their agents' semantic memory, its global semantic memory and its
  episodic catalogs. It appears with the first run. It is memory, not application state: removing the application keeps
  it with the folder. A paired phone may read it, like `workspace/`.

Global orchestration lookup state lives separately under:

```text
<app-data-dir>/applications/_global/db/orchestration.sqlite
```

## Authority Split

### Platform-owned per-app `platform.sqlite`

The active orchestration owners use reserved tables including:

- `__autobyteus_storage_meta` (including authoritative canonical `application_id` metadata for persisted-known inventory)
- `__autobyteus_app_migrations`
- `__autobyteus_run_bindings`
- `__autobyteus_run_binding_members`
- `__autobyteus_execution_event_journal`
- `__autobyteus_execution_event_dispatch_cursor`

Application code does not migrate or attach this database.

### Platform-owned global orchestration DB

`applications/_global/db/orchestration.sqlite` currently owns:

- `__autobyteus_application_run_lookup`: the authoritative `runId -> { applicationId, bindingId }` lookup used by runtime-originated event ingress and startup recovery.
- `__autobyteus_application_folders`: each application's folder name (record A).
- `__autobyteus_user_stopped_applications`: the user's stop marks (record C).
- `__autobyteus_application_link_trust`: the applications whose outside links open without AutoByteus's box (record T, autobyteus-749). A row means trusted; no row means "ask".

### Historical compatibility tables

`ApplicationStorageLifecycleService` currently still bootstraps the older `__autobyteus_session_*` and `__autobyteus_publication_*` tables inside `platform.sqlite` so previously created platform databases stay migration-safe. They are no longer the authoritative runtime model; current orchestration owners use the active tables listed above.

### App-owned `app.sqlite`

- Created by the platform before migration execution.
- Reserved for app-authored schema/data.
- Passed into the worker through `ApplicationStorageContext.appDatabasePath` and `appDatabaseUrl`.

## Preparation Phases

- `ensurePlatformStatePrepared(applicationId)`
  - creates directories,
  - materializes `platform.sqlite`,
  - records authoritative canonical `application_id` metadata for the per-app storage root, and
  - bootstraps reserved platform tables without running app-authored migrations.
- `ensureStoragePrepared(applicationId)`
  - runs the platform-state step,
  - materializes `app.sqlite`,
  - clears stale `__autobyteus_app_migrations` rows only when `app.sqlite` has been destructively emptied while `platform.sqlite` still says migrations were applied, and
  - deterministically reapplies pending app migrations before worker startup or ready-runtime reuse.

This split lets platform-owned orchestration state exist without depending on app migration success, while still repairing the empty-app-DB / preserved-ledger failure shape before a ready runtime is reused.

## Migration Contract

- App migrations live under the bundle path declared by `backend.migrationsDir`.
- `.sql` files run in lexicographic filename order.
- The platform stores migration checksums in `__autobyteus_app_migrations` and rejects checksum drift for already-applied files.
- Migrations execute only against `app.sqlite`.

Forbidden SQL patterns include:

- `ATTACH`
- `DETACH`
- `VACUUM INTO`
- `load_extension(...)`
- `PRAGMA writable_schema`
- any `__autobyteus_*` identifier
- any `sqlite_*` identifier

These guards keep app-authored SQL out of platform-owned state.

## Related Docs

- [`applications.md`](./applications.md)
- [`application_orchestration.md`](./application_orchestration.md)
- [`application_engine.md`](./application_engine.md)
- [`application_backend_api_gateway.md`](./application_backend_api_gateway.md)
- `../../../autobyteus-application-sdk-contracts/README.md`
