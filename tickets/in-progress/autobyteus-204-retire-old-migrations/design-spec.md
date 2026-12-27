# Design Spec — autobyteus-204: retire the old data migrations

## Solution And Approval Basis

- Current solution revision ID: SR-003
- Approved requirements baseline: SR-002, approved by the user on 2026-12-27 ([requirements-doc.md](requirements-doc.md))
- Behavior-defining supplements: `N/A`
- User approval of the design: `Not required`
- Design status: `Ready`
- Investigation notes: [investigation-notes.md](investigation-notes.md)
- Authorities read (2026-12-27): `references/design-principles.md`, root `DESIGN.md`, `autobyteus-server-ts/docs/design/data_migration_guideline.md`
- Conflicts: the guideline's retiring steps say "Users whose data has not run it take the start-fresh-with-backup path" and "No application code changes". Both change here: the user decided a hard cut, and a capability that no migration holds back any more is dead code.

## Current-State Read

`AppDataMigrationRegistry` wires 82 migrations; `AppDataMigrationRunner.runPending()` runs those the ledger does not record as done, at startup, before the server is built. The runner then says which capabilities are ready and `applyCapabilityReadiness` tells five features. The migration area is sealed: current code imports only the runner contract. So the 72 oldest can go without touching current code, except where current code exists only to wait for them.

## Task Size And Architectural Risk

- Task size: `Large`. About 46,000 lines go, plus edits in about 30 current source files, the web app, tests and about 20 documents.
- Architectural risk: `High`. It sets which stored data the product can read, and removes answers from the peer, REST and GraphQL contracts.
- Escalation trigger: a current feature turns out to read a shape that only a removed migration produced on data from v1.5.14 or later.

## Architecture Investigation Evidence

| Source | Observation | Decision Supported |
|---|---|---|
| `evidence/retired-ids-v1.5.14.json` against `released-migration-order.json` | The 72 are exactly the first 72 of 82 | What to remove |
| `holdsBackCapabilities` in the 49 folders | Three capabilities lose every holder; two keep one | Which gates go |
| `server-runtime.ts` 156 to 200 | No listener before readiness | Removing a gate opens no early window |
| `validateDefinitions` in the registry | An unregistered prerequisite is refused | References must be cleaned in the same change |
| Probes 1 to 5 | Older data starts, no old file changed | Context only |

Remaining uncertainty: the v1.5.21 tag may add migrations; the set to remove does not change.

## Intended Change

Remove the 72 migrations v1.5.14 shipped, everything only they use, and the waiting states only they could cause. Declare v1.5.14 as the minimum.

## Change Scope

- In scope: UC-003, UC-004 and the removals; areas: the migration area, its tests, four feature gates (node identity, Memory Sync, custom providers, Projects), one web connection message, documents.
- Derived consumers: `N/A`; no stored shape changes.
- Deliberately left alone: the runner's behavior (statuses, retry, ledger); the capability mechanism, still used by `token_usage_history` and `application_storage`; ledger rows of removed migrations; Prisma migrations and tables; `released-*` names in the ten that stay; client-side migrations.
- Follow-ups: FU-001.

## Terminology

- *Retired migration*: one of the 72 IDs in `evidence/retired-ids-v1.5.14.json`.
- *Waiting state*: a feature's refusal while its migration is pending.

## Use Cases And Production Paths

| UC ID | Status | Current Path | Target Path | Spine |
|---|---|---|---|---|
| UC-001 | Passing through | Startup, 82 migrations on empty data, readiness, server | Same with 10 | DS-001 |
| UC-002 | Passing through | Startup, those not in the ledger run, readiness, server | Same; ledger rows of retired IDs are not looked at | DS-001 |
| UC-003 | Changed | Settings, GraphQL `getAppDataMigrations` and `runAppDataMigration`, runner, registry | Same path; a retired ID is not in the registry, so it is not listed and `runMigration` throws `Unknown app data migration` | DS-002 |
| UC-004 | Changed | None | v1.5.21 runs every migration, then this version finds current data | DS-001 in two versions |

## Relevant Supplemental Task Artifacts

| Artifact | Purpose | Relationship |
|---|---|---|
| `evidence/retired-ids-v1.5.14.json` | The IDs to remove | The removal list; do not derive it from dates or from the current order file |

## Task Design Health Assessment

- Change posture: `Cleanup`
- Current design issue found: `Yes`. Root cause: `Legacy Or Compatibility Pressure`.
- Triggers: *Legacy cleanup* fires: respond by removal. *Persisted-data transition*: decided below. *Behavior by absence*: checked; no waiting state is replaced by a silent fallback. *Hidden dependency*: three process-wide flags go, none is added.
- Deliberate deviations: None.
- Refactor needed now: `Yes`, limited to removing the dead gates.
- Deferrals: FU-001; residual risk is one unused table.

## Data Contract

`Not Affected` for stored data. Contracts that lose values, as a clean cut (DESIGN rule 9):

| Contract | Value removed | Was written by | Was read by |
|---|---|---|---|
| Peer refusal codes, `remote-refusal-codes.ts` | `NODE_IDENTITY_NOT_MIGRATED` | `peer-gateway.ts`, `peer-client.ts` | `peer-client.ts`, `peer-pairing.ts`, `provider-relay-peer-forwarder.ts` |
| `/rest/remote-access/status` 503 | `NODE_IDENTITY_NOT_MIGRATED` | `api/rest/remote-access.ts` | web `nodeIdentityProbe.ts` |
| Node access refusal 503 | both held-back codes | `node-key-peer-verifier.ts`, `memory-hub-credential-service.ts` | the request gate |
| Memory hub 503 | `MEMORY_SYNC_NOT_MIGRATED` | `api/rest/memory-sync.ts` | memory sync sources |
| Custom provider store error | `CUSTOM_PROVIDERS_MIGRATION_PENDING` | store | GraphQL |
| Project error | `PROJECTS_MIGRATION_PENDING` | store | GraphQL, Projects page |

`/rest/remote-access/status` is not one of the frozen contracts C1 to C4. No field is added.

## Persisted Data / State Transition Decision

- Decision: `Not Affected` for data from v1.5.14 or later: its retired migrations are already recorded, and the ten that stay are unchanged in what they convert.
- Data older than v1.5.14: unsupported by the user's decision. The new version adds no reader, detection or deletion for it.
- Prerequisites: `message-sender-marks` and `token-usage-earlier-usage-rows` lose their prerequisites, because those migrations no longer exist. An install at v1.5.14 or later where one of these had FAILED now runs the two; both skip what they do not recognise and change nothing else.
- Rolling back: this change converts nothing, so the previous build reads the data unchanged.
- New migrations after this change classify only the registered ones.

## Data-Flow Spine Inventory

| Spine ID | Scope | Use Cases | Attached At | Start | End | Governing Owner | Why It Matters |
|---|---|---|---|---|---|---|---|
| DS-001 | Primary End-to-End | UC-001, UC-002, UC-004 | - | Server start | Server listening with ready features | `server-runtime.ts` (and the standalone host) | Startup must stay the same |
| DS-002 | Primary End-to-End | UC-003 | - | Settings page | List or refusal | `AppDataMigrationRunner` | Ends the harmful Retry |
| DS-003 | Bounded Local | UC-001, UC-002 | DS-001 at Runner | Registry order | Ledger record per migration | `AppDataMigrationRunner` | Unchanged loop, shorter list |

**Area:** the registry, runner, `domain/`, `frozen/`, `migrations/`, `app-data-capability-readiness.ts`, both startup hosts, and the gate owners and consumers in the mapping below.

## Primary Execution Spines

- DS-001: `Server start -> database and vault -> AppDataMigrationRunner (10 definitions) -> capability readiness (2 capabilities) -> run admission index -> server built -> listening`
- DS-002: `ServerMigrationsManager.vue -> GraphQL resolver -> AppDataMigrationRunner -> AppDataMigrationRegistry -> status list or refusal`

## Spine Narratives

| Spine ID | Narrative | Subject Nodes | Governing Owner | Off-Spine Concerns |
|---|---|---|---|---|
| DS-001 | The runner walks the registry, skips what the ledger records, runs the rest; readiness is told to token usage and application storage; node identity, Memory Sync, custom providers and Projects read their files directly | Runner, readiness, admission | Startup host | Ledger, attempt log |
| DS-002 | The runner lists registered definitions with their ledger record; an unknown ID is refused | Runner, registry | Runner | GraphQL |

## Ownership Map

```text
AppDataMigrationRegistry (src/app-data-migrations/app-data-migration-registry.ts; modified)
- Decides: which migrations exist and their order. After: 10.
- Creates: the definitions with their paths and ports. After: no live definition names, no history invalidation.
- Does not own: status (runner), ledger (repository).

App-data capability readiness (src/startup/app-data-capability-readiness.ts; modified)
- Decides: nothing; applies the runner's answer. Now: 5 features. After: token usage and application storage.

NodeIdentityService (src/remote-access/services/node-identity-service.ts; modified)
- Holds or writes: remote-access/node-identity.json and the cached ID. After: no process-wide ready flag.
- Decides: creates an ID when none is stored, as now.

Memory Sync stores (src/memory-sync; modified)
- Hold or write: the same files. After: no ready check before each access.

CustomLlmProviderStore (modified): the same file and errors, without the pending code.
ProjectStore (modified): the same files, without the check for projects.json.
```

## Existing Capability / Subsystem Reuse Check

No new owner, fact or helper. `N/A`.

## Main Domain Subject Naming Check

No new names. Texts and types that say "waiting for its data migration" for the four features go.

## Ownership Overlap Check

| Pass | Item | Owners | Verdict | What Changes |
|---|---|---|---|---|
| 1 | The list of supported old shapes | Registry; `released-migration-order.json` | Separate: the file records what releases shipped and is what the order test compares; the registry is what runs | Both lose the same 72 |
| 1 | Whether Projects data is old | `ProjectStore.assertMigrated`; the removed migration | One owner no longer exists, so the check goes | Removed |
| 1 | The minimum version | RELEASE.md | One owner. The guideline and release notes link to it or repeat it for one release | Added |

## Ownership Boundaries And Dependency Rules

| From | To | Used By | Rule |
|---|---|---|---|
| Startup hosts | runner, `domain/`, readiness | DS-001 | Allowed, kept |
| Readiness | token usage and application storage capabilities | DS-001 | Allowed, kept |
| Readiness | node identity, Memory Sync, custom providers | - | Removed |
| Registry | `agent-run-history-catalog-state`, `collaboration-run-history-catalog-core`, definition providers, provider catalog | - | Removed |
| Current code | `migrations/`, `frozen/` | - | Forbidden, as today |
| A migration | an ID that is not registered | - | Forbidden, checked by the registry |

No shared contract is added and no process-wide binding is added.

## Interface Boundary Mapping

| Interface | Subject | Change |
|---|---|---|
| `AppDataCapability` | What a pending migration holds back | Two values: `token_usage_history`, `application_storage` |
| `NodeIdentityService.getNodeId()`, `getCreatedAt()` | This node | No "not migrated" error or null for it |
| `PeerRelayOutcome.notSent.reason` | A relay call not sent | Only `peerNotPaired` |
| `NodeProbeCause` (web) | Why a node did not answer | Without `identity_pending` |

## Target File Mapping

Server paths are relative to `autobyteus-server-ts/`.

| Path | Change | Detail |
|---|---|---|
| `src/app-data-migrations/migrations/<39 folders>` | Remove | Every folder except the ten kept: `application-short-folders`, `extension-private-network-tailscale-id`, `label-saved-keys`, `message-sender-marks`, `peer-private-network-provider`, `peers-to-node-keys`, `remove-docker-desktop-computers`, `remove-old-model-routing-logs`, `sandboxes-to-computers`, `token-usage-earlier-usage-rows` |
| `src/app-data-migrations/frozen/` | Remove most | Keep only what the ten reach (16 files); delete the rest, then run `node scripts/prune-frozen-layer.mjs` |
| `src/app-data-migrations/app-data-migration-registry.ts` | Modify | Imports and entries of the 72, `liveDefinitionNames`, `liveRunHistoryCatalogs`; comments that explain an entry by a removed one |
| `src/app-data-migrations/released-migration-order.json` | Modify | Remove exactly the 72 IDs; the rest keeps its order |
| `src/app-data-migrations/domain/definition-name-lookup.ts`, `run-history-catalog-invalidation.ts`, `secret-removal-owner.ts` | Remove | No user left |
| `src/app-data-migrations/domain/app-data-migration-types.ts` | Modify | Three capabilities go |
| `migrations/message-sender-marks/*` | Modify | No prerequisites; delete `message-sender-marks-predecessors.ts`: no earlier migration is left |
| `migrations/application-short-folders/application-short-folders-predecessors.ts` | Modify | Only `20261130_message_sender_marks` and `20261201_peers_to_node_keys` |
| `migrations/token-usage-earlier-usage-rows/token-usage-earlier-usage-rows-migration.ts` | Modify | No prerequisite; class comment |
| `src/startup/app-data-capability-readiness.ts` | Modify | Two features |
| `src/llm-management/llm-providers/stores/custom-llm-provider-availability.ts` | Remove | The gate |
| `src/llm-management/llm-providers/stores/custom-llm-provider-store.ts` | Modify | No ready check, no pending code |
| `src/remote-access/services/node-identity-service.ts` | Modify | No flag, error, code or text |
| `src/api/rest/remote-access.ts`; `src/remote-collaboration/{remote-collaboration-services,pairing/peer-pairing}.ts`; `src/remote-collaboration/channel/{peer-gateway,node-key-peer-verifier,peer-relay-client,peer-client}.ts`; `src/remote-collaboration/domain/{remote-refusals,remote-collaboration-settings-error}.ts`; `src/agent-collaboration/execution/remote/remote-refusal-codes.ts`; `src/credential-proxy/provider-relays/provider-relay-peer-forwarder.ts` | Modify | The node identity waiting branch and code |
| `src/memory-sync/shared/memory-sync-capability.ts` | Remove | The gate |
| `src/memory-sync/source/{memory-sync-config-service,local-file-memory-sync-state-store,memory-sync-worker}.ts`; `src/memory-sync/hub/{memory-hub-staged-file-store,local-file-memory-import-store,local-file-memory-hub-credential-store,memory-hub-credential-service}.ts`; `src/startup/memory-hub-staging-sweep-loader.ts`; `src/agent-memory/services/memory-explorer-source-service.ts`; `src/api/rest/memory-sync.ts` | Modify | The Memory Sync waiting checks |
| `src/node-access/domain/node-access-refusal.ts` | Modify | `HeldBackRefusalCode`, `heldBackRefusal`, and 503 when nothing else uses it |
| `src/projects/stores/{project-store,projects-layout}.ts`, `src/projects/domain/project-errors.ts` | Modify | `assertMigrated`, `releasedProjectsFile`, the code |
| `src/run-history/services/agent-run-history-catalog-state.ts` | Modify | `resetAgentRunHistoryCatalogState`, unused once the registry stops calling it |
| `scripts/migrate-agent-run-history-index-v2.mjs`, `scripts/run-history-index-migration.md` and its test | Remove | A manual tool for the same old shape |
| `scripts/cleanup-codex-e2e-run-history.mjs` (65) and its test, `README.md` (694) | Modify | The script only names the removed tool in an error message; the message says the index is not valid and stops there |
| `autobyteus-web/utils/{nodeIdentityProbe,nodeConnectionErrorText}.ts`, `localization/messages/{en,zh-CN}/nodesPage.ts` and their specs | Modify | `identity_pending` and its text |
| `src/startup/*`, `src/server-runtime.ts`, `src/standalone-application-host/*` | Keep | They call the runner and readiness as now |

After these, repeat a search for unused exports in the touched files until nothing is left: a removal can make the next thing unused.

### Tests

| Tests | Change |
|---|---|
| `tests/app-data-migrations/<removed folders>`, `frozen/`, `upgrade-paths/` | Remove |
| `tests/e2e/app-data-migrations/` files of removed migrations, `tests/e2e/projects/migrations`, `tests/e2e/secret-management/migrations`, the two token usage backfill startup files, `tests/e2e/memory-sync/raw-trace-manifest-runtime-names-sync.e2e.test.ts`, `memory-sync-held-back-graphql.e2e.test.ts`, `node-identity-hold-back.test.ts`, `memory-sync-hold-back.test.ts`, `delegated-run-metadata-across-migrations.test.ts` | Remove |
| Helpers and fixtures only those use (`migration-start-harness.ts`, `append-only-message-log-startup.ts`, `org-family-migration-fixtures.ts`, `before-461-tree-fixtures.ts`, `team-context-file-migration/`, `projects-released-array*`, most of `tests/fixtures/app-data-migrations`) | Remove when no test imports them |
| Tests of current behavior with one part about a removed migration: `org-container-package` (OC-11, OC-14), `projects-graphql` (API-009), `token-usage-ledger-provider-semantics`, `prisma-import-lifecycle`, `task-key-and-dependency-rules`, `task-cancelled-status`, `org-delegated-run-messaging`, `context-file-access-containment`, `removed-skill-access-mode-history-graphql`, `server-runtime-app-data-migration-gate`, `app-data-migrations.test.ts` (GraphQL), `app-data-capability-readiness`, `app-data-migration-runner` | Keep; remove only that part. Where a removed ID is just an example, use a kept one. Where OC-14 also proves that typed paths are served today, keep that proof on current-shape data |
| `app-data-migration-registry-order.test.ts` | The count check becomes "not empty"; the case about 461 goes; the rule cases stay |
| `faithful-upgrade-ledger.ts` | Also writes rows for IDs the release recorded that this build no longer has, so an upgraded install is modelled faithfully |
| Web probes `delegated-launch-defaults-probe.mjs`, `node-vocabulary-probe.mjs`, `skill-improvement-removal-cases.mjs` | Remove the parts about removed migrations, or the file when nothing else is left |
| `scripts/tests/test_server_package_release.py`, `TEST-CATALOG.md`, `application-database-opens.test.ts` | Names of removed folders and files |

### Documents

| Document | Change |
|---|---|
| `RELEASE.md` | New short section "Oldest version that updates directly": v1.5.14; older data is opened once with v1.5.21 first; every release's notes keep this line while it is true |
| `data_migration_guideline.md` | Section 4: the declared minimum, and the retiring steps: remove the list the minimum's tag recorded, clean prerequisites and predecessors files, remove capabilities nothing holds back with their gates, shorten the order file; no start-fresh path. Section 10: lessons stay, paths of removed code point to the v1.5.21 tag |
| Module and design documents that describe removed migrations or waiting states (found by searching for the 72 IDs, `NODE_IDENTITY_NOT_MIGRATED`, `MEMORY_SYNC_NOT_MIGRATED`, `CUSTOM_PROVIDERS_MIGRATION_PENDING` and `PROJECTS_MIGRATION_PENDING`) | Remove the statement. Do not keep a history of removed migrations |
| Release notes | "Updating from a version before 1.5.14? Open AutoByteus once with 1.5.21, then update." |

## Legacy Removal Policy

No compatibility wrapper, dual path or fallback is kept.

## Removal / Decommission Plan

| Item | Why Unnecessary | Replaced By |
|---|---|---|
| 72 migrations, 39 folders | Below the declared minimum | v1.5.21, for older data |
| Frozen shapes, ports, tests, fixtures, helpers of the 72 | Only they used them | Nothing |
| Three capabilities and the Projects check, with codes and texts | Dead: nothing can set them pending | Direct reads |
| The history index script | Same old shape | Nothing |

## Backward-Compatibility Rejection Log

| Candidate | Why Considered | Decision |
|---|---|---|
| Move the old folder aside and start fresh | The October design | Rejected by the user's hard cut; it also needs risky new code |
| Keep seven small migrations, show a notice | SR-001's recommendation | Rejected by the user's hard cut |
| Detect older data and refuse or warn | Clearer for the user of older data | Rejected: unsupported, and new code for it |
| Keep the waiting states "for the next migration" | A later migration may hold them back | Rejected: the capability mechanism stays; a new migration adds its value and gate |

## Concrete Examples

| Topic | Good | Bad |
|---|---|---|
| Removal list | Take the 72 IDs from `evidence/retired-ids-v1.5.14.json` | "All dated before 20261130": the order is not date order |
| A test that names a removed ID as an example | Use a kept ID or a definition made in the test | Keep the removed migration's constant in a helper |

## Change Sequence

1. Migration area: registry, folders, order file, prerequisites, ports, frozen layer. Type check, order and boundary tests.
2. The four gates on the server, then the web message.
3. Tests, helpers, fixtures.
4. Documents and release notes.
5. Search for the 72 IDs, removed names and unused exports.

One commit per step keeps the review readable; deleted files need no line review. The merge waits for the v1.5.21 tag (the PM says when). Then merge the base, keep any migration released since, and remove the same 72 from the order file the release recorded.

## Key Tradeoffs

- Removing the gates touches about 30 current files, but it is the part that makes current code simpler. The migration area alone was already isolated.
- Someone who skips v1.5.21 gets an app without part of the old data. The user chose this.

## Risks

- A current reader may rely on a migration that ran in every start on fresh data. AC-002 checks a new install.
- An install at v1.5.14 or later whose removed migration had FAILED keeps that part unconverted. v1.5.21 still offers the retry.
- IDs, names and texts in documents are many; the search in step 5 decides, not a list by hand.

## Design Walk

| Walk | Result | What Changed |
|---|---|---|
| UC-001: new install, both hosts | Pass | - |
| UC-002: v1.5.14 ledger with 72 rows; the runner reads records only by registered ID | Pass | - |
| UC-002: a retired migration FAILED | Fixed | Prerequisites of two kept migrations are removed, or the registry would refuse to start |
| UC-003: list, retry of a retired ID | Pass | - |
| UC-004: v1.5.21, then this version | Pass | Same as UC-002 |
| Waiting states: first request after start for each of the four features | Pass | The server listens only after readiness today, so no request sees a difference |
| Overlap check | Pass | - |
| Every dependency used by a spine step | Pass | Registry's four live lookups removed |
| Change inventory against the search results | Fixed | Added the order file, the test ledger helper and the server package test |

## Guidance For Implementation

- Reproduction to start from: `None`.
- Unit and architecture tests and the type checks prove steps 1 to 3; API/E2E proves AC-002, AC-003, AC-005, AC-006 and, once v1.5.21 is released, AC-007.
- AC-003 and AC-007 use a test folder that the released server wrote (built from its tag in its own worktree), with a scripted model. Never the user's data.
- Never press Retry on the user's AutoByteus or nodes.
