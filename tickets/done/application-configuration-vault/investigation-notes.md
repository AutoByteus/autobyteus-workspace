# Investigation Notes — application-configuration-vault

## Investigation Meta

- Package identifier: `application-configuration-vault`
- Request / ticket: Project Task `autobyteus-37`
- Workspace root: `/home/autobyteus/workspace/.codex/worktrees/application-configuration-vault`
- Repository mode: `Git`
- Task worktree / branch: the path above, `codex/application-configuration-vault`
- Resolved base remote / branch / revision: `origin/personal` @ `445f5f2c9ffadb416ad7e6eafc351699389b458d` (fetched 2026-11-30)
- Finalization target remote / branch: `origin/personal`
- Bootstrap result: worktree created from the refreshed base
- Bootstrap blocker: none
- Current solution revision ID: `SR-001`
- Authorities read (requirements reading gate, 2026-11-30): `references/requirements-engineering.md`, `references/finding-the-cause.md`, `references/ticket-scope.md`, requirements/investigation/SR templates
- Investigation status: requirements investigation complete; architecture investigation below

## Initial Request And Clarifications

- Original request: Task autobyteus-37 (description in the requirements doc's status block). User's words (Ryan, 2026-11-30, relayed): the vault "can be considered as a core functionality from the platform itself"; without custom configuration on the setup page applications "will be kind of quite limited".
- Clarifications: Manager message and Task comment, 2026-11-30: Ryan paused autobyteus-36 until this Task is delivered; Lead Radar's settings are disclosure name and role, draft tone, platforms, maximum leads, optional Tavily key (secret, used by an app tool's backend, never the model).
- Constraints: no secret value to page, model, logs, notifications, exported packages; verify by evidence; no real keys in tests.

## Source Log

| Date | Type | Source | Why | Finding | Follow-Up |
| --- | --- | --- | --- | --- | --- |
| 2026-11-30 | Code | `autobyteus-application-sdk-contracts/src/manifests.ts`, `execution-resources.ts` | Manifest contract | v5 manifest: id, name, ui, backend, `executionResourceSlots`, `agentTools`; no configuration (F-01) | — |
| 2026-11-30 | Code | `autobyteus-server-ts/src/secret-management/domain/secret-id.ts`, `catalog/provider-credential-catalog.ts`, `services/secret-management-service.ts` | Vault consumers | Consumers: llm, llmMetadata, search, media, agentRuntime, providerRelay, mcpServer, integration; catalog maps consumer → SecretId and refuses unknown; status is value-free (`CONFIGURED`/`MISSING`), `resolveForUse` returns `SecretValue` (F-02) | — |
| 2026-11-30 | Code | `mcp-server-management/services/mcp-server-secret-fields.ts`, `api/graphql/converters/mcp-server-input-mapper.ts` | Closest precedent | MCP secret fields: `mcp.<uuid>` per stored value, reference kept in `mcps.json`, write-only input with keep/replace, orphan removal logged value-free (F-03) | Reuse pattern |
| 2026-11-30 | Code | `autobyteus-ts/src/secrets/secret-value.ts` | Redacting type | `SecretValue`: `toString`/`toJSON`/`inspect.custom` give `<redacted-secret>`; `revealToTrustedConsumer()` gives the value (F-04) | Backend SDK needs its own equivalent (SDK cannot depend on autobyteus-ts) — design |
| 2026-11-30 | Code + Doc | `autobyteus-web/utils/application/applicationSetupGate.ts`, `components/applications/ApplicationLaunchSetupPanel.vue`, `autobyteus-web/docs/applications.md` | Setup page and gate | Gate blocks on loading, saving, save error, dirty draft, readiness not RUNNABLE. Panel reused in the immersive Configure panel (F-05) | — |
| 2026-11-30 | Code + Doc | `sdk-contracts/src/index.ts` `ApplicationHandlerContext`; `application-engine/services/application-engine-context-capability-handler.ts`; `docs/modules/application_engine.md` | Backend access path | Context capabilities (`agentExecution`, `agentResources`, `publishedArtifacts`) are bridged worker→host; the host passes the `applicationId` it owns, not one from the worker (F-06) | New capability fits here |
| 2026-11-30 | Code | `application-engine/runtime/application-worker-supervisor.ts` l.60-72; `worker/application-worker-entry.ts` l.35; `runtime/application-engine-client.ts` l.44-46 | Log path | Worker writes every protocol frame to `process.stdout`; the host reads stdout as the protocol AND pipes it into `logs/worker.stdout.log`; host→worker frames go on stdin (not logged). So every worker→host frame (results, tool results, notifications, context-capability requests) is in the log file. Established: `Read` (F-07) | Design: secret must travel host→worker only; redaction at the worker's outbound writes. Validation proves by byte search |
| 2026-11-30 | Code + Doc | `application-packages/services/application-package-command-service.ts` l.76-107; server `docs/modules/applications.md` | Removal | Removal removes the root/registry record (and a GitHub managed install), transitions the catalog; per-app storage is not deleted; persisted-known apps become QUARANTINED (F-08) | Removal hook — design |
| 2026-11-30 | Doc | `docs/custom-application-development.md` | Packages, trust boundary | Packages are immutable bundle output; "not a sandbox guarantee" for backend code (F-09) | Docs update |
| 2026-11-30 | Code + Doc | `standalone-application-host/*`, `applications.md` Dual-Host | Standalone | Standalone uses package defaults, no setup page, own vault in `.autobyteus/standalone-data` (F-10) | FU-002 |
| 2026-11-30 | Code | `application-orchestration/stores/application-launch-override-store.ts` | Host-managed settings storage | Launch overrides live in per-app `platform.sqlite` table `__autobyteus_resource_configurations`, created on first write (F-11) | Pattern for non-secret values |
| 2026-11-30 | Code | `api/rest/application-execution-resources.ts`, `api/rest/index.ts`; `application-platform-runtime-contracts.ts` | Setup API transport | Setup page uses REST `/applications/:id/execution-resource-configurations` through the `executionResources` REST contract (F-12) | — |
| 2026-11-30 | Code | `components/applications/ApplicationIframeHost.vue`; `applicationLaunchDescriptor.ts` | Page isolation | The iframe has no `sandbox` attribute and its origin is the node's asset origin, so app page code is same-origin with the node API (F-13). Pre-existing | FU-001 |
| 2026-11-30 | Code | `compositions/build-studio-server.ts` l.428-432, `build-standalone-application-server.ts` l.19-23 | Server logs | Fastify request logging disabled (`disableRequestLogging: true`) on both hosts (F-14) | — |
| 2026-11-30 | Doc | `docs/modules/secret_management.md` | Assurance level | `LOCAL_HARDENED`: no same-user process isolation; a same-user process can read the DB and key (F-15) | ASM-001 |
| 2026-11-30 | Other | Task context `README.md` (autobyteus-36 step-1 probe) | Lifecycle of app runs | Probe passed 5/5; isolated server approach (`dist/app.js`, own data dir, `env -i`) usable for this ticket's E2E | Validation method |

## Relevant Existing Behavior And Supported Product Paths

See the requirements doc's behavior table (BEH-001…BEH-008); every current-behavior cell cites F-xx above. All configuration behavior is `No current supported behavior` (new), triggered by the manifest declaration and the Studio setup page.

## Structural And Payload Surface Inventory

### Payload Or Content Surfaces
- `application.json` (manifest), per-app `platform.sqlite`, vault `secret_entries`, worker protocol frames, REST setup payloads, worker log files.

### Structural Surfaces
- sdk-contracts (manifest types, handler context), backend SDK, devkit validator, server manifest parser, launch-configuration service and REST, engine protocol and capability handler, worker host bridge, secret catalog, package command service, web setup panel and gate.

### Potential Structural Impacts To Investigate
- API change: manifest, SDK context, REST — present.
- Persistence: new platform.sqlite table; new vault consumer — present; no migration of existing data expected.
- Security boundary: new vault consumer, worker redaction — present.
- Lifecycle: package removal hook — present.

## Runtime, Probe, Or Reproduction Findings

| Method | Scenario | Observation | Established | Implication | Evidence |
| --- | --- | --- | --- | --- | --- |
| Reading of supervisor/entry/client | Worker stdout | Protocol frames go to both the host reader and `worker.stdout.log` | Read | REQ-008 redaction must cover frames; host→worker carries the value | F-07; to be proved by E2E byte search (AC-006) |

- Temporary diagnostics: None.
- Reproduction for implementation to start from: None (new feature).

## Stakeholder And User Evidence

| Source | Need | Strength | Implication | Open Question |
| --- | --- | --- | --- | --- |
| Ryan (relayed in Task) | Apps use the vault; configuration on the setup page | Direct quote | REQ-003, REQ-005 | — |
| Lead Radar (Task comment) | Name/role, tone, platforms, max leads, optional Tavily key | Manager relay | DEC-001 kinds | — |

## Persisted Data And State Facts

- Affected: per-app `platform.sqlite` (new table), vault `secret_entries` (new entries).
- Current readers/writers: launch override store pattern; secret management service.
- Must be preserved: everything existing. Acceptable loss: secrets of removed packages.

## Product Design Request Context

- Product Design request in the current input: `Not stated`.

## Supplemental Artifact Inventory

| Artifact | Owner | Purpose | Scope | REQ/AC | Status | Approval |
| --- | --- | --- | --- | --- | --- | --- |
| Task context proposal | autobyteus-36 Solution Designer | Origin | All | — | Input | Not behavior-defining |
| Task context probe README | autobyteus-36 team | Evidence | AC-005/006 | — | Input | Evidence |
| `prototype/application-configuration-contract.prototype.test.ts` | Solution Designer | Contract prototype (DESIGN.md rule 13) | Data contract + redaction | AC-001…AC-008 | Current | Evidence; not behavior-defining |

## Assumptions, Unknowns, And Risks

| ID | Type | Description | Why | Resolution | Status |
| --- | --- | --- | --- | --- | --- |
| RSK-001 | Risk | Worker stdout is both protocol and log | Secrets could land in logs | REQ-008 + AC-006 | Open (design) |
| RSK-002 | Risk | App page same-origin with node API | Page could call config write API (and any Studio API) | FU-001 | Out of scope |
| UNK-001 | Unknown | Manifest top-level unknown key handling; reload vs re-import | Version and removal design | Architecture investigation | Open |

## Architecture Investigation Findings

Authorities read for the architecture phase (2026-11-30): `references/architecture-design.md`, `references/design-principles.md`, `references/project-documents.md`; project `DESIGN.md`; `autobyteus-server-ts/docs/design/data_migration_guideline.md` §2; `node_access_model.md`; `GLOSSARY.md`.

| ID | Source / Command | Observation | Established |
| --- | --- | --- | --- |
| A-01 | `sdk-contracts/src/application-agent-tools.ts`; devkit `application-root-validator.ts` l.5,107,126; server `application-manifest.ts` l.429,480 | Shared strict declaration parser pattern; both manifest parsers reject unknown top-level keys | Read |
| A-02 | `application-worker-entry.ts` l.35; `application-worker-supervisor.ts` l.60-72; `application-engine-client.ts` l.44-46, 170-191 | stdout = protocol + `worker.stdout.log`; stderr → `worker.stderr.log`; stdin not logged; non-JSON stdout lines ignored by the host | Read |
| A-03 | Prototype W9 (below) | Patched `process.stdout.write`/`process.stderr.write` redact exact + JSON-escaped values in frames, console, direct and Buffer writes; both log files clean | Measured |
| A-04 (R-02) | `/tmp/acv-uncaught*.mjs` probe (deleted after) | Default uncaught-exception printing bypasses a patched `stderr.write` (1 leak); an `uncaughtException` handler printing via `console.error` → 0 leaks | Measured |
| A-05 | Prototype W1-W8 | Contract walks against the real vault + SQLite all pass | Measured |
| A-06 | `application-engine-client.ts` l.259-268; `application-worker-host-bridge-client.ts` l.54-77 | Typed error `code` passthrough over the bridge exists (stream subscribe) | Read |
| A-07 | `application-catalog-transition-service.ts` l.22-28, 79-133; `application-catalog-transition-plan.ts` | Transition knows `kind` and computes `removedApplicationIds` | Read |
| A-08 | `api/security/node-route-permissions.ts` | Unlisted REST paths: owner + phone (same as execution-resource routes) | Read |
| A-09 | `create-application-orchestration-services.ts` l.154-215; `application-engine-launcher.ts` l.31-43 | Injection points for the service | Read |
| A-10 | `build-studio-server.ts` (503 lines) l.135; `start-standalone-application-host.ts` l.165, 319 | Vault runtime initialized before the application runtime is built, in both hosts | Read |
| A-11 | `ApplicationLaunchSetupPanel.vue` (534 lines) l.257-268, 294, 530 | Panel-local fetch helper; gate emitted; empty state when no slots | Read |
| A-13 | ARCH-REV-001 MP-001; prototype W10 (SR-002) | SR-001's text redaction over serialized frames breaks JSON for a secret matching a number/literal/key; the host drops the line (l.186-191) and the request hangs. Value-level frame redaction with protocol members exempt keeps frames valid for secrets `1234` and `2` | Measured (reviewer + W10) |
| A-14 | `application-platform-state-store.ts` l.145, 159, 176, 187; `application-storage-lifecycle-service.ts` l.61-66, 102-103 | `withDatabase`/`withTransaction` require the app in the catalog; `withExisting…` do not | Read |
| A-12 | `node_modules` setup: `corepack pnpm install --frozen-lockfile`; `pnpm -C autobyteus-server-ts prepare:source` (pnpm shim `/tmp/acv-bin/pnpm` → `corepack pnpm`) | Needed to run the prototype; install touched two tracked files (`autobyteus-web/docker-compose.yml`, a done-ticket log), restored with `git checkout --` | Ran |

### Contract prototype run

- File: `tickets/in-progress/application-configuration-vault/prototype/application-configuration-contract.prototype.test.ts`
- Command: copied to `autobyteus-server-ts/tests/prototype-acv/acv.test.ts`, then `env -i PATH="/tmp/acv-bin:$PATH" HOME=<mktemp> TMPDIR=/tmp corepack pnpm -C autobyteus-server-ts exec vitest run tests/prototype-acv --no-watch`; the copy was removed after the run.
- SR-002 re-run (2026-11-30, same command): 10/10 pass; W9 rewritten to the SR-002 redactor (value-level frame redaction, text pass for other writes, crash handler) and W10 added (digits-only and one-character secrets keep frames valid and routable).
- SR-001 result: 9/9 pass (W1 declare/refusals, W2 first visit, W3 save/refusals/no value in stores, W4 read/resolve/isolation, W5 rotate/clear, W6 declaration update, W7 remove + re-import, W8 removal with closed vault, W9 worker output redaction).
- Temporary diagnostics: none left; the copied test and `/tmp` probes were removed.

## Requirement Implications

- F-07 made REQ-008 a worker-boundary requirement, not only a platform-logging one.
- F-08 made DEC-006 explicit: removal deletes secrets only.
- F-10 led to DEC-008 (standalone defaults only).
- F-13/F-15 bound the threat model (ASM-001) and produced FU-001.

## Notes For Architecture Design

- Map SCN-001…SCN-009. Reuse: launch-override store pattern (F-11), MCP secret-field write-only/orphan pattern (F-03), context-capability bridge (F-06), redacting value type (F-04).
