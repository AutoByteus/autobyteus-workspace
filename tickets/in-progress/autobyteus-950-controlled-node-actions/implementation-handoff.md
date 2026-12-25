# Implementation Handoff — autobyteus-950

Paths below are under the ticket folder
`/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-950-controlled-node-actions/tickets/in-progress/autobyteus-950-controlled-node-actions/`
unless they start with `/`. Source paths are under the worktree; `S` is `autobyteus-server-ts`, `W` is `autobyteus-web`.

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: independent architecture review was selected (High risk) and passed, ARCH-REV-002.
- Requirements doc: `requirements-doc.md`
- Investigation notes: `investigation-notes.md`
- Solution revision record: `solution-revision-record.md`
- Design spec (required on every route): `design-spec.md`
- Supplemental task artifacts: approved UI design, `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/controlled-paired-nodes-950/ui-ux-spec.md` with `visual-references/VIS-01` to `VIS-44`; `product-design-review.md`; `follow-ups.md`
- Design review report: `design-review-report.md`
- Architecture review revision record: `architecture-review-revision-record.md`
- Triggering rework report, revision record, or evidence, when applicable: `code-review-report.md` (round 1),
  `code-review-revision-record.md` (CRR-001)

## Current Implementation Summary

A node this app controls now has Open and Remove, is not called a teammate's, and its pairing records say `own` on both
nodes. The Nodes page looks and reads as the approved UI design.

- Record correction: a new owner-only mutation `markPeerNodeOwn` changes only `relation`. When the Nodes page reads a
  node that is listed here and paired, it corrects a `teammate` record on this node and on that node, beside the row.
- Lists by control: a node is in Controlled nodes exactly when this app lists it. Actions follow that, not the record.
- Look and texts: both lists in columns, one row per node, a note only for a problem, an update or something just done.
  `NodeRow.vue` is split into the row and its parts, with the facts in one composable.
- Control on a paired row (and Add node with a paired node's code): the row stays in Paired nodes until the node accepted
  the code, then moves, is focused and says once that it is controlled and still paired.
- Unpair is one sequence (`nodeChangeDialogStore.unpair`): the question below the row, one state until both nodes are
  done, then the result without an answer from before the change.

- Implementation cycle: `Rework` (IR-003: the three findings of source review round 1; see the revision record)
- Implementation revision record: `implementation-revision-record.md`
- Current implementation revision ID: `IR-003`
- Related solution revision IDs: SR-001 to SR-004 (SR-004 is the one built, with its correction DEC-007)
- Related architecture-review revision IDs: ARCH-REV-001, ARCH-REV-002
- Related code-review revision IDs: CRR-001
- Related API/E2E revision IDs: `N/A`
- Related delivery revision IDs: `N/A`
- Triggering finding IDs: CR-001, CR-002, CR-003 (Code Reviewer); before them DEC-007 (Solution Designer). AR-001 to
  AR-003 are settled as the report resolves them, AR-003 item 4 only since IR-003 (see the revision record).

Git: branch `codex/autobyteus-950-controlled-node-actions`, base `19397e0ec8`. `origin/personal` `5e77d09f71` is merged in
(`447dbf5e41`, no file changed on both sides) and was still the tip when last fetched on 2026-12-25. Source commits:
`b465174ae8` (record correction, written for SR-002, unchanged by SR-004), `ab07820624` (everything else),
`c862383ffd` (DEC-007), `9349ea771f` with `be2cd9294d` (CRR-001) and `60bd785259` (one comment). The other commits hold ticket files only. Nothing
is pushed or released.

## Routing Classification (Mandatory)

- Task size (`Small`/`Medium`/`Large`): `Large`
- Architecture risk (`Low`/`High`): `High`
- Design classification section / evidence reference: `design-spec.md`, Task Size And Architectural Risk
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale for confirmation or change: 2 server and about 30 web source files; one page rebuilt; a new owner
  mutation writes a fact that admits extension calls and shared files.
- Selected route (`Direct API/E2E`/`Code Review`/`Solution Designer`): `Code Review`
- Lightweight implementation self-review completed for the direct route: `Not Applicable`
- New design impact or escalation trigger: `None`. Pairing messages, stored fields, `isOwnUserNode` and the desktop's node
  list and access IPC are unchanged.

## Reviewed Behavior Implementation Trace

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-001 | Adding an already paired node gives Open, Remove, version, "Paired" | `useAddWithAccessCode.add` or `NodeAccessNotice` -> `nodeListStore.ask` -> connector `markOwn` -> `markPeerNodeOwn` | Built; component tests, two servers (IMP-60) |
| UC-002 | A controlled node paired by request ends the same way | Accept -> `askAll` -> `ask` -> `markOwn` | Built; two servers |
| UC-003 | A pairing left wrong by an earlier version is corrected on opening | page `open` -> `askAll` | Built; two servers |
| UC-004 | Off or needs connecting: Open and Remove stay | `NodeRow` reads the entry (`useNodeRowState`) | Built; component tests |
| UC-005 | Unpair: two lines, both sides, then the result | `NodeUnpairQuestion` -> `dialog.unpair` -> connector plan or peer store -> `pairingEnded` or `askAgain` | Built; two servers, refusal included |
| UC-006 | Extensions work between two controlled nodes | unchanged `isOwnUserNode` on a true record | Two servers |
| UC-007 | A node not controlled keeps its record, has no Open or Remove | `ownerOf`, `mayTakeControl` (`nodeRowStatus`); nothing writes | Built; component, store, server tests |
| UC-008 | One-click Pair, Pair again, Remove, allow network, code with several addresses | as before, in the new row | Preserved; one-click integration and specs. The local-network question keeps autobyteus-944's sentence (DEC-007) |
| UC-009 | Control on a paired row | `NodeTakeControl` -> `add(expectNodeId)` with `hold`/`release` -> `showMoved` | Built; component tests, two servers (used and good code) |
| UC-010 | Add node says beforehand that the node will move | `AddNodePanel` hint, `showMoved` | Built; component tests |
| UC-011 | Columns, each fact once | `NodeList`, `NodeRow` and parts | Built; render check, probes |
| UC-012 | One state while Pair, Unpair or Remove runs | `dialog.changeOf` | Built; store and component tests |
| UC-013 | A pair made before node keys can be ended | `NodeRowPairing` -> `dialog.unpair` -> server `unpair` | Built; component and server tests |
| UC-014 | A computer made here: no Remove, "computer" and state | `managedComputersStore.refresh` on open in this computer's window; `useNodeRowState` | Built; component tests (no real computer run) |
| UC-015 | Browser window texts and columns | `access.supported()`, `autoUpdates.supported()` | Built; render check, IMP-70 |
| UC-016 | Words that are also true for his own second computer | `privateNetworkNodes` texts (en, zh-CN) | Built |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Key Files Or Areas

- S `src/remote-collaboration/settings/peer-directory.ts` (`markOwn`), `src/api/graphql/types/remote-collaboration-settings.ts`.
- W `services/nodeCollaboration/*` (`markPeerOwn`, `markOwn`).
- W `stores/nodeListStore.ts` (correction, `held`, `pairingEnded`, the moved line), `stores/nodeChangeDialogStore.ts`
  (`unpair`, `changeOf`), `stores/nodeRowStatus.ts` (`ownerOf`, `mayTakeControl`).
- W `composables/useNodeRowState.ts` (new), `composables/useAddWithAccessCode.ts` (hold and release).
- W `components/settings/nodes/`: `NodeList`, `NodeRow`; new `NodeRowName`, `NodeRowPairing`, `NodeRowNote`,
  `NodeUnpairQuestion`, `NodeCodeForm`, `NodeTakeControl`. Removed `components/settings/RemoteCollaborationOfferToggle.vue`.
- Documents: `GLOSSARY.md`, S `docs/modules/remote_collaboration.md`, W `docs/settings.md`.

## Important Assumptions

- DEC-003 (accepted in review): a colleague's node the user controls with a code also becomes `own`.
- DEC-007: `nodes.localNetwork.allowPairBody` is autobyteus-944's sentence in both languages, not line 216 of the UI spec.
- Where the design spec and the reference differ, the design spec decides. One case: which lines Remove shows for a node
  that needs connecting goes by the first entry's access state.

## Known Risks

- R-1: a node that cannot be read stays `teammate` in its own record until the next reading. Its row is right meanwhile.
- R-2 (a node that answers but refuses the Unpair) is now run against two built servers (IMP-60, AC-013).
- autobyteus-952 changes the notes in the same rows.
- Control shows "Reaching the node at <host>…" for a moment before the pictured "Connecting to … as its owner…": the
  existing first step of `add`, which the design reuses.
- Before any push: author addresses of commits on this branch carry this computer's local host name (no git identity
  is configured here), as most recent commits on `origin/personal` do. That is FU-001 of the autobyteus-944 beta
  release, waiting for the user's decision. Not rewritten: the reports cite these commits by hash.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: `Bug Fix` and approved UI change
- Reviewed root-cause classification: `Missing Invariant`
- Reviewed refactor decision: `Refactor Needed Now` (split of `NodeRow`)
- Implementation matched the reviewed assessment: `Yes`
- If challenged, routed as `Design Impact`: `N/A`
- Evidence / notes: `NodeRow.vue` 439 -> 302 non-empty lines; new parts 13 to 112.

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed (Core Principle 17): `Yes`. The design's removal list is done;
  `found.kindTeammate*` and `dialog.offTitle` stay, as the design says.
- Dead code found elsewhere, added to `follow-ups.md`: None. (FU-004 is a failing gate; FU-002 is done by this change.)
- Shared structures remain tight: `Yes`
- Canonical shared design guidance was reapplied, and file-level design weaknesses were routed upstream when needed: `Yes`
- Deviations from a design principle: `None`
- Changed source implementation files stayed within size guardrails: `Yes`. Largest changed file 457 non-empty lines
  (`PrivateNetworkCard.vue`, a one-line change). `NodeRow.vue` is the only change over 220 lines; it is the designed split.
- Notes: comments of `NodeTakeControl` and `NodeCodeForm` sit in the script, because a root-level template comment makes
  a fragment that happy-dom cannot unmount.

## Persisted Data Transition Check (When Applicable)

- Approved decision: `Directly Usable — No Migration`
- Design-spec decision reference: `design-spec.md`, Data Contract
- Implementation follows the approved decision without an unapproved migration or version-specific runtime fallback: `Yes`
- Direct-use evidence: AC-003 compares both whole stored records before and after; only `relation` differs (IMP-60).
- Migration implementation and focused checks: `N/A`
- Deviation from the reviewed transition decision: `None`

## Environment Or Dependency Notes

- No dependency or configuration change. `generated/graphql.ts` changed, hence the fresh-start build.
- A power cut on 2026-12-25 erased the scratch folder with the earlier logs. Every check below was run again after it.
- Docker's daemon was not running afterwards. I did not start it, because that could also start the user's containers.

## Test Impact Plan

First written for SR-002 before its source change (base `19397e0ec8`); extended for SR-004 before its first source
change, after `origin/personal` `5e77d09f71` was merged in; updated to the result.

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `remote-collaboration` | Peer record and its API, the node connector, the whole Nodes page (rows, lists, stores, dialog) | 3 (the old row's behavior is replaced) |
| `node-access` | One new owner-only mutation; `useAddWithAccessCode`; `NodeAccessNotice` | 3 |
| `updates` | `NodeServerUpdate` and `NodeAutoUpdate` are placed anew | 3 |
| `computers` | The page reads the computers once; `useControlledComputerNodes` calls the changed `add`; a Nodes probe lives here | — |
| `web-shell` | Only `localization/messages/__tests__`: texts in English and Chinese change | — |
| `build-release` | Only `mobileBuildChecks.spec.ts`: a new GraphQL operation (demo coverage) | 5 |
| `others` | Always | — |

Unaffected areas:

- No agent execution, run, history, tool or prompt code changes: the runtime groups and the run, conversation,
  team, org, project, memory, file, terminal, application and `ts-*` groups.
- No startup order, migration or persisted shape change (`relation` keeps its values): `server-lifecycle`, `migrations`.
- `phone`: no phone screen renders the Nodes page (its "Unpair" is phone pairing); the surface sweep of the new
  mutation lives in `node-access`.
- `extensions`: `privateNetworkNodesStore` only gains a value; no extension code changes.

| Name Or Owner | Command | Tests Found |
| --- | --- | --- |
| Row test IDs, `RemoteCollaborationOfferToggle`, `unpairDirect`, `agentsOff`, `addNode(`, `canOpen`, `hasOpen`, the removed texts, "Teammate", "Paired nodes" | `git grep -l -E … -- '*.spec.ts' '*.test.ts' '*.mjs' 'autobyteus-web/tests/**' 'test-support/**'`, then each hit placed | The web specs and probes below. Other hits are agent teammates, phone pairing or `tickets/done` |
| `teammate`, `ownerActions`, `markOwn` neighbours (SR-002) | same | As below |

| Test Path Or Case | Group | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| W `components/…/remote-collaboration/NodeRow.spec.ts`; new `NodeTakeControl.spec.ts` | remote-collaboration | Needs Update, Add | AC-001, 004, 005, 007, 008, 009, 013 to 015, 017 | New cells and texts; one case per row A1 to A8, B1 to B3 |
| W `…/remote-collaboration/NodeSections.spec.ts`, `PrivateNetworkCard.spec.ts`, `AddNodePanel.spec.ts`, `NodeChangeDialog.spec.ts` | remote-collaboration | Needs Update, Add | AC-005, 010, 012, 016 | Leads, columns, texts, the hint, the move, Remove's lines |
| W `…/remote-collaboration/OwnVpn.spec.ts`, `OwnerRunVpn.spec.ts`, `ThisNodeCard.spec.ts`; `components/settings/__tests__/remote-collaboration/NodeManager.spec.ts`; `pages/__tests__/remote-collaboration/nodes.spec.ts` | remote-collaboration | Still Valid | UC-008 | Mount the page or its parts |
| W `components/settings/__tests__/remote-collaboration/RemoteCollaborationOfferToggle.spec.ts` | remote-collaboration | Stale / Remove | — | The component is gone |
| W `stores/__tests__/remote-collaboration/nodeListStore.spec.ts`, `nodeChangeDialogStore.spec.ts`, `nodeRowStatus.spec.ts` | remote-collaboration | Needs Update, Add | AC-003, 004, 005, 007, 008, 010, 013, 015 | New store behavior; removed paths |
| W `stores/__tests__/remote-collaboration/privateNetworkNodesStore.spec.ts` | remote-collaboration | Still Valid | AC-008 | The new `networkRead` flag is covered by `nodeRowStatus` and `NodeRow` specs |
| W `services/nodeCollaboration/__tests__/*`, `stores/…/remoteCollaborationStore.spec.ts` | remote-collaboration | Add | AC-003 | The record correction |
| W `tests/integration/remote-collaboration/controlled-node-pair-record.integration.test.ts` | remote-collaboration | Add | AC-002, 003, 005, 006, 009, 010, 013 | Two built servers |
| W `tests/integration/remote-collaboration/private-network-one-click-pair.integration.test.ts` | remote-collaboration | Still Valid | UC-008 | The dialog store's Pair |
| S `tests/unit/remote-collaboration/…/peer-directory.test.ts`, `pairing-settings-resolver.test.ts`; `tests/e2e/node-access/node-access-model.e2e.test.ts`, `phone-list-surface.e2e.test.ts` | remote-collaboration, node-access | Add, Needs Update | AC-003, 007, QR-001 | The mutation and who may call it |
| S `tests/unit/remote-collaboration/…/peer-pairing.test.ts` | remote-collaboration | Add | AC-015 | Unpair of a pair made before node keys |
| W `components/settings/nodes/__tests__/node-access/NodeAccessNotice.spec.ts`, `composables/__tests__/node-access/useAddWithAccessCode.spec.ts` | node-access | Needs Update, Add | AC-009, 010, 011 | The code form; hold, release, `cameFromPaired` |
| W `components/settings/nodes/__tests__/updates/NodeAutoUpdate.spec.ts`, `NodeServerUpdate.spec.ts`, `nodeServerUpdateStore.spec.ts` | updates | Needs Update (store: Still Valid) | AC-017 | Switch and note placed by the row |
| W `composables/__tests__/computers/*`, `stores/__tests__/computers/*` | computers | Still Valid | AC-011, 014 | The background add; the computers store |
| W `localization/messages/__tests__/*`, `scripts/__tests__/build-release/mobileBuildChecks.spec.ts` | web-shell, build-release | Still Valid | QR-003, AC-016 | Catalog consistency; demo coverage |
| W `tests/e2e/remote-collaboration/remote-nodes-page-probe.mjs`, `nodes-sections-layout-probe.mjs` with `fixtures/nodes-sections-layout.page.vue` | remote-collaboration | Needs Update | AC-007, 016, UC-008 | They read the old row |
| W `tests/e2e/computers/nodes-docker-address-probe.mjs` | computers | Needs Update (updated, not run) | AC-016 | Reads the old row |
| W `tests/e2e/remote-collaboration/node-vocabulary-probe.mjs` | remote-collaboration | Still Valid | — | Its two test IDs stay; passes unchanged |
| W `tests/e2e/fixtures/settings-refresh-desktop.mjs` | — | Still Valid (read, not run) | — | Uses `add-node-*`, `node-row-`, `node-open-`, which stay |
| `pnpm test:conversation-order` | — | Run | — | TESTING.md |

- Electron tests not planned: no Electron file changes.
- IR-002 (DEC-007, one text goes back to autobyteus-944's sentence): both sentences were searched with `git grep`
  outside `tickets/`. `NodeRow.spec.ts` (one assertion): Needs Update. `localization/messages/__tests__/*`: Still Valid,
  rerun. No other test, probe or document holds either sentence.
- IR-003 (code review CRR-001, CR-001 to CR-003), written before its first source edit. CR-001 adds one
  `nodeListStore` action and moves one write into it: `nodeChangeDialogStore.spec.ts` and `nodeListStore.spec.ts` Needs
  Update. `NodeRow.spec.ts` also names `movedFromPaired`, but sets it on its own store double to draw the line: Still
  Valid. CR-002 is comments and CR-003 is `docs/settings.md`; no spec or probe reads that file.
- Selected to run: IMP-50 to IMP-73 below; after IR-002, IMP-74; after IR-003, IMP-75 onwards.

## Checks Run

Environment for all: macOS (Darwin 25.6.0 arm64), Node 22, pnpm 10.28.2, `env -i`, own HOME. Evidence is in `evidence/`.

| Check ID | Command Or Steps | Commit Tested | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-50 | `pnpm -C autobyteus-web test:nuxt <53 spec files of the picked groups> --maxWorkers=2` | `ab07820624` | W components, stores, composables, services, texts | AC-001, 003 to 005, 007 to 017 | Pass | `IMP-50-web-specs.log` | `Tests  465 passed (465)` |
| IMP-51 to 58 | `pnpm check:test-catalog`; `pnpm check:module-cycles --ticket`; `check_licensing.py`; `check_repository_artifact_hygiene.py`; web `guard:web-boundary`, `guard:localization-boundary`, `audit:localization-literals`, `icons:check` | `ab07820624` | repository gates | — | Pass | `IMP-51-58-gates.log` | `3768 test files in 67 groups`; `new reciprocal folder pairs: 0` |
| IMP-59 | `pnpm -C autobyteus-web typecheck` | `ab07820624` | W | — | Pass | `IMP-59-web-typecheck.log` | `production errors: 0; test-file errors: 84 in 34 files (baseline 84 in 34 files)` |
| IMP-60 | `RUN_PRIVATE_NETWORK_E2E=1 … vitest run tests/integration/remote-collaboration --maxWorkers=1` | `ab07820624` | window stores and connector against two built servers | AC-002, 003, 005, 006, 009, 010, 013 | Pass | `IMP-60-two-server-integration.log` | `Tests  8 passed (8)` |
| IMP-61 | `vitest run scripts/__tests__/build-release/mobileBuildChecks.spec.ts` | `ab07820624` | demo coverage of operations | — | Pass | `IMP-61-mobile-build-checks.log` | `Tests  10 passed (10)` |
| IMP-62 | `pnpm test:conversation-order` | `ab07820624` | conversation writers; no file of this ticket | — | **Fail** | `IMP-62-conversation-order.log` | `Tests  8 failed` of 85; zod error in `tokenUsageUpdateOf`. Inherited from the base (IMP-73), FU-004 |
| IMP-73 | `pnpm test:conversation-order` in a scratch copy with every file this ticket changes set back to its base version | base `5e77d09f71` (a copy, not a checkout) | the same gate without this ticket | — | **Fail**, as on the ticket | `IMP-73-conversation-order-on-base.log` | `Tests  8 failed` of 85, the same 8 cases as IMP-62. Already sent to the Project Task Manager as autobyteus-953 FU-004 |
| IMP-63 | server `vitest run <121 unit and architecture files> <3 node-access e2e> tests/e2e/remote-collaboration --maxWorkers=2` | `ab07820624` | S | AC-003, 007, 015, QR-001 | Pass | `IMP-63-server-tests.log` | `Test Files  127 passed`, 4 skipped; `Tests  1007 passed`, 75 skipped (live-gated) |
| IMP-64 to 66 | server `typecheck`, `build`; web `codegen:check` | `ab07820624` | S; generated types | — | Pass | `IMP-64-66-server-typecheck-build-codegen.log` | `760 in 261 files (baseline 760 in 261 files)`; `generated/graphql.ts is current.` |
| IMP-67 | Negative control: correction switched off, then the pair-record integration test; file restored | `ab07820624` | that the test sees the fault | AC-002, 003, 006 | Fail, as expected | `IMP-67-negative-control-correction-off.log` | `expected [ 'teammate', 'teammate' ] to deeply equal [ 'own', 'own' ]`; `3 failed` of 5 |
| IMP-68 | Render check: the page with made-up data in Chrome on a throwaway harness page (not committed) | the tree committed as `ab07820624` | W page | AC-016 | Pass | `IMP-68-a` to `IMP-68-n` (`.png`) | See the rendered-result check below |
| IMP-69 | `node …/nodes-sections-layout-probe.mjs` | `ab07820624` | cards at 800 and 1440 px, en and zh | AC-016 | Pass | `IMP-69-layout-probe.log` | `"result": "Pass"`, 60 cases |
| IMP-70 | `node …/remote-nodes-page-probe.mjs` | `ab07820624` | page in a browser against real servers | UC-005, 008, 015 | Pass | `IMP-70-remote-nodes-page-probe.log` | `remote-nodes-page probe: Pass` |
| IMP-71 | `node …/node-vocabulary-probe.mjs` | `ab07820624` | page over released data | — | Pass | `IMP-71-node-vocabulary-probe.log` | `result Pass`, NVP-01 to 05 |
| IMP-72 | `TESTING.md` fresh-start build: clone, hygiene, licensing, frozen install, `build:electron:mac -- --arm64`, engine and terminal checks | `ab07820624` | clean build with the changed generated file | — | Pass | `IMP-72-fresh-start-build.log` | `step: frozen install passed`; `step: packaged terminal runtime verified`; `FRESH_START_OK` |
| IMP-74 | the IMP-50 spec files; web `guard:localization-boundary`, `audit:localization-literals` | `c862383ffd` | the changed text and every spec of the picked web groups | UC-008, DEC-007 | Pass | `IMP-74-wording-fix.log` | `Tests  465 passed (465)`; `Passed with zero unresolved findings` |
| IMP-75 | `pnpm -C autobyteus-web test:nuxt <the 23 spec files that read the changed modules> --maxWorkers=2` | `be2cd9294d` | W stores and the components on them | AC-010, AC-005, AC-013 | Pass | `IMP-75-77-crr001-fix.log` | `Tests  236 passed (236)` |
| IMP-76 | `RUN_PRIVATE_NETWORK_E2E=1 … vitest run tests/integration/remote-collaboration --maxWorkers=1` | `9349ea771f` (since then one unit spec changed) | the real stores' Unpair and Pair against two built servers | AC-002, 003, 005, 006, 009, 010, 013 | Pass | `IMP-75-77-crr001-fix.log` | `Tests  8 passed (8)` |
| IMP-77 | `pnpm -C autobyteus-web typecheck` | `be2cd9294d` | W | — | Pass | `IMP-75-77-crr001-fix.log` | `production errors: 0; test-file errors: 84 in 34 files (baseline 84 in 34 files)` |

- Base merged this round: merged before the first SR-004 source change (`447dbf5e41`); every check above ran after it.
- After IR-002: one message string per language and one assertion changed. IMP-74 reruns what reads them. The other rows
  stand on `ab07820624`; no probe, picture or build step reads that sentence.
- After IR-003: one write moved behind a list-store action, five comments (one in the server; the one in
  `VaultName.vue` came after the runs) and two passages of `docs/settings.md`. IMP-75 to IMP-77 rerun what reads them.
  The probes, pictures, server checks and fresh-start build stand: what the page does and shows is the same, and the
  server change is a comment.
- Not run, and why: `nodes-docker-address-probe.mjs` (Docker daemon not running, see above; it is updated); live-gated
  server suites (4 files skipped in IMP-63); Electron tests (no Electron change); anything in a packaged app, on a second
  machine or on the user's nodes.

## Frontend Rendered-Result Check (When Applicable)

- Affected surfaces / journeys: Nodes -> Manage Nodes: both lists, rows, notes, Control, Add node hint, Unpair question,
  Remove dialog, connection details, pair-by-address and asking-to-pair cards.
- Approved references: the UI spec and VIS-01 to VIS-44.
- Existing design system reviewed: the design repository's components (look and texts), the Agent Runtimes page's columns,
  the current Nodes components.
- Guideline and surface: `TESTING.md`; `nuxt dev` with a harness page, plus the layout and page probes.
- States, layouts, viewports inspected: 1440, 1100 and 390 px; en and zh-CN; this computer's window, another node's
  window, a browser window; idle, problem, update, legacy, starting, stopped, running, refused and moved states; focus
  after the Unpair question (Cancel), the Control form (code field), the move (row), the Remove dialog (confirm); Esc.
- Compared and matching: VIS-02 to 05, 07 to 10, 14 to 17, 19 to 23, 25, 28 to 32, 34, 36 to 41, 43, 44.
- Issues found and corrected: at 390 px the address line did not use the row's full width; fixed with a subgrid in
  `NodeRowName.vue` before the commit.
- Observed differences, each explained:
  - The pictures show an NFS Guide tab; the product removed it before this ticket (`a3488a403e`); tabs are left alone.
  - VIS-44 shows "computer" on unpaired rows in another node's window; requirements (Rejected Scenarios) and the design
    say the word shows there only from the pairing record.
  - "Add a node" or "Add a node that isn't found" depends on whether the private network is joined (data).
  - The order of Embedded Node in the other-window picture comes from the harness's entry dates.
  - The first step text of Control (see Known Risks).
- Not compared one by one: VIS-01, 06, 11 to 13, 18, 24, 26, 27, 33, 35, 42. Their parts are covered by component tests
  and the states above.

## Downstream Coverage Hints / Suggested Scenarios

- Packaged app, two nodes: Pair and Accept, then Add node with the code (AC-001, 002): Open opens the window. This is the
  user's report, and no check of mine opens a real window.
- Packaged app: Control on a paired row; the row moves, is in view and focused (AC-010); a background add while he types
  elsewhere does not move focus (AC-011).
- A computer made With AutoByteus, running and stopped, in this computer's window (AC-014): no real computer was run.
- Unpair and Remove of a controlled node that is off or needs connecting (AC-005, 013).
- `nodes-docker-address-probe.mjs` with Docker running.

## API / E2E / Executable Coverage Investigation And Execution Still Required

API/E2E owns independent coverage and validation: AC-001 and AC-002 in two packaged apps, AC-016 on the running page,
and the scenarios above.
