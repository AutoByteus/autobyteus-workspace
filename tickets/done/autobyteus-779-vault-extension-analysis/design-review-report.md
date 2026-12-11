# Design Review Report — autobyteus-779 (SR-009)

## Review Round Meta

- Upstream Requirements Doc: [requirements-doc.md](requirements-doc.md) (Approved, SR-008)
- Upstream Investigation Notes: [investigation-notes.md](investigation-notes.md) (S-01…S-34, P-1)
- Upstream Solution Revision Record: [solution-revision-record.md](solution-revision-record.md)
- Reviewed Design Spec: [design-spec.md](design-spec.md) (SR-009, status Ready)
- Supplemental Task Artifacts Reviewed: [analysis-report.md](analysis-report.md) (as linked), [prototype/editable-test-vault-write.log](prototype/editable-test-vault-write.log), [handoff-sr006-design.md](handoff-sr006-design.md) (§Round 3), [evidence/implementation/DI-001-probe.log](evidence/implementation/DI-001-probe.log)
- Relevant Solution Revision IDs: SR-003 (REQ-001 dropped), SR-004, SR-005, SR-006, SR-007 (fixes), SR-008 (DEC-005), SR-009 (DI-001: launch intake)
- Architecture Review Revision Record: [architecture-review-revision-record.md](architecture-review-revision-record.md)
- Current Architecture Review Revision ID: `ARCH-REV-003`
- Current Review Round: 3
- Trigger: Solution Designer, SR-009 design revision after implementation IR-001 DI-001 (handoff-sr006-design.md §Round 3)
- Prior Review Round Reviewed: ARCH-REV-002 (Pass)
- Latest Authoritative Round: 3
- Current-State Evidence Basis: round 3. The base is still `f527ea0a18`; the ticket branch holds implementation commits db13ef5bdf, 34faf39327 and 2816a4f7e2. I read `app.ts` L1–7 and L60–84, `app-config.ts` L72–133 and L220–230, `node-access/launch-credential-intake.ts`, `index.ts` L1–2, and the module-graph guard diff in db13ef5bdf. Earlier rounds: worktree `codex/autobyteus-779-vault-extension-analysis` at `f527ea0a18` (= `origin/personal`), code read at the cited lines; import graph built with the TypeScript `preProcessFile` parser (typescript 5.9.3) over `autobyteus-server-ts/src`, `autobyteus-ts/src/secrets`, `test-support/test-vault`.

## Routing Classification Review

- Task size: `Medium`
- Architectural risk: `High`
- Classification rationale reviewed: a new write path into a secret store that every worktree, live suite and isolated instance shares and that was read-only by invariant; a new launch setting crossing three processes; a TESTING.md rule change. About 12 production files in existing owners.
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: none. Design approval is `Not required` (founder's rule: a review Pass counts as design approval), not `Pending`.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed` (round 2: UC-002 narrowed by the founder, DEC-005 = N, Approved SR-008; AR-001 resolved).
- Approved requirements / intended behavior understood: Yes. REQ-003 (save keys from an editable test instance's Settings; automated tests stay read-only), REQ-004 (refusal names the key and the replace step), REQ-005 (no product-vault change). REQ-001 and REQ-002 dropped.
- Relevant existing behavior and evidence confirmed: Yes. `selectSecretVaultSource` (`secret-vault-source.ts` L46–60), runtime opens test source read-only (`secret-vault-runtime.ts` L35–40), read-only store refuses writes (`read-only-secret-vault-store.ts` L107–117), service save/remove (`secret-management-service.ts` L67–84), launcher env (`launchEnvironment.mjs` L26–45), Electron pass-through (`serverRuntimeEnv.ts` L39–49, L86), contract gate (`appExecutable.mjs` L19, L102), restart replay (`instanceLifecycle.mjs` L393–417), harness stripping (`test-environment-isolation.ts` L121–133; `test-runtime-bootstrap.mjs` L256–266), refusal text (`live-provider-test.ts` L43–48).
- Scope guardrail confirmed: In Scope UC-001, UC-002, UC-004, UC-005 for the test vault; Preserved UC-003, UC-006, UC-007; Review Authority as the template.
- Approved change, preserved behavior, and outside scope understood: Yes.
- Every prospective blocking `Design Impact` finding is traceable: Yes (none is blocking; the blocker is a Requirement Gap).
- Remaining material ambiguity: none.
- Use cases missing from the design: none. The real `removeEntry` triggers are now in the lifecycle and walk (AR-002 resolved).
- Statements about existing code opened at their cited lines: all checked and correct, except "Clearing a key in Settings deletes the entry" (no such Settings action for built-in keys; AR-002). `test-vault-commands.ts` comment is at L63 as cited.

| UC ID | UC Status | Design Alignment With Approved Intent | Approved Trigger / Contract And Current-State Evidence | Has Its Spines; Target Outcome / Path / Spine Coherence | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-005 | Changed | Pass | Pass | Pass (DS-001, DS-002) | Confirmed | — |
| UC-001 | Changed | Pass (provider keys via UC-005) | Pass | Pass (DS-002) | Confirmed | — |
| UC-002 | Changed (narrowed, DEC-005) | Pass | Pass (S-33 matches my round-1 grep) | Pass: product-Settings secrets via DS-002; `provider.anthropic.login-token`, `test.github.token` via the unchanged file import | Confirmed | — |
| UC-003 | Passing through | Pass | Pass | Pass (harness stripping verified; in-process live vault passes `undefined`; Docker reader split out as R-1) | Confirmed | — |
| UC-004 | Changed | Pass | Pass | Pass (DS-003; all nine provider names used by live tests map through `providerSecretId` by upper-casing) | Confirmed | — |
| UC-006 | Passing through | Pass | Pass | Pass (order of checks: real data first, design-spec §Invariants) | Confirmed | — |
| UC-007 | Passing through | Pass | Pass | Pass (application source unchanged) | Confirmed | — |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose And Scope Are Clear? | Linked To Relevant Core Artifacts? | Internally Complete? | Consistent With Related Core Artifacts? | Status And Approval Applicability Are Clear? | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| analysis-report.md | Pass | Pass | Pass | Pass | Pass | — |
| prototype/ (P-1) | Pass | Pass | Pass | Pass (now claimed for host readers only; Docker reader = R-1) | Pass | — |
| investigation-notes.md Supplement Inventory | Pass | Pass | Pass | L129 still says the design is SR-007 with "DEC-005 open"; DEC-005 is decided (SR-008) | Pass | AR-006 (Low) |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment is present for the current task posture | Pass | Behavior Change, design-spec §Task Design Health | — |
| Root-cause classification is explicit and evidence-backed | Pass | No Design Issue Found; owners clean (S-19…S-25, confirmed in code) | — |
| Refactor decision explicit | Pass | No refactor | — |
| Refactor decision supported | Pass | Extends existing source decider, runtime and store interface | — |

## Data Contract Verdict

| Record / Message | Each Field Has A Meaning, A Writer And A Reader? | Identities, Relationships And Lifecycle Explicit? | Each In-Scope Flow Walked, With An Example? | Checked Against Existing Data And Real Dependencies? | Layers Above Follow It? | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| Launch option `--edit-test-vault` | Pass | Pass | Pass | N/A | Pass | Pass |
| Instance record `editTestVault` | Pass | Pass | Pass (restart walk) | Pass (old records read as `false`) | Pass | Pass |
| Launch env `AUTOBYTEUS_EDIT_TEST_VAULT` | Reader column stale: still `server-runtime.ts` (reads `process.env` only); now the intake (AR-007) | Pass (captured and deleted at module evaluation, SR-009) | Pass (`.env` line walk added) | Pass (S-28 harness rules; S-34 probe) | Pass | Pass with AR-007 (Low) |
| `isolatedBaselineEnv.json` `testVaultEditSetting` | Pass | Pass | Pass | N/A | Pass | Pass |
| App marker `isolatedLaunchContract: 2` | Pass | Pass | Pass | Pass | Pass | Pass |
| `SecretVaultSource` test variant `access` | Pass | Pass | Pass | N/A | Pass | Pass |
| `SecretVaultSourceInput.testVaultEditSetting` | Pass | Pass | Pass | N/A | Pass | Pass |
| Vault entry `secret_entries` (second writer) | Pass | Pass (round 2: real remove triggers and shared-vault effect named, design-spec §Lifecycle) | Pass | Pass (P-1, real DDL; real vault has no `-wal`/`-shm`, so rollback-journal mode as in P-1) | Pass | Pass |
| Live refusal message | Pass | Pass | Pass (examples incl. Gemini) | Pass | Pass | Pass |

## Persisted-Data Transition Verdict (When Applicable)

| Area / Stored Subject | Approved Decision | Evidence Sufficient? | Choice Proportionate? | Migration Safety Complete If Required? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `test-vault.db` `secret_entries` | Directly Usable — No Migration | Pass (same service encryption, same 4 columns) | Pass | N/A | Pass | — |
| Isolated instance records | Directly Usable — No Migration | Pass (registry keeps records as given; missing field = launched read-only) | Pass | N/A | Pass | — |

## Spine Inventory Verdict

| Spine ID | Scope | Readable? | Narrative Clear? | Facade Vs Governing Owner Clear? | Naming Clear? | One Owner Per Node, In Call Order? | Off-Spine Concerns Off Main Line? | Secondary Spine Attached? | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-002 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | Return spine at `saveForConsumer` | Pass |
| DS-003 | Bounded local | Pass | Pass | N/A | Pass | Pass | Pass | Pass (at `liveProviderTest` catch, `live-provider-test.ts` L87–90) | Pass |

## Boundary Encapsulation Verdict

| Boundary / Owner | Entry Point Clear? | Internals Stay Internal? | Bypass Risk Controlled? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `selectSecretVaultSource` | Pass | Pass | Pass | Pass | Only `server-runtime.ts` reads the setting from `process.env`; the other two callers pass `undefined` |
| `openEditableTestVault` / `EditableTestVaultStore` | Pass | Pass (store not exported) | Pass | Pass | Writes only through `SecretManagementService` |
| Isolated launcher → Electron env | Pass | Pass | Pass | Pass | `extraEnv` value deleted after assignment, as for the update feed |

## Existing Capability / Subsystem Reuse Verdict

| Need / Concern | Checked? | Decision Sound? | New Piece Justified? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Verify + read test vault | Pass | Pass (reuse `openVerifiedTestVault`) | N/A | Pass | — |
| Write a vault row via `node:sqlite` | Pass | Pass | Pass (Prisma is bound to the server DB) | Pass | — |
| Writable ID set | Pass | Pass (`isKnownSecretId`, the import's own rule) | N/A | Pass | — |
| Setting forwarding | Pass | Pass (extend the shared JSON path) | N/A | Pass | — |
| Old-app refusal | Pass | Pass (extend contract) | N/A | Pass | — |
| Provider → key name | Pass | Pass (`providerSecretId`) | N/A | Pass | — |

## Ownership Overlap Verdict

| Item | Owners (`path:line`) | Design's Verdict | Holds Against The Code? | Problem It Causes, If Any |
| --- | --- | --- | --- | --- |
| May this server write the test vault? | launcher (planned `instanceLifecycle.mjs` start); `selectSecretVaultSource` (`secret-vault-source.ts` L46) | Separate owners | Pass: different questions (request vs decision); the server must also guard non-launcher starts | — |
| Writable ID set | `provider-credential-catalog.ts` L123–127 | One owner | Pass | — |
| Setting name (web JSON vs server constant) | `isolatedBaselineEnv.json` L54 precedent; server constant | Separate owners | Pass: no shared import across the packages, same as the selector today; pinned by a test | — |
| Encryption | `secret-management-service.ts` L154–169 | One owner | Pass | — |
| Consumer authorization vs shared-vault write policy | `ProviderCredentialCatalog.resolve` (service L129–140); store's known-ID check | Not listed; checked here | Pass: different rules (who may use an ID vs which IDs belong in the shared vault); MCP/app-config IDs pass the first and fail the second | — |

## Dependency Graph Verdict

Module graph: TypeScript `preProcessFile` over the three trees at `f527ea0a18`, type-only imports included. No edge the design adds closes a cycle: `secret-management-service.ts`, `provider-credential-catalog.ts`, `open-test-vault.ts`, `secret-vault-store.ts` and `provider-secret-id.ts` do not reach `secret-vault-runtime.ts`, `test-vault/*` or `live-provider-test.ts`. No module pairs in the area import each other. At the module level (top folder or package), the new server edges stay inside `secret-management`. The cross-package edges (server → autobyteus-ts; test-support → autobyteus-ts) follow directions that already exist: autobyteus-ts imports neither the server nor test-support, and `live-provider-test.ts` already imports autobyteus-ts `test-vault-setting.ts`. So no module cycle is created or extended.

Round 3: the new edges `app.ts` → `test-vault/test-vault-edit-intake.ts` and `server-runtime.ts` → intake cannot close a cycle, because the intake imports nothing (same shape as `node-access/launch-credential-intake.ts`). The live-test guard narrowing in db13ef5bdf (`test-vault-module-graph.test.ts`) allows only `provider-secret-id.ts`, `secret-id.ts` and `secret-vault-types.ts`, all import-free (checked), plus a no-`node:sqlite` check. `provider-secret-id.ts` imports `provider-api-key-resolver.ts` type-only, and that file imports only its error and the setting name. This matches the design's new Forbidden row.

The planned graph is explicit: `Pass` (round 2: the `editable-test-vault.ts` row now lists `node:sqlite`, `secret-vault-records.js`, `test-vault-location.js`; AR-003 resolved).

| Common Dependency Break | Added Or Extended? | Evidence | Ownership Cause | Verdict |
| --- | --- | --- | --- | --- |
| Cycle | No | parser result above | — | Pass |
| Back edge against a spine | No | all new edges follow DS-001/DS-002/DS-003 | — | Pass |
| Lower module depending on a higher one | No | test-support → autobyteus-ts leaf `provider-secret-id.ts` keeps `live-provider-test.ts` free of server code (its header, L5–9) | — | Pass |
| Boundary bypass | No | — | — | Pass |
| Hidden dependency | No new one; existing `providerCredentialCatalog` module singleton (read-only value) and `getSecretVaultRuntime` reused | — | — | Pass |
| Unused or missing edge | No | — | — | Pass |

Import claims ("same rule as read-only-test-vault.ts: no Prisma, migrations, runtime, importer"): `Pass` (read-only opener imports only `open-test-vault`, `secret-vault-types`, `test-vault-location`, the service).

## Interface Boundary Verdict

| Interface | Subject Clear? | Singular? | Identity Explicit? | Generic Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `EditableTestVaultStore implements SecretVaultStore` | Pass | Pass | Pass (`SecretId`) | Low | Pass |
| `openEditableTestVault(directory, policy?)` | Pass | Pass | Pass | Low | Pass |
| `SecretVaultSourceInput.testVaultEditSetting` (required) | Pass | Pass | Pass | Low | Pass |
| `liveUnavailableReason(provider, error)` | Pass | Pass | Pass | Low | Pass |

Empty indirection check: `Pass` — the store adds writes and the ID policy; reads delegate to the verified store.

## Subsystem / Capability-Area Allocation Verdict

| Area | Allocation Clear? | Decision Sound? | Supports Spine Owners? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| server `secret-management` | Pass | Pass | Pass | Pass | — |
| web `scripts/isolated-app`, `scripts/electron-launch` | Pass | Pass | Pass | Pass | — |
| web `electron/server` | Pass | Pass | Pass | Pass | — |
| test-support `test-vault` | Pass | Pass | Pass | Pass | — |

## Reusable Owned Structures Verdict

N/A: nothing repeated; no extraction needed.

## Shared Structure Tightness Verdict

| Structure | One Meaning Per Field? | Redundant Removed? | Overlap Controlled? | Core Vs Variant Sound? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `SecretVaultSource` | Pass | Pass | Pass | Pass (`access` only on `test`) | Pass | — |
| `SecretVaultErrorCode` (autobyteus-ts, closed union, `secret-vault-types.ts` L10–23) | Pass | Pass | Pass | N/A | Pass | Two codes added in the mapping (AR-003 resolved) |

Derived consumers listed: `Pass` (runtime, `selectedTestVaultPaths`, two callers; record readers restart/list).
Vocabulary: `Pass` (`editable`, `access`, `editTestVault`, `--edit-test-vault`, `AUTOBYTEUS_EDIT_TEST_VAULT` used consistently).

## File Responsibility Mapping Verdict

| File | Singular? | Matches Owner? | Re-tightened? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `test-vault/editable-test-vault.ts` (Add) | Pass | Pass | N/A | Pass | store + opener are one concern |
| `test-vault/test-vault-edit-intake.ts` (Add, SR-009) | Pass | Pass (owns the launch value and its name) | N/A | Pass | Suggestion: have `secret-vault-source.ts` import the name rather than re-export it, so the name has one import path |
| `app.ts` (Modify, SR-009) | Pass | Pass | N/A | Pass | second import, before `appConfigProvider`; `AppConfig.initialize()` runs at runtime (L61–64), before `await import("./server-runtime.js")` (L82) |
| `secret-vault-source.ts`, `secret-vault-runtime.ts`, `server-runtime.ts`, `standalone-data-dir.ts` | Pass | Pass | N/A | Pass | `server-runtime.ts`: wrap in place before `configureFileToolDeniedPaths` (AR-004 resolved) |
| web launcher and Electron files | Pass | Pass | N/A | Pass | — |
| autobyteus-ts `secret-vault-types.ts`, `secret-vault-store.ts` | Pass | Pass | N/A | Pass | In the inventory (AR-003 resolved) |

## Subsystem / Folder / File Placement Verdict

| Path | Placement Clear? | Folder Matches Owner? | Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `secret-management/test-vault/editable-test-vault.ts` | Pass | Pass | Low | Pass | sibling of the read-only opener |

## Removal / Decommission Completeness Verdict

| Item | Named? | Replacement Clear? | Scope Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| "only writer(s) of the test vault" (`test-vault-commands.ts` L63, `secret_management.md` L427) | Pass | Pass | Pass | Pass | `secret-vault-store.ts` L12–15 comment now in the mapping |

## Legacy / Backward-Compatibility Verdict

| Area | Legacy Retention Exists? | Clean-Cut Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- |
| Contract-1 apps | No (refused with `APP_TEST_VAULT_EDIT_UNSUPPORTED`) | Pass | Pass | — |
| Pre-change instance records | No (missing field replays what was launched) | Pass | Pass | — |

## Change / Refactor Safety Verdict

| Area | Sequence Realistic? | Temporary Seams Explicit? | Cleanup Explicit? | Verdict |
| --- | --- | --- | --- | --- |
| Server → test-support → web → docs → validation | Pass | N/A | Pass | Pass |

## Example Adequacy Verdict

| Topic | Needed? | Present And Clear? | Avoided Shape Explained? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Launch, refusals, record, messages | Yes | Pass | Pass | Pass | — |
| Write policy, setting read | Yes | Pass | Pass | Pass | — |

## Design Walk Verdict

`Pass` with AR-008 (Low). Round-3 walk first, then the carried walks:

- `.env` line `AUTOBYTEUS_EDIT_TEST_VAULT=true` written by generic Settings (S-34), with no launch value: the intake has already captured `undefined` before `AppConfig.initialize` copies the `.env` into `process.env`. `selectSecretVaultSource` gets `undefined`, so a selector-only instance stays read-only and a node without a selector starts normally. The DI-001 consequences are gone.
- Launch value present (editable instance): captured, then deleted. Agent shells and other children of the server no longer inherit it, which also closes MP-4.
- `index.ts` (package main) imports `app.js` first, so the intake evaluates there too.


- UC-005 save, each Settings writer (`llm-provider-service.ts` L207 built-in; L156 custom provider; L238 Qwen; `gemini-configuration-service.ts` L78/L83; `search-provisioning-service.ts` L88): all resolve to `isKnownSecretId` IDs and reach `EditableTestVaultStore.saveEntry`. MCP (`mcp-server-secret-fields.ts` L145), app config (`application-configuration-secrets.ts` L38), integration (`integration-connection-service.ts` L69): refused as designed.
- UC-005 remove: only `deleteCustomProvider` (L184–196) and the rollbacks in `createCustomProvider` (L164–171) and `saveQwenConfiguration` (L248–254) reach `removeEntry` with known IDs; the design's lifecycle and validation row now say so (AR-002 resolved).
- UC-005 start/restart/contract-1 app/no selector: carried by DS-001 and the record field.
- UC-003: server test setup removes the setting (not a `TEST_KNOBS` match); built test servers get explicit env; web probes either build an explicit env (`model-list-journeys-probe.mjs` L96–97) or spread `process.env` and delete the selector (`application-listing-probe.mjs` L152–160), where an exported edit setting fails startup loudly (`TEST_VAULT_EDIT_WITHOUT_SELECTOR`). In-process live vault passes `undefined`.
- UC-004: nine provider names in use all map; Gemini gets both IDs.
- UC-006: order of checks stated, real data first; a stray or invalid edit value cannot fail the product's start (AR-004 resolved).
- `server-runtime.ts`: wrapped in place before `configureFileToolDeniedPaths` (AR-004 resolved).
- UC-002: product-Settings secrets through DS-002; the two secrets without a product screen through the unchanged file import (DEC-005).

## Material Premise Validation (Only When Needed)

### MP-1 — A Docker test node reads the test vault while an editable instance writes it

- Related contract: UC-003 (test Docker node reads the vault through a read-only bind mount, S-12); the design's validation row "Docker node while an editable instance writes: Yes (P-1)".
- Initiating basis kind: `Operational` — an agent validates on a test Docker node (TESTING.md §Docker server nodes; S-12) while the founder saves a key (UC-005).
- Forward path: container server → `ReadOnlySecretVaultStore.readEntry` on the bind-mounted `test-vault.db` ← host writer upsert.
- Consequence: P-1 ran both processes on the host, where SQLite locks work. Whether POSIX locks cross the Docker Desktop VM boundary is not established (no source found). If they do not, a container read inside the write's millisecond window can see the rollback journal as hot and fail on the read-only mount: a transient failed key read in one test. A torn row is unlikely (each row fits one page in a vault under 20 rows).
- Reachability: `Unclear` for the lock behavior; the consequence is bounded and needs no machinery.
- Review consequence: round 2: the design now claims P-1 for host readers only and records R-1 as accepted. R-1 understates the torn-read outcome (AR-005). No new mechanism required.

### MP-2 — The edit setting reaches the production desktop app

- Initiating basis: a person exports `AUTOBYTEUS_EDIT_TEST_VAULT` in a shell and launches the desktop app from it. The launcher sets it only in isolated child envs; a Finder launch does not inherit shell variables.
- Reachability: `Not Reachable` as a supported scenario. It drives no machinery; AR-004 asks only that the design's own invariants state one order.

### MP-3 — The custom-provider readable-ID app-data migration removes shared entries in an editable instance

- Path: `custom-provider-readable-id-app-data-migration.ts` L220–237 calls `removeForConsumer` for legacy provider IDs at startup.
- Reachability: `Not Reachable` — an editable instance starts on a fresh isolated data root with no legacy custom providers.

### MP-4 — Agent shells inside the editable instance inherit the setting and start a server by hand

- Reachability: `Technically Possible but Unsupported`; the design already records the hand-started-server case as accepted and documented.


### MP-5 — A data-folder `.env` line turns editing on (DI-001)

- Initiating basis kind: `User`. Generic server Settings accepts the name (`ServerSettingsService.updateSetting` L411–440), and a person can also edit the `.env` by hand.
- Forward path: `.env` line → `AppConfig.initialize` → `dotenv.config` (`app-config.ts` L220–223) → `process.env` → (old design) `server-runtime.ts`.
- Reachability: `Reachable` (probe S-34, `evidence/implementation/DI-001-probe.log`).
- Review consequence: under round 2's design, this broke the invariant that only the launcher turns editing on. I accepted S-29's "process.env only" claim in round 1 without checking when `.env` reaches `process.env`; that miss is mine. SR-009's launch intake removes the path. Verified above.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass`. The behavior basis is confirmed, every category is at least 9.5, and no machinery rests on an unsupported premise.

## Findings

AR-001…AR-006 are resolved (see the revision record). Open, all `Low` and written-only, for implementation to fix in passing:

### AR-007 — Data contract reader column still names `process.env`

- Severity: `Low`, category 2 `Data Contract And Persisted Data`; protects UC-005, UC-003
- Problem: design-spec L133, "Launch environment" row, Read By still says "`server-runtime.ts` (reads `process.env` only)". The reader is now `test-vault-edit-intake.ts` (captures and deletes), and `server-runtime.ts` calls `launchTestVaultEditSetting()`.
- Required update: correct the row. The `secret-vault-source.ts` L17 comment ("only `server-runtime.ts` reads it, from the process environment") needs the same correction in code.

### AR-008 — Guidance does not name the DI-001 regression tests

- Severity: `Low`, category 11 `Design Walk`; protects UC-005, UC-003
- Problem: §Guidance's test list predates SR-009. DI-001 slipped through for lack of exactly this test, yet the list still names no intake test.
- Required update: add two tests.
  1. An intake unit test after `tests/unit/node-access/launch-credential-intake.test.ts`: captures, trims and deletes.
  2. A regression test: with a data-folder `.env` line and no launch value, `AppConfig.initialize` plus the intake give `testVaultEditSetting` = `undefined`. A selector-only start stays read-only, and a node without a selector still starts. The DI-001 probe is the template.

### AR-009 — Investigation-notes inventory lags one revision

- Severity: `Low`, category 1 `Use Cases And Behavior Basis`
- Problem: `investigation-notes.md` L130 lists the design as SR-008 / ARCH-REV-002 Pass; the design is now SR-009, under re-review.
- Required update: update the line.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Use Cases And Behavior Basis` | 9.5 | AR-009 (Low) |
| 2 | `Data Contract And Persisted Data` | 9.5 | AR-007 (Low) |
| 3 | `Data-Flow Spines` | 10 | — |
| 4 | `Boundary Encapsulation` | 10 | — |
| 5 | `Ownership Overlap And Reuse` | 10 | — |
| 6 | `Dependency Graph` | 10 | — |
| 7 | `Interface Boundaries` | 10 | — |
| 8 | `Shared Structures` | 10 | — |
| 9 | `Owner-To-File Mapping` | 10 | — |
| 10 | `Removal And Legacy` | 10 | — |
| 11 | `Design Walk` | 9.5 | AR-008 (Low) |

Overall: 9.9 / 10 (9.86). Every category is at or above the 9.5 bar.

## Classification

N/A (Pass).

## Recommended Recipient

`/implementation_engineer` (primary); `/solution_designer` (informational).

## Residual Risks

- **R-1:** a Docker test node may read during a write (accepted). A torn read marks that node's vault CORRUPT until it restarts.
- **Saves wait on a reader mid-statement** (`busy_timeout`).
- **Deleting a custom provider in an editable instance deletes its key for every worktree.** This is documented in TESTING.md (34faf39327).
- **A stale `AUTOBYTEUS_EDIT_TEST_VAULT=true` line in a data-folder `.env`** stays visible in generic Settings but has no effect. That is harmless, so no refusal is needed (design option B rejected for this reason).
- **Suggestion:** `secret-vault-source.ts` should import the name constant from the intake rather than re-export it.

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 9.9/10. Category 1 = 9.5 (AR-009); category 2 = 9.5 (AR-007); category 11 = 9.5 (AR-008); all others 10.
- Notes:
  - SR-009's launch intake closes DI-001 (MP-5).
  - The narrowed live-test guard matches the planned graph.
  - AR-001…AR-006 are resolved.
