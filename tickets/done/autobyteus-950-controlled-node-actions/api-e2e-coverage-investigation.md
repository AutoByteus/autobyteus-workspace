# API/E2E Coverage Investigation

## Investigation Meta

- Requirements Doc: `requirements-doc.md` (with DEC-007)
- Investigation Notes: `investigation-notes.md`
- Solution Revision Record: `solution-revision-record.md` (SR-001 to SR-004)
- Design Spec (required on every route): `design-spec.md`
- Supplemental Task Artifacts: UI/UX specification `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/controlled-paired-nodes-950/ui-ux-spec.md` with `visual-references/VIS-01` to `VIS-44`; `product-design-review.md`; `follow-ups.md`
- Design Review Report: `design-review-report.md`
- Architecture Review Revision Record: `architecture-review-revision-record.md` (ARCH-REV-002)
- Implementation Handoff: `implementation-handoff.md`
- Implementation Revision Record: `implementation-revision-record.md` (IR-003)
- Code Review Report: `code-review-report.md` (round 2, Pass)
- Code Review Revision Record: `code-review-revision-record.md` (CRR-002)
- Delivery Revision Record (delivery re-entry only): `N/A`
- Relevant Delivery Revision IDs: `N/A`
- API/E2E Revision Record (created after the first completed result): `api-e2e-revision-record.md`
- Current API/E2E Revision ID: `API-REV-001`
- Current Investigation Round: 1
- Trigger: `/code_reviewer` passed the source (CRR-002); `task_size=Large`, `architectural_risk=High`
- Prior Investigation Reviewed: none
- Latest Authoritative Investigation: this file

Code under test: worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-950-controlled-node-actions`, branch
`codex/autobyteus-950-controlled-node-actions`, HEAD `3cf9a4473e`; last source commit `60bd785259` (one comment; later
commits hold ticket files only). `origin/personal` `5e77d09f71` is merged in.

## Current Requirement And Design Basis

A node this app controls is in Controlled nodes with Open and Remove, whatever its pairing record says, and no text calls
it a teammate's. When the Nodes page reads a controlled, paired node whose record says `teammate`, both records become
`own`, without a click and without a new pair, and only `relation` changes. A node the app does not control keeps its
record; its row says whose it is when that is known, and offers Control (not for another account) and Unpair. A paired
row moves to Controlled nodes only once the node accepted an access code, is then brought into view with the focus and
says so once. While Pair, Unpair or Remove runs, the row shows only that. A computer made here has no Remove. The look
and texts are those of the UI specification, in English and Chinese, with its browser-window variant.

## Supported Scenarios And Real Usage

- Designer use cases covered (`UC-*`): UC-001 to UC-016.
- Real-use scenarios added from investigating the implemented behavior (case IDs in Planned Cases): the user updates the app
  while his other computer is still off, and starts it afterwards (J-01, REQ-004).
- Scenarios that fit no listed use case: `None`.
- Rejected by the designer, not tested: nodes on different AutoByteus versions; what another node's window cannot know
  about a computer (VIS-44, Remove on a computer made elsewhere).

## Changed Behavior Summary

| UC ID / Boundary | Status | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| UC-001 to UC-004 | Changed | F-1 to F-3, the user's report | New rows and corrected records, in packaged apps |
| UC-005, UC-012 | Changed | F-10, PD-11 | Question lines, one state while it runs, both records gone |
| UC-006 | Changed | autobyteus-834 rule on a true record | Two built servers (reused) |
| UC-007 | Changed (text only) | NAS-100 | Records and refusals unchanged; Owner column |
| UC-008 | Preserved | - | Existing tests; one-click Pair and Remove in the app |
| UC-009, UC-010, UC-013 | New | B-1 to B-4, PD-15 | New behavior |
| UC-011, UC-015, UC-016 | Changed | PD-2 to PD-13 | The running page against U and its pictures |
| UC-014 | Changed | PD-16, F-9 | A real computer made With AutoByteus |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | Yes | `PeerDirectory.markOwn` | Unit and two-server tests | Low | - |
| API / transport / contract | Yes | GraphQL `markPeerNodeOwn` (owner only) | e2e node-access, two servers | Low | - |
| Frontend component / state | Yes | Rows, stores, composables | Specs (465), two-server store tests | Real layout, focus, scroll, timing | Packaged apps |
| Browser integration / user journey | Yes | Browser-window rows | `remote-nodes-page-probe.mjs` | Low after the probe | - |
| Authentication / session / permissions | Yes | Access codes used from a row | Two servers with the desktop's `NodeConnectService` | The real app's IPC and credential store | Packaged apps |
| Desktop renderer / web-equivalent UI | Yes | The whole Nodes page | Harness renders, probes | The real window, Open, another node's window | Packaged apps |
| Desktop shell / Electron-specific integration | No code change; used | Node list, access IPC, node windows | Electron specs unchanged | The page calls them from new places | Packaged apps |
| Process / lifecycle | No | - | - | - | - |
| Persisted-data transition | Yes (value only) | `relation` in `peers.json` | Two servers | A real earlier release's data and app list | Upgrade run in a packaged app |
| Worker / queue / distributed coordination | Yes | Two nodes change records | Two servers | A node off at update time | Packaged apps |
| External integration | Yes | A computer made With AutoByteus | Component tests with a fake computer | The real engine, its node and the app's own add | Real engine in a packaged app |

## Project Execution Discovery

- Assigned task worktree / workspace: the worktree above.
- Project type and runtime stack: Electron + Nuxt renderer, Node server (TypeScript), pnpm workspace; macOS arm64, Node 22, pnpm 10.28.2.
- Project testing guideline path(s): `TESTING.md`, `TEST-CATALOG.md`; `docs/isolated-app-instances.md`.
- Conflicting, missing, or unclear project instructions: none found.
- Changed build-input paths: `autobyteus-web/generated/graphql.ts`. Fresh-start build ran at `ab07820624` (IMP-72); nothing
  changed since then matches the list (`git diff --name-only ab07820624..HEAD`: comments, two text files, one store, specs).
- Required environment variables or secrets available: `N/A` (no provider key is needed).

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `TESTING.md` | Project guideline | Isolated desktop instance for desktop journeys; never the user's app or data; probes own their stack; `check_secrets.sh` after committing evidence |
| `docs/isolated-app-instances.md` | Isolated instances | `pnpm isolated-app start --app <bundle> --data-root <dir>`; a given data root is never deleted |
| Probe headers | Each probe's prerequisites | `nodes-docker-address-probe.mjs` needs Docker and the server build |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| Packaged app from HEAD | worktree | `pnpm -C autobyteus-web build:electron:mac -- --arm64`, then copy | Several minutes; run alone | `isolated-app start` waits for health | `isolated-app stop` |
| "Before the update" app | `/tmp/a950/old` | A copy of the installed release 1.5.21-beta.9 (`/Applications/AutoByteus.app`, not changed) | Same code as the base for nodes, pairing, private network and desktop (`git diff v1.5.21-beta.9 5e77d09f71` shows no change there) | same | same |
| Test engine (Docker daemon and computers) | worktree server | `test-engine-host.mjs` with `computer-engine` | Lima VM; heavy | prints `DOCKER_HOST` | SIGTERM, `--remove`, check folders |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| Two or three nodes | One isolated instance each, own data root under `/tmp/a950` | Loopback only; nothing of the user's is read | Delete the data roots at the end |
| Pairs, access codes | Made through the app's own page | Codes are never written to evidence | Die with the data roots |
| A computer With AutoByteus | Computers tab of an isolated instance | Test engine only | Deleted through the app; engine removed |

## Persisted Data Transition Coverage Basis

- Approved decision: `Directly Usable — No Migration`
- Design-spec and implementation-handoff references: `design-spec.md`, Data Contract; handoff, Persisted Data Transition Check
- Representative existing-data setup and required behavior: pairs and the app's node list made by the installed release, with
  records that say `teammate`; the new build reads them, and only `relation` changes.
- Evidence planned: J-01 (whole records before and after, the app's node list).
- Migration-specific scenarios: `N/A`
- Upstream ambiguity or reroute required: none.

## Independent Group Pick

Read for it: `requirements-doc.md`, `design-spec.md`, the UI/UX specification, `TEST-CATALOG.md`, `TESTING.md`, the changed
paths (`git diff --stat 5e77d09f71..HEAD`), and a search of all tests for the removed names and test IDs.

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `remote-collaboration` | Peer records, the pairing record's `relation`, the Nodes page rows, stores, connector, probes | 3 (behavior and row removed or replaced), 5 (new mutation, generated types) |
| `node-access` | New owner mutation `markPeerNodeOwn` (who may change whose node a peer is, QR-001); `NodeAccessNotice.vue` changed | — |
| `updates` | `NodeServerUpdate.vue`, `NodeAutoUpdate.vue` and `nodeAutoUpdateStore` changed; their specs live here | — |
| `computers` | A computer made here has no Remove (REQ-011); `useControlledComputerNodes` uses the changed `useAddWithAccessCode`; `nodes-docker-address-probe.mjs` reads the row | — |
| `web-shell` | English and Chinese texts changed and removed | — |
| `build-release` | A new GraphQL operation: the demo's operation coverage (`mobileBuildChecks.spec.ts`), by TESTING.md's GraphQL row | 5 |
| `others` | Every ticket | — |

Not picked, one line each:

- `collaboration`: `tests/e2e/fixtures/settings-refresh-desktop.mjs` reads `node-row-` and `node-open-`, and both IDs remain.
- `extensions`: no extension code changes; `isOwnUserNode` is unchanged. The two-node extension call (AC-006) is in `remote-collaboration`.
- `migrations`, `server-lifecycle`: no stored format, migration or startup change (design: `Directly Usable`).
- Runtime groups, runs, teams, orgs, applications, phone, iOS, Android, Electron (`desktop-shell`): no code of theirs changes.

Union, after reading the Test Impact Plan:

| Group | In Which Pick | What API/E2E Does With It |
| --- | --- | --- |
| `remote-collaboration` | Both | Reuse specs, server and two-server results; rerun `remote-nodes-page-probe.mjs`; packaged apps |
| `node-access` | Both | Reuse; packaged apps (codes, revoked access) |
| `updates` | Both | Reuse |
| `computers` | Both | Add the AC-011 test; run `nodes-docker-address-probe.mjs`; a real computer |
| `web-shell` | Both | Reuse |
| `build-release` | Both | Reuse |
| `others` | Both | `check:module-cycles --ticket`, `check:test-catalog` |

The two picks are the same groups.

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `W/components/settings/nodes/__tests__/remote-collaboration/*.spec.ts` | One case per row A1 to A8, B1 to B3; Control, hint, question, move, states | AC-001, 004, 005, 007 to 010, 012 to 015, 017 | Still Valid | Read the titles; IMP-74, IMP-75 | Reuse |
| `W/stores/__tests__/remote-collaboration/*`, `services/nodeCollaboration/__tests__/*` | Correction, hold, move, Unpair sequence | AC-003 to 005, 007, 010, 013 | Still Valid | IMP-75 | Reuse |
| `W/composables/__tests__/node-access/useAddWithAccessCode.spec.ts` | Refusals, address choice, hold, no self-announced move | AC-009 to 011 | Still Valid | IMP-74 | Reuse |
| `W/composables/__tests__/computers/useControlledComputerNodes.spec.ts` | `forget` only | AC-011 | Needs Update | No test drives the app's own add | Add the AC-011 case |
| `W/tests/integration/remote-collaboration/controlled-node-pair-record.integration.test.ts` | Both orders, records, extension calls, used and good code, Unpair answered and refused | AC-002, 003, 005, 006, 009, 010, 013 | Still Valid | Read whole; IMP-76, IMP-67 as negative control | Reuse |
| `S/tests/unit/remote-collaboration/…`, `S/tests/e2e/node-access/…` | `markOwn`, who may call it, unpair before node keys | AC-003, 015, QR-001 | Still Valid | IMP-63 | Reuse |
| `W/tests/e2e/remote-collaboration/remote-nodes-page-probe.mjs` | Page in a browser against real servers | UC-005, 008, 015 | Still Valid | Its Unpair path changed after IMP-70 (`be2cd9294d`) | Rerun |
| `W/tests/e2e/remote-collaboration/nodes-sections-layout-probe.mjs` | Cards at 800 and 1440 px, en and zh | AC-016 | Still Valid | IMP-69; no layout change since | Reuse |
| `W/tests/e2e/remote-collaboration/node-vocabulary-probe.mjs` | Page over released data | - | Still Valid | IMP-71 | Reuse |
| `W/tests/e2e/computers/nodes-docker-address-probe.mjs` | Addresses of a Docker node, on the new row | AC-016 | Still Valid | Updated for this ticket, never run | Run |

## Planned Cases

| Case ID | Use Case And Criteria | Reality Check | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- | --- |
| R-01 | AC-001, 004, 005, 007 to 017 | No user sequence | Web specs of the picked groups | Reused | IMP-74 (465 at `c862383ffd`), IMP-75 (236 at `be2cd9294d`) | Only one comment changed since |
| R-02 | AC-003, 007, 015, QR-001 | No user sequence | Server unit, architecture, e2e | Reused | IMP-63 | Server changed by one comment since |
| R-03 | AC-002, 003, 005, 006, 009, 010, 013 | No user sequence | Stores against two built servers | Reused | IMP-76 (8/8) | As R-01 |
| R-04 | gates, typechecks, codegen, demo coverage | No user sequence | Repository | Reused | IMP-51 to 59, 61, 64 to 66, 77 | As R-01 |
| R-05 | clean release build | No user sequence | Fresh clone | Reused | IMP-72 | No build input changed since |
| R-06 | AC-016 layout; released data | No user sequence | Browser probes | Reused | IMP-69, IMP-71 | What they read is unchanged |
| E-01 | test added here | No user sequence | Unit, computers group | Durable | `vitest run composables/__tests__/computers/useControlledComputerNodes.spec.ts`, and once with the fault put in | AC-011 has no direct test |
| E-02 | UC-005, 008, 015; AC-005 | UC-005, as written | Browser and real servers | Existing Test | `node tests/e2e/remote-collaboration/remote-nodes-page-probe.mjs` | A store it drives changed |
| E-03 | UC-008; AC-016 | No user sequence | Browser, host servers, Docker node | Existing Test | `nodes-docker-address-probe.mjs` on the test engine's daemon | Updated and never run |
| E-04 | repository gates on HEAD and on the added test | No user sequence | Repository | Existing Test | `check:module-cycles --ticket`, `check:test-catalog`, web typecheck | Cheap gates |
| J-01 | UC-001, 003, 004; AC-003, 004; REQ-004 | Passed | Earlier release then HEAD, packaged, two nodes | Journey | Earlier release: pair by request, add with code. Update both; open the page with the other node off, then on | The user's own state |
| J-02 | UC-001, 007, 010; AC-001, 007, 010, 012 | Passed | Packaged, two nodes | Journey | Pair by address and Accept; Add node with the code; Open | The first words of AC-001 |
| J-03 | UC-002; AC-002 | UC-002, as written | Packaged | Journey | Controlled, unpaired node asks; this app accepts | Verification intent: two apps |
| J-04 | UC-002; AC-002 | Passed | Packaged | Journey | This app asks first (by address), adds the node with its code, opens its window and accepts there | The reverse order; for a node already controlled the address form refuses (base rule) and Pair on the row needs no Accept (J-06) |
| J-05 | UC-009; AC-008 to 010; QR-003 | Passed | Packaged | Journey | Control on a paired row: no code, another node's, used, expired, good | The real IPC and page |
| J-06 | UC-005, 008, 012; AC-005, 013 | UC-005, as written | Packaged | Journey | Unpair a controlled row; Pair again; Remove | States seen in the real page |
| J-07 | UC-004, 005; AC-004, 005, 013 | Passed | Packaged | Journey | Node off: Unpair; Remove | The reviewer's gap |
| J-08 | UC-004, 005; AC-004, 005 | Passed | Packaged | Journey | Access revoked on the other node: Unpair; Remove | The reviewer's gap |
| J-09 | UC-011, 015, 016; AC-016, 017; QR-003 | No user sequence | Packaged page | Journey | 1440, 1100, 390 px; en, zh; another node's window; keyboard | Against U's pictures |
| C-01 | UC-014; AC-011, 014 | UC-014, as written | Real engine, packaged app | Journey | Create a computer With AutoByteus; running, paired, stopped, deleted | The reviewer's gap |
| P-01 | Outside this ticket: pair by request | Passed | Installed release, two instances | Probe | Ask by address, leave the page, accept on the other node, come back | Added during J-05: a waiting row stayed; tells whether it is this change's |
| P-02 | Outside this ticket: UC-004, Remove | Passed | Installed release, two instances | Probe | Add by code, Pair on the row, revoke on the other node, Remove | Added during J-08: the dialog says the node could not be reached; tells whether it is this change's |

- Test progress log needed: `Yes`

### Reality Checks

| Case ID | The Whole Sequence | Who Does It, And Why | Coincidences It Needs | What The Test Holds, Delays Or Scripts | Result | For `Drop` |
| --- | --- | --- | --- | --- | --- | --- |
| J-01 | He paired his two computers, added one with its code, then installed the update and opened Nodes; the other computer was off and he switched it on later | The user; this is his report | None; a second computer being off when he updates is ordinary (1) | Nothing held. The update is done by starting the new build on the same data | Passed | |
| J-02 | He pairs two computers by request and Accept, then adds the other with its access code and opens it | The owner of two computers; the user's steps | None | Nothing | Passed | |
| J-05 | He clicks Control on the paired row, pastes a wrong text, the code of another node, a code he already used, a code older than 30 minutes, then a fresh one | The owner; several codes lie in his clipboard history, or he returns to a code later | Each refusal is its own single mistake (1) | The expired code is made at the start and pasted after its 30 minutes | Passed | |
| J-07 | His other computer is switched off; on this one he unpairs it, or removes it | The owner tidying up | None | The other app is stopped, as a computer that is off | Passed | |
| J-08 | On the other computer he removes this desktop's access; back here the row needs connecting; he unpairs or removes it | The owner who revoked access, or whose node was reinstalled | None | Nothing | Passed | |
| P-01 | He asks a colleague's node to pair by address, goes to another page while he waits, the colleague accepts, he comes back to Nodes | Any owner; waiting for another person takes time | None | Nothing | Passed | |
| P-02 | On his other computer he removes this desktop's access, then removes that node here | The owner; same as J-08 | None | Nothing | Passed | |
| J-04 | He asks to pair with his server node by address; nobody sits at it, so he adds it with its access code, opens its window and accepts there | The owner of a headless or far-away node | None | Nothing | Passed | |

## Durable Coverage To Add

| Case ID | Planned Test Path | Why Durable Coverage Is Needed |
| --- | --- | --- |
| E-01 | `autobyteus-web/composables/__tests__/computers/useControlledComputerNodes.spec.ts` | AC-011: nothing asserts that the app's own add of a computer announces no move |

## Durable Coverage To Update

None beyond E-01.

## Durable Coverage To Remove

None.

## Desktop Application Validation Plan

- Desktop framework / shell: Electron.
- Instructions used: `TESTING.md`, `docs/isolated-app-instances.md`.
- Web-equivalent behavior: rows, stores, forms; browser probes.
- Shell-specific behavior: the app's node list and access IPC, node windows (Open), the computers' add.
- Chosen approach: isolated instances of the packaged app, driven over their control port.
- How the run avoids disturbing the running app: own data roots and ports; `/Applications/AutoByteus.app` is only copied.
- Two changes in the test copies, neither in a file of this ticket: the local-network service type is `ab950test`
  instead of `autobyteus`, so nothing on the user's network is heard, listed or announced to; and a node's computer name
  is read from a file in its data root, so no computer name of the user appears.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| Pairing over a real LAN or private network between two machines | Out of scope (how a pairing is made is unchanged) | Low | No | None |
| The account names in Owner with a real private-network account | Needs the user's accounts; the rule is covered with stand-ins (AC-007, 008) | Low | Yes | Listed for delivery |
| Windows and Linux packaged apps | The changed code is renderer and server, the same on every platform | Low | No | None |

## Ambiguities Or Reroute Triggers

None.

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: `Yes` (one case)
- Reroute Required Before Validation Execution: `No`
- Recommended Owner If Reroute Required: `N/A`
- Notes: heavy runs one at a time, after reading the load.
