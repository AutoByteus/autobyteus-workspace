# Investigation Notes — autobyteus-204

## Investigation Meta

- Package identifier: autobyteus-204-retire-old-migrations
- Request: Project Task autobyteus-204, Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`
- Task worktree / branch: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-204-retire-old-migrations`, `codex/autobyteus-204-retire-old-migrations`
- Base: `origin/personal` @ `0101ce414a648883b75ca2e39e924f0999c27837`; finalization target `origin/personal`, merged up to `d6fab8c979` (the v1.5.21 tag) on 2026-12-27; the PM lifted the merge hold that day
- Current solution revision: SR-003
- Authorities read (requirements gate, 2026-12-27): `requirements-engineering.md`, `ticket-scope.md`, `finding-the-cause.md`, `reality-check.md`, `project-documents.md`; `data_migration_guideline.md`, `TESTING.md`, `RELEASE.md`
- Earlier records (history, outdated counts): `/Users/normy/autobyteus_org/autobyteus-delivery-records/retire-old-migrations-cancelled-20261024/`
- Authorities read (design gate, 2026-12-27): `design-principles.md`, root `DESIGN.md`, `data_migration_guideline.md`
- Status: complete for design

## User's decision (2026-12-27)

"For people who haven't upgraded, we don't care about them. That's their problem ... You will decide which version is the best. So then we will do this hard cut ... If you think of 5.14 is the best version, then let's go for it." The probes below were made before this decision; they show what older data meets, and are not requirements.

## Facts

### Size today
82 registry entries in 49 folders. Migrations 19,663 lines, `frozen/` about 16,000, `tests/app-data-migrations` about 17,000, migration E2E 6,700, fixtures 15,000: about 75,000 lines (about 42,000 in October). Every new migration must also classify every earlier one.

### What each minimum removes (computed from imports; tests are `tests/app-data-migrations` only)

| Minimum (stable date) | Folders gone / kept | Migration lines | Frozen lines | Test lines |
|---|---|---|---|---|
| v1.4.95 (Oct 6) | 24 / 25 | 11,456 | 7,431 | 8,411 |
| v1.5.8 (Oct 22) | 31 / 18 | 13,917 | 12,440 | 10,752 |
| v1.5.13 (Nov 18) | 36 / 13 | 15,539 | 12,800 | 12,450 |
| **v1.5.14 (Nov 24)** | 39 / 10 | 17,101 | 14,973 | 13,816 |
| v1.5.15 (Dec 7) | 44 / 5 | 18,640 | 15,191 | 14,994 |
| v1.5.16 (Dec 13) | 46 / 3 | 19,272 | 15,269 | 15,422 |
| v1.5.21 | 49 / 0 | 19,663 | 16,050 | 15,722 |

v1.5.14 with the seven small non-conversation migrations kept (`custom-provider-v1`, `custom-provider-readable-id`, `projects-per-folder-v1`, `project-task-keys-v1`, `project-task-titles`, `node-identity-file-name`, `memory-sync-source-id-names`): 32 folders gone / 17 kept; 14,739 migration, 14,364 frozen and about 12,390 test lines gone. The seven cost about 4,400 lines and import no other migration folder.

### Who is on old versions
Installer downloads per stable were at most about 60 before December, 34 to 81 in December, all platforms, some of them our own smoke tests. The versions people run now cannot be known.

### The user's installs (ledgers read only)
Desktop: 77 SUCCEEDED, 8 SUCCEEDED_WITH_WARNINGS, 2 FAILED (both of migrations already removed from the code). `20260814_team_run_execution_tree_v1` has warnings there, so its Retry is live today. Container `autobyteus-server-0`: 74 SUCCEEDED, 10 SUCCEEDED_WITH_WARNINGS, none FAILED. Both have run migrations released after v1.5.14's older ones.

### The Retry problem (was autobyteus-982)
The runner lists only registered migrations (`listStatuses`), so a removed migration has no Retry. `20260814_team_run_execution_tree_v1` is removed by every minimum from v1.4.95 on. Read, not run.

## Probes: old data on a build without the old migrations

Built server, synthesized data only, folders in the test's own temporary directory. Migrations up to v1.5.14 were switched off by a patch of the built registry (`evidence/registry-switch.diff.txt`), since restored.

1. **Data from just before v1.5.13** (`evidence/old-data-without-migrations-probe.*`). The app starts, a Project can be created, the manager run and the user-started Team open. Delegated Teams and the Org are refused and two standalone runs are missing from the list. No old file changed or disappeared, except `restart-resume/busy-runs.json`, which every start consumes.
2. **Data from before v1.4.95** (same files). As 1, and Projects is locked: "restart the app to finish", which never ends.
3. **Bridge:** the full build, which has every migration as v1.5.21 will, opened both folders afterwards; every run, Team, the Org and the old Project came back, and the build without the old migrations then opened them all.
4. **Very old data** (`evidence/very-old-data-probe.*`), every migration never run. With all old migrations off:
   - the **whole** run history list is refused, `Invalid team run history index format` (a Team index with the row keys used before v1.3.24);
   - Projects is locked;
   - the old node identity file is not used, so the node would get a new ID.
   With the seven small migrations kept: Projects opens and the node identity is the same. The history list is still refused, because its cause is a conversation index; that needs a product fix.
5. **Control for 4:** the full build opened directly on that data leaves the same two migrations FAILED as after the bridge, so the synthesized data (an index row without a run folder) causes it, not the order.

First-run output of the probe with the seven kept was read in the session; the stored log is the later run with the control.

### Not proven
- Old custom providers: my query showed none even with every migration on, so the probe says nothing about them.
- Old token usage, peers, Memory Sync and application folders; conversation contents (the data had none).
- Desktop and Docker packages.
- The bridge after the newer app has been used for a long time or by versions later than this one.

## Architecture Investigation (2026-12-27, base `0101ce414a`)

Paths are relative to `autobyteus-server-ts/` unless they start with a package name.

- **The retired set is exact.** `src/app-data-migrations/released-migration-order.json` at the v1.5.14 tag holds 72 IDs, equal to the first 72 of today's 82. The ten after them are `20261130_message_sender_marks`, `20261201_peers_to_node_keys`, `20261204_application_short_folders`, `20261206_extension_private_network_tailscale_id`, `20261206_peer_private_network_provider`, `20261207_sandboxes_to_computers`, `20261211_remove_docker_desktop_computers`, `20261216_remove_old_model_routing_logs`, `20261220_label_saved_keys`, `20261223_token_usage_earlier_usage_rows`.
- **References from the ten to the 72:** `message-sender-marks` (4 prerequisites, and `message-sender-marks-predecessors.ts`), `application-short-folders-predecessors.ts`, `token-usage-earlier-usage-rows` (prerequisite `20260819_token_usage_run_records_v1`). The registry refuses a prerequisite that is not registered (`app-data-migration-registry.ts` `validateDefinitions`). Only tests read the two predecessors files.
- **Frozen layer the ten reach:** `released-node-identity-file.ts`, `released-peers-file.ts`, `token-usage-source-shaping-constants.ts` and 13 files under `frozen/server/` (`agent-execution/domain`, `token-usage`); about 830 lines.
- **`domain/` files only the 72 use:** `definition-name-lookup.ts`, `run-history-catalog-invalidation.ts`, `secret-removal-owner.ts`. In production, `resetAgentRunHistoryCatalogState` is called only by the registry's `liveRunHistoryCatalogs`.
- **Who holds back a capability:** `custom_llm_providers`, `node_identity` and `memory_sync` are held back only by removed migrations. `token_usage_history` is also held back by `20261223_token_usage_earlier_usage_rows`, `application_storage` by `20261204_application_short_folders`; these two stay.
- **Startup order** (`src/server-runtime.ts` 156 to 200, `start-standalone-application-host.ts` 134 to 160): capabilities pending, migrations, readiness applied, admission rebuilt, then the server is built and listens. No request arrives before readiness, so removing three gates opens no earlier window.
- **Projects gate:** `src/projects/stores/project-store.ts` 281 `assertMigrated`, an existence check of the released `projects.json`.
- **Consumers of the gates:** listed in the design spec's file mapping, found by searching the error names, codes and functions over `src`, `autobyteus-web`, docs and tests.
- **Old token usage table:** `TokenUsageLedgerEvent` (`prisma/schema.prisma` 11) is read only by removed migrations. Dropping the table would delete older data, so it stays (FU-001).
- **Ledger rows of removed migrations** stay in `app_data_migration_records`. The desktop already holds two such rows (removed earlier) without effect.
- **Test helper:** `tests/e2e/app-data-migrations/helpers/faithful-upgrade-ledger.ts` makes a released ledger from the registered migrations, so it no longer writes the 72 rows a real v1.5.14 install has.

## Follow-up on architecture review round 1 (2026-12-27)

- **v1.5.21 tag:** `released-migration-order.json` at `d6fab8c979` equals the base's 82 IDs. The four commits after the old base change only release documents and version numbers.
- **AR-001, reality check:** a pending `token_usage_history` is this ticket's own UC-002 failure outcome, and `20261223` still causes it. Confirmed.
  - Temporary test (built server, made-up data, removed again): shape 12 with one current-shape Team run. Held back: `ERROR` with `TOKEN_USAGE_EXISTING_RUN_RESTORE_MIGRATION_REQUIRED` and its text, close 4004. After the retry: `CONNECTED`, snapshot. `listWorkspaceRunHistory` offers the Team both times (`evidence/held-back-connect-probe.log.txt`).
  - So the page half of `blocked-team-root-reason-probe.mjs` held only because its Team was in an unconverted old shape.
  - There is no restore mutation any more; the connect is where the reason arrives.
- **AR-001, same mistake elsewhere:** read the case names of every other removed end-to-end file, and the bodies of those that touch current behavior. Cases that also state current behavior have other tests: `run-waker.test.ts` 123, `delegated-run-listing-and-guard.test.ts` 16, `project-store-per-folder.test.ts` 36, runner retry cases in `app-data-migration-runner.test.ts` 143 and 170. No other probe reads a folder that a removed test writes.
- **AR-002:** made `resetCollaborationRunHistoryCatalogState` return at once and ran its ten test files: 50 of 51 cases pass. The one that fails, "retries strict read failures without overwriting the index", shares a fixed path with an earlier case. The source change was undone.
- **AR-003:** searched for the gate names and codes in all tests and for the 39 folder names in all documents; the results are in the design's tables.

## FU-004 and autobyteus-708 Round 2 (2026-12-27)

- **The failing Team cases:** `send` in `context-file-process-fixture.ts` waits for `ASSISTANT_COMPLETE` on the socket it sends on. On a Team stream that frame never comes: the frames in `evidence/IMP-14-context-file-on-base.log` hold the member's input and status only. The PM adds that autobyteus-784 saw the same: the Team stream carries no member replies since autobyteus-688. Not yet proved by a passing test.
- **Does this ticket make autobyteus-708 Round 2 unnecessary?** Partly. Read in worktree `context-file-cases-708` (`edab739756`, unchanged by us):
  - *Its cause for the known case goes.* An interrupted `20260926` overtaken by `20261111` cannot happen in a version that has neither.
  - *The runner rule it changes stays.* `app-data-migration-runner.ts` 29 and 160 still treat an interrupted migration as running for 15 minutes while later ones run. That could matter only for the ten that stay and for new ones. No such pair is known.
  - *Damage already on disk stays.* Its repair converts old attachment links of Team members, moved task runs (K4) and delegated runs of Org members (K5). Its records say K4 and K5 come from an ordinary upgrade, not only an interrupted one. An install at v1.5.14 or later can hold such links; those old attachments do not open in the history, and their files are still on disk. This ticket neither causes nor repairs that.
  - *As built it cannot be merged after this ticket:* its predecessors, tests and prerequisites name removed migrations, and its ID `20261222` was planned before `20261223` was released.
  - *Conclusion for the delivery report:* the interrupted-upgrade fix is no longer needed for the retired migrations. Whether to repair the links already broken is a product decision, and would need Round 2 reworked to only that repair.

## Short-folders upgrade test and autobyteus-978 (2026-12-27)

- **The test cannot run at the base either:** v1.5.15-beta.11, the last release with the old folders, refuses today's probe application: first contract version "7", then the slot without its old keys (978's evidence `IMP-08-short-folders-upgrade.txt`). The fixture at that tag has both in the old form. Today's `application-manifest.ts` accepts only contract "7" and ignores the old slot keys. So one package cannot serve both builds, but the difference is one version number in two files. Not run yet.
- **Merge order with autobyteus-978:** its migration `20261227_application_memory_folders` names most of the 72 as prerequisites, and the registry refuses an unregistered one. Agreed: this ticket merges first, then 978 follows its design's table "Together with autobyteus-204" (read at `e24e4f7c5f`). Checked against its code:
  - its two remaining prerequisites, `20261130_message_sender_marks` and `20261204_application_short_folders`, are both registered here;
  - its D-8 guards the two index migrations against a run by hand; with them gone nothing can run them;
  - an install where a retired migration had failed keeps those runs in an old shape; 978 leaves what it cannot read in place with a warning.
  - Both branches change 18 files. Where 978 changed a file this ticket deletes (the two index migrations), the deletion stands. `AppDataCapability` ends with three values: `token_usage_history`, `application_storage`, `application_memory`. 978 also edits the short-folders test (`memoryFoldersUnder`); keep both changes.

## Supplements
| Artifact | Purpose | Status |
|---|---|---|
| `evidence/old-data-without-migrations-probe.ts.txt`, `.log.txt` | Probes 1 to 3 | Evidence |
| `evidence/very-old-data-probe.ts.txt`, `very-old-data-probe-control.log.txt` | Probes 4 and 5 | Evidence |
| `evidence/retired-ids-v1.5.14.json` | The 72 IDs to remove, as the tag recorded them | Evidence, used by REQ-001 |
| `evidence/held-back-connect-probe.log.txt` | What a held-back install answers for a current Team | Evidence for AR-001 |
| `evidence/registry-switch.diff.txt` | How the old migrations were switched off | Evidence |
