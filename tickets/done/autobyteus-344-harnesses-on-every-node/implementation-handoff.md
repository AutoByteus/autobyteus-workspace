# Implementation Handoff

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: Large / High, so independent architecture review was selected and passed (ARCH-REV-002). After implementation the handoff rules route to Code Review (`/code_reviewer`).
- Requirements doc: [requirements-doc.md](requirements-doc.md) (SR-001, approved)
- Investigation notes: [investigation-notes.md](investigation-notes.md), probes in [probes/](probes/)
- Solution revision record: [solution-revision-record.md](solution-revision-record.md) (SR-001…SR-004)
- Design spec (required on every route): [design-spec.md](design-spec.md) (SR-003, with the SR-004 fact correction: agy switch value `true`)
- Supplemental task artifacts: [follow-ups.md](follow-ups.md), [solution-designer-handoff.md](solution-designer-handoff.md), the designer's `evidence/` probes
- Design review report: [design-review-report.md](design-review-report.md) (ARCH-REV-002, pass)
- Architecture review revision record: [architecture-review-revision-record.md](architecture-review-revision-record.md)
- Triggering rework report, revision record, or evidence, when applicable: N/A (initial implementation). The Solution Designer's SR-004 message (agy `AGY_CLI_DISABLE_AUTO_UPDATE=true`, confirm Grok's value) is applied: see Important Assumptions and IMP-18/IMP-19.

Note: `design-review-report.md` and `architecture-review-revision-record.md` show uncommitted edits in the worktree. They belong to the Architecture Reviewer and are not in my commits.

## Current Implementation Summary

- Implementation cycle: `Rework` (IR-003, CR-002 Local Fix; IR-002 fixed CR-001)
- Implementation revision record: [implementation-revision-record.md](implementation-revision-record.md)
- Current implementation revision ID: `IR-003` (IR-001 is the baseline)
- Related solution revision IDs: SR-001, SR-003, SR-004
- Related architecture-review revision IDs: ARCH-REV-001, ARCH-REV-002
- Related code-review revision IDs: CRR-001, CRR-002, CRR-003
- Related API/E2E revision IDs: API-REV-001
- Related delivery revision IDs: N/A
- Triggering finding IDs: CR-002 (fixed in `6405ebe65a`, see IR-003); CR-001 (fixed in `3260c9deb0`, see IR-002)
- Commits: CR-002 fix `6405ebe65a`; CR-001 fix `3260c9deb0`; implementation `0aa8dca914` on `codex/autobyteus-344-harnesses-on-every-node` (base `origin/personal` `76002e753d`, ticket docs up to `d9b010caa9`). This handoff, the revision record and the evidence are in the next commit. Nothing is pushed.

What it does, in one pass:

- **Node installs** (`autobyteus-server-ts/src/runtime-management/agent-runtime-installs/`). On a node with `/opt/autobyteus/system-level` (the image), the server owns `<data>/agent-runtimes/`.
  - At start (DS-001, `prepareAgentRuntimeNodeInstalls`, the first step of `buildStudioServer`) it reads `state.json`, finds the image copies on the start `PATH`, writes the five shims, and puts `bin` first on the process `PATH`.
  - Installs of different commands run at the same time (one queue per command). Each npm install has its own cache beside its staging folder, and staging is removed on every path that does not hand it on (IR-003).
  - In the background (DS-002, `reconcile`) it refreshes image references, lets a newer image copy win, drops missing folders, applies the private Node pin and prunes. Each switch is told to the status service (DS-008).
  - An update or install (C-10) goes: private Node → `.staging/` → pre-switch `--version` → version folder → shim → state → `--version` through the shim. On a failed check it rolls back and records `skipped(failedCheck)`. "Use previous" swaps active and previous and records `skipped(wentBack)`; if the previous copy does not start, it switches back and settles `failed`.
- **Installer port** `AgentRuntimeInstaller` (`agent-runtimes/agent-runtime-installer.ts`) with `UserInstalls` (today's vendor command and success rule, moved out of the status service) and `AgentRuntimeNodeInstalls`. `AgentRuntimeStatusService` applies one rule to both. It adds `VERSION_SKIPPED`, `install` (DS-009, a missing runtime on a check), `usePreviousVersion` (DS-004), the row's `previousVersion` / `skippedVersion`, the copies-changed re-check, and C-11 (what `latest` reports for a skipped version).
- **Policy** `agent-runtime-node-policy.ts`, one owner. Its pure rules are `agentRuntimeNodeFactsOf`, `installsAgentRuntimesByDefaultOf` and `checksAgentRuntimesOf`. Its process readers are `agentRuntimeInstallMode()`, `isTemporaryComputer()` (`AUTOBYTEUS_TEMPORARY_COMPUTER=1`, set by `computer-container-spec.ts` for temporary computers only) and `checksAgentRuntimes()`. The composition root passes `installMode` to the start step and `checksAgentRuntimes` to the update-notifications composition (IR-002). The `AUTO_UPDATE_AGENT_RUNTIMES` default (on for nodes with node installs) and GraphQL read the policy.
- **GraphQL (C-7):** `agentRuntimeInstallMode`, `useAgentRuntimePreviousVersion`, row `previousVersion` / `skippedVersion { version reason }`, and the new refusal codes. `checksAgentRuntimes` replaces `desktopEmbeddedNode` in the update automation settings.
- **Web:**
  - The Agent Runtimes page shows Update / Install / Use previous version from any window of a node with node installs (`showsAgentRuntimeUpdates(window, settings, installMode)`, `canUpdateHere(access, installMode)`).
  - Skipped and install texts, and a `goBackFailed` announcement (en, zh-CN).
  - The Update checks card and notification center read `checksAgentRuntimes`.
  - Generated types and the demo's unreachable list are updated.
- **Image** (`docker/Dockerfile.monorepo`, after the system marker only): the private Node 24.24.0, checked by SHA-256 per architecture; dsh from npm into `/opt/autobyteus/agent-runtimes/dsh` with a `/usr/local/bin/dsh` wrapper; and `/etc/profile.d/autobyteus-agent-runtimes.sh`, which puts the store `bin` first in login shells. The system part is byte-identical; system level 3 is unchanged.
- **Launcher:** FU-004 mounts `<node>-workspace`, and lists it in the config hash and storage text, only when the volume already exists (bash and PowerShell). FU-009 adds `AUTOBYTEUS_DOCKER_LAUNCHER_REVISION=1` and `scripts/public/docker/launcher-revision.json` (`revision`, `filesSha256`); upgrade, update and status print one notice line when the published revision is newer (3 s fetch, silent on any failure).
- **Docs:** `docs/modules/agent_runtimes.md` (new "Node Installs" section), `update_notifications.md`, `computers.md`, `deepseek_harness_runtime.md`, `docker/README.md` ("Agent Runtimes On A Node", measured sizes), `autobyteus-web/docs/settings.md`, `GLOSSARY.md`.

## Routing Classification (Mandatory)

- Task size: `Large`
- Architecture risk: `High`
- Design classification section / evidence reference: [design-spec.md](design-spec.md#task-size-and-architectural-risk-mandatory)
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale for confirmation or change: 95 files (32 of them tests), +3699/−323. The change sets the server's process `PATH` on image nodes, adds a persisted program store, turns automatic updates on by default there, and touches the image build next to the system-level contract. No escalation trigger fired: the system part is unchanged (IMP-12), every agent runtime runs from a versioned folder through a shim (IMP-17 for codex for real; unit tests with fake CLIs for all five), and U-02 (a real dsh run) is validation's.
- Selected route: `Code Review`
- Lightweight implementation self-review completed for the direct route: `Not Applicable`
- New design impact or escalation trigger: `None`

## Reviewed Behavior Implementation Trace

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-001 | Five image copies and shims; on an older image the first check installs dsh | `Dockerfile.monorepo` after-marker layer; `prepare-agent-runtime-node-installs.ts` → `AgentRuntimeNodeInstalls.open/reconcile`; `AgentRuntimeStatusService` DS-009 `install` → `startInstall` | Unit: `agent-runtime-node-installs.test.ts`, `agent-runtime-status-node-installs.test.ts`. Real: IMP-17 (shims, dsh "not installed" exit 127 shim). Image build itself: API/E2E |
| UC-002 | Same on WSL as `vncuser`; store under `/home/autobyteus/data` | Same path; the store is under `AUTOBYTEUS_DATA_DIR` | Unit as UC-001. WSL run: API/E2E (Windows) |
| UC-003 | Temporary computer: image copies, no checks or installs | `computer-container-spec.ts` `environmentOf` sets `AUTOBYTEUS_TEMPORARY_COMPUTER=1` (temporary only); policy `checksAgentRuntimes()` false; `startInstall` null | `computer-container-spec.test.ts`, `computer-manager.test.ts`, `agent-runtime-node-policy.test.ts` |
| UC-004 | Automatic update into the store, check, switch, check through the shim; roll back and skip on failure, `failed` stays on the notification | `UpdatePass` → status service `update` → `AgentRuntimeNodeInstalls.startUpdate` → `installVersion`; C-11 in `listUpdateStates` | Unit: node-installs and status tests; `agent-runtime-rollback-notifications.test.ts` (the state after the next check following a rollback, AR-001). Real: IMP-17 (codex 0.174.0 → npm latest) |
| UC-005 | Manual Update from any window of such a node | Web `showsAgentRuntimeUpdates`, `canUpdateHere`; same server path | `AgentRuntimesManager.spec.ts` (new describe, 7 tests), `ownNodeWindow.spec.ts` |
| UC-006 | Use previous version; the left version is skipped | `useAgentRuntimePreviousVersion` → status service `usePreviousVersion` → `startUsePrevious` | Unit, including "the previous copy does not start → back, `failed`". Real: IMP-17 (use previous, then the update to the skipped version is refused) |
| UC-007 | Switch on by default on image nodes; off → no installs, no automatic updates; manual Update still works | `update-automation-settings-service.ts` default from the policy; `startInstall` reads `isAutomatic` | `update-automation-settings-service.test.ts`, node-installs tests |
| UC-008 | Logins unchanged | Shims run with the user's own `HOME`; the store holds no credentials | Unchanged; ASM-001 per runtime: API/E2E |
| UC-009 | The store survives upgrades; image references refreshed; a newer image wins; a Node pin change moves JS copies | `reconcile` → `reconcileCommand`, `applyNodePin` | Unit: image refresh (DS-002) and pin change (C-6) tests. Real: IMP-17 restart (second open + reconcile keeps the state) |
| UC-010 | `<node>-workspace` only when it exists | `container-config.sh` `legacy_workspace_volume`, `ContainerConfig.ps1` `Get-LegacyWorkspaceVolume` | `test_public_docker_launcher_shared_workspace.py` (incl. the existing-node config hash test), `_state_ownership.py`; Windows smoke steps 1 and 5d (pwsh: pending) |
| UC-011 | Notice when the published launcher revision is newer | `core.sh` `launcher_revision_notice`, `Core.ps1` `Write-LauncherRevisionNotice`; `launcher-revision.json` | `test_public_docker_launcher_revision.py` (3), `_update.py` |
| UC-012 | Port selection under pwsh | Unchanged code; existing Windows smoke step 1b | Not run here (no pwsh; the image pull hung). See Not run |
| UC-013 | User installs unchanged | `UserInstalls` (the vendor command moved, same success rule); no store, no `PATH` change | `user-installs.test.ts`, status-service tests, e2e IMP-10 |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Key Files Or Areas

- Server, new: `src/runtime-management/agent-runtime-installs/*` (10 files); `src/runtime-management/agent-runtimes/agent-runtime-installer.ts`, `user-installs.ts`; `src/persistence/file/atomic-text-sync.ts`.
- Server, changed: `agent-runtime-status-service.ts`, `agent-runtime-types.ts`, `runtime-process-operation.ts`, `compositions/build-studio-server.ts`, `agent-runtime-status-composition.ts`, `update-notifications-composition.ts`, `update-automation-settings-service.ts`, `domain/settings.ts`, `api/graphql/types/agent-runtimes.ts` and `update-notifications.ts`, `computers/computer-container-spec.ts`, `computer-kept.ts`, `computer-temporary.ts`, `persistence/file/atomic-json-sync.ts`.
- Web: `components/settings/agent-runtimes/*`, `composables/settings/useAgentRuntimes.ts`, `utils/ownNodeWindow.ts`, `stores/updateAutomationStore.ts`, `updateNotificationsStore.ts`, `types/*`, `graphql/*`, `generated/graphql.ts`, localization (en, zh-CN), `demo/graphql/unreachable-operations.json`, notifications and Update checks components.
- Image: `autobyteus-server-ts/docker/Dockerfile.monorepo` (after the marker, `@@ -119,0 +120,36 @@`), `docker/README.md`.
- Launcher: `scripts/public/docker/**` and `launcher-revision.json`.
- Tests: see the Test Impact Plan; new files: `fake-node-installer.ts`, `agent-runtime-rollback-notifications.test.ts`, `user-installs.test.ts`, `agent-runtime-installs/*.test.ts`, `atomic-text-sync.test.ts`, `agent-runtime-status-node-installs.test.ts`, `test_server_docker_dsh_layer.py`, `test_public_docker_launcher_revision.py`.

## Important Assumptions

- **Self-update switches** (C-4, SR-004):
  - claude `DISABLE_AUTOUPDATER=1` is documented.
  - agy `AGY_CLI_DISABLE_AUTO_UPDATE=true`. IMP-18 confirms in the image that `1` does not stop agy's updater, while `true` logs "Auto-update disabled via environment variable" and makes no updater request.
  - grok `GROK_DISABLE_AUTOUPDATER=1`. Grok 1.0.106's own embedded docs give `=1` and treat only falsy values as unset (IMP-19).
  - codex and dsh: no switch.
  - This answers the designer's Grok question; no reply was sent separately.
- **ASM-001:** each copy reads the user's home folders. Shims change nothing about `HOME`, and agy's `HOME` is unchanged. A real sign-in per runtime is validation's.
- **Binding:** `isAutomatic` is bound in `buildStudioServer` as a closure over `UpdateAutomationSettingsService.getInstance().isAutomatic("AGENT_RUNTIME")`. It is read when an install is about to start, not at the first step, so the settings service does not have to be ready before DS-001.

## Known Risks

- **AC-012 (pwsh):** not proven in this round. There is no pwsh on this Mac, and `mcr.microsoft.com/powershell` pulls hung twice with no progress. The pwsh coverage (the Windows smoke incl. the new FU-004 steps and the `AUTOBYTEUS_DOCKER_PUBLIC_SOURCE_BASE` notice stub) runs in `.github/workflows/docker-launcher-windows.yml`, which needs a push. The PowerShell edits mirror the bash ones that pass (IMP-13).
- **Image build:** not built here. The new layer is covered hermetically (`test_server_docker_dsh_layer.py`: SHA mismatch fails before extract, unknown architecture fails before download) and by the smoke changes. A real `docker build` and the five-command smoke are API/E2E's (AC-001).
- **Store size:** ~2 GB, up to ~4 GB on each image node's data volume (measured sizes in the docker README). IMP-17's store held 606 MB after one codex update plus Node.
- **`agent-runtime-status-service.ts` is now 491 lines** (was 423), close to the 500 guardrail. See the size note below.
- **Picked-group gaps:** e2e runs IMP-09/IMP-10 ran before the agy value change (catalog line 58), which they do not read.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: `Larger Requirement`
- Reviewed root-cause classification: `No Design Issue Found` (new capability)
- Reviewed refactor decision: `No Refactor Needed` (the vendor command moved into `UserInstalls` as part of the port)
- Implementation matched the reviewed assessment: `Yes`
- If challenged, routed as `Design Impact`: `N/A`
- Evidence / notes: one port with two owners, and no install-kind `if` in the status service. The policy has one owner, read by the four readers. `PATH` is bound once at the composition root (DS-001). Module cycles: no new reciprocal folder pair (IMP-16); see the disposition below.

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`. `desktopEmbeddedNode` is replaced by `checksAgentRuntimes` everywhere (server, GraphQL, web, tests); there is no alias.
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed: `Yes`. `createProcess` left the status service, and the vendor command lives only in `UserInstalls`.
- Dead code found elsewhere, added to `follow-ups.md`: None
- Shared structures remain tight: `Yes`. `RuntimeInstallOperation`/`RuntimeInstallOutcome` are the port's only shapes, and `CopyRef`/`CommandState` are private to the store.
- Canonical shared design guidance was reapplied during implementation: `Yes`
- Deviations from a design principle decided during implementation: `None`
- Changed source implementation files stayed within proactive size-pressure guardrails: `Yes`.
  - Files over 220 lines that this change grew: `build-studio-server.ts` 432→441, `computer-temporary.ts` 228→229, `agent-runtime-status-service.ts` 423→491, `AgentRuntimeRow.vue` 211→249, `commands.sh` 396→401, `Commands.ps1` 335→340, `autobyteus-docker.sh` 269→272.
  - New: `agent-runtime-node-installs.ts` 425.
  - None crosses 500.
  - Assessed: the status-service growth is the port's new actions (install, use previous, skipped, copies-changed), which belong to its single owner. The node-installs class is one owner of the store; the layout, state, shims, private Node and package install are already split out. `AgentRuntimeRow.vue` grew by the "Use previous version" action and the skipped/install texts. No split now; if review prefers, the row's action area is the natural seam.
- Notes: module cycles (IMP-16). `runtime-management/agent-runtime-installs` joins the existing large cyclic group at depths 2 and 3 of `autobyteus-server-ts/src`.
  - It joins because group members (`compositions`, `api/graphql/types`, `update-notifications/services`) import it, and it imports group members (`agent-runtimes`, `config`, `persistence/file`, `deepseek-harness`).
  - There is no new reciprocal pair, and no edge points back into `agent-runtime-installs` from the modules it imports.
  - Disposition: accepted as part of the FU-003 group (out of scope per the reviewer); removing it needs FU-003.

## Persisted Data Transition Check (When Applicable)

- Approved decision: `Discard or Rebuild`
- Design-spec decision reference: [design-spec.md](design-spec.md#persisted-data--state-transition-decision-mandatory-when-persisted-data-may-be-affected)
- Implementation follows the approved decision without an unapproved migration or version-specific runtime fallback: `Yes`
- Direct-use evidence or discard/rebuild result: a missing or unreadable `state.json` reads as empty, the image copies become active and unreferenced store copies are pruned (unit tests on the state codec and `open`). IMP-17 shows the state surviving a restart. The `AUTO_UPDATE_AGENT_RUNTIMES` key is unchanged; only its default differs by node kind.
- Migration implementation and focused checks: N/A
- Deviation from the reviewed transition decision: `None`

## Environment Or Dependency Notes

- Web vitest needs `NUXT_TEST=true`, and a fresh worktree needs `pnpm -C autobyteus-web exec nuxi prepare` first.
- `tests/e2e/runtime/runtime-management/agent-runtimes-running-agents.e2e.test.ts` needs `pnpm -C autobyteus-server-ts test:integration:prepare` (Brief Studio package) first.
- Integration prepare and the demo build leave untracked `dist/` folders in `autobyteus-application-devkit`, `autobyteus-application-frontend-sdk` and `applications/brief-studio`. They are not committed.
- `launcher-revision.json`'s `filesSha256` must be recomputed whenever any launcher file changes; `test_public_docker_launcher_revision.py` fails otherwise.
- The image's private Node pin and its two SHA-256 values live in `private-node.ts` and in the Dockerfile ARG/sha lines; `node-installs-files.test.ts` keeps them equal.

## Deviations From The Plan

- `test_public_docker_launcher_ports_pwsh.py` was not added. The Windows smoke's step 1b (`new-container` with 0, 1 and 2 nodes, three different ports, under pwsh in the Windows workflow) already proves AC-012, and a pytest wrapper would duplicate it. The Windows smoke gained the FU-004 checks (step 1 and 5d) and a dead `AUTOBYTEUS_DOCKER_PUBLIC_SOURCE_BASE` so the FU-009 fetch stays offline.
- Added a `goBackFailed` page announcement ("{{name}} could not go back to its previous version.") so a failed "Use previous version" is announced like the other failures. This is a text addition within C-7's failed outcome; no new state.
- Tests: the node-installer fake moved to `tests/unit/runtime-management/agent-runtimes/fake-node-installer.ts`, shared by the status tests and the new rollback-notifications test.

## Test Impact Plan

From [TEST-CATALOG.md](../../../TEST-CATALOG.md), against the design spec's Target Subsystem / File Mapping.

Picked groups:

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `runtime-management` | Status service, the installer port, `UserInstalls`, the new `agent-runtime-installs/` capability, GraphQL C-7, the Agent Runtimes settings page and `useAgentRuntimes` | 5 (GraphQL `AgentRuntime` and operation kinds) |
| `updates` | Settings default and `checksAgentRuntimes` (replaces `desktopEmbeddedNode`), the update-notifications gate, the Update checks card, the automation store, DS-005 after a rollback | 3 (a field replaced), 5 |
| `computers` | `computer-container-spec.ts` `environmentOf` adds `AUTOBYTEUS_TEMPORARY_COMPUTER=1` | — |
| `server-lifecycle` | `build-studio-server.ts` first step, `compositions/*`, `persistence/file/atomic-text-sync.ts` | 9 (startup order, server composition) |
| `migrations` | Named by kind 9; no stored shape changes, `state.json` is new data | 9 |
| `projects` | Named by kind 9 (startup e2e build the studio server) | 9 |
| `remote-collaboration` | `ownNodeWindow.ts` `showsAgentRuntimeUpdates` (its spec lives in this group); kind 9 startup e2e | 3, 9 |
| `app-runtime` | Named by kind 9 (application hosts built on the studio composition) | 9 |
| `web-shell` | Localization catalogs (`agentRuntimesSettings` en and zh-CN, Update checks texts); `NotificationCenter.automation.spec.ts` reads `desktopEmbeddedNode` | 3 |
| `build-release` | `docker/Dockerfile.monorepo` (after the marker), docker README, `scripts/public/docker/**` launcher, `scripts/tests/*` (smoke five commands, launcher FU-004/FU-009/FU-006) | — |
| `others` | Always run; architecture boundary tests read `buildStudioServer` | — |

Unaffected areas:

- Strategies, resolvers, availability rules and launch readiness are unchanged (the design keeps every `strategies/*.ts` and resolver; command names still resolve through `PATH`), and no test in these groups constructs the status service or the installer (search below): `autobyteus-runtime`, `codex-runtime`, `claude-runtime`, `antigravity-runtime`, `acp-runtime`, `grok-runtime`, `deepseek-runtime`, `runtime-switch`, `app-config`.
- No run, tool, stream, history, memory, file, definition, team, org, application or provider code changes: every other group.
- `settings`: the Update checks card's tests live in `updates`; no server-settings, personal-settings or profile code changes.

Search (tests only; `tickets/` and generated files excluded):

| Name Or Owner | Command | Tests Found |
| --- | --- | --- |
| `desktopEmbeddedNode` (replaced by `checksAgentRuntimes`) | `rg -l desktopEmbeddedNode` over test files | server e2e `update-notifications/agent-runtime-update-notifications.e2e.test.ts`, `update-notifications/update-notifications-live.e2e.test.ts`; unit `api/graphql/updates/update-notifications-schema.test.ts`, `update-notifications/update-automation-settings-service.test.ts`; web `components/notifications/__tests__/NotificationCenter.automation.spec.ts`, `components/settings/__tests__/updates/UpdateChecksCard.githubWait.spec.ts`, `UpdateChecksCard.spec.ts`, `stores/__tests__/updates/updateAutomationStore.spec.ts`, `utils/__tests__/remote-collaboration/ownNodeWindow.spec.ts` |
| `AgentRuntimeStatusService` (constructor gains the installer; `createProcess` leaves) | `rg -l AgentRuntimeStatusService` | `unit/runtime-management/agent-runtimes/agent-runtime-status-fixtures.ts`, `agent-runtime-status-service.test.ts`, `agent-runtime-update-automation.test.ts`; `unit/api/graphql/runtime-management/agent-runtimes-resolver.test.ts`; `unit/compositions/update-notifications-composition.test.ts`; e2e `update-notifications/agent-runtime-update-notifications.e2e.test.ts` |
| `composeAgentRuntimeStatus` | `rg -l composeAgentRuntimeStatus` | `unit/api/graphql/runtime-management/agent-runtimes-resolver.test.ts` |
| `isAutomatic` (absent → policy default) | `rg -l isAutomatic` | `unit/update-notifications/update-automation-settings-service.test.ts`, `update-pass.test.ts`, `update-check-request-budget.test.ts`; `unit/compositions/update-notifications-composition.test.ts` |
| `buildStudioServer` (new first step) | `rg -l buildStudioServer` | `architecture/others/application-framework-boundaries.test.ts`, `e2e-node-credential-paths.test.ts`, `studio-start-declares-mcp-startup-load.test.ts`; `e2e/helpers/studio-runtime-test-server.ts`; `unit/compositions/studio-application-profile-order.test.ts`, `studio-file-watch-exit.test.ts`, `studio-preclose-order.test.ts`; `unit/migrations/server-runtime-app-data-migration-gate.test.ts`; fixtures `codex-native-multi-agent-system.mjs`, `project-mutation-http-node.mjs` |
| `environmentOf` | `rg -l environmentOf` | `unit/computers/computer-container-spec.test.ts` |
| `writeAtomicJsonSync` (body moves to `writeAtomicTextSync`) | `rg -l writeAtomicJsonSync`, `rg -l persistence/file` over tests | no direct test; users' tests `unit/memory-sync/memory-hub-*`, `unit/mcp-server-management/file-provider.import.test.ts`, `app-data-migrations/project-task-titles/*` |
| `AGENT_RUNTIME_*` refusal codes (new ones added) | `rg -l AGENT_RUNTIME_` | e2e `runtime/runtime-management/agent-runtimes-graphql.e2e.test.ts`, `-running-agents.e2e.test.ts`, `-sign-in-before-check.e2e.test.ts`; resolver and status-service unit tests |
| `showsAgentRuntimeUpdates`, `canUpdateHere`, `offersUpdate` | `rg -l` | `utils/__tests__/remote-collaboration/ownNodeWindow.spec.ts`; `components/settings/agent-runtimes/__tests__/AgentRuntimesManager.spec.ts`; `composables/settings/__tests__/useAgentRuntimes.readOnly.spec.ts`; `localization/messages/__tests__/agentRuntimesSettingsCatalog.spec.ts` |
| Launcher `container-config` / `ContainerConfig`, workspace volume | `rg -l 'container-config\|ContainerConfig\|-workspace' scripts/tests` | `test_public_docker_launcher_shared_workspace.py`, `test_public_docker_launcher_access_code.py` (others: release workflow tests, unrelated `-workspace` text) |
| Image commands, system level | `rg -l 'system-level'`, smoke | `scripts/tests/server_docker_cli_smoke.py`; `architecture/build-release/server-package-contents.test.ts`; `scripts/tests/test_server_package_release.py`; `docker/starter/tests/*` |

Coverage decisions:

| Test Path Or Case | Group | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| `unit/runtime-management/agent-runtimes/agent-runtime-status-fixtures.ts` | runtime-management | Needs Update | DS-003 | Builds the service with a fake installer instead of `createProcess` |
| `unit/runtime-management/agent-runtimes/agent-runtime-status-service.test.ts` | runtime-management | Needs Update | AC-004, AC-006, C-11 | Same update behavior through the port; add VERSION_SKIPPED, use previous, DS-009 install, DS-008 re-check, row previous/skipped |
| `unit/runtime-management/agent-runtimes/user-installs.test.ts` | runtime-management | Add | UC-013 | Vendor command and its success rule, moved from the status service |
| `unit/runtime-management/agent-runtime-installs/*.test.ts` | runtime-management | Add | AC-001…AC-007, AC-009, C-1…C-6, C-10 | State codec (key set), shim text, catalog pin vs engine ranges, private Node lifecycle and pin change, image refresh, update/install/use previous with fake CLIs, policy |
| `unit/api/graphql/runtime-management/agent-runtimes-resolver.test.ts` | runtime-management | Needs Update | C-7 | New fields, mutation, install mode, refusal codes |
| `e2e/runtime/runtime-management/agent-runtimes-*.e2e.test.ts` | runtime-management | Still Valid (run) | AC-013 | User installs path through GraphQL unchanged |
| `components/settings/agent-runtimes/__tests__/AgentRuntimesManager.spec.ts` | runtime-management | Needs Update | AC-005, AC-006, UC-005 | Use previous version, install and skipped texts, update from any window on NODE |
| `composables/settings/__tests__/useAgentRuntimes.readOnly.spec.ts` | runtime-management | Still Valid (run) | — | Reads the page's data |
| `unit/update-notifications/update-automation-settings-service.test.ts` | updates | Needs Update | AC-007, C-8 | Default from the policy; `checksAgentRuntimes` |
| `unit/api/graphql/updates/update-notifications-schema.test.ts` | updates | Needs Update | C-7 | Field replaced |
| `e2e/update-notifications/agent-runtime-update-notifications.e2e.test.ts` | updates | Needs Update | AC-005, DS-005 | Field replaced; add the notification state at and after the next check following a rollback |
| `e2e/update-notifications/update-notifications-live.e2e.test.ts` | updates | Needs Update | — | Field replaced |
| `unit/update-notifications/update-pass.test.ts`, `update-check-request-budget.test.ts` | updates | Still Valid (run) | DS-005 | Pass unchanged |
| web `UpdateChecksCard*.spec.ts`, `updateAutomationStore.spec.ts`, `NotificationCenter.automation.spec.ts` | updates, web-shell | Needs Update | C-7 | Field replaced |
| `utils/__tests__/remote-collaboration/ownNodeWindow.spec.ts` | remote-collaboration | Needs Update | UC-005 | `showsAgentRuntimeUpdates(window, settings, installMode)` |
| `unit/compositions/update-notifications-composition.test.ts` | server-lifecycle | Needs Update | C-8 | Gate from the policy |
| `unit/compositions/studio-*.test.ts`, `architecture/others/*` | server-lifecycle, others | Still Valid (run) | DS-001 | New first step; none asserts the full step list unless found failing |
| `unit/persistence/file/atomic-text-sync.test.ts` | server-lifecycle | Add | C-4 | Mode, atomic replace, temp removed |
| `unit/computers/computer-container-spec.test.ts` | computers | Needs Update | AC-003, C-8 | Temporary flag for a temporary computer only |
| `localization/messages/__tests__/agentRuntimesSettingsCatalog.spec.ts` | web-shell | Still Valid (run) | — | Catalog parity en / zh-CN for the new texts |
| `scripts/tests/server_docker_cli_smoke.py` | build-release | Needs Update | AC-001 | Five commands |
| `scripts/tests/test_public_docker_launcher_shared_workspace.py`, `_access_code.py` | build-release | Needs Update | AC-010 | Mount, config-hash line and storage line only when the volume exists |
| `scripts/tests/test_public_docker_launcher_revision.py` | build-release | Add | AC-011, C-9 | Constant = file, hash current, notice |
| `scripts/tests/test_public_docker_launcher_ports_pwsh.py` | build-release | Add → not added (see Deviations) | AC-012 | Port selection under pwsh is already the Windows smoke's step 1b (`scripts/tests/windows/launcher-access-code-smoke.ps1`, run under pwsh by `.github/workflows/docker-launcher-windows.yml`); a second copy would duplicate it |
| `node scripts/server-package/check-system-level.mjs` | build-release | Still Valid (run) | T-1 | Level 3 unchanged |
| migrations, projects, app-runtime groups | migrations, projects, app-runtime | Still Valid (run) | — | Kind 9; no code of theirs changes |

- Selected to run: IMP-00 (the picked files), IMP-01…IMP-19; CR-001 round: IMP-20…IMP-23; CR-002 round: IMP-24…IMP-28.

## Checks Run

Evidence is in [evidence/implementation/](evidence/implementation/). Each file starts with a header giving the command, commit, environment and date. Long logs are kept as excerpts; the full logs were not committed. "Commit Tested" `0aa8dca914` means that commit, or the working tree before it with the same content in every file the check reads, as each header states.

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-00 | Picked groups from TEST-CATALOG.md, listed per runner | d9b010caa9 tree + new tests | macOS | — | Test Impact Plan | — | `IMP-00-picked-test-files.txt` | per-group file lists |
| IMP-01 | `pnpm -C autobyteus-server-ts typecheck` | 0aa8dca914 | macOS 26.5.2 arm64, Node 22.23.1 | server src + tests | all | Pass | `IMP-01-server-typecheck.log` | `production errors: 0; test-file errors: 848 in 275 files (baseline 848 in 275 files)` |
| IMP-02 | `pnpm -C autobyteus-web typecheck` | 0aa8dca914 | same | web | C-7, UC-005 | Pass | `IMP-02-web-typecheck.log` | `production errors: 0; test-file errors: 85 in 35 files (baseline 85 in 35 files)` |
| IMP-03 | `pnpm -C autobyteus-web codegen:check`; server `tracked-imports.test.ts` + `web-generated-graphql-current.test.ts` | 0aa8dca914 | same | GraphQL schema ↔ web generated types | C-7 | Pass | `IMP-03-graphql-generated-current.log` | `Test Files  2 passed (2)` |
| IMP-04 | `mobileBuildChecks.spec.ts`; `autobyteus-ios/scripts/prepare-demo-web.sh --build` | 0aa8dca914 | same | demo operation coverage | C-7 | Pass | `IMP-04-demo-coverage-and-build.log` | `The demo answers all 277 compiled operations` |
| IMP-05 | Web focused: agent-runtimes, ownNodeWindow, updates, notifications, composables | 0aa8dca914 | same | web page, store, utils | UC-005, UC-006, UC-007, AC-005, AC-006 | Pass | `IMP-05-web-focused.log` | `Tests  116 passed (116)` |
| IMP-06 | Picked `web-nuxt` (194 files) | 0aa8dca914 | same, `--maxWorkers=2` | web | all web | Pass | `IMP-06-web-nuxt-picked.log` | `Test Files  193 passed \| 1 skipped (194)`, `Tests  1394 passed \| 2 skipped` |
| IMP-07 | Picked `web-electron` (23 files) | 0aa8dca914 | same | electron main | `desktopEmbeddedNode` readers | Pass | `IMP-07-web-electron-picked.log` | `Tests  295 passed (295)` |
| IMP-08 | Picked `server-unit` (vitest collected 404 files); computers files rerun on the commit | 0aa8dca914 | same, `--maxWorkers=4` | server | UC-001…UC-009, UC-013, C-1…C-11 | Pass (see note) | `IMP-08-server-unit-picked.log` | picked: `2 failed \| 402 passed (404)`. The two were `computer-manager.test.ts` (expected env lacked the new flag; fixed) and `tracked-imports.test.ts` (new files untracked before the commit). Rerun: `Tests  43 passed (43)`; tracked-imports passes in IMP-03 |
| IMP-09 | e2e `tests/e2e/update-notifications` under `env -i`, temp HOME | 0aa8dca914 content except the agy value | same | update pass, notifications, runtime source | AC-005 (DS-005), UC-007 | Pass | `IMP-09-e2e-update-notifications.log` | `Tests  15 passed (15)` |
| IMP-10 | e2e `tests/e2e/runtime/runtime-management` under `env -i`; running-agents after `test:integration:prepare` | same as IMP-09 | same | GraphQL agent runtimes, user installs | UC-013, AC-013 | Pass | `IMP-10-e2e-runtime-management.log` | first run `1 failed \| 4 passed \| 1 skipped` (running-agents: Brief Studio package missing); after prepare `Test Files  1 passed (1)`; the skip is the live-gated `available-agent-runtimes-live-agents` |
| IMP-11 | e2e `tests/e2e/shutdown`, `startup/data-folder-state-locations` under `env -i` | 0aa8dca914 | same | studio server start/stop with the new first step | DS-001 | Pass | `IMP-11-e2e-server-lifecycle.log` | `2 passed \| 2 skipped (4)` (busy-run-stop-now, native-standalone-host-shutdown skip by their own gates) |
| IMP-12 | `node scripts/server-package/check-system-level.mjs`; Dockerfile hunk list | 0aa8dca914 | same | image system part | T-1, AC-008 | Pass | `IMP-12-system-level.log` | `System level 3: the system part is unchanged (09a0a182…)`; only hunk `@@ -119,0 +120,36 @@`, below `118:# ---- end of the system part` |
| IMP-13 | Picked `scripts-python` (25 files: launcher, docker build context, CLI install, dsh layer, revision, release) | 0aa8dca914 | same | launcher bash, Dockerfile layer, smoke | UC-010, UC-011, AC-001, AC-009, AC-010, AC-011 | Pass | `IMP-13-scripts-python-picked.log` | `283 passed, 3 skipped` (the 3 need pwsh) |
| IMP-14 | `pnpm -C autobyteus-server-ts test:starter` | 0aa8dca914 | same | starter (C4 contract) | T-1 | Pass | `IMP-14-starter.log` | `# fail 0` |
| IMP-15 | `node --test` picked node-test, scripts-node, server package; base comparison for `docker/wsl/tests/start.test.mjs` | 0aa8dca914; base d9b010caa9 | same | node scripts | — | Pass (9 pre-existing failures, follow-up FU-004, urgent) | `IMP-15-node-test-picked-and-wsl-base.log` | `# pass 318`, `# fail 9`, all 9 in `docker/wsl/tests/start.test.mjs`; on base the same file: `# fail 9` (macOS, unrelated) |
| IMP-16 | `pnpm check:module-cycles --ticket`; `check_repository_artifact_hygiene.py`; `check_licensing.py`; `pnpm check:test-catalog` | 0aa8dca914 | same | repository gates | — | Pass | `IMP-16-repository-gates.log` | `result: no new reciprocal folder pair (exit 0)`; review findings: disposition in the Legacy check notes; `Repository artifact hygiene check passed.`; `Licensing is consistent.`; `3598 test files in 65 groups … OK` |
| IMP-17 | Real `AgentRuntimeNodeInstalls` (bundled from the worktree) in a throwaway `autobyteus-server:beta` container, fresh data folder, real npm registry and nodejs.org | 0aa8dca914 | linux-arm64 container, Node 22.23.5 | store, shims, private Node, npm install, update, use previous, skip, restart | UC-001, UC-004, UC-006, UC-009, C-1, C-2, C-4, C-6, C-10 | Pass | `IMP-17-real-node-installs-t1.log` | `update outcome {"result":"installed","version":"0.177.4"}`; shim `exec '/tmp/t1-data/agent-runtimes/node/24.24.0/bin/node' …codex/0.177.4/…`; `update to the skipped version {"result":"failed","error":"Version 0.177.4 was skipped on this node: you went back from it."}`; `after restart: codex through shim 0.174.0` |
| IMP-18 | agy self-update switch probe in a `--network none` beta container with a CONNECT-logging proxy | N/A (image binary) | container, agy 1.5.26 | catalog `selfUpdateSwitch` for agy | C-4, SR-004 (U-05) | Pass | `IMP-18-agy-switch-u05.log` | without/with `=1`: `CONNECT antigravity-cli-auto-updater-…`; with `=true`: `Auto-update disabled via environment variable AGY_CLI_DISABLE_AUTO_UPDATE`, no updater CONNECT. Sign-in URLs redacted |
| IMP-19 | grok switch probe and the binary's embedded docs | N/A (image binary) | container, grok 1.0.106 | catalog `selfUpdateSwitch` for grok | C-4 | Pass | `IMP-19-grok-switch.log` | `GROK_DISABLE_AUTOUPDATER=1`; falsy values `0`, `false`, `off`, `no`, empty count as unset |

| IMP-20 | CR-001: resolver, composition, node-installs, update-notifications and agent-runtimes unit tests | 3260c9deb0 | macOS 26.5.2 arm64, Node 22.23.1 | policy, start step, composition, resolver | C-8, C-7 | Pass | `IMP-20-cr001-unit.log` | `Test Files  23 passed (23)`, `Tests  245 passed (245)` |
| IMP-21 | CR-001: `pnpm -C autobyteus-server-ts typecheck`; `tests/unit/compositions`, `tests/architecture/others`, the migration-gate test | 3260c9deb0 | same | composition root, `buildStudioServer` readers | DS-001 | Pass | `IMP-21-cr001-typecheck-compositions-architecture.log` | `production errors: 0; test-file errors: 848 in 275 files (baseline 848 in 275 files)`; `Tests  145 passed (145)` |
| IMP-22 | CR-001: e2e shutdown, startup data-folder, update-notifications under `env -i` | 3260c9deb0 | same | studio server start, notifications gate | DS-001, DS-005 | Pass | `IMP-22-cr001-e2e-lifecycle-updates.log` | `Tests  18 passed \| 3 skipped (21)` (skips: own gates) |
| IMP-23 | CR-001: `pnpm check:module-cycles --ticket` | 3260c9deb0 | same | module graph | — | Pass | `IMP-23-cr001-module-cycles.log` | `result: no new reciprocal folder pair (exit 0)`; same 3 review findings as IMP-16 (disposition unchanged, confirmed by CRR-001 C-01) |
| IMP-24 | CR-002: agent-runtime-installs, agent-runtimes, update-notifications unit tests | 6405ebe65a | macOS 26.5.2 arm64, Node 22.23.1 | node installs, package install | C-10, DS-009, AC-001, AC-004 | Pass | `IMP-24-cr002-unit.log` | `Test Files  21 passed (21)`, `Tests  240 passed (240)` |
| IMP-25 | CR-002: the new tests over the old source (3260c9deb0) | old source | same | the defect | CR-002 | Fails as expected (red) | `IMP-25-cr002-red-on-old-source.log` | `× two installs of different commands at once each use their own npm cache…` (`expected … not to be …`, one shared cache); `× an install that throws leaves no staging folder behind…` (`expected [ 'codex-YUBLuq' ] to deeply equal []`) |
| IMP-26 | CR-002: `pnpm -C autobyteus-server-ts typecheck` | 6405ebe65a | same | server | — | Pass | `IMP-26-cr002-typecheck.log` | `production errors: 0; test-file errors: 848 in 275 files (baseline 848 in 275 files)` |
| IMP-27 | CR-002: runtime-management, GraphQL runtime-management, compositions, architecture/others, update-notifications | 6405ebe65a | same | server | — | Pass | `IMP-27-cr002-wide-unit.log` | `Test Files  79 passed (79)`, `Tests  617 passed (617)` |
| IMP-28 | CR-002: `pnpm check:module-cycles --ticket` | 6405ebe65a | same | module graph | — | Pass | `IMP-28-cr002-module-cycles.log` | `result: no new reciprocal folder pair (exit 0)` |
- Base merged this round: `No` (no merge or rebase; base `origin/personal` `76002e753d`. `check:module-cycles` reports target `origin/personal` = `86b9de4161`, newer than the base: the integration check against it is delivery's)

- Not run, and why:
  - pwsh (AC-012, and the PowerShell side of AC-010/AC-011): no pwsh here and the PowerShell image pull hung twice; the Windows workflow needs a push. Left to API/E2E or the workflow run.
  - `docker build` of the image and `server_docker_cli_smoke.py` against it (AC-001, AC-009): a heavy build left to API/E2E's isolated node.
  - Picked `server-integration` (35), `web-probe` (31), the live-gated e2e of `migrations`, `projects`, `remote-collaboration` and `computers`: left to API/E2E. `web-linux-install` (13, Linux only, untouched Go code).
  - U-02 (a full real dsh run) and per-runtime sign-ins (ASM-001): validation, and only after asking the founder.
- Observed during the work: one early server-unit run was ended by a SIGTERM whose source I did not identify. The files were then run singly, and every run listed above completed.

## Frontend Rendered-Result Check (When Applicable)

- Affected surfaces / journeys: Settings → Agent Runtimes (row actions Update / Install / Use previous version, skipped and install texts, announcements), Settings → Update checks card (node texts), notification center (agent runtime kind via `checksAgentRuntimes`).
- Approved UI/UX, interaction, requirement, or design references: design-spec C-7 and UC-005/UC-006; requirements AC-005, AC-006.
- Existing design system, shared components, and adjacent product surfaces reviewed: the row reuses the existing action button, progress line and announcement patterns of `AgentRuntimeRow.vue` / `AgentRuntimesManager.vue`; no new component or style.
- Testing guideline or development / preview instructions and rendered surface used: component tests mount the real page with the store and GraphQL mocked (IMP-05/IMP-06); the demo build compiles the page (IMP-04). TESTING.md assigns renderer journeys to browser probes, which need a probe-owned stack.
- States, layouts, viewports, and interactions inspected: in component tests, remote Update with the install hint, status-only note, install running/succeeded/failed, use previous → skipped `wentBack`, skipped `failedCheck` with no Update, failed go-back announcement, use previous inert while agents run.
- Visual or interaction issues found and corrected: none found in the mounted DOM.
- Remaining unverified: no screenshot of the rendered page in a browser in this round (load above 12 most of the session). A browser-probe or real-window look at the Agent Runtimes page on a node-installs node is left to API/E2E.

## Downstream Coverage Hints / Suggested Scenarios

- A new image built from this commit on an isolated Docker node:
  - `dsh --version`, the five commands on `PATH`, and the private Node at `/opt/autobyteus/agent-runtimes/node`;
  - a login shell's `PATH` starts with `/home/autobyteus/data/agent-runtimes/bin`;
  - the Agent Runtimes page lists five;
  - `server_docker_cli_smoke.py`.
- An older image (the current beta) with the new server package: the first check installs dsh into the store, and the row shows `INSTALL` running, then the version (DS-009).
- Updates and rollback:
  - A forced update of one runtime, then "Use previous version" from a remote window, then the next background check: no reinstall, no new notice (C-11).
  - A broken version, made with a fake registry or by corrupting the staging copy: it rolls back, `AUTO_FAILED` stays after the next pass, and a newer version replaces it.
- The node kinds:
  - A temporary computer: `AUTOBYTEUS_TEMPORARY_COMPUTER=1`, no checks, no installs.
  - A kept computer behaves like a Docker node.
  - Mac desktop (user installs): page unchanged, no store, no `PATH` change.
- Launcher:
  - `new-container` creates no `<node>-workspace`;
  - an existing node keeps its mount and config hash (no recreate on upgrade);
  - upgrade/update/status print the revision notice when the published `launcher-revision.json` is newer, and nothing offline.
- Windows: the Windows workflow (pwsh smoke incl. FU-004 steps), and the WSL node as `vncuser` (UC-002).

## API / E2E / Executable Coverage Investigation And Execution Still Required

- AC-001, AC-002, AC-003, AC-008, AC-009: image build and real nodes (Docker, WSL, computers), isolated with test data only, never the founder's nodes, containers or volumes.
- AC-004, AC-005, AC-006, AC-007: server e2e through GraphQL on a node with node installs (the unit level and IMP-17 cover the mechanism).
- AC-010, AC-011, AC-012: the PowerShell side under pwsh.
- U-02 (a real dsh run) and per-runtime sign-ins: only with the founder's consent; provider keys only from the test vault.
