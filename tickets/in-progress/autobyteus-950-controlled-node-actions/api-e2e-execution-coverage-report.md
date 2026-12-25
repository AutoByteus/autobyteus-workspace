# API/E2E Execution Coverage Report — autobyteus-950

## Round

- Coverage investigation (the plan; it lists the upstream documents): `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md`, `API-REV-001`
- Test progress log (when used): `api-e2e-test-progress.md`
- Round and trigger: 1; source review passed (CRR-002) and handed to API/E2E
- Prior round reviewed: `N/A`
- Base merged since the prior round: `No`
- Deviations from the investigation's plan, and why:
  - J-04 changed. For a node this app already controls, the address form refuses ("… is one of your controlled nodes: pair it with Pair on its row.", a base rule), so the reverse order of AC-002 is: ask by address first, add the node by its code, accept in that node's window.
  - P-01 and P-02 added: the installed release was run to decide whether two faults seen during J-05 and J-08 come from this change. Neither does.
  - J-05 gained a third part: a good code that names only `localhost`, the last clause of AC-009.
  - E-03 and C-01 used the isolated instance's own Computer Engine instead of `test-engine-host.mjs`. E-03 also needed one scratch change to its Docker node: the committed probe fails for an older reason (FU-009).
  - C-01: the Nodes page asks for computers when it opens (and while a Computers panel is shown), so the computer that became ready while Nodes was open was added on the next opening. For AC-011 the window's requests were delayed 1.5 s so that typing surely overlapped the add.
  - J-09 gained an accessibility-tree reading of the rows (QR-003).
- Evidence folder (absolute path; the handoff message gives the commit that holds it): `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-950-controlled-node-actions/tickets/in-progress/autobyteus-950-controlled-node-actions/evidence/api-e2e/`

## Routing Classification

- Task size (`Small`/`Medium`/`Large`): `Large`
- Architectural risk (`Low`/`High`): `High`
- Input route (`Reviewed`/`Direct Low-Risk`): `Reviewed`
- Successful-output route (`Code Review`/`Delivery`): `Code Review`
- Proportional test-code review decision: `Required`

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter (data, identity, locale, viewport) |
| --- | --- | --- | --- | --- |
| ENV-1 | `3cf9a4473e` (last source `60bd785259`) plus the added spec | macOS, Darwin 25.6.0, Apple silicon | Packaged desktop app built from the worktree; a copy patched for isolation and re-signed | Isolated instances `studio-mac` (this computer), `workshop-pc`, `lab-pc` over loopback; computer name read from each data root; local-network service type renamed so nothing is announced as `_autobyteus._tcp`; discovery off |
| ENV-2 | installed release `1.5.21-beta.9` | as ENV-1 | A copy of the installed app, patched the same way | Its pairing data is carried into ENV-1 (J-01). `git diff v1.5.21-beta.9 5e77d09f71` shows no change in the node, store, remote-collaboration or Electron code |
| ENV-3 | as ENV-1 | as ENV-1 | Node 22, pnpm 10 | Repository checks |
| ENV-4 | as ENV-1 | as ENV-1 | Chrome with `nuxt dev` against built servers | Test-owned servers with temporary homes (E-02) |
| ENV-5 | as ENV-1 | as ENV-1 | As ENV-1, instance `desk-mac` | Scratch `HOME`, so the shared folder is a scratch one; its own Computer Engine 1.0.0 and computer image, downloaded through the app |
| ENV-6 | as ENV-1, worktree server `dist` mounted | Linux arm64 container in ENV-5's engine VM | Image `autobyteus/autobyteus-server:beta`; two host servers and a `nuxt dev` frontend; Chrome | `host.docker.internal` added to the container; never the user's Docker |

## Cases

| Case ID | Use Case And Criteria (UC / AC / Requirement IDs) | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| R-01 | AC-001, 004, 005, 007 to 017 | Web specs | IMP-74, IMP-75 | — | Pass | handoff | — | `Reused`: since `be2cd9294d` only a comment in `VaultName.vue` changed |
| R-02 | AC-003, 006, 007, 015, QR-001 | Server unit, architecture, e2e | IMP-63 | — | Pass | handoff | — | `Reused`: server source changed by one comment since |
| R-03 | AC-002, 003, 005, 006, 009, 010, 013 | Real stores against two built servers | IMP-76 | — | Pass | handoff | — | `Reused`: since `9349ea771f` one comment and one unit spec |
| R-04 | Gates, typecheck, codegen, demo coverage | Repository | IMP-51 to 59, 61, 64 to 66, 77 | — | Pass | handoff | — | `Reused`; E-04 reran the gates and typecheck with the added test |
| R-05 | Clean release build | Fresh clone | IMP-72 | — | Pass | handoff | — | `Reused`: no build input changed since |
| R-06 | AC-016; released data | Browser probes | IMP-69, IMP-71 | — | Pass | handoff | — | `Reused`: the one reader-visible wording changed since (the allow-network prompt) is in neither |
| E-01 | AC-011 | Unit, computers group | `pnpm exec vitest run composables/__tests__/computers/useControlledComputerNodes.spec.ts --maxWorkers=1`, then once with a `showMoved` call put into the composable | ENV-3 | Pass | `E-01-computer-add-announces-nothing.log` | `Tests  4 passed (4)`; with the fault `1 failed \| 3 passed` | Durable |
| E-02 | UC-005, 008, 015; AC-005, 016 | Browser and real servers | `node autobyteus-web/tests/e2e/remote-collaboration/remote-nodes-page-probe.mjs` | ENV-4 | Pass | `E-02-remote-nodes-page-probe.log` | `remote-nodes-page probe: Pass` | Screenshots kept out: one probe server takes this computer's name |
| E-03 | UC-008; AC-016 | Browser, host servers, Docker node | `node autobyteus-web/tests/e2e/computers/nodes-docker-address-probe.mjs`: as committed, then with the node container's starter given `--launch-credential-from-env` from outside the repository | ENV-6 | Pass with that change; as committed `Fail` at ND-01 for an older reason (FU-009) | `E-03-docker-probe-as-committed.log`, `E-03-docker-probe-with-credential-flag.log`, `E-03-a-docker-node-paired.png`, `E-03-b-window-on-the-docker-node.png` | As committed: the node refuses the credential it was started with, with no mount at all. With the flag: ND-01 to ND-05 `Pass`, including the row lines and ND-05 the ticket changed | The committed probe cannot protect this behavior until FU-009 is done |
| E-04 | Repository gates | Repository | `pnpm check:module-cycles --ticket`; `pnpm check:test-catalog`; `pnpm -C autobyteus-web typecheck` | ENV-3 | Pass | `E-04-repository-gates.log` | `new reciprocal folder pairs: 0`; `…; OK`; `production errors: 0; test-file errors: 84 in 34 files (baseline 84 in 34 files)` | |
| J-01 | UC-001, 003, 004; AC-003, 004; REQ-004 | Release, then HEAD, same data | On the release: Pair by address, Accept, Add node with code. Update both; open Nodes with the other node off; switch it on; Check again | ENV-2, ENV-1 | Pass | `J-01-upgrade.log`, `J-01-a-old-release-controlled.png`, `J-01-b-updated-other-off.png`, `J-01-c-updated-both-on.png` | Release: `Teammate · peer only`, no Open, no Remove (the user's report). HEAD: Open and Remove with the node off; records `own`/`own`, only `relation` changed; no pair request | |
| J-02 | UC-001, 007, 010; AC-001, 007, 010, 012 | Packaged, two nodes | Pair by address, Accept, Add node with the code, Open | ENV-1 | Pass | `J-02-pair-then-add-by-code.log`, `J-02-a-paired-only.png`, `J-02-b-hint.png`, `J-02-c-moved.png`, `J-02-d-the-other-nodes-window.png` | The hint before the click; the row moves, focused and in view; highlight ends at `+2577ms`; Open opens a second window | |
| J-03 | UC-002; AC-002 | Packaged | The controlled, unpaired node asks; this app accepts | ENV-1 | Pass | `J-03.log` | `Open 1 · Remove 1 · "Teammate" in page false` and records `own` | |
| J-04 | UC-002; AC-002 | Packaged | This app asks by address, adds the node by code, accepts in its window | ENV-1 | Pass | `J-04.log`, `J-04-app-asked-node-accepted.png` | The row turns `Paired` with the page never left | |
| J-05 | UC-009; AC-008 to 010; QR-003 | Packaged | Control on a paired row: no code, another node's, used, expired (made 30 minutes before), good, good naming `localhost` | ENV-1 | Pass | `J-05-control-from-the-row.log`, `J-05-a-control-form.png`, `J-05-b-refused.png`, `J-05-c-moved-from-the-row.png` | Each refusal: `text stays true \| row still in Paired true … records unchanged true`; after a good code `"focused":true,"inView":true` and records `own` | The "Waiting to be accepted" rows in the pictures are FU-006 |
| J-06 | UC-005, 008, 012; AC-005, 013 | Packaged | Unpair a controlled row; Pair again; Remove | ENV-1 | Pass | `J-06-unpair-pair-remove.log`, `J-06-a-unpair-question.png`, `J-06-b-just-unpaired.png`, `J-06-c-remove-dialog.png` | Only `Unpairing…` then `Not paired Pair`; both records gone | The name after Unpair is FU-005 |
| J-07 | UC-004, 005; AC-004, 005, 013 | Packaged | The other node off: Unpair; Remove. Back on: add again, Pair; off again: Remove while paired | ENV-1 | Pass | `J-07-node-off.log`, `J-07-a-off.png` to `J-07-f-remove-paired-off.png` | `You still control it. Pair it again when it answers.`; the row is asked again and says `Not reachable`; the Remove result names what could not be done there (as VIS-28) | An off node keeps its record until paired again; its row then says it has paired with this node |
| J-08 | UC-004, 005; AC-004, 005 | Packaged | The other node revokes this app: Unpair, Remove; again, Remove while paired | ENV-1 | Pass | `J-08-access-revoked.log`, `J-08-a-needs-connecting.png` to `J-08-e-remove-paired.png` | `It stays in your list. Connect it before you pair it again.`; both records gone; `It leaves your list, and the pairing ends.` | The words of the failed step after that Remove are wrong and older: FU-007 |
| J-09 | UC-011, 015, 016; AC-016, 017; QR-003 | Packaged page | 1440, 1100, 390 px; en, zh-CN; Tab order; the Unpair question; another node's window | ENV-1 | Pass | `J-09-widths-languages-keyboard.log`, `J-09-accessibility-tree.log`, `J-09-*.png` (14) | `outside the card: 0`, `page scrolls sideways: false`; Tab order as U; `"role":"alertdialog"` with the title and two lines; matches VIS-02, 05, 44 by eye; the dot is an image named `Reachable now` or `Not reachable now`, column names are read, buttons carry the node's name | Two names are longer than U's examples ("Open workshop-pc in its own window", "Remove workshop-pc from this AutoByteus") |
| C-01 | UC-014; AC-011, 014 | Real engine, packaged app | Computers: New computer, With AutoByteus; Nodes: opened while typing; the row paired, Unpair, Stop, Delete | ENV-5 | Pass | `C-01-computer-made-here.log`, `C-01-a-added-while-typing.png`, `C-01-b-computer-not-paired.png`, `C-01-c-computer-stopped.png`, `C-01-d-computer-deleted.png` | Focus and scroll stay while the row appears; in every state `Open 1 · Remove 0`; `computer · Stopped`; no row after Delete | The "Not reachable" line under the stopped computer is FU-003 |
| P-01 | Outside this ticket | Release | Ask by address, leave the page, accept there, come back | ENV-2 | Pass (question answered) | `J-05-waiting-row-on-the-installed-release.log`, `.png` | The waiting row also stays on the release: FU-006 | |
| P-02 | Outside this ticket | Release | Add by code, Pair on the row, revoke there, Remove | ENV-2 | Pass (question answered) | `P-02-release-remove-needs-connecting.log`, `.png` | Same failed-step words on the release: FU-007, FU-008 | |

## Acceptance-Criteria Proof

Each criterion and the cases that prove it; the cases hold the evidence.

| Acceptance-Criteria ID | Critical (`Yes`/`No`) | Proven By Case IDs | Result (`Proven`/`Not Proven`/`Only The User Can Check`/`Accepted Unverified Risk (DEC-*)`) | What Was Seen, And Limits Of The Proof |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | J-02, J-04, J-01 | Proven | Open, Remove, version, "Paired", no "Teammate", not in Paired nodes; Open opens the node's window |
| AC-002 | Yes | J-03, J-04, R-03 | Proven | Both orders in the packaged app |
| AC-003 | Yes | J-01, R-02, R-03 | Proven | On data written by the installed release: only `relation` changes, on both nodes; no pair request |
| AC-004 | Yes | J-01, J-07, J-08, R-01 | Proven | Off and revoked: Open, Remove, no alert; Remove removes. After Remove of a revoked **paired** node the result words are wrong, as on the release (FU-007) |
| AC-005 | Yes | J-06, J-07, J-08, R-01, R-03 | Proven, with the note | Answers and needs connecting: both records gone. **Does not answer: this node's record goes, the switched-off node keeps its own** until paired again (the server tells it only if it can; unchanged). UC-005's alternative flow, AC-013 and the screen's "Pair it again when it answers" describe this; AC-005's words "both records are gone" do not fit that one case |
| AC-006 | Yes | R-02, R-03 | Proven | Extension call refused before, accepted after, both ways |
| AC-007 | Yes | R-01, R-02, J-02, J-03, J-05 | Proven | "–" and "You" seen live; account names only in tests with stated accounts, which the criterion's verification names |
| AC-008 | Yes | R-01, J-05, E-02 | Proven | No Control in a browser (E-02) |
| AC-009 | Yes | J-05, R-01, R-03 | Proven | All six codes in the packaged app; "only others" was a code naming `localhost` |
| AC-010 | Yes | J-02, J-05, R-01 | Proven | In view, focused, highlighted (ends about 2.6 s after), line; gone with Unpair and on leaving |
| AC-011 | Yes | C-01, E-01 | Proven | A real add while typing: focus, scroll and typed text stayed |
| AC-012 | Yes | J-02, R-01 | Proven | The pre-node-key exception by component test |
| AC-013 | Yes | J-06, J-07, J-08, R-01, R-03 | Proven | Refusal, and a reading still under way, by tests (the refusal against a built server) |
| AC-014 | Yes | C-01, R-01 | Proven | A real computer: paired, not paired, stopped, deleted |
| AC-015 | Yes | R-01, R-02, R-06 | Proven | By tests only, as its verification says; no data from before node keys was produced live |
| AC-016 | Yes | J-09, E-02, E-03, R-06 | Proven | 1440/1100/390, en/zh-CN, this window, another node's window, browser; compared with U by eye |
| AC-017 | Yes | R-01, J-02, J-03, J-07, J-08, J-09, C-01 | Proven | A1, A3 to A8, B2, B3 also live; A1u, A2, B1, B1b and pre-node-key by component tests |
| QR-001 | Yes | R-02 | Proven | Only the owner may call `markPeerNodeOwn` |
| QR-002 | Yes | Evidence scan | Proven | Made-up names; loopback, documentation and Docker or engine default addresses. No computer name, account or address of the user |
| QR-003 | Yes | J-05, J-09 | Proven | Tab order, focus, dialog, accessibility tree. No real screen reader was run |

## Validation Confidence Scorecard (Mandatory)

| Confidence Category | Post-Repository Score (`0-100%`/`N/A`) | Final Score (`0-100%`/`N/A`) | What Supports It (Case IDs) | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 75% | 95% | J-01 to J-09, C-01, R-01 to R-03 | AC-005's wording for an off node; account names and pre-node-key pairs by tests only | A wording correction of AC-005 |
| Changed-boundary execution directness | 75% | 95% | Packaged apps with real nodes, codes, windows, an upgrade and a real computer | Negligible | — |
| Cross-boundary integration realism and mock gap | 80% | 95% | Two to three nodes; two built servers; a Docker node | All on one Mac over loopback; how nodes reach each other is not changed | A second physical computer |
| Environment, configuration, identity, and fixture fidelity | 75% | 95% | Released data from the installed release; real engine | Test copies patched for name and service type | — |
| Failure, edge-case, lifecycle, and recovery evidence | 85% | 95% | J-01, J-05, J-07, J-08, C-01, R-03 | Negligible | — |
| User-surface, browser, and desktop-shell confidence | 60% | 95% | J-01 to J-09, C-01, E-02, E-03 | macOS only; no real screen reader (tree read) | Windows and Linux runs |
| Durable regression coverage quality and relevance | 92% | 93% | R-01 to R-03, E-01, E-02 | The Docker-node probe, one of the tests that reads these rows, is red as committed (FU-009, older) | FU-009 |

- Overall post-repository confidence: 77%
- Overall final confidence: **94.7%**
- Calculation method: simple average of the seven categories
- Every critical acceptance criterion directly proven, apart from parts only the user can check or accepted as unverified risk: `Yes` (AC-005 with the note above)
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `No`, by 0.3 points. The only category under 95% is durable coverage, held there by a probe that an earlier ticket broke; nothing inside this ticket closes it
- Confidence-limiting residual risks: FU-009; macOS only; one physical computer

## Broader Validation Decision (Mandatory)

- Decision: `Required`
- Execution mode: `Project Desktop Validation`, with `Browser` for E-02 and `Lifecycle` for the upgrade, node-off and revoked-access journeys
- Confidence gap or residual risk it addresses, and the expected gain: repository checks drive the stores and components, some against two built servers, but not the page with the desktop's own node list, access codes, windows, an upgrade over released data, or a computer made here
- Browser validation needed, and why or why not: yes for the browser window (no app list, no Control), E-02
- If `Not Required`: —
- If `Blocked`: —

## Desktop Application Validation

- Approach executed, and any deviation from the investigation's plan: packaged app copies as planned, `pnpm isolated-app` (C-01 through the same CLI with a scratch `HOME`)
- Cases proving web-equivalent behavior, and cases proving shell-specific or lifecycle behavior: web-equivalent: J-09, E-02; shell and lifecycle: J-01 (node list and data across an update), J-02 (Open a window), J-05 (the app's node list through IPC), C-01 (the app adds a computer)
- Effect on any already-running desktop application: `None`. The user's app and another ticket's instances were not touched
- Behavior not directly proven and its confidence consequence: a second physical computer on a real network (loopback instances stand in); Windows and Linux packaged apps (not run; the change is in the web page and the server, with no platform branch)

## Persisted-Data Transition Checks

- Approved persisted-data decision: `Directly Usable — No Migration`
- Representative existing data used: pairing records written by the installed release (J-01)
- Approved transition followed without an unnecessary migration: `Yes`
- Cases proving the direct-use, discard/rebuild, or migration outcome: J-01 (after the update, `peers.json` byte-identical while the node is off; once read, only `relation` differs, on both nodes), R-02, R-03
- Version-specific runtime branch, dual read/write, or compatibility fallback observed: `No`
- Residual untested persisted-data risk: a pair made before node keys was not produced live (R-02, R-06 cover it)

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed in implementation: `No`
- Durable coverage added or retained only for compatibility-only behavior: `No`
- If compatibility-related invalid scope was observed, reroute classification used: —
- Upstream recipient notified: —

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, or removed this round: `Yes`

| Path / Test | Change (`Added`/`Updated`/`Removed`) | Case IDs | For A Removal: Obsolete Assertion, Upstream Evidence, And Replacement Or No-Replacement Rationale |
| --- | --- | --- | --- |
| `autobyteus-web/composables/__tests__/computers/useControlledComputerNodes.spec.ts`, `useControlledComputerNodes.follow` › "a computer the app adds by itself announces no move, also one that was paired before" | `Added` | E-01 | — |

- Added or updated paths attached for proportional test-code review: `Yes`
- Diff or repository evidence supplied for removed paths: none removed

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| Other people's and the user's other computers | More isolated instances on this Mac over loopback | No second computer may be used; the user's nodes are not touched | No real LAN, no discovery, no second platform |
| Computer name, local-network service type | Patched in the app copies | So no real name appears and nothing is announced on the network | The two patched lines are not exercised |
| "Create access code" button | The code composed from the node's one-time setup code and its loopback address | A loopback-only node offers no address, so its window hides the button | The button is unchanged by this ticket |
| Private-network accounts | Component tests with stated accounts (R-01) | Needs real Tailscale accounts | Account names in the Owner column not seen live |
| A Docker node's access | E-03: a launch credential through a scratch supervisor file | The committed probe cannot give its node a credential (FU-009) | A real Docker node takes an access code |

## Temporary Methods And Cleanup

| Item | Owned By This Run (`Yes`/`No`) | Cleanup Action | Result |
| --- | --- | --- | --- |
| Isolated instances `studio-mac`, `workshop-pc`, `lab-pc`, `old-desk`, `old-peer`, `desk-mac` | Yes | Stopped | None listed afterwards; two instances of another ticket were left running |
| Test app copies, data roots (test keys and codes), scratch `HOME`, harness scripts | Yes | Deleted with the scratch folder (16 GB) | Gone |
| Computer `Books`, its Computer Engine and images | Yes | Computer deleted in the app (C-01); engine data deleted with its data root | No VM process left |
| E-02 and E-03 servers, frontends, containers, temporary roots | Yes | Removed by the probes; one throwaway container of mine removed by hand | `containerLeft: null`, `serversLeft: 0` |
| A web server on `127.0.0.1:18765` (checking that the engine reaches this Mac) | Yes | Stopped | Port free |
| Fault put into `useControlledComputerNodes.ts` for E-01 | Yes | Reverted | The source differs from the reviewed commit only by the added spec |
| Build output in the worktree (`electron-dist`, `dist`) | Yes | Left as built; ignored by git | — |
| Evidence | Yes | Kept in `evidence/api-e2e/` | Committed |

Never used: the user's running app and data, his nodes, his Docker, provider keys.

## Preliminary Classification (On `Fail`)

- What each failing case's test really held, delayed or scripted: `None`

## Latest Authoritative Result

- Result: `Pass`
- Criteria not proven, parts only the user can check, or accepted as unverified risk (IDs, with `DEC-*`): `None`. Read the AC-005 note: a switched-off node keeps its own record
- Evidence decisions requested (criterion, date sent, `DEC-*` once decided): `None`
- Preliminary classification and recommended owner (on `Fail`): —
- Next recipient from `get_handoff_rules` (`Blocked`: none): `/code_reviewer` (proportional test-code review)
- Notes: older problems found on the way are in `follow-ups.md`, FU-005 to FU-009; FU-009 (urgent, a probe red on the base) was sent to the Solution Designer on 2026-12-25. Before any push: this branch's commit author address carries this computer's host name, and the user's decision on that is pending (FU-001 of the autobyteus-944 beta release).
