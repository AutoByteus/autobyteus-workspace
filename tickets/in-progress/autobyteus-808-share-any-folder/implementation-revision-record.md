# Implementation Revision Record: autobyteus-808

The current code and `implementation-handoff.md` are the authority. This record shows where each implementation round
changed the code.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Solution Designer, design spec after ARCH-REV-002 (Pass), round 1 | N/A | `Initial Baseline` | SR-001…SR-019, ARCH-REV-001, ARCH-REV-002 | Implemented in three repositories; handed to code review |
| IR-002 | Code Reviewer, `code-review-report.md` CRR-001 (Fail), round 2; Solution Designer SR-020 | CR-1, CR-2, CR-3, CR-4; CR-5 (as SR-020) | `Local Fix` (CR-1…CR-4); `Design Revision Applied` (CR-5, SR-020) | SR-020, DEC-039, CRR-001, CRR-002 | Fixed; code review CRR-002 Pass (10/10, report at `a5c1271019`), sent on to API/E2E by the reviewer |
| IR-003 | Code Reviewer failure-origin review CRR-003 of API/E2E F-808-1 (API-REV-001 Fail), round 3 | CR-6 | `Local Fix` | CRR-003, API-REV-001, CRR-004 | Fixed in core (`49e54cf513`) and the package (`d2bf61e`); code review CRR-004 Pass (10/10, `1fd94ff348`), sent on to API/E2E by the reviewer |

## Revision Entries

### IR-001 — Shared folders list, kept computers, the engine's in-place update

- Triggering role, report path, and round: Solution Designer (`/solution_designer`), `design-spec.md` and
  `design-review-report.md` (ARCH-REV-002 Pass), round 1; SR-019 (option A: `computer-engine/server/index.mjs` up to
  580 effective lines).
- Triggering finding IDs: N/A.
- Classification: `Initial Baseline`.
- Prior authoritative result: N/A.
- Current authoritative result: implemented as `implementation-handoff.md` describes; ready for code review.
- Related solution revision IDs: SR-001…SR-019.
- Related architecture-review revision IDs: ARCH-REV-001, ARCH-REV-002.
- Related code-review revision IDs: N/A.
- Related API/E2E revision IDs: N/A.
- Related delivery revision IDs: N/A.
- Why this baseline is recorded: the first implementation of the approved design.
- Approved behavior or requirement IDs affected: UC-001…UC-018, UC-020…UC-022 (UC-008, UC-009, UC-023, UC-024
  passing through); the requirements doc's REQ and AC IDs as the handoff's trace lists.
- Implementation delta: the Shared folders list (`SharedFolders`, its store, the folder refusals by identity, the
  routes); computers' folders from the list at `/host/r|w` places in the engine's machine (C-2 `mountPoint`); kept
  computers (records under `computer-lists/`, the owner union, the start generation, rebuilds with named volumes,
  image pulls with progress, the access code); the owner routes (C-E); the fourth agent tool and the computer selector;
  the engine package's stamp and in-place update; the web's Shared folders and Computers panels, the Computers tab's
  kept computers, the engine's Update and Remove questions, the Electron folder opener; the skill text; the docs.
- Changed files or areas: `autobyteus-server-ts/src/computers/`, `src/agent-tools/computers/`, `src/api/rest/`
  (computers, shared folders), `src/api/security/node-route-permissions.ts`, `src/application-computers/`,
  `src/compositions/`; `autobyteus-web/` stores, `components/settings/sharedFolders/`, the extension card and
  dialogs, the Computers tab, `NodeRow.vue`, Electron preload and IPC, en and zh-CN texts;
  `autobyteus-extensions/computer-engine/`; `autobyteus-skills/autobyteus-computers/SKILL.md`; docs and GLOSSARY.
- Found while validating, inside this round: the temporary computer's create step returned the engine's start
  promise bare, so the serialized record queue waited on the engine's start (fixed in `computer-temporary.ts`,
  wrapped as `{ engineReady }`); the Computers tab's title tiebreak (removed in `ComputersPanel.vue`).
- Local validation and result: the handoff's Checks Run (IMP-01…IMP-20): server typecheck, unit (IMP-05) and
  integration (IMP-08, the one watcher failure Inconclusive and passing alone in IMP-09) suites; web typecheck,
  guards and 21 focused specs; Electron specs and build typecheck; the extensions' tests; the rendered self-check
  (IMP-19).
- Next recipient or routing: the recipient `get_handoff_rules` returns for a Large/High implementation (code review).
- Remaining limitations or risks: the handoff's Known Risks; UIS-006 (the computer window's empty Agents view) not
  built, an open point for the Solution Designer; the live Mac run (the release gate) waits for the founder's word.

### IR-002 — CRR-001 local fixes and SR-020 (UIS-006)

- Triggering role, report path, and round: Code Reviewer (`/code_reviewer`), `code-review-report.md` CRR-001 (Fail,
  reviewed superrepo `32984bde4e`, extensions `a0eb4a5`, skills `c30007e`), round 2; Solution Designer
  (`/solution_designer`) SR-020 / DEC-039 at `55f2f2ef1e` for CR-5.
- Triggering finding IDs: CR-1, CR-2, CR-3, CR-4; CR-5 through SR-020.
- Classification: `Local Fix` (CR-1…CR-4); the SR-020 design revision implemented (CR-5).
- Prior authoritative result: IR-001, Fail at code review (CRR-001).
- Current authoritative result: the five findings addressed; ready for the code reviewer's delta review.
- Related solution revision IDs: SR-020 (DEC-039). Architecture review: N/A (no architecture change). Code review:
  CRR-001. API/E2E: N/A. Delivery: N/A.
- Why this revision is recorded: the code review's local fixes and the design's owner for UIS-006.
- Approved behavior or requirement IDs affected: UC-016, UC-001 (`COMPUTER_IMAGE_UNKNOWN`, C-E); UC-021 and DS-011,
  DS-016b (the node's entry leaves the desktop's list); UIS-006 (VIS-049, VIS-052).
- Implementation delta:
  - CR-1: `src/computers/computer-docker.ts` `pullImage`: a pull the daemon refuses before streaming (non-200) is
    read whole and its JSON `message` is the reason (`daemonMessageOf`; the body itself when not JSON, `HTTP <code>`
    when empty); every rejection carries the daemon's reason alone, so `computer-image-pulls.ts` words it once and its
    `UNKNOWN_IMAGE` test sees `manifest unknown` again. The container spec's doc comment moved back above its type.
    New `tests/unit/computers/computer-docker-pull.test.ts`: a scripted Engine API on a unix socket (progress,
    a 404 body, an in-stream error) and `ComputerImagePulls` on it (`COMPUTER_IMAGE_UNKNOWN`; an offline reason stated
    once). Four of its five tests fail on `32984bde4e`'s `computer-docker.ts`.
  - CR-2: `composables/useControlledComputerNodes.ts` `forget(nodeId)` (the entry of that node, removed with
    `nodeStore.removeRemoteNode`, the list's own removal with the credential; a failure logged);
    `stores/managedComputersStore.ts` `confirmDelete` forgets the deleted computer's node after the node accepted the
    Delete, and the new `confirmRemoveEngine` forgets every kept computer's node once the engine's Remove succeeded;
    `stores/extensionsStore.ts` `remove` answers whether it was removed; `ExtensionDialogs.vue` sends the Computer
    Engine's Remove through `confirmRemoveEngine`. Specs: the store (Delete, a refused Delete, Remove removed or not),
    the composable (new), the extensions store's answer, the dialog's routing (new). Docs: `computers.md`,
    `autobyteus-web/docs/settings.md`.
  - CR-3: `ComputerStopReason` deleted from `computer-lifecycle.ts`.
  - CR-4: the `ComputerManager` deps comment says that outside a start the three calls go through
    `engine.whenRunning`, and that a kept computer's start calls `remove` directly for its rebuild.
  - CR-5 / SR-020: new `components/agents/NodeAgentsEmpty.vue` (the mock's `ComputerAgentsEmpty.vue` at `0ef290c6`,
    same markup, keys `computers.using.emptyTitle`, `emptyLine`, `newAgent` in en and zh-CN); `AgentList.vue`'s empty
    branch shows it with no search text in a window that is not this computer's own, named by
    `nodeStore.getEntryById(windowNode.entryId)`, `create` → `navigate {view: 'create'}`; otherwise today's empty
    state. Specs in `AgentList.spec.ts`; `autobyteus-web/docs/agent_management.md`.
- Changed files or areas: the files named above; the handoff and this record.
- Local validation and result: the handoff's Checks Run, IMP-21…IMP-28.
- Next recipient or routing: `get_handoff_rules` (Local Fix on a Large/High package → code review).
- Remaining limitations or risks: as IR-001, without the UIS-006 open point; the pull path against a real daemon
  stays with API/E2E.

### IR-003 — CR-6: a failed engine start leaves no machine with other folders

- Triggering role, report path, and round: Code Reviewer (`/code_reviewer`) CRR-003, the failure-origin review of
  API/E2E's F-808-1 (API-REV-001, Fail), committed at `b6caffac3c` on `codex/autobyteus-808-api-e2e`
  (`/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-api-e2e/tickets/in-progress/autobyteus-808-share-any-folder/code-review-report.md`;
  evidence `evidence/api-e2e/SKL-R/run.log` 98-132 there), round 3.
- Triggering finding IDs: CR-6 (High, category 1).
- Classification: `Local Fix`. Prior result: IR-002, code review Pass, API/E2E Fail (F-808-1). Current result: fixed;
  ready for code review, then API/E2E reruns SKL-R and the live SKL-08/09 path.
- Related solution revision IDs: N/A (DS-002 and C-2 already say the folders apply at each start). Architecture review:
  N/A. Code review: CRR-003. API/E2E: API-REV-001. Delivery: N/A.
- Approved behavior or requirement IDs affected: DS-002 and C-2 (the machine shares exactly the folders of its start;
  `applied` is what it shares); UC-006, UC-011, UC-012.
- Implementation delta:
  - Package (`autobyteus-extensions` `computer-engine/server/index.mjs`, the owner of C-2): `start` compares the
    running machine's `lima.yaml` `mounts` block (`mountsOf`) with the one `vmYaml` writes for the requested
    `hostFolders`; when they differ it stops the machine (`stopVm`: graceful, then forced), and the existing stopped
    path writes the new `lima.yaml` and boots. The same folders answer as before. `index.mjs` is 580 effective lines,
    at SR-019's bound (580).
  - Core (`src/computers/computer-engine.ts`): when `role.start` rejects in the current epoch, `ensureRunning` stops
    the provider (`stopProvider`: `role.stop`, a failure logged, shared with `stop()`) before rethrowing; a start
    released meanwhile does not (the provider's own stop stops it).
  - Tests: package `CRR-003 CR-6` (a running machine with a folder added, an access changed, a folder removed: stop,
    new `lima.yaml`, boot; the same folders: no call); core: a failed start stops the provider, `applied()` null, the
    next start passes the folders as they are now, a failing stop logged without hiding the start's reason; a start
    failing after a release does not stop. Each fails on the code before this round (the package test 1 of 1, the core
    tests 2 of 12).
  - Docs: `computers.md` (Start), `extensions.md` (`start`'s comparison).
- Local validation and result: IMP-30 (package, 60/60), IMP-31 (server computers, tools, extensions units and
  architecture guards, 718 tests), IMP-32 (server typecheck).
- Next recipient or routing: `get_handoff_rules` (Local Fix on a Large/High package → code review).
- Remaining limitations or risks: the restart on other folders and the stop after a failed start are proved with a
  scripted `limactl` and a scripted role; on the real VM they are API/E2E's SKL-R and SKL-08/09. The first Docker
  timeout in SKL-r3 is not attributed (held for evidence by the reviewer); nothing changed for it.

### IR-004 — SR-024 / CR-7: a failed Update of the Computer Engine shows the retry steps

- Triggering role, report path, and round: Solution Designer (`/solution_designer`) SR-024 / DEC-042 (design commits
  `ec65a9b62c`, `3a6ac7441b`), on Code Reviewer CRR-005 CR-7 (Design Impact), the failure-origin review of API/E2E's
  F-808-2 (`/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-api-e2e/tickets/in-progress/autobyteus-808-share-any-folder/code-review-report.md`
  at `a17ddc74bc`), round 4.
- Triggering finding IDs: CR-7 (F-808-2: a failed in-place Update showed only the error, no steps).
- Classification: design revision implemented. Prior result: IR-003, code review Pass (CRR-004), API/E2E F-808-2.
  Current result: implemented; ready for code review, then API/E2E (the update error and its retry first).
- Related solution revision IDs: SR-024 (DEC-042). Architecture review: N/A (no architecture change). Code review:
  CRR-005. API/E2E: F-808-2. Delivery: N/A.
- Approved behavior or requirement IDs affected: REQ-026, AC-027, UXJ-008 (design C-J).
- Implementation delta:
  - Server: `extension-item.ts` `ExtensionUpdateFailure {version, message}` and the item's `updateFailure` (null
    unless installed with a failed Update). `extension-manager.ts`: `updateFailures` holds `{version, message}`, set
    in `runUpdate`'s catch and deleted where it was (the Update's start, Remove); the installed item carries it and its
    `message` is built from it with today's text, "Update to x failed: …". `api/graphql/types/extensions.ts`:
    `ExtensionUpdateFailureGql` and the nullable `updateFailure` field. Test: `extension-manager.test` C-J (set with the
    tried version and the error's text, cleared by the next Update and by Remove, `message` unchanged); the role
    test's fixture item gains `updateFailure: null`. Doc: `docs/modules/extensions.md` (Update).
  - Web: the fragment selects `updateFailure { version message }`; `generated/graphql.ts` regenerated (IMP-33);
    `types/extensions.ts` the field. New `components/settings/sharedFolders/EngineUpdateSteps.vue` (the mock's amber
    box at `0ef290c6`, `role="alert"`, props `version`, `installed`, keys `computerEngine.updateFailed.title|again|
    restart|keep` with the design's en and zh-CN texts). `ExtensionCard.vue` gains a `notice` slot under its message
    line (a file not in the mapping: the card had no such slot). `ExtensionsManager.vue` fills it with the steps when
    `item.provides === 'computer-engine' && item.updateFailure`. Specs: `ExtensionsManager.spec` (shown with both
    versions and `role=alert`; hidden for null and for another extension with a failure); new
    `localization/messages/__tests__/engineUpdateStepsCatalog.spec.ts` (zh-CN has the four keys with English's
    placeholders); fixtures in `ExtensionCard.spec`, `extensionsStore.spec`. Doc: `autobyteus-web/docs/settings.md`.
- Changed files or areas: the files named above; the handoff and this record.
- Local validation and result: IMP-33…IMP-39 (the handoff's Checks Run). IMP-37's first run failed the localization
  boundary guard (the zh-CN check sat in a component spec); moved, rerun, Pass.
- Next recipient or routing: `get_handoff_rules` (Large/High implementation → code review).
- Remaining limitations or risks: the failure is kept in memory, as before (a server restart forgets it); the cause of
  F-808-2's VM boot stays Unclear (CRR-005 R-7), not this round's; `extension-manager.ts` is at 500 effective lines.
- Review result (recorded after the round): CRR-006 Pass at `1509763a63` (report `<ticket>/code-review-report.md`,
  reviewer commits `acbe44fbdc`, `4c529d47c2`); CR-7 resolved. CR-8 (Low): `ExtensionUpdateFailureGql` was placed
  between `ExtensionItemGql`'s doc comment and its class; the comment moves back with the next change to that file.
  The `notice` slot was in the design's mapping; this entry's "a file not in the mapping" was wrong.
