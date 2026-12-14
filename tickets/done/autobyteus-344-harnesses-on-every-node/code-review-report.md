# Code Review Report

## Review Round Meta

- Review Entry Point: `Implementation Review` (round 4, targeted delta of the CR-002 fix). Round 3 was `API/E2E Failure-Origin Review`; rounds 1–2 `Implementation Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md` (SR-001 approved, SR-002 wording)
- Investigation Notes Reviewed As Context: `investigation-notes.md` (F-01…F-21 as cited by the design)
- Solution Revision Record Reviewed As Context: `solution-revision-record.md` (SR-001…SR-004)
- Design Spec Reviewed As Context: `design-spec.md` (SR-003 with the SR-004 agy correction)
- Supplemental Task Artifacts Reviewed As Context: `follow-ups.md` (FU-001…FU-004), `probes/` (as cited)
- Relevant Solution Revision IDs: SR-003, SR-004
- Design Review Report Reviewed As Context: `design-review-report.md` (ARCH-REV-002, Pass)
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: ARCH-REV-001, ARCH-REV-002
- Implementation Handoff Reviewed As Context: `implementation-handoff.md`
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: IR-001, IR-002, IR-003
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-004`
- Current Review Round: 4
- Review Scope: `Targeted Delta Review`. Delta `fbcb691ea7..101dad6637`: the fix `6405ebe65a` touches only CR-002's files (`agent-runtime-node-installs.ts`, `runtime-package-install.ts`, `node-installs-layout.ts`), their tests and the module doc; evidence in `101dad6637`. No spine, port, data contract or other owner changed. Round 3 was failure-origin, round 2 a `Targeted Delta Review`, round 1 a `Full Review`
- Review Scope Evidence (round >1): delta `0252c3b306..9eb7b53e5b`. Source changes are only in CR-001's file (`agent-runtime-node-policy.ts`), its two consumers' inputs (`prepare-agent-runtime-node-installs.ts`, `update-notifications-composition.ts`) and the composition root that now passes them (`build-studio-server.ts`, 2 lines), plus three tests. No spine, data shape or other owner changed; no fix layered on a fix.
- Trigger: round 1, IR-001; round 2, IR-002 (the Local Fix for CR-001)
- Prior Review Round Reviewed: 1 (CRR-001, Fail, CR-001)
- Latest Authoritative Round: 2
- Coverage Investigation / Execution Coverage Report / API/E2E Revision Record (round 3): `api-e2e-execution-coverage-report.md`, `api-e2e-revision-record.md` (API-REV-001, Fail); code under test `3260c9deb0`, report commit `fbcb691ea7`
- Delivery Revision Record: N/A
- Failing Case IDs (round 3): API-10 (AC-001, AC-004) and API-05 NI-02 (AC-004); UC-001, UC-004, REQ-003, REQ-005, C-10
- Exact Failing Commands / Execution Mode (round 3):
  - server package: `docker buildx build -f autobyteus-server-ts/docker/Dockerfile.monorepo --target server-package --platform linux/arm64 --output type=local,dest=<dir> .`
  - `RUN_NODE_INSTALLS_CONTAINER_E2E=1 NODE_INSTALLS_CONTAINER_SERVER_PACKAGE=<dir> pnpm exec vitest run tests/e2e/runtime/runtime-management/agent-runtime-node-installs-container.e2e.test.ts --no-watch`
  - `autobyteus/autobyteus-server:beta`, linux/arm64, real npm and vendor sources
- Failure Evidence Paths (round 3): `evidence/api-e2e/API-10-concurrent-installs-enotempty.json`, `API-10-manual-retry.txt`, `API-10-staging-leftovers.txt`, `API-10-codex-isolated-install.txt`, `API-05-run3-cases/NI-02.json`

Code: worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-344-harnesses-on-every-node`, branch `codex/autobyteus-344-harnesses-on-every-node`, implementation commit `0aa8dca914`; docs and evidence in `c95245a9c6`, `576f293522`, `0252c3b306`. Base `origin/personal` `76002e753d`.

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: None. It changes the server's process `PATH` on image nodes, adds a persisted program store, turns automatic updates on there and changes which nodes check runtimes.

## Review Scope

- Changed implementation and behavior reviewed:
  - the new `runtime-management/agent-runtime-installs/` capability (10 files);
  - the installer port and `UserInstalls`, and the status service's changes;
  - the policy, its readers and the settings default;
  - GraphQL C-7, the computers' temporary flag, and the atomic text write;
  - the web page, the Update checks card and their stores and utilities;
  - the image layer after the system marker;
  - the bash and PowerShell launchers (FU-004, FU-009).
- Files / areas reviewed: every non-generated file of `0aa8dca914`. `generated/graphql.ts` and the demo list were covered by the recorded checks IMP-03 and IMP-04.
- Explicit exclusions: documentation prose beyond the docs-impact check.
- Round 2:
  - `setAgentRuntimeNodeFactsForTests` is gone, and no `…ForTests` export remains in `agent-runtime-installs/`; `src` holds the 37 pre-existing ones of FU-005.
  - The policy's rules are pure functions (`agentRuntimeNodeFactsOf`, `installsAgentRuntimesByDefaultOf`, `checksAgentRuntimesOf`). The cached reader and the public readers call them, so each has a production caller.
  - `prepareAgentRuntimeNodeInstalls` takes `installMode`, and `composeUpdateNotifications` takes `checksAgentRuntimes`. `buildStudioServer` reads both from the policy; it is the only caller of each. `update-notifications-composition.ts` no longer imports the policy.
  - Behavior is identical: the same marker, flag and rules.
  - The three test files now pass the inputs directly or test the pure rules. The resolver test mocks the policy module.
  - IMP-20…IMP-23 read, not rerun: affected unit tests 245 passed; typecheck PASS at baseline; compositions, architecture and migration-gate tests 145 passed; lifecycle and update e2e 18 passed (3 skipped by their gates); `module-cycles` exit 0 with the same three dispositions.
- Round 4 (CR-002 fix, `6405ebe65a`):
  - Each npm install has its own cache, `npmCacheOf(staging) = <staging>.npm-cache`. Its install owns it and removes it, with `.grok-home`, in a `finally` (`runtime-package-install.ts:61-80`).
  - `layout.npmCache` and `PackageInstallRequest.npmCacheDir` are gone; no shared cache remains (grep).
  - `installIntoStaging` removes its staging in a `finally` unless it hands it on. That covers a failed, cancelled or throwing install and a pre-switch read that throws.
  - `installVersion` removes staging in a `finally`, a no-op after the rename. The failed pre-check path now leaves nothing.
  - A leftover `<command>-*.npm-cache` from a killed server is a folder with the command's prefix, so `removeStaging` removes it at the next start (`:422-423`).
  - Remaining shared state between concurrent installs: the private Node install is one shared promise, and each install uses a unique `mkdtemp` staging and `<staging>.install.sh`. Nothing else is shared.
  - Tests: two overlapping installs of different commands through the real `createPackageInstaller` (distinct caches, neither disturbed, both installed, staging empty); a throwing install and a failed install leave no staging. IMP-25 shows them red on the old source.
  - IMP-24 (240), IMP-26 (typecheck PASS at baseline), IMP-27 (617), IMP-28 (`module-cycles` exit 0): read, not rerun. Sizes: `agent-runtime-node-installs.ts` 398 and `runtime-package-install.ts` 98 non-empty lines, under 500.
- Checks: I did not rerun the recorded checks IMP-01…IMP-19; no reviewed code changed after them. I ran three checks myself:
  - the shortest import cycle through the new module, at folder depth 2 and at file level, with the project's own `scripts/module-cycles` analysis on `0aa8dca914` (C-01);
  - each image runtime's `--version` with no network, in a throwaway `autobyteus/autobyteus-server:beta` container (C-05);
  - an npm install whose cache folder was deleted mid-install, in `/tmp`, removed afterwards (C-03).

## Use Cases And Behavior Basis

- Approved requirements basis understood: Yes (UC-001…UC-013, REQ-001…REQ-012, AC-001…AC-013, DEC-001…DEC-009).
- Design spec's use cases and production paths verified against the implementation: Yes, by tracing DS-001…DS-009 in the code.
- Design review report and round confirmed: ARCH-REV-002 Pass.
- Behavior-basis status: `Confirmed`
- Changed or newly discovered behavior: None.
- Remaining material ambiguity: None.

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence |
| --- | --- | --- |
| UC-001 | Confirmed | Five image copies (the image layer adds dsh after the marker, `Dockerfile.monorepo:120-154`). `buildStudioServer` first calls `prepareAgentRuntimeNodeInstalls` (`build-studio-server.ts:110`), which calls `open()` (five shims), binds `PATH` and starts `reconcile()`. On an older image a check reads dsh's shim as exit 127, `markNotInstalled` calls `startInstall` and the row shows `INSTALL` (`agent-runtime-status-service.ts` `markNotInstalled`). A failure is shown on the row and retried at the next check |
| UC-002 | Confirmed | Same path; the store is under `AUTOBYTEUS_DATA_DIR`. A `vncuser` run is API/E2E's |
| UC-003 | Confirmed | `environmentOf` adds `AUTOBYTEUS_TEMPORARY_COMPUTER=1` only when `owner.kind === "run"`. `checksAgentRuntimes()` is false and `startInstall` returns null |
| UC-004 | Confirmed | `UpdatePass` → `runUpdate` → `beginUpdate` (refusals incl. `VERSION_SKIPPED`) → `installer.startUpdate` → `installVersion`: staging, pre-check, rename, switch, check through the shim, then revert and skip or prune. `runChange` applies one rule to both installers |
| UC-005 | Confirmed | `canUpdateHere(access, installMode)`; same server path |
| UC-006 | Confirmed | `useAgentRuntimePreviousVersion` → `startUsePrevious` (refusals) → swap, skip `wentBack`, read through the shim; on failure it switches back and settles `failed` |
| UC-007 | Confirmed | `isAutomatic` absent → `installsAgentRuntimesByDefault()`; `startInstall` returns null when off; manual Update unaffected |
| UC-008 | Confirmed (passing through) | Shims change no `HOME`; logins untouched |
| UC-009 | Confirmed | `reconcileCommand` refreshes image references, lets a newer image win and keeps an older one from winning, falls back from a missing store folder, then `applyNodePin` |
| UC-010 | Confirmed | `legacy_workspace_volume` / `Get-LegacyWorkspaceVolume`: mount, hash line and storage line only when the volume exists. The hash text is byte-identical for an existing node (same position) |
| UC-011 | Confirmed | `launcher_revision_notice` after upgrade, update and status; 3 s fetch; silent on failure |
| UC-012 | Confirmed (passing through) | The existing Windows smoke step 1b runs port selection under pwsh. The handoff records why no pytest wrapper was added; the reason holds. Running it is API/E2E's (AC-012) |
| UC-013 | Confirmed | `UserInstalls`: the same vendor command and success rule; no store, no `PATH` change, default off |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related Use-Case / Contract IDs | Kind | Actor / Initiator | Goal Or Event | Entry | Shape | Forward Path | Expected Outcome | Evidence | Validity | Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001…UC-013 | as in the requirements | as in the requirements | as in the requirements | as in the requirements | as in the requirements | Normal (UC-006 Explicit Edge) | traced above | as in the requirements | requirements doc, design spec, ARCH-REV-002 | Supported (as recorded upstream) | Use |
| ENG-01 | `DESIGN.md` rule 11; Core Principle 17 | Contract | Project design rules | Production code keeps no method that only tests read; dead code in touched files is removed | Code review | Normal | — | No test-only production export in the change | `DESIGN.md` rule 11 text | Supported (contract) | Use |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract ID | Independent Trigger | Forward Path / Lifecycle / Consequence | Evidence | Disposition | Scope | Reason / Proportionate Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-01 | `module-cycles --ticket` reports the depth-2 and depth-3 cyclic groups enlarged by `runtime-management/agent-runtime-installs` (IMP-16) | Principle 11 (cycles a change grows) | — | At file level no cycle passes through any `agent-runtime-installs` file. At depth 2 the shortest cycle is `agent-runtime-installs → runtime-management (root: runtime-kind-enum.ts) → credential-proxy/provider-relays → agent-tools/mcp → application-agent-tools/services → application-engine/services → . → compositions → agent-runtime-installs`, closed only by the composition root and edges that already existed | My run of the project's `scripts/module-cycles` analysis on `0aa8dca914` (shortest cycle, folder depth 2 and file level) | Reject | — | Folder aggregation, not a tangle: every edge of the new module follows the planned graph (Dependency Rules), and no owner drives part of another's sequence. The existing group is FU-003's territory. Two real edges are not named file by file in the plan but keep its allowed direction (`agent-runtime-node-installs.ts:7 → runtime-command-runner.ts`, `agent-runtime-install-catalog.ts:1 → runtime-kind-enum.ts`) |
| C-02 | `removeOtherNodes` in `applyNodePin` (`agent-runtime-node-installs.ts:298,306`) could delete the private Node while an npm install from another command's queue uses it | UC-004/UC-005 at server start | A manual or automatic update starting while `reconcile` still runs | `reconcile` runs only at start and takes seconds (five `--version` reads). The first update pass waits 60–120 s (`update-check-scheduler.ts:4,28`), and a DS-009 install of dsh queues behind dsh's reconcile | code read | Reject | — | Needs artificial timing (a click within the first seconds); Principle 2 |
| C-03 | (resolved in round 4 by CR-002's fix) Each install deleted the shared `<store>/.npm-cache` (`agent-runtime-node-installs.ts:246`) while another command's install may be running | UC-004 + UC-001 (old image) | A DS-009 install (not awaited) and the pass's automatic updates in one pass; or two row operations | Round 1: npm recreates its cache folder. **Round 3, reclassified:** the real path fails, see CR-002 | Round 1 probe (one npm install, cache deleted under it) did not cover our own `rmSync` racing a writer, nor npm renaming into a deleted folder. Round 3: API-10, NI-02 | Round 1 Reject; **round 3 Promote** | This ticket | CR-002 |
| C-04 | `prepareAgentRuntimeNodeInstalls` returns null when `open()` throws, so the policy says NODE while the installer is `UserInstalls` | UC-001 | The data folder cannot be written | Infrastructure failure | code read | Reject | — | Out of scope by default (Principle 2) |
| C-05 | `reconcileCommand` treats an image copy whose `--version` cannot be read as vanished (`:262-265`), so its shim would say "not installed" | UC-001 / UC-009 | An image runtime's version unreadable at start, e.g. offline (AC-001 alternate) | — | Probe: in a `--network none` beta container, `codex`, `claude`, `agy`, `grok --version` all answer (exit 0, 45–418 ms) | Reject | — | No supported trigger found; offline start reads every image version |
| C-06 | DS-009 installs start from a page `checkAll` too, in any window of a NODE | UC-001, UC-005 | Owner opens the page | As designed (DS-009) | design DS-009 | Reject | — | Approved behavior |
| C-07 | `UserInstalls` path now re-checks after a failed update, where it did not before | UC-013 | Failed vendor update | The row reads its version again; nothing user-visible regresses | `runChange` | Reject | — | Harmless; same refusals and success rule |
| C-08 | `setAgentRuntimeNodeFactsForTests` (`agent-runtime-node-policy.ts:33-34`) is a production export that only tests call (`tests/unit/compositions/update-notifications-composition.test.ts:11,60,67,123,132`, `agent-runtime-node-policy.test.ts:7,13,28`) | ENG-01 | This change adds it | Production code carries a setter for process-wide node facts (install mode, temporary) that only tests use; any code could flip the node kind | grep over `src` (no production caller) | Promote | This ticket (new code in a new file) | CR-001 |
| C-09 | 37 pre-existing `reset…ForTests` exports in `src` | ENG-01 | — | Pre-existing, in files this change does not touch | grep on base `76002e753d` | Promote | Follow-up (FU-005) | Recorded; not scored |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness of each confirmed use case's changed path | 1 | Pass | Traces above. Refusals: `NOT_INSTALLED`, `BUSY`, `AGENTS_RUNNING`, `VERSION_SKIPPED`, `NO_PREVIOUS_VERSION`. The rollback restores the shim and state and skips the version; C-11 in `listUpdateStates` | — |
| Implementation matches approved behavior-defining supplemental artifacts | 1 | Pass | Shim switches match SR-004 (agy `true`, IMP-18; grok `1`, IMP-19) | — |
| Data contract followed (C-1, C-2, C-4, C-7) | 2 | Pass | `writeNodeInstallsState` writes exactly `{runtimes:{cmd:{active?,previous?,skipped?}}}`; tolerant reader; no schema version; shim text as C-4; GraphQL as C-7 | — |
| Approved persisted-data transition decision followed (`Discard or Rebuild`) | 2 | Pass | Missing or unreadable `state.json` reads as empty; no migration | — |
| Reusable owned structures | 2 | Pass | Catalog is the one table; `CopyRef` one shape; `writeAtomicJsonSync` calls `writeAtomicTextSync` | — |
| Shared-structure tightness | 2 | Pass | `RuntimeInstallOutcome` two cases; `RuntimeCopies` two fields | — |
| Data-flow spines preserved (DS-001…DS-009) | 3 | Pass | Prepare is the first step of `buildStudioServer`; reconcile in the background; status → port; listener set in the composition; DS-009 in `markNotInstalled` | — |
| Off-spine concerns | 3 | Pass | Layout, state codec, shim, private Node and package install serve `AgentRuntimeNodeInstalls` | — |
| Task design health assessment preserved | 4 | Pass | One port with two owners; no install-kind branch in the status service | — |
| Ownership: one owner per fact | 4 | Pass | Policy is the only reader of the marker and flag; the store is the only writer of `<store>/`; skipped-version meaning is one rule in the status service | — |
| Existing capability reuse | 4 | Pass | `RuntimeProcessOperation`, `fetchRuntimeSource`, `runtime-version`, `antigravityManifestUrl`, `DEEPSEEK_HARNESS_NPM_PACKAGE`, atomic writes | — |
| Repeated coordination ownership | 4 | Pass | Gates moved to the policy (composition, settings, GraphQL, web) | — |
| No unjustified duplication | 4 | Pass | The vendor rule moved, not copied (`beginUpdate` lost it) | — |
| Empty indirection | 4 | Pass | `AgentRuntimeInstaller` has two real implementations; `prepareAgentRuntimeNodeInstalls` does the policy check, open, `PATH` and reconcile | — |
| Authoritative Boundary Rule | 4 | Pass | GraphQL and `UpdatePass` call only the status service; nothing reads `state.json` but its owner | — |
| Dependency graph (checker output) | 5 | Pass | No new reciprocal pair (IMP-16). Group growth is folder aggregation with no file-level cycle (C-01); edges follow the planned directions | — |
| Visible dependencies | 5 | Pass | Installer passed into the status service. `isAutomatic` is a closure over the settings singleton, read only when an install starts. Policy facts are read-only process facts (Principle 13's exception). The listener is connected after construction, with no loss (DS-008) | — |
| Interface clarity | 6 | Pass | `useAgentRuntimePreviousVersion(runtimeKind)`, `agentRuntimeInstallMode`, port methods per action | — |
| Separation of concerns and file responsibility | 7 | Pass | Each new file one concern | — |
| File placement | 7 | Pass | `agent-runtime-installs/` beside `agent-runtimes/`; port and `UserInstalls` in `agent-runtimes/`; atomic write in `persistence/file/` | — |
| Flat-vs-over-split layout | 7 | Pass | — | — |
| Naming and one vocabulary | 8 | Pass | "agent runtime", "node installs", "store copy", "skipped version" as in `GLOSSARY.md`; `checksAgentRuntimes` replaces a name that would lie | — |
| Patch-on-patch complexity | 9 | Pass | — | — |
| Relevant test scenarios and assertions | 11 | Pass | Node installs: update, rollback both checks, use previous incl. failure, pin change, image refresh. Status: `VERSION_SKIPPED`, DS-009, DS-008. Rollback notifications after the next check (AR-001); key-set test of the state writer | — |
| Test fixtures and helpers reusable | 11 | Pass | `node-installs-fixtures.ts`, shared `fake-node-installer.ts` | — |
| No stale or compatibility-only tests | 11 | Pass | `desktopEmbeddedNode` replaced in every test | — |
| Test Plan And Placement: tests changed outside the picked groups | 11 | Pass | None. Every changed test is in `runtime-management`, `updates`, `computers`, `server-lifecycle`, `remote-collaboration`, `web-shell` or `build-release` | — |
| Test Plan And Placement: added tests in their group's folder, names say what they prove | 11 | Pass | `tests/unit/runtime-management/agent-runtime-installs/*`, `tests/unit/server-lifecycle/persistence/atomic-text-sync.test.ts`, `tests/unit/update-notifications/agent-runtime-rollback-notifications.test.ts`, `scripts/tests/test_server_docker_dsh_layer.py`, `test_public_docker_launcher_revision.py` | — |
| Test Plan And Placement: catalog entries and check | 11 | Pass | No new group or folder line needed; `pnpm check:test-catalog` OK (IMP-16) | — |
| API/E2E readiness | 11 | Pass | Handoff names the image build, old-image install, rollback, node kinds, launcher and pwsh cases | — |

## Source File Size And Structure Audit

| Source File | Before (base) | After | `>500` Check | `>220` Delta | SoC / Ownership | Placement | Classification | Required Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `agent-runtimes/agent-runtime-status-service.ts` | 390 | 455 | Pass | Pass (+65) | Pass: the port's new actions belong to the row owner | Pass | — | — |
| `agent-runtime-installs/agent-runtime-node-installs.ts` | new | 392 | Pass | Pass | Pass: one owner of the store's decisions | Pass | — | — |
| `compositions/build-studio-server.ts` | 427 | 436 | Pass | Pass | Pass | Pass | — | — |
| launcher `commands.sh`, `Commands.ps1` | 372, 312 | 377, 317 | Pass | Pass | Pass | Pass | — | — |
| every other changed source file | — | < 300 | Pass | Pass | Pass | Pass | — | — |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | Pass | `desktopEmbeddedNode` replaced, no alias |
| No legacy old-behavior retention in changed scope | Pass | The desktop-only gates are gone |
| Dead code removed in the touched files and modules (Core Principle 17) | Pass | CR-001 resolved in round 2 (`3260c9deb0`) |

## Dead / Obsolete / Legacy Items Requiring Removal

| Item / Path | Type | Evidence | Why It Must Be Removed | Required Action |
| --- | --- | --- | --- | --- |
| `agent-runtime-node-policy.ts:33-34` `setAgentRuntimeNodeFactsForTests` | `DeadCode` (test-only export) | No caller in `src`; called only from tests | `DESIGN.md` rule 11; Core Principle 17 | Removed in round 2 (CR-001 resolved) |

## Docs-Impact Verdict

- Docs impact: `Yes`
- Why: new capability, a GraphQL contract change and image content.
- Files or areas likely affected: already updated in `0aa8dca914`: `agent_runtimes.md` (Node Installs), `update_notifications.md`, `computers.md`, `deepseek_harness_runtime.md`, `docker/README.md`, `autobyteus-web/docs/settings.md`, `GLOSSARY.md`. Delivery re-checks.

## Additional Material Premise Validation

None new or reclassified. The candidates above settle the premises this review relied on.

## Review Scorecard (Mandatory)

| # | Category | From | Score | Open finding IDs |
| --- | --- | --- | --- | --- |
| 1 | Runtime Correctness And Behavioral Fidelity | Use cases, scenario gate | 10 (round 4: CR-002 resolved; it was 7 at CRR-003) | — |
| 2 | Data Contract And Data-Model Tightness | C-1, C-2, C-4, C-7, persisted data | 10 | — |
| 3 | Data-Flow Spine Clarity And Preservation | DS-001…DS-009 | 10 | — |
| 4 | Ownership Clarity And Boundary Encapsulation | owners, reuse, empty indirection, boundary | 10 | — |
| 5 | Dependency Graph And Direction | checker output, C-01 | 10 | — |
| 6 | API / Interface / Query / Command Clarity | C-7, port | 10 | — |
| 7 | Separation Of Concerns And File Placement | files, size audit | 10 | — |
| 8 | Naming Quality And Local Readability | glossary terms | 10 | — |
| 9 | No Backward-Compatibility / No Legacy Retention | legacy verdict | 10 | — |
| 10 | Cleanup Completeness | dead-code row | 10 | — (CR-001 resolved, round 2) |
| 11 | Tests And API/E2E Readiness | tests, Test Plan And Placement | 10 | — |

- Round 4: overall 10 / 10 (average, for the summary only). Category 1 is re-scored (CR-002 resolved). The others are carried from CRR-002: the fix changes no data shape, spine, owner, interface or dependency (IMP-28), and category 11 gains the overlap tests. Categories 2–9 and 11 are carried from CRR-001; the delta changes none of their evidence (category 5: IMP-23 shows the same cycle report, and one policy import left `update-notifications-composition.ts`).
- Pass bar met: no open finding.

## Findings

None open. CR-002 is resolved in round 4 (CRR-004) and CR-001 in round 2; both are kept below for reference.

### CR-002 — Concurrent node installs delete the shared npm cache under each other (High, category 1) — Resolved

- Protects: UC-001 (old image: dsh installed on the first check) and UC-004 (automatic updates): REQ-003, REQ-005, C-10. Candidate C-03, reclassified.
- Supported path (normal, no special timing):
  - On a node with node installs, `AgentRuntimeNodeInstalls` queues work per command (`enqueue`, `agent-runtime-node-installs.ts:392`), so installs of different runtimes run at once. The design intends this: one queue per command, and DS-009 installs are not awaited by the pass.
  - On the first pass of a fresh node on an older image, `checkInBackground` starts dsh's install (DS-009, not awaited). The pass then runs the automatic updates of the other runtimes while it is still running.
  - A manual Update on one row during another runtime's install has the same effect.
- Problem: every install shares `layout.npmCache` (`npm_config_cache`) and deletes it when it finishes (`:246`, npm and script installs alike). Three consequences, all observed:
  1. `removeFolder(npmCache)` throws `ENOTEMPTY` while another npm writes into the cache. The throw escapes `installIntoStaging`, so the operation settles `failed` with that text, and `removeFolder(stagingDir)` (`:248`) never runs. API-10: codex and agy updates failed with `ENOTEMPTY … .npm-cache/_cacache/content-v2/sha512`. Notifications recorded `AUTO_FAILED` with that reason, and 402 MB and 310 MB of staging were left until the next start.
  2. The running npm fails when its cache content folder is deleted under it. NI-02 (deterministic hold on Grok's tarball): Grok's update failed with `ENOENT … rename …/_cacache/tmp/… -> …/content-v2/sha512/…`.
  3. Worst: an npm install that "succeeds" with its cache deleted mid-run leaves an incomplete copy, so its pre-switch check fails. The good version is recorded `skipped(failedCheck)` and is not offered again until a newer version appears. API-10 retry: `codex 0.177.4 did not start on this node`, `skippedVersion {0.177.4, FAILED_CHECK}`, while the same version installed alone prints `codex-cli 0.177.4` (`API-10-codex-isolated-install.txt`).
- Required action (Local Fix, implementation): no install may remove or share files another install is using.
  - Give each install its own npm cache, e.g. inside its staging folder or `.npm-cache/<staging name>`, removed with it. Or keep one cache and never delete it during a run.
  - Clean up the install's staging (and its cache) in a `finally`, so no failure path leaves it behind.
  - The design's per-command queues stay; nothing new is needed for the failed-check rule once no install can damage another.
  - Add a unit test with two installs of different commands overlapping: each finishes ok, and neither removes the other's cache. NI-02 is the end-to-end proof.
- Ticket scope: this ticket (introduced by the change; an in-scope AC fails).



### CR-001 — A production export that only tests call (Medium, category 10 Cleanup Completeness) — Resolved

- Contract it protects: `DESIGN.md` rule 11 ("Production code keeps no method, field, parameter, branch or value that only tests read") and Core Principle 17 (code only its own tests call is dead); candidate C-08.
- Problem: `autobyteus-server-ts/src/runtime-management/agent-runtime-installs/agent-runtime-node-policy.ts:33-34` exports `setAgentRuntimeNodeFactsForTests`, a setter for the process-wide node facts: install mode, and whether the node is a temporary computer. Nothing in `src` calls it. Only `tests/unit/compositions/update-notifications-composition.test.ts` (lines 11, 60, 67, 123, 132) and `tests/unit/runtime-management/agent-runtime-installs/agent-runtime-node-policy.test.ts` (lines 7, 13, 28) use it. It is new in this change. It lets any code flip what kind of node this is, though production never needs to.
- Required action (Local Fix, implementation): remove the export and let the tests reach the facts through real inputs. Two options, in line with code already in this change:
  - Have the policy's rule read its inputs through a pure function the tests can call, e.g. `nodeFactsOf({ markerExists, env })`, with the cached reader using it.
  - Give `composeUpdateNotifications` a `checksAgentRuntimes` input (defaulting to the policy). `UpdateAutomationSettingsService` already takes `checksAgentRuntimes` and `installsAgentRuntimesByDefault` that way.
- Why proportionate: a few lines in one source file and two test files, with no behavior change.

## Follow-ups

- Follow-ups this review added: FU-005 (the 37 pre-existing `reset…ForTests` exports in `src`, `DESIGN.md` rule 11; not urgent).

## Classification

- None in round 4 (Pass). Earlier: CR-001 (Local Fix, resolved round 2), CR-002 (Local Fix, resolved round 4).

## Recommended Recipient

- Round 4: API/E2E engineer (implementation-review pass); NI-02 and API-10 first on a rebuilt server package. The implementation engineer gets the informational pass notice.

## Residual Risks

- Not run in implementation and left to API/E2E:
  - the image build and five-command smoke (AC-001, AC-009);
  - the old-image install of dsh into the store;
  - the WSL node as `vncuser` (AC-002) and computers (AC-003);
  - the upgrade path (AC-008);
  - the pwsh side (AC-010, AC-011, AC-012);
  - a browser render of the page;
  - a real dsh run (U-02, only with the founder's consent).
- Concurrency at start (C-02) depends on a click in the first seconds; not a supported workflow. If API/E2E sees a spurious `failedCheck` right after a start, it points here.
- The module-cycle group membership (C-01) stays as long as FU-003's group exists.

## Latest Authoritative Result

- Review Decision: `Pass`
- Review Entry Point: `Implementation Review` (targeted delta, round 4)
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 10/10; no category below 10; passed with no `Low` finding.
- Failure Origin: implementation defect, and an earlier review gap. The shared `.npm-cache` is deleted by each finishing install while installs of other commands run (`agent-runtime-node-installs.ts:241,246,248,392`). CRR-001 rejected this as candidate C-03 on a probe that showed only that npm tolerates its cache being deleted. It did not test our own `fs.rmSync` racing a writer, or npm's rename into a deleted folder. The concurrency itself was established by the design: per-command queues, and DS-009 not awaited. It was detectable in source review.
- Recommended Recipient: API/E2E engineer
- Notes: round 4 verified the CR-002 fix; the end-to-end proof is NI-02 and API-10 on a rebuilt package. Round 3 confirmed the API/E2E failure: Local Fix CR-002. It is not Design Impact: the design's concurrency is right, and the shared, deleted cache is the implementation's choice (the layout's "the npm cache of an install" was not followed). Round 2 verified the CR-001 fix.
