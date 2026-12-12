# Code Review Report: autobyteus-808 — Shared folders and computers you manage

## Review Round Meta

- Review Entry Point: `Implementation Review` (CRR-013, round 10: IR-008, which implements SR-027 / DEC-045, the Computer Engine role at extension contract version 4 (DR-003, ARCH-REV-004 Pass, note 8), and resolves CR-8, CR-9 and CR-10). Round 9 (CRR-011) and earlier are kept below; CRR-008, CRR-010 and CRR-012 (test-code reviews) are in `api-e2e-test-review-report.md`.
- Round 10 (CRR-013):
  - Reviewed commits: superrepo `b107081ab4` (code, tests, docs; on `5d159078a5`, the ARCH-REV-004 record) and `3952beb94d` (records, evidence); extensions `eeb89b5` (on `7990933`); skills `c30007e`, unchanged.
  - Basis: `requirements-doc.md` DEC-045 (`:290`); `design-spec.md` at `3952beb94d`: C-2's version boundary (`:253`, `:270-275`), the mapping rows (`:799`, `:836-838`), the risk rows (`:964-965`), note 8 (`:975-976`).
  - Review Scope: `Targeted Delta Review`. `git diff 5d159078a5 b107081ab4` changes, outside `tickets/`, only:
    - two constants and their doc comments in `extension-description.ts`;
    - the three Lows' lines (`api/graphql/types/extensions.ts`, `extension-manager.ts:458`, the `computerTitle.ts` move and its five imports);
    - the engine fixtures and tests, and two docs.
    `7990933..eeb89b5` changes `extension.json`, the packer's rule, two comments, the README and the package test. `start`'s input shape is unchanged; only who may call it changes.
  - Checks reused (run on this code): IMP-70 (the released apps beta.6/7/8 give `newerAutoByteus` for the version-4 package), IMP-71…79 (package 63/63; typechecks; 657 server units; 289 web specs; guards; codegen; licensing), IMP-81 (ticket-mode module-cycles: three findings, the CR-10 web edge gone). IMP-80 (strict) could not compare, because `origin/personal` moved to `7f37c1d1c5`. Delivery integrates that base.
- Round 9 (CRR-011): IR-007, IR-007, the beta.8 base merge for the delivery engineer's DR-002 Local Fix). Round 8 (CRR-009) and earlier are kept below; CRR-008 and CRR-010 (test-code reviews) are in `api-e2e-test-review-report.md`.
- Round 9 (CRR-011):
  - Reviewed commits: merge `38db0eeebc` (parents `c69052d922`, the delivery engineer's merge of the CRR-010 receipts, identical to `3d8ddd65d6` outside `tickets/`, and `origin/personal` `5e81330a61`, beta.8), records `536b2d48e1`. Merge-base `441b6f8666`. Extensions `7990933` and skills `c30007e` unchanged.
  - Review Scope: `Targeted Delta Review` of a base merge. Evidence:
    - 145 incoming paths outside `tickets/`. Each is blob-equal to `5e81330a61`, except the 4 that both sides changed: `GLOSSARY.md`, `autobyteus-web/docs/settings.md`, and `localization/messages/{en,zh-CN}/workspace.ts`.
    - Hand-resolved, the two locale files. Each keeps 808's removal of `workspace.components.workspace.tools.ComputersPanel.starting`, which is unused in the web source, and adds 778's `workspace.components.conversation.DelegatedLaunchList.team` with `{count}`. Each differs from the base only by the removed key (`git diff 5e81330a61 38db0eeebc`). `DelegatedLaunchList.vue:11` passes `{ count }`, and the runtime fills both `{x}` and `{{x}}` (`localizationRuntime.ts:56-57`).
    - Merged automatically: the two docs add only 778's delegation text and change no 808 line.
    - Where the sides meet in code: the incoming `utils/computerToolResult.ts` now reads through the shared `toolResultRecord.ts`, a pure extraction of the same three result shapes, and still takes `computerId`.
  - Rerun plan ("Base merge (round 7, DR-002)", `implementation-handoff.md` at `536b2d48e1`), against the four groups:
    1. Whole tree: IMP-60…66, including strict module-cycles (IMP-65: the same four findings as IMP-52).
    2. The resolved files: all localization specs and the literal audit (IMP-66/67).
    3. The ticket's tests the base reached: the ticket's 13 web specs and the units of computers and agent-tools (IMP-67/69).
    4. Incoming tests over the ticket's code: `computerToolResult.spec`, `ToolCallIndicator.spec`, remote-collaboration and agent-tools units (IMP-67/69, 2,409 tests).
    Left to API/E2E: PANEL CP-02, and an assessment of CMP-03/06 and DSK-06 against 778's delegation paths. Covered.
  - Result: `Pass`. No new finding; CR-8, CR-9 and CR-10 are untouched by the merge. The scores carry from CRR-009.
- Round 8 (CRR-009): IR-006, IR-006, the base merge of `origin/personal` for the delivery engineer's DR-001 Local Fix). Rounds 7 (CRR-007) and earlier are kept below; CRR-008 (test-code review) is in `api-e2e-test-review-report.md`.
- Round 8 (CRR-009):
  - Reviewed commits: merge `3d8ddd65d6` (parents `fc62797871`, the delivery engineer's merge of the API/E2E tip `43e9ecb7e7` into the ticket, and `origin/personal` `441b6f8666`), records `fe1f4774cd`. Merge-base `a8d348cd22`. Extensions `7990933` and skills `c30007e` unchanged.
  - Review Scope: `Targeted Delta Review` of a base merge, as `reusing-test-results.md` defines it: where the two sides meet, not the 296 incoming files. Evidence:
    - `git diff --name-only fc62797871 3d8ddd65d6 -- ':!tickets'`: 296 files. Every one equals its version in `441b6f8666`, except the 7 that both sides changed (below).
    - The 7 files both sides changed since the merge-base: `GLOSSARY.md`, `api/rest/index.ts`, `build-application-platform-runtime.ts`, `studio-application-services.ts`, `run-binding-deletion-computers.integration.test.ts`, `node-route-permissions.test.ts`, `mobile-turn-failure-cases.mjs`. No other ticket file is changed by the merge.
    - Three were resolved by hand (`git show --cc 3d8ddd65d6`); the other four merged automatically and were read on both sides.
  - The implementer's rerun plan ("Base merge (round 6, DR-001)" in `implementation-handoff.md` at `fe1f4774cd`) was checked against the four groups.
- Round 7 (CRR-007): IR-005, which implements SR-025 / DEC-043, the update-failure recovery from the Linux team's AR27-005/006). The context of CRR-006, CRR-005 (F-808-2), CRR-004 and CRR-003 is kept below.
- Round 7 (CRR-007):
  - Reviewed commits: superrepo `aaec5ea6ea` (on `9b4e045e34`, ARCH-REV-003 Pass of SR-025); extensions `7990933` (on `d2bf61e`); skills `c30007e`, unchanged. Read with `git show <commit>:<path>`.
  - Basis: `requirements-doc.md` DEC-043 (`:288`); `design-spec.md` at `aaec5ea6ea`: C-D's stamp rule (`:276-281`), C-J (`:365-381`), DS-015 (`:481`), the mapping rows (`:791`, `:792`, `:810`, `:825`), the risk rows (`:944-951`), the texts (`:966-969`); ARCH-REV-003's implementation notes 6 (the marker goes before the first `placeProgram` or VM start) and 7 (after a double publish failure the card shows Install with no failure line: accepted).
  - Review Scope: `Full Re-Audit` of the update path. SR-025 changes a persisted shape (the stamp's `"replacing"` value), a shared interface (`swapIn` now returns `PackageSwap`) and the Install path of every extension, and it layers on the CR-6 and CR-7 fixes in the same files. So every exit of an Update and of an Install was traced again, in the package and in core, and the full scorecard is re-scored. The rest of the change is untouched since CRR-006: `git diff 9b4e045e34 aaec5ea6ea` changes, outside `tickets/`, only `extension-package-installer.ts`, `extension-manager.ts`, their two test files, `EngineUpdateSteps.vue`, one line of `ExtensionsManager.vue`, two keys in each language, their specs and two docs. Extensions `d2bf61e..7990933` changes `index.mjs` (+9 non-blank), its README and its test.
  - Checks reused (not rerun; the code they exercise has not changed since they ran): IMP-40 package 63/63 (the 4 new or changed tests fail on `d2bf61e`), IMP-41 server typecheck, IMP-42 1,068 server tests, IMP-43 web typecheck, IMP-44 guards, IMP-45 136 web specs, IMP-46 rendered R1–R11z.
- CRR-005 failure context:
  - Trigger: API/E2E's API-REV-002 Fail (78.6%), F-808-2. F-808-1 / CR-6 is confirmed resolved on the real VM (SKL-R, SKL-08/09).
  - Requirements basis: SR-023 `requirements-doc.md` (`fd8519f495`, docs only): REQ-026 (`:162`) and AC-027 (`:194`, the negative clause "An update step that cannot run automatically → the card shows the steps; nothing is deleted").
  - Failing case: SKL-11 (AC-027) and its card replay, SKL-11-card.
  - Commands: `node "$T/probes/api-e2e/skl-observe.mjs"` runs `computer-engine-shared-kept-live.e2e.test.ts` on real Lima/VZ, Mac arm64, signed test releases (11/12 passed); `bash "$T/probes/api-e2e/skl-11-card.sh" "$X" "$V"` replays the real error through `ExtensionCard`.
  - Evidence: `evidence/api-e2e/round2/SKL/SKL-11.json`, `SKL-11-HA.log`, `SKL-11-VM.log`, `SKL-11-engine.log`, `SKL-11-card.log`, `SKL/SKL-12.json`.
  - Code: API/E2E branch at `26ae8d09d5` (product code = `49e54cf513`, merged as `6f0944bacb`); extensions `d2bf61e`.
- Requirements Doc Reviewed As Context: `requirements-doc.md` (UC-001…UC-024, REQ-001…026, AC-001…027, DEC-001…043)
- Investigation Notes Reviewed As Context: `investigation-notes.md` (the parts the design cites)
- Solution Revision Record Reviewed As Context: `solution-revision-record.md` (to SR-025)
- Design Spec Reviewed As Context: `design-spec.md` (SR-025, at `aaec5ea6ea`)
- Supplemental Task Artifacts Reviewed As Context: the UI/UX spec `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/shared-folders-808/ui-ux-spec.md` (the screen authority, design-spec.md:128); `follow-ups.md`; the project's `DESIGN.md`
- Relevant Solution Revision IDs: SR-001…SR-025 (SR-025 / DEC-043 at `dd98ab1d03` decides the update-failure recovery reviewed in CRR-007; SR-020 / DEC-039 at `55f2f2ef1e` decides CR-5; SR-024 / DEC-042 at `ec65a9b62c` and `3a6ac7441b` decides CR-7, design-spec.md C-J)
- Design Review Report Reviewed As Context: `design-review-report.md` (ARCH-REV-003 Pass, notes 6–7)
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: ARCH-REV-001, ARCH-REV-002, ARCH-REV-003 (Pass of SR-025, `9b4e045e34`, notes 6–7)
- Implementation Handoff Reviewed As Context: `implementation-handoff.md`
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: IR-001, IR-002, IR-003, IR-004, IR-005, IR-006 (base merge), IR-007 (beta.8 merge), IR-008 (SR-027; CR-8, CR-9, CR-10)
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-013`
- Current Review Round: 10 (implementation review rounds; CRR-008, CRR-010 and CRR-012 were test-code reviews)
- Review Scope: `Targeted Delta Review` of SR-027 and the three Lows (round 10, evidence above). Round 9 was a `Targeted Delta Review` of the beta.8 merge. Round 8 was a `Targeted Delta Review` of the earlier base merge. Round 7 was a `Full Re-Audit` of the update path. Round 6 was a `Targeted Delta Review`
- Review Scope Evidence (round 6):
  - `git diff 3a6ac7441b 1509763a63` changes, outside `tickets/`, only C-J's files: `extension-item.ts`, `extension-manager.ts`, the GraphQL extension types, the web fragment, `generated/graphql.ts`, `types/extensions.ts`, `ExtensionsManager.vue`, one slot line in `ExtensionCard.vue`, the new `EngineUpdateSteps.vue`, four keys in each language, their tests and docs.
  - One additive field, `ExtensionItem.updateFailure`, nullable. Its set and clear moments are unchanged.
  - The extensions and skills repos are unchanged.
- Reviewed commit (round 6): superrepo `1509763a63` (my CRR-005 commit cherry-picked on top as `acbe44fbdc`).
- Round 5 (CRR-005, failure-origin) context follows. Its scope: `N/A` (failure-origin round).
- Review Scope Evidence (round 4):
  - `git diff 92cd7ce4c1 49e54cf513` changes, outside `tickets/`, only `computer-engine.ts` (`ensureRunning` and the shared `stopProvider`), its unit test, and two doc paragraphs (`computers.md`, `extensions.md`).
  - `git diff a0eb4a5 d2bf61e` (extensions) changes only `index.mjs` (`mountsOf` and the `Running` branch of `start`) and one package test.
  - Both stay within CR-6's files and behavior. No shared interface, stored shape or contract changed. The web and the skills (`c30007e`) are untouched.
- Reviewed commits (round 4): superrepo `49e54cf513` (on `92cd7ce4c1`; my CRR-003 commit cherry-picked on top as `3e361ed1bf`); extensions `d2bf61e` (on `a0eb4a5`).
- Round 3 (CRR-003, failure-origin) context follows.
- Coverage Investigation Reviewed (failure-origin entry point): `api-e2e-coverage-investigation.md`
- Execution Coverage Report Reviewed (failure-origin entry point): `api-e2e-execution-coverage-report.md` (Cases SKL-08/09; Preliminary classification F-808-1)
- API/E2E Revision Record Reviewed (failure-origin entry point): `api-e2e-revision-record.md`
- Relevant API/E2E Revision IDs: API-REV-001
- Failing Case IDs (with their acceptance-criteria IDs): SKL-R (AC-004, AC-006); SKL-08 (AC-021) and SKL-09 (AC-023) in SKL-r3
- Exact Failing Commands / Execution Mode:
  - `bash "$T/probes/api-e2e/skl-recovery.sh" "$X"`, on a built disposable checkout, Mac arm64, Node 22. It uses the real manager, engine, SharedFolders and records, and the extension's server part at `a0eb4a5`, with scripted Lima and Docker.
  - `bash "$EV/scripts/engine-suite.sh" SKL-r3 tests/e2e/computers/computer-engine-shared-kept-live.e2e.test.ts`, against real Lima/VZ.
- Failure Evidence Paths: `evidence/api-e2e/SKL-R/run.log`; `evidence/api-e2e/SKL-r3/run.log`, `SKL-r3/SKL-09.json`; `SKL-r4/SKL-08.json`, `SKL-r4/SKL-09.json`
- Code reviewed for the failure: API/E2E branch `codex/autobyteus-808-api-e2e` at `30493eb648`. Its product code equals `e49777df4c`: `git diff e49777df4c 30493eb648` outside `tickets/` changes only `tests/e2e/computers/*` and `tests/e2e/applications/application-computers-live.e2e.test.ts`. Extensions at `a0eb4a5`.
- Review Scope Evidence (CRR-002, round 2):
  - `git diff 32984bde4e e49777df4c` touches only the files of CR-1 to CR-4 (`computer-docker.ts`, `computer-lifecycle.ts`, `computer-manager.ts`, the web Delete/Remove path), plus CR-5's SR-020 owner (`AgentList.vue`, the new `NodeAgentsEmpty.vue`, three message keys in each language), their tests and their docs.
  - No shared interface or stored shape changed. The one signature change, `extensionsStore.remove` returning `boolean`, is additive: the dialog's other path ignores the result (`ExtensionDialogs.vue:91`).
  - The extensions (`a0eb4a5`) and skills (`c30007e`) commits are unchanged, so round 1's evidence for them carries.
- Trigger: the implementation engineer's IR-003 handoff (the fix for CR-6). Round 3 was triggered by API/E2E's API-REV-001 Fail (77.9%), F-808-1, which asked for a failure-origin review. Round 2 was triggered by the implementation engineer's IR-002 handoff (fixes for CRR-001, and SR-020).
- Prior Review Round Reviewed: 7 (CRR-007, Pass, and CRR-008, test-code Pass); before it, 6 (CRR-006, Pass; superseded by SR-025 before API/E2E used it); before it, 5 (CRR-005, failure-origin: CR-7); before it, 4 (CRR-004, Pass), 3 (CRR-003, failure-origin: CR-6), 2 (CRR-002, Pass) and 1 (CRR-001, Fail)
- Latest Authoritative Round: 10 (CRR-013)
- Reviewed commits:
  - round 2: superrepo `e49777df4c` (on `55f2f2ef1e`);
  - round 1: superrepo `32984bde4e` (code base `507a322ab2`; SR-019 docs in `ee0cab68fd`);
  - extensions `a0eb4a5` (base `ac4ed3d`), unchanged;
  - skills `c30007e` (base `9473526`), unchanged.
  All read with `git show <commit>:<path>`, not from the working tree.

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: none; the size and risk hold (three repositories, a new state machine, persisted lists, a contract change in C-2).

## Review Scope

- Changed implementation and behavior reviewed:
  - the Shared folders list (C-A) and its refusals;
  - the kept-computer records and state machine (C-B);
  - temporary computers on the new resolver;
  - the engine (`ensureRunning(keep)`, leftovers, restart, stop and remove);
  - Docker (named volumes, the Engine API pull);
  - the pairing changes;
  - the REST routes (C-E) and route permissions;
  - the agent tools (C-F);
  - the composition;
  - the web stores, client, settings panels and Computers tab;
  - Electron `open-folder`;
  - the engine package (C-2 `mountPoint`, C-D stamp, DS-015 in-place update);
  - the agent skill;
  - the module docs.
- Files / areas reviewed:
  - server `src/computers/*`, `src/agent-tools/computers/*`, `src/api/rest/{computers,shared-folders,index}.ts`, `src/api/security/node-route-permissions.ts`, `src/compositions/{computer-composition,build-studio-server,studio-application-services}.ts`, `src/application-computers/*`, `src/application-platform/runtime/build-application-platform-runtime.ts`;
  - web `stores/{managedComputersStore,sharedFoldersStore}.ts`, `utils/computersClient.ts`, `composables/useControlledComputerNodes.ts`, `components/settings/sharedFolders/*`, `components/workspace/tools/{ComputersPanel,StoppedComputerTile,DesktopTile}.vue`, `components/settings/{ExtensionsManager.vue,extensions/*,nodes/NodeRow.vue}`, `electron/{application/electronApplication.ts,preload.ts,types.d.ts}`, `localization/messages/{en,zh-CN}/sharedFolders.ts`;
  - extensions `computer-engine/{server/index.mjs,ui/index.html,extension.json}`;
  - skills `autobyteus-computers/SKILL.md`;
  - docs `autobyteus-server-ts/docs/modules/computers.md`, `docs/design/node_access_model.md`, the web docs.
- Explicit exclusions:
  - live Computer Engine runs and the live e2e suites (API/E2E's stage);
  - the pixel review of the rendered screens (IMP-19 recorded).

## Use Cases And Behavior Basis

- Approved requirements basis understood: yes. The user lists folders and their access; computers see only listed folders. The user makes, starts, stops, edits and deletes kept computers. Agents use kept computers by name but cannot change or delete them. The engine updates in place.
- Design spec's use cases and production paths verified against the implementation: DS-001…DS-018, DS-L1–L3 and DS-R1–R2 traced in the code. The exceptions are below.
- Design review report and round confirmed: ARCH-REV-002 Pass.
- Behavior-basis status: `Confirmed`. Round 1 found two implementation defects against the confirmed basis: the UC-016/UC-001 refusal (CR-1) and UC-021's last step (CR-2). Round 2 resolves both.
- Changed or newly discovered behavior, if any: none. SR-020 / DEC-039 gives UIS-006 an owner and is an approved clarification; it does not change intended behavior.
- Remaining material ambiguity, if any: none. Round 1's UIS-006 question (CR-5) is decided by DEC-039.

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Evidence (Only When Applicable) |
| --- | --- | --- | --- |
| UC-001…UC-005 (list, add, access, remove, the shared root) | Confirmed | `shared-folders.ts` view/add/setAccess/setSharedRootAccess/remove/onRemoved; refusals by folder identity in `computer-folder-refusals.ts`; `api/rest/shared-folders.ts` owner-only (`node-route-permissions.ts`) | — |
| UC-006…UC-010 (agent sharing by name or path; NOT_LISTED / PENDING / AMBIGUOUS) | Confirmed | `SharedFolders.resolveForComputer` → `computer-temporary.ts` create; the codes in `computer-refusal.ts`; the skill text matches C-F | — |
| UC-016, UC-001 (start; image download with progress) | Confirmed (CR-1 resolved in round 2) | `computer-image-pulls.ts` → `ComputerDocker.pullImage`. A non-200 answer is read whole and its `message` becomes the reason (`daemonMessageOf`), so `UNKNOWN_IMAGE` matches again; covered by `computer-docker-pull.test.ts` | — |
| UC-017…UC-020 (kept start/stop/restart/edit) | Confirmed | `computer-kept.ts` start generations, the sequence (`docker start` when it matches the desired container, else a rebuild), stop, edit with the peer renamed | — |
| UC-021 (Delete) | Confirmed (CR-2 resolved in round 2) | server `KeptComputers.delete` follows DS-011. Once the node accepted the Delete, `managedComputersStore.confirmDelete` calls `controlled.forget(nodeId)`, which uses `nodeStore.removeRemoteNode`, the list's own removal, credential included. The engine's Remove goes through `confirmRemoveEngine` and forgets every kept computer's node once the Remove succeeded (DS-016b) | — |
| UC-022 (Open its AutoByteus) | Confirmed (CR-5 resolved by SR-020 and round 2) | `useControlledComputerNodes.ensure` → access code → `useAddWithAccessCode` → `openNode`. With no agents and no search, `AgentList.vue`'s empty branch shows `NodeAgentsEmpty.vue` in any window that is not the embedded one, named by `nodeStore.getEntryById(windowNode.entryId)` (DEC-039) | — |
| UC-023, UC-024 (engine restart / remove; in-place update) | Confirmed | `ComputerManager.restartEngine`, `engineStopping`, `engineRemoved`; package `updateInPlace` (stamp C-D, programs only, image kept) | — |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related Use-Case / Contract IDs | Kind | Actor / Initiator | Coherent Goal Or Governing Event | Supported Entry Surface / Event | Scenario Shape | Forward Production Path / Lifecycle | Expected Outcome / Consequence | Independent Evidence | Scenario Validity | Review Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S-1 | UC-016, UC-001; C-E; the skill's refusal table | User / System | the owner starting a kept computer; an agent's `create_computer` | Start a computer whose image is not yet on the engine (first use, a new release) | `POST /rest/computers`, `/start`; `create_computer` | Explicit Edge: the image tag does not exist (a development build without `AUTOBYTEUS_COMPUTER_NODE_IMAGE`; a release not yet published) or the registry cannot be reached (offline) | `ComputerImagePulls.prepare` → `ComputerDocker.pullImage` → `POST /images/create` | `COMPUTER_IMAGE_UNKNOWN` for an unknown image; otherwise `COMPUTER_START_FAILED` with the reason | design-spec.md:318 lists `COMPUTER_IMAGE_UNKNOWN` for `POST /rest/computers`; on the base, `computer-manager.ts:381-382` (`507a322ab2`) produced it from the CLI's stderr | Supported Explicit Edge Scenario | Use |
| S-2 | UC-021, DS-011, DS-012 | User | the owner | Delete a With-AutoByteus kept computer that was opened (so the app holds its node entry) | Settings → Extensions → Computer Engine → ⋯ Delete | Normal | `managedComputersStore.confirmDelete` → `DELETE /rest/computers/:id` → `KeptComputers.delete` → (app) forgetNode | the record, the peer and the desktop entry of its node are gone | design-spec.md:443 (DS-011's last step), :554 (store owns forgetNode) | Supported Normal Scenario | Use |
| S-3 | UC-022, REQ-025, DEC-031; UXJ-007, UIS-006 | User | the owner | Open its AutoByteus for the first time | ⋯ Open its AutoByteus | Normal | `ensureControlled` → `openNodeWindow` → the node's own Agents page | "Books has no agents yet" + New agent (ui-ux-spec.md:114, :128) | the approved UI spec, the screen authority (design-spec.md:128) | Supported Normal Scenario | Use |
| S-4 | DS-005, DS-016b | System | the owner's Remove of the engine | Kept records forgotten | `extensions.onRemoved` | Normal | `ComputerManager.engineRemoved` | records and peers gone | design-spec.md:449 | Supported Normal Scenario | Use (as with S-2, the desktop entries remain; recorded under CR-2) |
| S-5 | — | Contrived | — | a temporary id sent to `DELETE /rest/computers/:id` | no product surface sends it | — | — | — | — | Technically Possible but Unsupported/Contrived | Reject |
| S-6 | — | Contrived | — | a folder added during an engine start, racing the resolve | needs contradictory timing across two windows | — | — | — | — | Technically Possible but Unsupported/Contrived | Reject |
| S-9 (CRR-007) | UC-024, REQ-026, AC-027; DEC-043; C-D, C-J; DS-015 | User + System | the owner; a step of the Update failing | Update the engine with kept computers; it fails at one of: a download; a program's replacement; the VM boot or the guest's Docker step; the publish of the package; the publish and its restore; only the delete of `package.old`. Then Update again, or Install when no package is left | Settings → Extensions → Update; Update again; Install | Explicit Edge (each failure point is a row of design-spec.md:944-951) | `ExtensionManager.update` → `runUpdate` → `prepareAndPublish` (stage, part `install(ctx)`, `swapIn`) → package `install` → `updateInPlace` | before the marker the old version works; after it every version reads "Not set up: update it again" and `start` refuses; a refused publish restores `package.old`; a leftover is a logged warning; Install clears `updateFailure`; the retry converges without deleting the machine | DEC-043; design-spec.md:276-281, :375-381, :944-951; the Linux team's AR27-005/006 | Supported Explicit Edge Scenario | Use |
| S-10 (CRR-007) | — | Contrived | — | a crash in the microseconds between `swapIn`'s two renames | needs the node to die between two renames in one folder; the start-up sweep then deletes `package.new` with `package.old` beside no `package/` (770 behavior, unchanged here) | — | — | — | — | Technically Possible but Unsupported/Contrived | Reject |
| S-7 (CRR-003) | UC-006, UC-012, UC-017; DS-002; C-2; AC-004, AC-006 | User + System | the owner; Docker in the VM not answering within 60 s | Start a kept computer; after a refused start ("Try once more"), change Shared folders and start again | ⋯ Start; Shared folders Add or access change; ⋯ Start | Explicit Edge (the Docker timeout is a listed failure and happened on the real VM in SKL-r3); the recovery after it is Normal | `ensureRunning` → `role.start` → package `start` boots the VM and `waitForDocker` fails → the VM is left running → the next `ensureRunning` → package `start` takes the `Running` branch | the next successful start applies the current list (DS-002, C-2) | SKL-R reproduces it with the real code; SKL-r3 shows the real timeout | Supported Explicit Edge Scenario | Use |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract ID | Independent Trigger | Forward Path / Lifecycle / Consequence | Evidence | Disposition | Scope, if promoted | Reason / Proportionate Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| CR-1 | `pullImage` turns a non-200 answer into `HTTP <code>` and reads only `event.error`, so the daemon's `{"message": …}` body is dropped | S-1 | the owner or an agent starts a computer whose image tag does not exist, or while offline | the daemon fails before streaming and answers 404/500 with `{"message"}` → `failure = "HTTP 404"` → the `UNKNOWN_IMAGE` regex in `computer-image-pulls.ts:6` never matches → `COMPUTER_START_FAILED` "…could not be downloaded: The image X could not be downloaded: HTTP 404" (the phrase doubled, the reason lost) | `computer-docker.ts:165-168, 187, 193-197`; `computer-image-pulls.ts:6, 37-38`; the docstring at `computer-docker.ts:152-153` promises the stream's error; `pullImage` itself has no test (only mocks, in `computer-manager-harness.ts:58`), although design-spec.md:867 plans "package tests use a scripted socket" | Promote | This ticket (a regression of the base's refusal) | Read the error body's `message` on a non-200 answer; add a unit test with a scripted socket for an HTTP error and a stream error |
| CR-2 | Delete (and engine Remove) never removes the node's desktop entry | S-2, S-4 | the owner deletes an opened With-AutoByteus computer | the record and the peer are removed on the server; the app keeps the controlled entry (`127.0.0.1:<port>` and its owner credential) in Settings → Nodes, now unreachable | `managedComputersStore.ts:211-215` (`confirmDelete` only calls `computersClient.remove`); `useControlledComputerNodes.ts` has only `ensure`/`follow`; design-spec.md:443, :554 | Promote | This ticket | Add the design's `forgetNode`: after a successful Delete, and for each kept computer the engine Remove forgets, remove the entry of its `nodeId` with the store's existing remove path |
| CR-3 | `ComputerStopReason` is exported and used nowhere | engineering contract (Principle 17) | — | dead type in a contract file | `computer-lifecycle.ts:27`; grep over `src`, web and tests: only its own line | Promote | This ticket (added by this change) | Delete it |
| CR-4 | The `ComputerManager` deps comment says `remove`, `stop` and `removeVolume` are called only through `engine.whenRunning`; the kept rebuild calls `docker.remove` directly | engineering contract (comments state the invariant) | — | a reader trusts a false invariant; the direct call is correct (it runs after `engineReady`, inside the start sequence) | `computer-manager.ts:69`; `computer-kept.ts:317` | Promote | This ticket | Correct the comment (e.g. "…outside a start sequence, only through `engine.whenRunning`") |
| CR-5 | UIS-006 (the computer window's empty Agents view) is not built, and the design's file mapping names no file for it | S-3 | the owner opens a new With-AutoByteus computer | the window shows the node's existing Agents page, not the approved empty state | ui-ux-spec.md:114 (UXJ-007), :128 (UIS-006); design-spec.md:128 ("this design adds only texts in existing places"); implementation-handoff.md:133-134 | Promote | This ticket (Design Impact) | The Solution Designer decides whether the existing page satisfies UIS-006 or names the owner and file to build it |
| CR-6 (CRR-003) | A failed engine start leaves the VM running unknown to core; the next start takes the package's `Running` branch without applying the requested folders, and core records them as applied | S-7 | Docker does not answer within 60 s on a start | the VM stays up with the old mounts → the next start answers success → `applied` is false → a bind of a new or access-changed folder fails, and a removed folder stays mounted in the VM | `computer-engine.ts:62-82` (`:70`, `:75`); `computer-manager.ts:432-433`; `index.mjs:547-569` (`:558`, `:568`); `SKL-R/run.log` lines 98-132 | Promote | This ticket (770 code made wrong by 808's variable folders and its `applied`) | Package: restart a `Running` VM whose mounts differ from the request. Core: stop the provider after a rejected start. Regression tests on both sides |
| R-6 (CRR-003) | The first Docker timeout in SKL-r3 is a product defect | — | unknown | — | the source shows no cause; SKL-r4 passed the same path | Hold for Evidence | — | Collect `journalctl -u docker` and Lima's host-agent logs if it recurs after the CR-6 fix |
| CR-9 (CRR-007) | After a failed Update, `runUpdate` always logs "update to x failed: …; the installed version stays". When the publish and its restore both fail, the error itself says "…the earlier package could not be put back either: …", so the one line contradicts itself: there is no installed package, and the item offers Install | S-9 (design-spec.md:950, the double publish failure) | the publish rename and the restore rename are both refused (the explicit edge of row :950) | `swapIn` throws the combined error (`extension-package-installer.ts:70-71`) → `runUpdate`'s catch appends it with "; the installed version stays" (`extension-manager.ts:458`) → the extension's log, the place a helper reads, states the opposite of the node's state | `extension-manager.ts:458`; `extension-package-installer.ts:67-73`; the implementer named it as open point 2 | Promote | This ticket (SR-025 created this state) | Make the line not claim an installed version when none is left: for example drop the clause (the error text already says what happened), or write it only when `package/` exists. Low: a log line in a rare edge; the card and `updateFailure` are right |
| R-8 (CRR-007) | The marker is written before `placeProgram`'s unpack, so an unpack failure marks a program that was not yet touched, and the old version reads "Not set up" although it would still work | S-9; ARCH-REV-003 note 6 | an archive that cannot be unpacked | the old version reads "Not set up: update it again"; Update again redoes the steps | `index.mjs:476` before `:479`; note 6 places the marker before the first `placeProgram` | Reject | — | the design chose the conservative side: one marker before any program step, never a certified half-replaced program. The cost is one extra Update in a rare case |
| R-9 (CRR-007) | `prepareAndPublish` now ends with `swapIn` (implementer's point 1) | Principle 10 (one owner, no duplication) | — | `runInstall` and `runUpdate` each called `stageAndPrepare` then `swapIn` with the same arguments; the fold removes that pair and keeps the publish in the one place that stages it | `extension-manager.ts:426`, `:454`, `:468-482` | Reject | — | a good change: the name says what it does, both callers need the same sequence, and the `installingParts` cleanup still runs before the publish |
| R-10 (CRR-007) | A crash between `swapIn`'s two renames leaves `package.old` and no `package/`; the sweep deletes `package.new` | S-10 | — | — | `extension-install-sweep.ts` (770, unchanged) | Reject | — | contrived timing, and the state is the same one the double failure reaches, which Install recovers (row :950) |
| CR-10 (CRR-009) | The Computers tab imports the computer-title helper from the settings feature folder: `components/workspace/tools/ComputersPanel.vue:90` → `components/settings/sharedFolders/computerTitle.ts` | Principle 11 (the planned dependency graph; design-spec.md:811 plans `ComputersPanel.vue` reading `managedComputersStore`, not settings components); `DESIGN.md` dependency direction | the project's strict module-cycles check (new in the base) reports it as a new edge inside the cyclic web group at depth 2 | one feature folder depends on another for a pure helper that belongs to neither; the edge adds to an existing cycle group (no new reciprocal pair) | `IMP-52-merged-module-cycles-strict.log:54`; the helper reads only `NodeComputer` from `utils/computersClient.ts` and is used by four settings files and the tab (`git grep computerTitleOf 3d8ddd65d6`) | Promote | This ticket (added in round 1, `32984bde4e`; my CRR-001 compared only the server graph and missed it) | Move `computerTitle.ts` to a neutral place both features already depend on, such as `utils/` beside `computersClient.ts`, and update the five imports. Low: no runtime effect, and the check exits 0 |
| R-11 (CRR-009) | `compositions → application-storage/stores` and `compositions → application-orchestration/stores` (`build-studio-server.ts:37-38`), flagged by the same check | DS-013; design-spec.md (composition owns the one run lookup) | — | the composition root builds the one run lookup Studio passes to its computers and to the application platform | `IMP-52…log:45`, `:48-52` | Reject | — | the composition root is where shared objects are built; the edge is planned (DS-013, R-5) |
| R-12 (CRR-009) | `computers → node-access` (`computer-kept.ts:5` → `node-access/domain/access-code.ts`) | design-spec.md (access code "keep, reused"); CRR-001's dependency check | — | reuse of the access-code encoding | `IMP-52…log:46` | Reject | — | planned edge, already accepted in CRR-001 |
| R-13 (CRR-009) | IMP-54/55: `test:integration:prepare` fails at the devkit (`tar` missing) and 5 integration files are Blocked on the stale packed Brief Studio | — | the incoming devkit's new dependency, not installed in this worktree (no installs without the founder's word) | the files read `applications/brief-studio/dist/importable-package` built for frontend contract 6 | `IMP-54-merged-integration-prepare.log`, `IMP-55-merged-integrations-by-impact.log` | Reject (as a finding) | — | an environment block, recorded as Blocked, not as a pass; they stay required for API/E2E once dependencies are installed with the owner's word |
| CR-11 (CRR-013) | Three headers still say the contract has "versions 1 to 3": `autobyteus-server-ts/docs/modules/extensions.md:13` (`## The extension contract (versions 1 to 3)`, while `:33` of the same doc says "versions 1 to 4"); extensions `README.md:5`; `scripts/lib/extension-package.mjs:1` | note 8 (design-spec.md:975: update the docs' version list); comments state what the code does | — | a reader of the heading or the packer's header gets the wrong version list; no runtime effect | the three lines at `b107081ab4` / `eeb89b5` | Promote | This ticket (SR-027 added version 4) | Say "versions 1 to 4" in the three places. Low |
| R-14 (CRR-013) | A version-3 description naming `computer-engine` is still "available" in this app (supported version) but provides no role | DEC-045 | — | it would install as a plain extension with no role | `extension-description.ts` `ROLE_CONTRACT_VERSION`; the manager test's "shipped" entry | Reject | — | no version-3 engine was ever published (DEC-045), and the packer refuses one, so no supported path reaches it |
| R-1 | `DELETE /rest/computers/:id` answers 204 for a temporary id | S-5 | — | — | — | Reject | — | no product path |
| R-2 | the folder resolve and the engine start can race | S-6 | — | — | — | Reject | — | contrived timing |
| R-3 | `open-folder` could launch an `.app` bundle through `shell.openPath` | — | only the user's own listed paths reach it | — | `electronApplication.ts` `open-folder` | Reject | — | the user's own folder, opened by the user |
| R-4 | `ComputersManager.vue:86` waits for the run's context by polling (100 ms, up to 8 s) | DEC-027 Open | Open on an agent's computer | bounded; no event exists to await | `ComputersManager.vue:86` | Reject | — | works; a preference, not a problem |
| R-5 | the optional `runLookupStore` input and the `let sharedFolders` closure in the composition | design (A-13), Principle 13 | — | built once, before use; a missing one fails loudly | `build-studio-server.ts:285-310`; `computer-composition.ts` | Reject | — | design-approved; Principle 13's conditions hold |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness | 1 | Pass (round 2) | Round 1 failed on CR-1 and CR-2. Both are resolved at `e49777df4c`:<br>• CR-1: `computer-docker.ts` `daemonMessageOf`, and the non-200 branch of `pullImage`;<br>• CR-2: `managedComputersStore.ts` `confirmDelete` and `confirmRemoveEngine`; `useControlledComputerNodes.ts` `forget`.<br>The other spines trace: temporary limits count active records; kept name uniqueness is case-insensitive and agrees with `requireUsable`; `applications.ownerOf` excludes kept computers; restartEngine, engineStopping, sweepAtStart and engineRemoved follow DS-005/014/016/016b; the engine package's start validates every `mountPoint` (`index.mjs` `mountPointOf`) and the update keeps the machine and its image | — |
| Implementation matches approved behavior-defining supplemental artifacts | 1 | Pass (round 2) | UIS-006 is built as DEC-039 decides: `NodeAgentsEmpty.vue`, ported from the mock, with `computers.using.*` in en and zh-CN; IMP-29 R10. The rest of the UI spec's surfaces are present (IMP-19 R1–R9); DEC-038 and DEC-034 texts are present | — |
| Data contract followed | 2 | Pass | C-A list file, C-B records (`owner` union, `applied`), C-D stamp (`readStamp` checks the shape), C-2 `hostFolders` with `mountPoint`; the tool results follow C-F (`access: "read" \| "read, write"`, `computer-calls.ts:24`) | — |
| Approved persisted-data transition decision followed | 2 | Pass | tolerant readers (rule 7) in `shared-folders-store.ts` and `computer-records-store.ts`; an unreleased 770 stamp reads as not set up, as decided; no migration | — |
| Reusable owned structures | 2 | Pass | `computer-folders.ts` owns `vmPathOf` / `nameInComputer`; `computer-container-spec.ts` owns the spec for both kinds | — |
| Shared-structure tightness | 2 | Pass | one record type with an owner union; views derived in `computer-views.ts` | — |
| Data-flow spine preserved | 3 | Pass | Each DS step is in its designed owner: SharedFolders resolves; the manager and its kept/temporary parts own the state; the engine owns the VM; the package owns `start`. The missing web step is CR-2 (category 1). | — |
| Off-spine concern clarity | 3 | Pass | image pulls (`computer-image-pulls.ts`), progress and notes are off the main line | — |
| Task design health assessment | 4 | Pass | handoff: `Boundary Or Ownership Issue` + `Missing Invariant`, `Refactor Needed Now`; the split of `computer-manager.ts` into kept/temporary keeps one owner of the records | — |
| Ownership boundary preservation | 4 | Pass | records written only through `computer-record-steps.ts`; the list only by `SharedFolders`; refusals decided only in `computer-folder-refusals.ts` | — |
| Existing capability reuse | 4 | Pass | `formatAccessCode`, `useAddWithAccessCode`, `PeerDirectory`, `nodeListStore.changeAddress` reused | — |
| Repeated coordination ownership | 4 | Pass | one serialized step tail for every record change | — |
| No unjustified duplication | 4 | Pass | — | — |
| Empty indirection | 4 | Pass | — | — |
| Authoritative Boundary Rule | 4 | Pass | `ComputerManager` is the only caller of the kept/temporary parts; REST and tools call the manager and `SharedFolders` | — |
| Dependency graph check | 5 | Pass | madge 8.0.0 (`--extensions ts --ts-config tsconfig.json`), base `ee0cab68fd` vs head `32984bde4e`: 79 new edges, all within `computers/*` or planned (design-spec.md:642-661: `node-access/domain/access-code.ts`, `remote-collaboration/settings/peer-directory.ts`, `run-history/services/agent-run-history-catalog-service.ts` read by the composition, `application-run-lookup-store` in the composition). New top-level edges: `computers → node-access` and `compositions → application-storage`, both planned (design-spec.md:429, :53). File SCCs 22 → 22, unchanged; the top-level SCC is unchanged. The forbidden edges are absent (`computers/*` → `agent-execution`/`application-*`/`run-history`; `shared-folders.ts` → `computer-manager.ts`; `computer-engine.ts` → `shared-folders.ts`).<br>Round 2 adds no server import. On the web, `AgentList.vue` now imports `windowNodeContextStore` and `nodeStore`, both shared stores; `managedComputersStore` already imported `extensionsStore` in round 1, and neither store imports it back, so there is no cycle | — |
| Visible dependencies | 5 | Pass | everything is passed in; the `let sharedFolders` closure is set before first use (R-5) | — |
| Interface / API boundary clarity | 6 | Pass | `run_in_computer` takes exactly one of `computerId` / `computerName`; owner-only routes; one subject per route | — |
| Separation of concerns / file responsibility | 7 | Pass | — | — |
| File placement | 7 | Pass | — | — |
| Flat-vs-over-split | 7 | Pass | — | — |
| Naming quality | 8 | Pass (round 2) | CR-4 resolved: `computer-manager.ts:69-72` now says where the kept rebuild calls `remove` directly | — |
| Patch-on-patch complexity | 9 | Pass | the `{ engineReady }` wrap is the design's shape, as `computer-kept.ts` already did, not a wrapper around a fix | — |
| Test scenarios clear | 11 | Pass | The unit suites cover the state machine, the resolver, the refusals and the routes. Round 2 adds:<br>• `computer-docker-pull.test.ts`: a scripted Engine API on a real unix socket covering progress, a 404 body and an in-stream error, then `ComputerImagePulls` on top (`COMPUTER_IMAGE_UNKNOWN`, and an offline reason stated once);<br>• specs for Delete and Remove, refused and failed cases included;<br>• the `AgentList` spec. | — |
| Test fixtures reusable | 11 | Pass | `computer-manager-harness.ts` shared | — |
| No stale tests | 11 | Pass | `?runId` / `listForRun` / `useRunComputers` are gone from source and tests (grep at `32984bde4e`) | — |
| API/E2E readiness | 11 | Pass | ready; the live computers e2e suites and the probe were typechecked only (implementation-handoff.md:127-128) and are for API/E2E | — |

### Round 7 (CRR-007): every exit of an Update and an Install, traced at `aaec5ea6ea` / `7990933`

Package lines are `computer-engine/server/index.mjs` at `7990933`. Core lines are `extension-manager.ts` (EM) and `extension-package-installer.ts` (PI) at `aaec5ea6ea`.

| Exit | Path in the code | Result | Design row | Verdict |
| --- | --- | --- | --- | --- |
| a download fails | `install` downloads every pin (`:509`) before `updateInPlace` (`:515`); no stamp write before it | the stamp unchanged: the old version works; `updateFailure` set (EM `:457`); the old part restarted | :944 ("a failure before any replacement") | Pass |
| a program's replacement fails (unpack, or between its two renames) | marker first (`:476`): changed programs `"replacing"`, the others and `image` kept; then `placeProgram` (`:479`) | `readStamp` accepts it (`:229-238`, strings); `setUpStamp` gives null (`:245-250`), so `status` is "Not set up" (`:622`) and `start` refuses (`:566`) in every version, since `"replacing"` equals no pin | :944, :946 | Pass |
| the VM does not boot, or the guest's Docker step fails | the marker is already written before `instanceYaml` and `limactl start` (`:476` before `:483-485`); the catch stops the VM by force (`:490`) | machine, disk and volumes kept; every version "Not set up" | :945 | Pass |
| Update again after any of the above | `install` reads a valid stamp (no `clearUnfinished`, `:504`); `changedPrograms` includes every `"replacing"` program (`:245`); the marker is rewritten with the same set, the steps redone, the full stamp last (`:495`) | converges; no `limactl delete` | :947 | Pass |
| a stamp write cut short | `writeStamp` writes `engine.json.tmp` and renames it over (`:240-244`); `readStamp` reads only `engine.json` | the earlier stamp; a torn `.tmp` is ignored and overwritten by the next write | :948 | Pass |
| the publish is refused | PI `:67`; the catch renames `package.old` back (`:70`), then rethrows the publish's error (`:73`) | `updateFailure` set; `package.new` discarded (EM `:459`); the old part restarts and reads the new full stamp, so "Not set up"; Update is offered; the retry's `install` finds nothing to change and publishes | :949 | Pass |
| the publish and its restore both refused | PI `:70-71`: one error names both | no `package/`: the item is `notInstalled` (EM `itemOf`, `installed.kind === "none"`), so no failure line (note 7); Install clears `updateFailure` (EM `:118`) and converges on the valid stamp. **The log line claims "the installed version stays"** (EM `:458`) | :950 | Pass, with CR-9 (Low) |
| only the delete of `package.old` fails | PI `:76-77` returns `{leftover}` | the Update succeeded: no `updateFailure`; the log line gets the warning through `withLeftover` (PI `:19-20`; EM `:455`, Install `:430`); the next `swapIn` removes the leftover first (PI `:61`), and if that fails nothing has changed yet | :951 | Pass |
| Install after an earlier Update failed | `install` clears `installFailures` and `updateFailures` (EM `:117-118`) | no stale failure line or steps | C-J `:365` | Pass |
| the node quits during an Update | the start-up sweep deletes `package.new` beside an installed `package/` (770) | after the marker, the old package reads "Not set up" and offers Update; before it, it works | DS-015 | Pass |

Every `updateFailures` write and clear (EM `:118`, `:133`, `:165`, `:457`) matches C-J's moments (design-spec.md:365): set by a failed Update; cleared by Update, Install and Remove.

| Check | Category | Result | Evidence |
| --- | --- | --- | --- |
| Runtime correctness | 1 | Pass, with CR-9 (Low) | the exit table above |
| Data contract (C-D, C-J) | 2 | Pass | the marker keeps the stamp's shape (three strings, `image` kept), so `readStamp` stays one rule; `PackageSwap` is `{leftover: string \| null}` as C-J says (PI `:16`); no new stored field in core |
| Persisted-data transition | 2 | Pass | `"replacing"` is a new value in an existing field, written only by an update in progress, and read as "not set up" by every version (an older one compares pins too). No migration, as the design decides |
| Spine | 3 | Pass | DS-015's order holds: downloads → marker → replacements → full stamp; stage → `install(ctx)` → publish |
| Ownership | 4 | Pass | the package alone owns the stamp and its marker; `ExtensionPackageInstaller` alone owns the folder swap and its restore; `ExtensionManager` alone owns `updateFailures` and the log lines. `withLeftover` lives with `PackageSwap`, the data it formats. The fold into `prepareAndPublish` removes a repeated pair (R-9) |
| Dependencies | 5 | Pass | no new module pair: EM already imported `extension-package-installer.ts` (a type before, now also `withLeftover`); the package adds no import; the web removes a prop |
| Interfaces | 6 | Pass | `swapIn` returns what the caller needs (the leftover) and throws only for a failed swap; `EngineUpdateSteps` takes only `version` |
| Naming and comments | 8 | Pass; CR-8 still open | `REPLACING`, `PackageSwap`, `withLeftover`, `prepareAndPublish` say what they are; the README, the module docs and the component comment now describe the marker and the swap correctly |
| No legacy | 9 | Pass | the `installed` prop and the `keep` key are gone, not kept beside the new ones; the catalog spec asserts `keep` is undefined in both languages |
| Cleanup | 10 | Pass | no dead code; `stageAndPrepare` renamed, not kept |
| Tests | 11 | Pass | package: four update tests (all three marked after a guest failure, then the retry; a replacement cut between its renames; the stamp at boot already marked; the rename-only stamp write and a torn `.tmp`). Core: three manager tests (refused publish, double failure then Install, leftover) and three installer tests. Each new test fails on the old code (IMP-40; the core ones on `1d60a83c3a`, implementation-handoff.md) |

### Round 8 (CRR-009): the base merge `3d8ddd65d6`

Hand-resolved conflicts (`git show --cc 3d8ddd65d6`):

| File | Resolution | Verdict |
| --- | --- | --- |
| `S/src/application-platform/runtime/build-application-platform-runtime.ts` | `ApplicationPlatformBuildInput` keeps both fields: 808's optional `runLookupStore` (`:92`) and 810's `workerStderrEcho` (`:94`). The body is each side's: `input.runLookupStore ?? new ApplicationRunLookupStore(…)` (`:112`), `workerStderrEcho: input.workerStderrEcho` (`:197`) | Pass |
| `S/src/compositions/studio-application-services.ts` | Studio passes `runLookupStore: input.runLookupStore` (DS-013) and `workerStderrEcho: null` (810 DEC-008). The standalone host (base file, automatic) passes `workerStderrEcho: process.stderr` (`start-standalone-application-host.ts:311`) and no lookup, so the runtime builds its own | Pass |
| `W/tests/e2e/mobile-turn-failure-cases.mjs` | the base's whole file (`aeb6f88677`, autobyteus-789's baseline fix), blob-equal to `441b6f8666`. Both sides fixed the same MSP-83-5 race; the base holds each phone's outgoing `CONTINUE_TURN` and checks both result frames (`accepted`, `already_continued`). The ticket's `routeWebSocket` hold (`5e9b989630`, reviewed in CRR-008) is dropped, so one mechanism remains | Pass |

Automatic merges, read on both sides:
- `api/rest/index.ts`: the base adds `agentConversations`; the ticket adds the shared-folder routes and the computers' dependency type.
- `node-route-permissions.test.ts`: the base adds the phone rows of the application page's agent conversation; the ticket's owner-only rows for computers and shared folders are unchanged.
- `run-binding-deletion-computers.integration.test.ts`: the base adds `ApplicationBindingOperationQueue` to the host; the ticket's ownership and deletion cases are unchanged.
- `GLOSSARY.md`: 789's and 810's terms; no clash with 808's.
Each keeps both sides.

The rerun plan against the four groups (`reusing-test-results.md`):

| Group | Reran (implementation-handoff.md, "Base merge (round 6, DR-001)") | Covered? |
| --- | --- | --- |
| 1. Cheap whole-tree checks | server and web typechecks (IMP-47/48), `codegen:check` (IMP-49), licensing and hygiene (IMP-50), contract-dist (IMP-51), strict module-cycles (IMP-52, exit 0; four findings, dispositions above: CR-10, R-11, R-12) | Yes |
| 2. Tests of the hand-resolved files | the units of application-platform, compositions and the standalone host (IMP-53, 1,598 tests); `application-worker-stack-report` (810's echo through the merged composition, IMP-55); the phone probe parses and its case IDs pass (IMP-59). The MSP-83 run itself is listed for API/E2E | Yes; MSP-83-1…6 left to API/E2E |
| 3. The ticket's tests the base changed | `run-binding-deletion-computers` (IMP-55, Pass); `node-route-permissions` (IMP-53, Pass); the CFA fixture moved to frontend contract 7: listed for API/E2E | Yes; CFA-01…11 left to API/E2E |
| 4. Incoming tests over the ticket's code | application-orchestration and application-backend integrations (IMP-55: binding deletion, single stop, configuration worker, agent-communication WS: Pass); the incoming web specs in settings and mobile (IMP-57, 522 tests); 5 Brief Studio and standalone integrations Blocked by IMP-54 (R-13) | Yes, except the 5 Blocked files, listed for API/E2E after the install |

What stands: the engine package (IMP-40), the skills and the rendered check (IMP-46). No incoming change touches the Extensions page, its panels, the Computers tab, the engine package or the computers module (`git diff --name-only a8d348cd22 441b6f8666` lists none of them).

## Source File Size And Structure Audit (If Applicable)

How it was counted: effective lines are non-blank lines that are not comment-only (`//`, `/* … */`, `<!-- -->`), counted with a script on `git show <commit>:<path>`. The implementer's numbers count every non-blank line (comments included), so they are higher. Every changed source file was counted; the table lists the ones over 200, the new owners, and the package file.

| Source File | Before (base) | After | `>500` | `>220` Delta | SoC / Ownership | Placement | Classification | Required Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `autobyteus-extensions/computer-engine/server/index.mjs` | 424 | 476 (570 non-blank, comments included) | Pass — deviation recorded, reason holds (SR-019: ≤ 580; the contract allows one module; FU-808-04) | +52 | sectioned 1–5 | Pass | Pass | — |
| `autobyteus-web/electron/application/electronApplication.ts` | 464 | 475 | Pass | +11 | Pass | Pass | Pass | — |
| `autobyteus-server-ts/src/compositions/build-studio-server.ts` | 384 | 389 | Pass | +5 | Pass | Pass | Pass | — |
| `autobyteus-web/components/settings/nodes/NodeRow.vue` | 367 | 379 | Pass | +12 | Pass | Pass | Pass | — |
| `autobyteus-server-ts/src/computers/computer-manager.ts` | 406 | 367 | Pass | −39 (split) | Pass | Pass | Pass | — |
| `autobyteus-server-ts/src/computers/computer-kept.ts` | new | 341 | Pass | new | Pass | Pass | Pass | — |
| `autobyteus-server-ts/src/computers/shared-folders.ts` | new | 301 | Pass | new | Pass | Pass | Pass | — |
| `autobyteus-web/stores/managedComputersStore.ts` | new | 216 | Pass | new | Pass | Pass | Pass | — |
| `autobyteus-server-ts/src/computers/computer-docker.ts` | 118 | 209 | Pass | +91 | Pass | Pass | Pass | — |
| `autobyteus-server-ts/src/computers/computer-temporary.ts` | new | 186 | Pass | new | Pass | Pass | Pass | — |
| `autobyteus-web/components/workspace/tools/ComputersPanel.vue` | 118 | 150 | Pass | +32 | Pass | Pass | Pass | — |
| `autobyteus-server-ts/src/computers/computer-folder-refusals.ts` | new | 112 | Pass | new | Pass | Pass | Pass | — |

Round 2 (`32984bde4e` → `e49777df4c`, counted the same way):

| Source File | Round 1 | Round 2 | `>500` | Delta | Classification |
| --- | --- | --- | --- | --- | --- |
| `autobyteus-server-ts/src/computers/computer-docker.ts` | 209 | 223 | Pass | +14 | Pass |
| `autobyteus-server-ts/src/computers/computer-manager.ts` | 367 | 367 | Pass | 0 (comment only) | Pass |
| `autobyteus-web/components/agents/AgentList.vue` | 251 | 264 | Pass | +13 | Pass |
| `autobyteus-web/stores/managedComputersStore.ts` | 216 | 225 | Pass | +9 | Pass |
| `autobyteus-web/composables/useControlledComputerNodes.ts` | 45 | 54 | Pass | +9 | Pass |
| `autobyteus-web/components/agents/NodeAgentsEmpty.vue` | new | 25 | Pass | new | Pass |
| `autobyteus-web/stores/extensionsStore.ts` | 170 | 172 | Pass | +2 | Pass |
| `autobyteus-web/components/settings/extensions/ExtensionDialogs.vue` | 92 | 93 | Pass | +1 | Pass |

Round 7 (non-blank lines, comments included, the measure the bounds use):

| Source File | Before | Round 7 | Bound | Classification |
| --- | --- | --- | --- | --- |
| `autobyteus-extensions/computer-engine/server/index.mjs` | 580 (`d2bf61e`) | 589 (`7990933`) | 600 (SR-019, raised by SR-025) | Pass — deviation recorded, reason holds; FU-808-04 |
| `autobyteus-server-ts/src/extensions/services/extension-manager.ts` | 500 | 500 | not over 500 | Pass (the fold into `prepareAndPublish` paid for the new lines) |
| `autobyteus-server-ts/src/extensions/packages/extension-package-installer.ts` | 72 | 88 | — | Pass |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | Pass | `?runId` removed outright (clean cut, rule 9); the old stamp is not read as current |
| No legacy old-behavior retention in changed scope | Pass | `useRunComputers` deleted |
| Dead code removed in the touched files and modules | Pass (round 2) | CR-3 resolved: `ComputerStopReason` deleted at `e49777df4c` |

## Dead / Obsolete / Legacy Items Requiring Removal (Mandatory If Any Exist)

None open. Round 1 listed `ComputerStopReason` (`computer-lifecycle.ts:27` at `32984bde4e`, DeadCode); round 2 deleted it.

Every other new export is used, in its own file or elsewhere. The localization keys of `sharedFolders.ts` are used, the dynamic ones through template keys. en and zh-CN have the same keys: 131 in round 1, 134 with the three `computers.using.*` keys of round 2, all used by `NodeAgentsEmpty.vue`.

## Docs-Impact Verdict

- Docs impact: `Yes`, already done in this change: `computers.md`, `node_access_model.md` (NAS-77/78), the web docs, the skill, and the package texts.
- Why: new routes, tools, lists and the engine's update.
- Files or areas likely affected: done in round 2: `computers.md`'s Delete and Remove lines, `autobyteus-web/docs/settings.md` (Controlled nodes), and `autobyteus-web/docs/agent_management.md` (`NodeAgentsEmpty.vue`).

## Additional Material Premise Validation (When Required)

None. ARCH-REV-002's premises stand, and the scenarios above carry the review.

## Review Scorecard (Mandatory)

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Runtime Correctness And Behavioral Fidelity | 10 (re-scored; was 7 for CR-1, CR-2, CR-5, all resolved) | — |
| 2 | Data Contract And Data-Model Tightness | 10 (carried from CRR-001) | — |
| 3 | Data-Flow Spine Clarity And Preservation | 10 (re-scored: the forget step sits where DS-011/DS-016b attach it) | — |
| 4 | Ownership Clarity And Boundary Encapsulation | 10 (re-scored: `forget` uses the node list's own removal; no second owner) | — |
| 5 | Dependency Graph And Direction | 10 (re-scored: no new server edges; the web edges go to shared stores, with no cycle) | — |
| 6 | API / Interface / Query / Command Clarity | 10 (carried from CRR-001) | — |
| 7 | Separation Of Concerns And File Placement | 10 (re-scored: round-2 sizes above) | — |
| 8 | Naming Quality And Local Readability | 10 (re-scored; was 9.5 for CR-4, resolved) | — |
| 9 | No Backward-Compatibility / No Legacy Retention | 10 (carried from CRR-001) | — |
| 10 | Cleanup Completeness | 10 (re-scored; was 8 for CR-3, resolved) | — |
| 11 | Tests And API/E2E Readiness | 10 (re-scored: the new tests) | — |

Overall at CRR-002: 10/10, Pass.

CRR-003 (failure-origin) updated only the affected rationale: category 1 had an open `High`, CR-6, a gap in the earlier review, so it was `7`.

CRR-004 (round 4, Targeted Delta Review) re-scores the categories the fix touches:

| # | Category | Score at CRR-004 | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Runtime Correctness And Behavioral Fidelity | 10 (CR-6 resolved) | — |
| 3 | Data-Flow Spine Clarity And Preservation | 10 (DS-002 now holds on the failure branch too: a rejected start stops the provider; the package applies C-2 to a running machine) | — |
| 4 | Ownership Clarity And Boundary Encapsulation | 10 (each owner fixes its own half: the package owns what the VM shares; `ComputerEngine` owns `running`/`applied`; one `stopProvider` for both of core's stop paths) | — |
| 5 | Dependency Graph And Direction | 10 (no import added on either side) | — |
| 7 | Separation Of Concerns And File Placement | 10 (`index.mjs` at 580 non-blank lines, exactly SR-019's bound: Pass, deviation recorded, reason holds; no headroom left, see Residual Risks) | — |
| 11 | Tests And API/E2E Readiness | 10 (tests on both sides, each failing on the old code) | — |

Categories 2, 6, 8, 9 and 10 carry from CRR-002 at 10. Overall: 10/10, Pass.

CRR-006 (round 6, Targeted Delta Review) re-scores the categories IR-004 touches:

| # | Category | Score at CRR-006 | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Runtime Correctness And Behavioral Fidelity | 10 (CR-7 resolved: the steps follow C-J) | — |
| 2 | Data Contract And Data-Model Tightness | 10 (`updateFailure` exactly as C-J's table; `message` is built from it, so there is no second copy of the text) | — |
| 4 | Ownership Clarity And Boundary Encapsulation | 10 (`ExtensionManager` stays the only writer; the web only reads) | — |
| 7 | Separation Of Concerns And File Placement | 10 (`extension-manager.ts` at 500 non-blank lines, 497 before: not over the limit; `EngineUpdateSteps.vue` where the mapping puts it) | — |
| 8 | Naming Quality And Local Readability | 9.5 | CR-8 (Low) |
| 11 | Tests And API/E2E Readiness | 10 | — |

Categories 3, 5, 6, 9 and 10 carry from CRR-004 at 10. Overall: 10/10 rounded (109.5/11 ≈ 9.95). Pass, with one `Low` (CR-8).

CRR-013 (round 10, Targeted Delta Review of SR-027 and the three Lows) re-scores the categories it touches:

| # | Category | Score at CRR-013 | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Runtime Correctness And Behavioral Fidelity | 10 (CR-9 resolved; SR-027 traced: a released app at `[1,2,3]` reads the version-4 engine as `newerAutoByteus` before Install (IMP-70), this app reads the role from 4) | — |
| 2 | Data Contract And Data-Model Tightness | 10 (the contract boundary moves in core, package and packer together; `start`'s shape unchanged; no `mountPoint` fallback) | — |
| 5 | Dependency Graph And Direction | 10 (CR-10 resolved: `utils/computerTitle.ts`; IMP-81 no longer lists the web edge) | — |
| 8 | Naming Quality And Local Readability | 9.5 (CR-8 resolved; CR-11 new) | CR-11 (Low) |
| 11 | Tests And API/E2E Readiness | 10 (the required durable tests on both sides: version 4 provides the role, 3 and 2 none, 5 `newerAutoByteus`; the packer refuses 3 and 2; each fails on the old rules) | — |

The other categories carry at 10. Overall: 109.5/11 ≈ 9.95, shown as 10/10. Pass, with one `Low` (CR-11). CRR-011 carried CRR-009's scores.

CRR-009 (round 8, Targeted Delta Review of the base merge) re-scores the category the merge's check touches:

| # | Category | Score at CRR-009 | Open finding IDs |
| --- | --- | --- | --- |
| 5 | Dependency Graph And Direction | 9.5 (the strict module-cycles check: no new reciprocal pair; two server edges planned; one web edge across feature folders) | CR-10 (Low) |

Categories 1 (9.5, CR-9), 8 (9.5, CR-8) and the rest (10) carry from CRR-007. The merge's resolutions keep both sides and change no behavior of this ticket. Overall: 108.5/11 ≈ 9.86, shown as 9.9/10. Pass, with three `Low`s, one in each of three categories (CR-8, CR-9, CR-10).

CRR-007 (round 7, Full Re-Audit of the update path) re-scores every category:

| # | Category | Score at CRR-007 | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Runtime Correctness And Behavioral Fidelity | 9.5 (every exit of the Update and the Install matches DEC-043 and rows :944-951; one log line contradicts the double failure) | CR-9 (Low) |
| 2 | Data Contract And Data-Model Tightness | 10 (the marker keeps C-D's shape; `PackageSwap` as C-J) | — |
| 3 | Data-Flow Spine Clarity And Preservation | 10 (downloads → marker → replacements → full stamp; stage → install → publish) | — |
| 4 | Ownership Clarity And Boundary Encapsulation | 10 (one owner each: stamp, swap, failures and log) | — |
| 5 | Dependency Graph And Direction | 10 (no new module pair) | — |
| 6 | API / Interface / Query / Command Clarity | 10 (`swapIn` throws only for a failed swap; the leftover is a value) | — |
| 7 | Separation Of Concerns And File Placement | 10 (`index.mjs` 589 of 600; `extension-manager.ts` 500, not over) | — |
| 8 | Naming Quality And Local Readability | 9.5 | CR-8 (Low, carried) |
| 9 | No Backward-Compatibility / No Legacy Retention | 10 (`installed` and `keep` removed, not kept) | — |
| 10 | Cleanup Completeness | 10 | — |
| 11 | Tests And API/E2E Readiness | 10 (each exit has a test that fails on the old code) | — |

Overall: 109/11 ≈ 9.91, shown as 9.9/10. Pass, with two `Low`s in different categories (CR-8, CR-9).

## Findings

CRR-013: CR-8, CR-9 and CR-10 are resolved. One new `Low`, CR-11, is open; it doesn't block a pass.

| Finding | Status | Verification at `b107081ab4` / `eeb89b5` |
| --- | --- | --- |
| CR-8 | Resolved (CRR-013) | `api/graphql/types/extensions.ts`: `ExtensionUpdateFailureGql` keeps its own comment; `ExtensionItemGql`'s comment is back directly above its `@ObjectType()` |
| CR-9 | Resolved (CRR-013) | `extension-manager.ts:458` logs "update to x failed: <error>" with no claim about the installed version; the double-failure test asserts the line contains no "the installed version stays" |
| CR-10 | Resolved (CRR-013) | `computerTitle.ts` moved unchanged (100% rename) to `autobyteus-web/utils/`; the five imports updated; no reference to the old path is left outside `tickets/`; IMP-81 lists no `components/workspace → components/settings` edge |

### CR-11 — Low, category 8 (open, CRR-013): three headers still give the contract's versions as "1 to 3"

- Protects: note 8 (design-spec.md:975, "update the docs: … the version list"), and comments that state what the code does.
- Problem: version 4 is now supported (`extension-description.ts` `SUPPORTED_CONTRACT_VERSIONS`), and the body of `extensions.md` says "versions 1 to 4" (`:33`). Three headers still say "versions 1 to 3":
  - the heading `autobyteus-server-ts/docs/modules/extensions.md:13`;
  - extensions `README.md:5`;
  - the packer's header `scripts/lib/extension-package.mjs:1`, in the file whose rule SR-027 changed.
- Required action: say "versions 1 to 4" in the three places. It can go with the next change; it doesn't block API/E2E.
- Classification: `Local Fix`, implementation (Low).

CRR-009: no `Medium` or `High` is open. One new `Low`, CR-10. CR-8 and CR-9 (`Low`) are still open. None blocks a pass.

### CR-10 — Low, category 5 (open, CRR-009): the Computers tab depends on the settings feature folder for its title helper

- Protects: Principle 11 (the real dependency graph matches the planned one) and the project's folder-cycle rule. The project's strict `check:module-cycles`, which came with the base, flags the edge for a disposition.
- Problem: `components/workspace/tools/ComputersPanel.vue:90` imports `computerTitleOf` from `components/settings/sharedFolders/computerTitle.ts`. The helper reads only `NodeComputer` (`utils/computersClient.ts`), and it serves both features: four settings files and the tab. So it belongs to neither feature. The import adds a new edge inside the already cyclic web group at depth 2 (`IMP-52-merged-module-cycles-strict.log:54`). The design plans the tab to read `managedComputersStore` (design-spec.md:811), not settings components. The edge has been there since round 1 (`32984bde4e`). My CRR-001 dependency check compared only the server graph, so I missed it.
- Required action: move `computerTitle.ts` to a neutral place both features already use, for example `utils/computerTitle.ts` beside `computersClient.ts`, and update the five imports. It can go with the next change to these files, together with CR-8 and CR-9. It doesn't block API/E2E.
- Classification: `Local Fix`, implementation (Low). The implementer recorded it as a candidate follow-up. It is this ticket's, because this ticket added the edge.

CRR-007: no `Medium` or `High` is open. One new `Low`, CR-9; CR-8 (`Low`) is still open. Neither blocks a pass.

### CR-9 — Low, category 1 (open, CRR-007): after a double publish failure, the log line says "the installed version stays"

- Protects: S-9, the double publish failure of design-spec.md:950; DEC-043's honesty rule (the texts no longer promise an installed version that may not work).
- Problem: `runUpdate`'s catch always appends "; the installed version stays" (`extension-manager.ts:458`). When the publish and its restore both fail, `swapIn`'s error already ends "the earlier package could not be put back either: …" (`extension-package-installer.ts:70-71`). The log line then states both, in one line: no `package/` is left, and the item offers Install. The extension's log is what a helper reads. The card itself is right (note 7).
- Required action: don't claim an installed version when none is left. For example, drop the clause, since the error says what happened, or add it only when `package/` exists. A test on the double-failure case can assert the line. It can go with the next change to this file, like CR-8; it doesn't block API/E2E.
- Classification: `Local Fix`, implementation (Low). The implementer raised it as open point 2 of IR-005.

CRR-006: CR-7 is resolved. One new `Low`, CR-8, is open; it doesn't block a pass.

| Finding | Status | Verification at `1509763a63` |
| --- | --- | --- |
| CR-7 | Resolved (CRR-006) | **Server:** `ExtensionManager.runUpdate`'s catch stores `{version, message}` (`extension-manager.ts:458`); it is cleared when an Update starts (`:132`) and on Remove (`:164`), the moments C-J names. The item carries `updateFailure`, and `message` keeps "Update to x failed: …" for every extension (`:354`, `:360`). GraphQL adds `ExtensionUpdateFailureGql` and the nullable field. **Web:** the fragment selects it; `ExtensionsManager.vue:48-49` renders `EngineUpdateSteps` in the card's `notice` slot (`ExtensionCard.vue:83`, in the mapping at design-spec.md:797) only when `provides === 'computer-engine' && updateFailure`. The component matches the mock's markup (`0ef290c6`), keeps `role="alert"`, and uses the four `computerEngine.updateFailed.*` keys. The en and zh-CN texts equal design-spec.md:948-951 word for word. The package and the extension contract are unchanged. **Tests:** set, clear and the unchanged message (`extension-manager.test.ts`); steps only for the engine with a failure (`ExtensionsManager.spec.ts`); zh-CN parity and placeholders (`engineUpdateStepsCatalog.spec.ts`). IMP-33 to IMP-39 pass, including the rendered R11 and R11z. |

### CR-8 — Low, category 8 (open, CRR-006): a doc comment now documents the wrong GraphQL type

- Protects: comments that say what a declaration is (an engineering contract).
- Problem: `ExtensionUpdateFailureGql` was inserted between `ExtensionItemGql`'s doc comment and its class. So `api/graphql/types/extensions.ts:15` ("One extension of this node: the ExtensionItem of design-spec.md (Data Contract), field for field.") now sits above `ExtensionUpdateFailureGql`'s own comment (`:16`) and class (`:18`), and `ExtensionItemGql` (`:24`) has no comment.
- Required action: move the comment at `:15` back above `ExtensionItemGql`. It can be done with the next change to that file; it doesn't block API/E2E.
- Classification: `Local Fix`, implementation (Low).

### CR-7 — Medium, category 1 (open, CRR-005): the design promises a "steps text" for an update that fails, but defines neither the steps nor their owner

- Protects: REQ-026 ("When a step cannot be done automatically, the card shows the user what to do, step by step"); AC-027's negative clause; UC-017; DS-015; `shared-folders-flow.md:104` ("when a step cannot be done automatically, the card shows the steps").
- Supported scenario (S-8): the owner updates the engine with a kept computer, and a step of the in-place update fails. Here the VM did not boot within 180 s (SKL-11). An update can fail this way, and the requirement covers it explicitly.
- What the code does, traced:
  - The package's `updateInPlace` (`index.mjs:465`) throws "The virtual machine did not start: …" (`:477`) after a forced stop (`:481`).
  - `ExtensionManager.runUpdate` keeps the installed version and stores `Update to <v> failed: <the error>` (`extension-manager.ts:455`). The card shows that string as it is (`ExtensionCard.vue:70`), next to the ordinary "Update to 1.0.1" button (`SKL-11-card.log`).
  - Nothing tells the user what to do. Nothing is deleted, though: the same disk booted after the failure with its login and both files, and SKL-12's Remove passed (`SKL/SKL-11.json`, `SKL-12.json`).
- Why this is the design's gap, not the implementation's:
  - The only place the design mentions it is its risk table: "REQ-026 Update fails midway | Pass | … the old version keeps running ("Update to x failed: …" with the steps text)" (`design-spec.md:906`).
  - No section says which update failures count as "cannot be done automatically", what the steps are, or who writes them.
  - The file mapping gives the package only "`install` in-place update, … `TEXT.stopped`" (`:787`) and `ExtensionCard.vue` only "Update / Remove confirms for the engine" (`:772`). No message key or package text exists for it.
  - The implementation followed the design. Writing the steps would mean the implementer defines product behavior.
  - The package is also at exactly SR-019's bound of 580 lines, so putting a steps text there needs a decision first.
- Required (Solution Designer):
  1. Decide which update failures the card answers with steps. Is a VM that doesn't boot one of them, or is a plain retry the automatic path?
  2. Decide the steps' content, in en and zh-CN. For this case the state after the failure is known: the installed version stays, its new Lima and Docker CLI are already in place, the stamp is unchanged so a retried Update redoes every step, and the VM and the kept computers are intact.
  3. Decide the owner and file. Either the package's error carries the steps (it knows the failed step, but has no room under SR-019), or core / the card maps a package failure code to a text (the extension contract would then need a code). Then update the design and its file mapping.
- Classification: `Design Impact`, Solution Designer. This differs from API/E2E's preliminary `Local Fix`, because the behavior isn't defined. Once it is, the implementation follows as a Local Fix, through implementation review and API/E2E.

**Held, not attributed (R-7): why the VM didn't boot in SKL-11** (`Unclear`).
- Lima's host agent started its vsock SSH forwarder and stopped it at once: "accept: bad file descriptor" (`SKL-11-HA.log:5-7`). The boot then waited at "SSH 1/5" until 180 s (`SKL-11-engine.log:9`).
- One lead, not a cause: just before, the lifecycle stop had to force-stop the VM after its 3 s graceful stop timed out. The update booted the VM 0.7 s later (`SKL-11-engine.log:2-3`).
- Against a product cause: the start right after the failure booted the same disk with the same Lima 2.3.1 (already in place, `index.mjs:470`), and the round-1 continuation (`SKL-resume2/SKL-11.json`) passed the update.
- The machine was under heavy load (over 400 at cleanup, by API/E2E's note).
- Neither the source nor the evidence shows a product cause. I'm not asking for a longer deadline or a retry. If it recurs, capture the full `ha.stderr.log` and the previous host agent's exit before attributing it. Its link to R-6 is not established.

**Checked and fine:** recovery of the pinned package. The stamp is written last (`index.mjs:486`), so a failed update leaves the old pins. The card keeps offering "Update to 1.0.1", and a retry redoes all three programs: the Lima and CLI swaps are repeatable, and the engine is copied into the VM again. The installed 1.0.0 part runs the new Lima and CLI on the same disk, which SKL-11's follow-up start showed works. No finding.

CRR-004: no open findings. CR-6 is resolved, as verified in the code:

| Finding | Status | Verification |
| --- | --- | --- |
| CR-6 | Resolved (CRR-004) | **Package (`d2bf61e`):** `start` (`index.mjs:550`) compares the `mounts:` block of the running machine's instance `lima.yaml` with the one `vmYaml` writes for the request (`mountsOf`, `:204`; the comparison at `:563`). If they differ, it stops the machine (graceful, then forced, `:565`), and the existing stopped path writes the new `lima.yaml` and boots. A missing or unreadable `lima.yaml` reads as different, so it restarts: the safe side. With the same folders it answers as before. **Core (`49e54cf513`):** in `ensureRunning`, a rejected `role.start` stops the provider when it is still the same epoch (`computer-engine.ts:70-73`), through `stopProvider` (`:116`), which `stop()` shares (`:112`). A start released meanwhile stops nothing; the provider's own stop handles it. With no provider, `role.stop` does nothing (`computer-engine-role.ts:103-106`). **Tests:** the package test (`tests/computer-engine.test.mjs:331`) covers a folder added, an access changed, a folder removed, and the same folders → no `limactl` call. The core tests (`computer-engine.test.ts:92`, `:106`, `:122`) cover: stop after a failure; `applied()` null; the next start passes the current folders; a failing stop is logged and doesn't hide the start's reason; no stop after a release. Recorded results: IMP-30 60/60, IMP-31 718/718 in 76 files, IMP-32 typecheck. |

The CRR-003 entry below is kept for the record.

### CR-6 — High, category 1 (CRR-003; resolved in CRR-004): after a failed engine start, the next start reports folders the VM does not have

- Protects:
  - UC-006, UC-012 and UC-017; DS-002 (the package start writes the folder list and boots the VM, then core records `applied = hostFolders`);
  - C-2 ("the folders apply at each start"; the comment at `index.mjs:561`);
  - REQ-003 and REQ-006; AC-004 and AC-006;
  - the engine card's text: the VM "stops when none is running" and "sees only … the folders you add".
- Supported scenario: S-7, below. An owner's kept computer fails to start because Docker in the VM does not answer within 60 s. That is a listed failure (`COMPUTER_START_FAILED`: "Try once more"), and it happened on the real VM in SKL-r3. The owner then changes Shared folders and starts again. That sequence is a normal recovery, not a contrived race.
- Problem, traced in the code:
  1. `ComputerEngine.ensureRunning` (`computer-engine.ts:62-82`): when `role.start` rejects (`:70`), the engine stays `running = false`, and nothing stops the provider. The package's `start` (`index.mjs:547-569`) booted the VM, then failed in `waitForDocker` (`:568`), so it leaves the VM running.
  2. `ComputerManager.engineIdle` (`computer-manager.ts:432-433`) stops the engine only while `engine.isRunning()`. That is now false, so the VM keeps running. The card says Running while core says stopped (SKL-R: `core running: false provider: { ready: true, message: 'Running' }`).
  3. While core believes it is stopped, `applied()` is `null`, so a folder added now shows `waiting: null` (correct for that belief).
  4. On the next start, the package finds the VM `Running` (`index.mjs:558`). It skips rewriting `lima.yaml` and booting, waits for Docker, and answers with the endpoint. Core then records `applied = hostFolders` (`computer-engine.ts:75`): three folders, against the VM's two (SKL-R: "core applied: [3] actual configuration: [2]"; there is no `limactl` call after the failed start).
- Consequences, on a supported path:
  - A computer given the new folder gets a bind whose source does not exist in the VM. `--mount type=bind` (`computer-docker.ts:94`) then fails, so the start fails although the list and `applied` say the folder is there.
  - An access change behaves the same way: the new mount point is missing.
  - A folder the user removed stays mounted in the VM until the engine really stops.
  - The VM keeps holding its memory while no computer runs.
  - This persists until the engine stops for another reason.
- Ticket scope: this ticket. The Running shortcut (`index.mjs:558`) and the unstopped failed start both date from 770 (`ac4ed3d:index.mjs:495`; `507a322ab2:computer-engine.ts:45-59`). They were harmless while the VM's folders were fixed. 808 made the folder list change between starts and added `applied`, which `SharedFolders` (PENDING / `waiting`) and the container specs rely on. This change turns the old shortcut into a wrong `applied`.
- Required action (implementation), proportionate to two owners:
  - **Package (the owner of C-2):** `start` must never answer success with mounts other than the ones it was given. When the VM is already `Running` and its instance `lima.yaml` mounts differ from the requested `hostFolders`, stop it, write the new `lima.yaml` and boot it. When they match, keep it as today. This is safe: core calls `start` only while it holds no running computer.
  - **Core (`ComputerEngine`, the owner of the engine's state):** when `role.start` rejects in the same epoch, stop the provider (`role.stop`, failure logged, as `stop()` does). A failed start then leaves no VM running and no state the core does not know.
  - **Regression tests:**
    - a server unit test: a rejected `role.start` → `role.stop` called, `applied()` is `null`, and the next start passes the current folders;
    - a package test in `tests/computer-engine.test.mjs`: `start` on a `Running` VM with different folders → stop, rewritten `lima.yaml`, boot; with the same folders → no restart;
    - API/E2E then reruns SKL-R and the live SKL-08/09 path.
- Classification: `Local Fix`, implementation. No requirement or design change: DS-002 and C-2 already say the folders apply at each start; the code does not keep that.
- Origin: an implementation defect and a gap in the earlier review. In CRR-001 I traced DS-002 through the package's `start` but did not check its `Running` branch against the new `applied` claim. The source showed it.

**Not attributed: the first Docker timeout in SKL-r3** (SKL-08, after an edit and restart; failed retry 60665 ms, `SKL-r3/SKL-09.json`). Its cause is `Unclear`. The source does not show it, and the same path passed later in SKL-r4 (`SKL-r4/SKL-08.json`, `SKL-09.json`). The repeated failures after it in r3 (SKL-09 to SKL-12) are consistent with CR-6: the VM was left running. If the timeout comes back after the fix, collect the VM's `journalctl -u docker` and Lima's host-agent logs before attributing it. No blind full rerun.

Round 2: no open findings. All five round-1 findings are resolved, as verified in the code at `e49777df4c`:

| Finding | Round-2 status | Verification |
| --- | --- | --- |
| CR-1 | Resolved | `computer-docker.ts` reads a non-200 body and rejects with its `message` (`daemonMessageOf`); every rejection carries the daemon's reason alone, so `computer-image-pulls.ts:6` matches `manifest unknown` again and the reason is worded once. Proved by `computer-docker-pull.test.ts` (5 tests; 4 fail against `32984bde4e`, per the handoff). |
| CR-2 | Resolved | `confirmDelete` forgets the node only after the node accepted the Delete. `confirmRemoveEngine` collects the kept computers' node ids before the Remove and forgets them only if `extensionsStore.remove` returns `true`. `forget` uses `nodeStore.removeRemoteNode`, the removal Settings → Nodes uses (`windowNodeCollaborationConnector.ts:30`); its revocation answer is ignored, correctly, since the node is gone. The specs cover refused and failed cases. |
| CR-3 | Resolved | `ComputerStopReason` is deleted. |
| CR-4 | Resolved | `computer-manager.ts:69-72` names the direct `remove` in the kept rebuild. |
| CR-5 | Resolved | SR-020 / DEC-039 own it. `NodeAgentsEmpty.vue` shows only when there is no search and the window is not the embedded one; a browser window keeps `EMBEDDED_ENTRY_ID` and the plain empty state. IMP-29 R10 shows it. |

The round-1 entries below are kept for the record.

### CR-1 — High, category 1 (resolved in round 2): an unknown image no longer refuses `COMPUTER_IMAGE_UNKNOWN`, and the daemon's reason is lost

- Protects: UC-016 and UC-001; C-E (`POST /rest/computers` refuses `COMPUTER_IMAGE_UNKNOWN`, design-spec.md:318); the skill's refusal table (`create_computer`). Gate: S-1, CR-1.
- Problem:
  - `ComputerDocker.pullImage` sets `failure = "HTTP <code>"` for a non-200 answer (`computer-docker.ts:187`). Its `message()` returns only `event.error` (`:168`), so the JSON body Docker sends when a pull fails before streaming (`{"message": "manifest for … not found: manifest unknown"}`, or the registry error when offline) is dropped (`:193-197`).
  - `computer-image-pulls.ts:6` then never matches `UNKNOWN_IMAGE`. The start refuses `COMPUTER_START_FAILED` with "The computer's image could not be downloaded: The image X could not be downloaded: HTTP 404" (`:38`): the words repeat and the reason is gone.
  - On the base, `docker run`'s stderr produced `COMPUTER_IMAGE_UNKNOWN` (`computer-manager.ts:381-382` at `507a322ab2`). This is a regression for temporary computers too.
  - The docstring (`computer-docker.ts:152-153`) promises the stream's error.
  - `pullImage` has no test of its own. The tests only mock it (`computer-manager-harness.ts:58`), although design-spec.md:867 plans a scripted socket.
- Required action:
  - on a non-200 answer, read the body and use its `message`;
  - keep `event.error` for errors inside the stream;
  - word the error once;
  - add a unit test over a scripted unix socket for both forms: an HTTP 404 with `{"message": "…manifest unknown"}` → `COMPUTER_IMAGE_UNKNOWN`, and an error inside the stream.

  This is proportionate: the change is in one method and the refusal is a listed contract.
- Classification: `Local Fix`, implementation.

### CR-2 — High, category 1 (resolved in round 2): Delete does not remove the computer's node entry (DS-011's last step)

- Protects: UC-021 and DS-011 ("the app removes the desktop entry of its node (DS-012's `forgetNode`)", design-spec.md:443); the store's ownership (design-spec.md:554: "forgetNode for kept computers With AutoByteus"); DS-016b. Gate: S-2, S-4, CR-2.
- Problem:
  - `managedComputersStore.confirmDelete` only calls `computersClient.remove` (`managedComputersStore.ts:211-215`).
  - `useControlledComputerNodes` has `ensure` and `follow`, but no forget.
  - After the owner deletes a With-AutoByteus computer they had opened, Settings → Nodes keeps a controlled entry `127.0.0.1:<port>` with its owner credential, for a node that no longer exists.
  - The same happens for every With-AutoByteus kept computer when the engine is removed.
- Required action:
  - add the `forgetNode` step the design names: after a successful Delete of a computer with a `nodeId`, remove its desktop entry through the node list's existing remove path;
  - do the same for the kept computers that the engine's Remove forgets (DS-016b);
  - add a store spec for both.
- Classification: `Local Fix`, implementation.

### CR-3 — Medium, category 10 (resolved in round 2): dead type `ComputerStopReason`

- Protects: Principle 17 (no dead code in touched files). Gate: CR-3.
- Problem: `computer-lifecycle.ts:27` exports `ComputerStopReason` (`"user" | "idle" | "engine_stopped" | "node_restarted"`). This change added it, and nothing uses it.
- Required action: delete it.
- Classification: `Local Fix`, implementation.

### CR-4 — Low, category 8 (resolved in round 2): a comment states an invariant the code does not keep

- Protects: comments that state ownership rules (an engineering contract). Gate: CR-4.
- Problem: `computer-manager.ts:69` says "`remove`, `stop` and `removeVolume` are called only through `engine.whenRunning`". The kept rebuild calls `docker.remove` directly (`computer-kept.ts:317`). The call itself is correct: it runs inside the start sequence, after `engineReady`.
- Required action: make the comment say where direct calls are allowed.
- Classification: `Local Fix`, implementation.

### CR-5 — Medium, category 1 (resolved by SR-020 and round 2): UIS-006 has no owner in the design and is not built

- Protects: UC-022, REQ-025 and DEC-031; the approved UI spec (UXJ-007 at ui-ux-spec.md:114; UIS-006 at :128: "Make its first agent", empty state centered). Gate: S-3, CR-5.
- Problem:
  - The design's file mapping names no file for UIS-006. design-spec.md:128 says the design "adds only texts in existing places".
  - The computer's window shows its node's existing Agents page, and the build has no text like "Books has no agents yet".
  - The implementer raised it as an open point (implementation-handoff.md:133-134).
- Required action (Solution Designer): decide one of:
  - the existing Agents page satisfies UIS-006: record it in the design and the UI spec's trace;
  - or name the owner and file for the empty state, which then returns here with the implementation.
- Classification: `Design Impact`, Solution Designer. It does not block CR-1 to CR-4.

## Follow-ups

- Follow-ups this review added: None. FU-808-04 (splitting `index.mjs`) already exists, and the SR-025 bound (600) holds at 589.

## Classification

- CRR-013: the review passes. CR-11 is an open `Low` (`Local Fix`, implementation). CR-8, CR-9 and CR-10 are resolved.

- CRR-011: the review passes; no new finding. CR-8, CR-9 and CR-10 stay open `Low`s.

- CRR-009: the review passes. CR-8, CR-9 and CR-10 are open `Low`s (`Local Fix`, implementation), allowed by the bar.

- CRR-007: the review passes. CR-8 and CR-9 are open `Low`s (`Local Fix`, implementation), in two categories, allowed by the bar.
- CRR-006: the review passes. CR-8 is an open `Low` (`Local Fix`, implementation), allowed by the bar.
- CRR-005 (failure-origin, F-808-2): CR-7 is a `Design Impact` owned by the Solution Designer: an incomplete design, not an implementation defect. The boot failure is `Unclear`, held for evidence (R-7).
- CRR-004: none; the review passed.
- CRR-003 (failure-origin, F-808-1): CR-6 is a `Local Fix` owned by implementation. Its origin is an implementation defect and a gap in the earlier review. The first SKL-r3 Docker timeout is `Unclear`, held for evidence, and not attributed.
- Round 2: none; the review passed.
- Round 1 (CRR-001): CR-1 to CR-4 were `Local Fix` (implementation); CR-5 was `Design Impact` (Solution Designer).

## Recommended Recipient

- CRR-013: `/api_e2e_engineer`, then `/implementation_engineer` with an informational note naming CR-11. API/E2E runs the real-VM start on the final pair: only the intended mounts (AC-004/AC-005), with the version-4 package installed by this app (design-spec.md:976).

- CRR-011: `/api_e2e_engineer`, then `/implementation_engineer` with an informational note. API/E2E runs PANEL CP-02 on `38db0eeebc`, and assesses CMP-03/06 and DSK-06 against 778's delegation paths (CMP is coordinated with the founder's final gate, DEC-040).

- CRR-009: `/api_e2e_engineer` (implementation review passes), then `/implementation_engineer` with an informational pass note. API/E2E reruns on `3d8ddd65d6` what the merge plan leaves to it: MSP-83-1…6 (both orders of -5); CFA-01…11 (fixture contract 7); AC-023 and SKL-09 against the merged lookup; the application and standalone configuration E2Es. The 5 Blocked integrations need `pnpm install` first, which takes the founder's or the delivery owner's word.

- CRR-007: `/api_e2e_engineer` (implementation review passes), then `/implementation_engineer` with an informational pass note naming CR-8 and CR-9. API/E2E runs the failed Update and its retry on the real VM first (SR-025: the marker, then Update again).
- CRR-006: `/api_e2e_engineer` (implementation review passes), then `/implementation_engineer` with an informational pass note naming CR-8. API/E2E runs the update error and its retry first, as SR-024 says.
- CRR-005: `/solution_designer` (rule: "review identifies a Design Impact, Requirement Gap, or Unclear issue that requires upstream requirements or design revision"). After the decision, the implementation goes through implementation review, then API/E2E (the update error and its retry first).
- CRR-004: `/api_e2e_engineer` (implementation review passes), then `/implementation_engineer` with an informational pass note. API/E2E reruns SKL-R first, then the live SKL-08/09 path, then its open items.
- CRR-003: `/implementation_engineer` (rule: "API/E2E failure-origin review confirms that the owning problem is an implementation defect"). After the fix, the change returns through implementation review, then API/E2E (SKL-R first, then the live SKL-08/09 path).
- CRR-002 (for the record): `/api_e2e_engineer`, then `/implementation_engineer` with an informational pass note.

## Residual Risks

- CRR-013:
  - The strict module-cycles comparison (IMP-80) waits for delivery's integration of the new base `7f37c1d1c5`. The ticket-mode check passes.
  - The Linux build (autobyteus-27) must declare version 4 too. It is told at 808's merge (design-spec.md:275).

- CRR-009:
  - 5 integration files (Brief Studio and standalone) are Blocked by the missing devkit dependency (R-13). They are not passes.
  - The merge was checked under load 21–89, above DEC-040's bound of 20. The founder had said not to wait, and heavy runs were done one at a time.

- CRR-007:
  - Proved with a scripted `limactl` and Docker (IMP-40) and core unit tests only. On the real VM, API/E2E still needs: a guest-step or boot failure, then "Not set up: update it again", then Update again converging with the kept computers' volumes intact.
  - The publish and restore failures are proved only with injected rename errors; they are hard to cause on a real disk, and the design accepts unit evidence for them.
  - `index.mjs` has 11 lines left under the 600 bound. Any further package change needs FU-808-04 or a new decision first.
  - The SKL-11 boot cause stays `Unclear` (R-7). The marker now makes that failure honest ("Not set up"), not rarer.
- CRR-006:
  - `updateFailure` is in memory only, as `updateFailures` was before: a server restart forgets it, and the steps go with it. The design keeps today's moments, so this is not a finding.
  - Proved with unit, spec and rendered checks only. The live update error and its retry are API/E2E's.
  - The SKL-11 boot cause stays `Unclear` (R-7).
- CRR-005: the cause of the SKL-11 boot failure is unknown (R-7). The package has no line headroom for whatever text CR-7 decides (SR-019, FU-808-04). Still open, per API-REV-002: AE-03/04/05, DSK-APP, and the founder's final Mac run.
- CRR-004: proved only with a scripted `limactl` and a scripted role. On the real VM, the fix still needs SKL-R and SKL-08/09.
- CRR-004: a failed start now stops the VM, so a retry boots it again and gets a fresh 60 s Docker deadline. Before, a retry with the same folders found the VM still running, and Docker had already had extra time. If the first SKL-r3 timeout (R-6, cause unknown) came from a slow Docker under machine load, a retry could now time out again where it used to succeed by accident. This is held for evidence, not a finding: the old behavior was the defect, and its extra time came from a VM nobody knew about. If API/E2E sees repeated timeouts on the real VM, collect the guest's `journalctl -u docker` and Lima's host-agent logs before attributing them, and give the Docker deadline to the Solution Designer as a question.
- CRR-004: `index.mjs` is at 580 non-blank lines, exactly SR-019's bound. Any further package change needs FU-808-04 (splitting the server part) or a new decision first.
- CRR-003: the cause of the first SKL-r3 Docker timeout is unknown (R-6). Per API-REV-001, these remain open: AE-03/04, QR-002, the packaged DSK-APP, a clean full SKL run, and the founder's final Mac run.
- These were not run at CRR-002: the live engine, the live computers e2e suites and the computers-panel probe (typechecked only). They are API/E2E's. The live paths that need checking:
  - a real pull, both a successful one and an unknown tag (`COMPUTER_IMAGE_UNKNOWN`);
  - the kept rebuild with named volumes;
  - the engine's in-place update (DS-015);
  - the access-code exchange, then Delete removing the node entry in the desktop app.
- In round 2 the implementer reran only the focused server and web suites (IMP-23 to IMP-29). The full server unit and integration suites, Electron and extensions were not rerun. They are not reached by this round's change: no server import changed, and the extensions and Electron are untouched.
- IMP-08 has one Inconclusive integration file (`file-system-watcher`), which passed alone (IMP-09). It is unrelated to this change.

## Latest Authoritative Result

- Review Decision: `Pass` (CRR-013, round 10, Targeted Delta Review of SR-027 and the three Lows, IR-008)
- Score: 10/10 (109.5/11 ≈ 9.95). Category 8 is 9.5 (CR-11, Low); all others 10.
- Reviewed commits: superrepo `b107081ab4`, `3952beb94d`; extensions `eeb89b5`; skills `c30007e`.
- Recommended Recipient: `/api_e2e_engineer`
- CRR-011 (for the record): Pass (Targeted Delta Review of the beta.8 merge, IR-007 / DR-002)
- Score: 9.9/10, carried from CRR-009 (categories 1, 5 and 8 at 9.5 for CR-9, CR-10, CR-8; all others 10).
- Reviewed commits: merge `38db0eeebc`, records `536b2d48e1`; extensions `7990933`, skills `c30007e`.
- Recommended Recipient: `/api_e2e_engineer`
- CRR-009 (for the record): Pass (Targeted Delta Review of the base merge, IR-006 / DR-001)
- Score: 9.9/10 (108.5/11 ≈ 9.86). Category 1 is 9.5 (CR-9), 5 is 9.5 (CR-10), 8 is 9.5 (CR-8); all others are 10.
- Reviewed commits: merge `3d8ddd65d6`, records `fe1f4774cd`; extensions `7990933`, skills `c30007e`.
- Recommended Recipient: `/api_e2e_engineer`
- CRR-007 (for the record): Pass (Full Re-Audit of the update path, IR-005 / SR-025)
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass` (S-9: every exit of a failed Update matches DEC-043; S-10 rejected)
- Material-Premise Gate: `Pass`
- Score: 9.9/10 (109/11 ≈ 9.91). Category 1 is 9.5 (CR-9, Low); category 8 is 9.5 (CR-8, Low); all others are 10.
- Failure Origin: N/A at CRR-007. The SKL-11 boot cause is still `Unclear` (R-7).
- Recommended Recipient: `/api_e2e_engineer`
- Reviewed commits: superrepo `aaec5ea6ea`, extensions `7990933`, skills `c30007e` (unchanged).
- CRR-006 (for the record, superseded by SR-025 before API/E2E used it): Pass, 10/10 (9.95), with CR-8.
- CRR-005 (for the record): Fail; Design Impact → `/solution_designer`.
- CRR-004 (for the record): Pass, 10/10. CRR-003's origin was an implementation defect (CR-6, now resolved) and a gap in the earlier review. The first SKL-r3 Docker timeout is still `Unclear` (R-6).
- Recommended Recipient: `/api_e2e_engineer`
- Notes: Reviewed commits: superrepo `49e54cf513`, extensions `d2bf61e`, skills `c30007e` (unchanged). CRR-003 (Fail) reviewed `30493eb648`, whose product code equals `e49777df4c`, with extensions `a0eb4a5`. Before it, CRR-002 passed at 10/10. Round 1 (CRR-001, Fail, 9.5) found CR-1 to CR-5; all are resolved and verified at `e49777df4c`. Reviewed commits: superrepo `e49777df4c`, extensions `a0eb4a5`, skills `c30007e`.
