# Code Review Report — autobyteus-661, PoC phase C findings PC-F1, PC-F2 and merge 2 (CRR-043)

The round's canonical report. Earlier slices keep their own reports (`code-review-report.md` T-3, `-t2`, `-t4`…`-t7`, `-merge`); all share `code-review-revision-record.md`.

## Review Round Meta

- Review Entry Point: `Implementation Review`, one package of three parts (Solution Designer's order, 2026-12-01).
- Implementation handoff: `implementation-handoff-pc.md` (IR-011, IR-012). Merge record: `merge-semantic-check.md` → "Merge 2". Findings: `poc-report.md` → Phase C, PC-F1, PC-F2.
- Basis: `requirements-doc.md` REQ-014 (nothing listens beyond loopback / the private network); `pairing-contract.md` §3 case 1 ("and machine, over the private network"), §4; design DS-3, DS-6/DS-7. The Solution Designer decided that both findings are in-scope implementation gaps with no requirement or design change.
- Reviewed commits (the commits themselves, not the working tree; the worktree has no tracked changes, only untracked ticket files and `dist/` folders):
  - PC-F1: `AutoByteus/autobyteus-network` **cd8421a** (`git diff 4d9d0f7 cd8421a`; clone `/Users/normy/autobyteus_org/autobyteus-network`, fetched).
  - PC-F2: workspace **7e06a756f2**.
  - Merge: **426d1b06e8** (parents 7e06a756f2, b835c56f5c), reviewed with `git show --remerge-diff`: every hand resolution against git's automatic merge.
- Review Scope: `Targeted Delta Review` per slice. T-2 and T-6 were last fully re-audited in CRR-038 and CRR-040, and these deltas stay inside the findings' files plus one new web util. The merge is a bounded semantic review like CRR-041.
- Current Code Review Revision ID: `CRR-043`.

## Routing Classification Review

- `Large` / `High`, unchanged. PC-F1 touches a long-running network program's exposure. PC-F2 touches which machine identity a pairing record trusts.

## Part 1 — PC-F1 (T-2, autobyteus-network cd8421a)

| Check | Result | Evidence |
| --- | --- | --- |
| The tag is a supported knob of the pinned version | Pass | `go.mod` has `tailscale.com v1.106.1`. In the module cache, `feature/featuretags/featuretags.go:257` `"peerapiserver"` ("PeerAPI server support", `ImplementationDetail`); `buildfeatures.HasPeerAPIServer` is a const per tag. `ipn/ipnlocal/local.go:6770` `initPeerAPIListenerLocked` returns at once without it. `linkChange` (1285) and `GetPeerAPIPort` (5969) are guarded the same way, so no listener is opened on any platform, including Windows' async retry path. |
| Nothing we use depends on it | Pass | Dependents in featuretags: ExitDNS (exit node) and Taildrop. The program uses neither. `grep peerapi` over the repo's Go source matches only `main.go`'s guard. WhoIs (the caller hand-over) is a LocalBackend call, not the peer API. |
| Guard | Pass | `main.go`: `buildfeatures.HasPeerAPIServer` → log and exit 1 before the flags are acted on, after the log-upload guard, as in FU-661-06. `releaseTags` is one constant, used by the guard texts and by the tests' release build. CI and the release workflow build with both tags. The README's "Privacy" section and the build command say so. |
| Proof | Pass | `listeners_test.go` lists TCP LISTEN sockets with each OS's own view (lsof `-a -p -iTCP -sTCP:LISTEN`; /proc fd inodes × `net/tcp{,6}` state `0A`, byte order decoded per 32-bit word; `netstat -ano` TCP and TCPv6). It fails loudly when the listing tool cannot run: lsof gives a non-exit-1 error, and a listing that does not contain the relay ends with "not even its relay … was listed". So a missing `/usr/sbin` cannot read as "no listener". It watches for 5 s after `joined`. It was red on the old build (`0.0.0.0:58436`). CI 46578636079 is green on ubuntu-24.04, macos-15 and windows-2022. |
| Scope note (WireGuard UDP) | Accepted | REQ-014's object is the node's services. WireGuard's UDP socket is the tunnel's transport, and the node is reachable only through tsnet's userspace listener. TCP-only proof is proportionate. Phase C round 2 lists the real sockets. |
| Size | Pass | `main.go` 69 effective lines; `listeners_test.go` is test code. |

## Part 2 — PC-F2 (T-6 with the server's pairing, 7e06a756f2)

### Production path traced

Row Pair → `nodeChangeDialogStore.pairDirect` → connector `perform` step `pair` (`nodeCollaborationConnector.ts:145-156`):
1. In parallel: this node's `privateNetwork { state machine machines }` through `privateNetworkNodesStore.readMachines()`, a `network-only` query to the window's node and never the cached `overview`; a failure gives `null`. The other node's through `createNodeCollaborationApi(...).privateNetworkMachines()`, `no-cache` on that node's direct client; any error gives `null`, which covers an older node without the field.
2. `privateNetworkPairRoute`: both joined, machines differ, and the other's machine in this node's list → `{ forMachine: here, machine: there }`; otherwise `null`.
3. B `createPairingGrant(own, forNodeId, forMachine)`.
4. A `pairWithNode(…, machine)` → `PeerPairing.pair`: `privateNetworkFor(machine)` also resolves `machineAddress` (`private-network-composition.ts`: `role.machine(id)` → `privateNetworkAddressOf(ip)`). Candidates are [B's private address, window address, grant addresses], all probed through A's relay (`fetchNodeId(…, machine)` → `connector.target({address, machine})`). The first that answers as B becomes the record's address. A offers only its own private address and stores B's `machine` and account.
5. B `receivePair` sees the caller line from its program (A's machine), checks `forMachine`, probes A back at the offered private address through B's relay, and stores A's machine.

This matches contract §3 case 1 and closes both halves of PC-F2: A pairs through its relay, and B records A's machine, not the system Tailscale's.

### Candidate Finding And Mechanism Gate

| Candidate | Scenario | Disposition | Reason |
| --- | --- | --- | --- |
| C-1: B's "Visible on my private network" is off by default, so the private-network pair might now fail where the plain address worked | Own nodes both joined, visibility left off (the default) | Reject | Visibility gates only `/rest/remote/info` (`node-info-responder.ts:23`). Every private-network connection is admitted (`network-admission.ts:83`), and phase C showed the 404 shape from a non-visible node, so the node was reachable. Status probe and pair are not gated. |
| C-2: the other node's machines read swallows every error, so a transient failure pairs by plain address | Other node's server fails only on this read | Reject | `createGrant` on the same node follows at once and reports the real failure. The swallow is there for the supported older-node case. A failure on this one read alone is not a supported scenario. |
| C-3: the other's machine is listed but blocked or offline, where the plain address would have worked | Own nodes on one network, ACL-blocked | Reject as finding | Contract §3 case 1 / §4 prefer the private network when both nodes are on it. REQ-017's possiblyBlocked covers the explanation. No requirement asks for a fallback to a direct address. |
| C-4: `machineAddress?` is optional in `PairingPrivateNetwork` | Engineering contract | Reject | It follows `machineOnline?`, its sibling field. There is one production implementer, and it provides it. |

### Checks

| Check | Result | Evidence |
| --- | --- | --- |
| Boundaries | Pass | The machine reads stay in their owners: this node's in `privateNetworkNodesStore`, the other node's in `nodeCollaborationApi`. The route rule is one pure function (`utils/privateNetworkMachines.ts`, 25 lines). The connector only passes two values through. Server: one optional port method, composed beside `machineAccount` and `machineOnline`. |
| Other implementers of the changed interfaces | Pass | `createNodeCollaborationConnector` is built only in `windowNodeCollaborationConnector.ts`. `PairingPrivateNetwork` is composed only in `private-network-composition.ts`. Typechecks are at baseline. |
| Store wiring | Pass | `remoteCollaborationStore.pair` already sends `machine` to `PairWithNode` (used by Found Pair since T-6). |
| Tests | Pass | Connector spec: the private-network case and four plain-address cases (here not joined, there not joined/older, other network, here read fails). `peer-pairing.test.ts` PC-F2 case: the first probe is at B's private address through the relay, both records keep the machine, and signed requests work both ways. It fails without the server change. The gated web integration test drives the real window connector and stores against two built servers and the test network, asserts the relay hosts and both records, and fails with the old connector. The test-network helper move leaves the PN suite's cases unchanged (7 + 1 gated). |
| Demo coverage | Pass | `GetPrivateNetworkMachines` is listed under "peers" (desktop only), like `GetPrivateNetworkOverview`. |
| Docs | Pass | `settings.md` (Pair on a controlled node) and `private_network.md` describe the new order. |

## Part 3 — Merge 2 (426d1b06e8, origin/personal to b835c56f5c)

`git show --remerge-diff` shows 22 files resolved by hand. Each was checked:

| Area | Result | Evidence |
| --- | --- | --- |
| Migration order and ID | Pass | `released-migration-order.json` at b835c56f5c ends with `20261130_message_sender_marks`, and 661's ID is not in it, so 661's migration is unreleased. Guideline lines 274-275 say a new entry goes at the end, with a date later than the last released entry's. The registry appends `PeersToNodeKeysMigration` after `MessageSenderMarksMigration`, and `MIGRATION_ID` becomes `20261201_…`. `git grep 20261127_peers` outside `tickets/` finds nothing. The three registry-order lists in the tests end with 677, then 661. The migration keeps no backup (by design), so 677's upgrade suite's "no backup folder" assertion is unaffected. |
| 677's "registered last" test | Pass | It now checks the position before 677's prerequisites, and that every earlier ID is classified in `MESSAGE_SENDER_MARKS_PREDECESSORS`. That is exactly 677's contract once a later entry is appended. 661's own "registered last" still holds and will need the same change when the next migration lands. |
| 675's removals | Pass | Server-setting descriptions: `ENABLE_REMOTE_COLLABORATION` removed. The usage-limit peer-run suite keeps 675's Model Routing step and pairs by grant. |
| Server-setting descriptions | Pass | `PRIVATE_NETWORK_VISIBLE` and `LOCAL_NETWORK_VISIBLE` added (en, zh-CN). The texts match the switches' meaning ("Defaults to off" matches `node-visibility.ts`). |
| `NodeRow.vue` | Pass | 654's one 48rem breakpoint grid with the `paired` area at both widths. `.nr-paired` is `v-if`, so an absent line takes no height. `.nr-collab:empty` is hidden, and Vue's `<!--v-if-->` comments still count as `:empty`. MN-P in `remote-nodes-page-probe.mjs` expects exactly these `grid-template-areas`. 397 → 393 effective lines. |
| `nuxt.config.ts`, `tsconfig.cross-package-tests.json` | Pass | Both sides' cross-package tests are listed. |
| Ported suites | Pass | peer-runtime-switch, message-sender (server) and message-sender-probe (web) pair through `pairNodes({granter, asker})`. The web fixture exports it, and `paired.nodeId` is used as before. The upgrade suite keeps the released build's switch-and-invite inline, which is correct, because the released build writes the data. |
| `generated/graphql.ts` | Pass | Not in the remerge-diff (regenerated, equal to the automatic result); `codegen:check` is current per the handoff. |

## Size

All changed implementation files are under 500 effective lines; no `>220` delta. `peer-pairing.ts` 398 → 402, `privateNetworkNodesStore.ts` 298 → 303, `nodeCollaborationConnector.ts` 186 → 196, `app-data-migration-registry.ts` 242 → 248, `NodeRow.vue` 397 → 393, `main.go` 69.

## Legacy / Backward-Compatibility Verdict

Pass. The only old-shape handling is the older node without `privateNetwork.machines`, which falls back to plain-address pairing. Pairing an own node of an older release is a supported case (REQ-012 "Pair again" after its update), so this is not a compatibility wrapper. No dual reads or writes.

## Checks I Ran

- Read every diff above; tailscale v1.106.1 sources in the module cache; `git grep` for the old migration ID and for the other implementers.
- `application-framework-boundaries` + `runtime-labels-source-check` on 426d1b06e8 with vitest's **default** timeout, `env -i`: **2 files, 21/21 passed** (the slowest file took 4.8 s in total). The timeouts the handoff reported depend on machine load. They are not this round's, and no follow-up is needed.
- I did not rerun the handoff's recorded checks (server unit 9,468/0, web 6,562/0, E2E list, CI 46578636079). Their code has not changed since.

## Not Run By Anyone Yet (For API/E2E)

- `remote-nodes-page-probe.mjs` **MN-P** (654's layout check with the paired line; the merged `NodeRow` grid is a rendered change).
- `autobyteus-web/tests/e2e/message-sender-probe.mjs` (ported to grant pairing).
- `message-sender-upgrade.e2e.test.ts` (gated on `MESSAGE_SENDER_UPGRADE_BASE_APP`, a released build). It is the only suite where a released build's data meets 661's migration together with 677's.

## Review Scorecard

The prior scorecards (T-2 CRR-030, T-6 CRR-040) carry forward. This round adds no deductions.

| Category | Score | Note |
| --- | --- | --- |
| Data-Flow Spine | 9.4 | The pair route is decided once in the window, and each fact is read from its owner. |
| Ownership / Boundaries | 9.4 | Machine reads stay in their stores and API. The server port method sits beside its siblings. |
| API / Interface Clarity | 9.3 | `privateNetworkMachines` returns `null` for every case where the pair goes by plain address. |
| Separation / Placement | 9.4 | — |
| Data-Model Tightness | 9.3 | — |
| Naming / Readability | 9.3 | — |
| API/E2E Readiness | 9.3 | Gated E2E reproduces PC-F2; three suites above are still to run. |
| Runtime Correctness | 9.4 | Both phase C failures were reproduced red and are fixed at their sources. |
| No Legacy Retention | 9.5 | — |

## Findings

None. No follow-ups added.


## API/E2E Failure-Origin Review — F-PC-01 (CRR-044)

- Trigger: API/E2E round 16 (API-REV-018) on 426d1b06e8 + network cd8421a: **Fail**, finding F-PC-01 (case API-PC-08, MN-P). Durable test change: MN-P's squeezed-text check in `remote-nodes-page-probe.mjs` (8c8fa10774). PC-F1, PC-F2 and merge 2 pass (API-PC-01…10, including the real packaged desktop with program cd8421a, API-PC-10).
- Evidence read: `evidence/api-e2e-pc-r16/logs/pc08b-remote-nodes.log`; `pc08b/MN-P-compact-smallest-{default,extra-large}-en.png`, `…-default-zh-CN.png`; `PrivateNetworkCard.vue` at 426d1b06e8; the approved spec `autobyteus-web-design/tickets/done/private-network-661/ui-ux-spec.md`; 516 round-5 captures.

### Scenario basis

- Supported Normal Scenario. The owner opens Manage Nodes in an 800 px window, the smallest width of 654's DEC-002 check (MN-P). This node is not joined, the state of every node without the extension. Display sizes Default, Large and Extra-large are a user setting.
- The screenshots confirm the outcome: the sentence wraps into a 145 px column (9 lines) at Default, and a 69 px one (20 lines) at Extra-large, beside a button that does not shrink.

### Origin

- **Implementation defect, T-6 (e16624f693; this ticket's component).** `PrivateNetworkCard.vue:6` switches row and column with `sm:`, a *viewport* breakpoint (≥ 640 px). The parts sit inside This node's card. Beside the 320 px sidebar, an 800 px window leaves the card about 26 rem wide, so the row layout applies when it does not fit.
- Basis: the approved 661 spec stacks these parts below 640 px (spec §Responsive, line 212). It assumed a card about as wide as the window, and it permits that "exact breakpoints may follow production container widths" (line 312). 654's founder decision DEC-002, merged in merge 2, switches the node rows by the card's width (`.nodes-card { container-type: inline-size }`, `@container (min-width: 48rem)`). A fix by card width therefore needs no requirement or design change.
- Not caused by merge 2 or this round's changes. The component is unchanged since 079f5a4cdc. Merge 2 brought the 800 px check (MN-P) that exposes it.
- **Earlier review gap (mine).** It was detectable in the source: a viewport breakpoint on a row inside a card on a page with a fixed 320 px sidebar.
  - CRR-018…040 judged T-6's rendering only at the spec's capture sizes (1440 / 390).
  - In CRR-043 I read 654's rule in `NodeRow.vue` ("The widths are those of the Nodes card, not the window") and checked MN-P against it, but did not apply the rule to the sibling 661 parts on the same page.

### Same pattern elsewhere

By `git blame`, these viewport breakpoints inside Nodes cards were added or rewritten by 661:
- `PrivateNetworkCard.vue`: This node's not-ready/setup row, Asking-to-pair rows, Found rows: `sm:flex-row`, `sm:pl-0`, `sm:self-auto`.
- `LocalNetworkFoundCard.vue`: `sm:flex-row`, `sm:pl-0`.
- `PairByAddressPanel.vue`: `sm:flex-row`, `sm:w-[26rem]` (a 26 rem field in a card of about 26 rem).
- `NodeCodePanel.vue`: `sm:flex-row`.
- `NodeList.vue` (outgoing-request rows): `sm:flex-row`, `sm:pl-0`.
- `AddNodePanel.vue`: `md:grid-cols-2`, `md:col-span-2`.
- `NodeRow.vue`: `sm:ml/pl-[2.75rem]`.

`NodeConnectionDetails.vue` and `NodeManager.vue` keep breakpoints from before 661 and are out of this fix. MN-P visits only some of these states, so a green MN-P proves the reported element, not every listed part. Not every listed line is necessarily broken (a short header can fit), but they share the root cause.

### Classification and route

- `Local Fix`, implementation, this ticket. Size and risk stay Large / High.
- Required: on the Manage Nodes page, 661's parts switch between row and stacked by their card's width, not the window's, as the node rows do since 654. The spec's narrow order and wrapping (VIS-N-01…05) stay.
- Proof:
  - MN-P is green;
  - the states MN-P does not visit (This node not-ready and joined, Asking to pair, private and local Found rows, Pair by address, the access-code panel, outgoing request) are rendered at 800 px × Default and Extra-large, in en and zh-CN, by extending the probe or as recorded rendered checks.
- Then targeted source review, then API/E2E reruns MN-P.

### O-PC-01 — two Pair buttons on an unpaired controlled row (Unclear, product decision)

- Cause: the `agentsOff` line ("Agents here can't work with {name} yet.") with its fix button predates 661. In 516's round 5 it sat beside the collaboration switch and read "Turn on". T-6 part i (d6c28430ee) relabelled that button "Pair" while the row gained its own Pair, so both now run the same connect.
- The approved 661 spec lists only the row's Pair for controlled rows and does not specify this line. 654's rule says one notice shape with *its one* button, which does not decide whether a line that repeats the row's action should stay.
- Whether the line stays (text only, or not at all for an own node that offers Pair) is a product question for the Solution Designer and Product Design. It does not block F-PC-01's fix. It is this ticket's change, so it is not a follow-up.

## Latest Authoritative Result

- Implementation review (CRR-043): **Pass**, unchanged for PC-F1, PC-F2 and merge 2.
- Failure-origin review (CRR-044): F-PC-01 is a **Local Fix (implementation)** → `/implementation_engineer`. O-PC-01 → `/solution_designer` for a decision (Unclear, not blocking).
- Large / High unchanged.
- O-PC-01 decided by the Solution Designer (design-spec.md UI-001, 2026-12-01). A row line never repeats the row's own action. `agentsOff` and `notRegisteredHereInfo` keep their text but show no button while the row shows its own Pair; they keep the button only when the row has no Pair. No requirement or text change. It is fixed together with F-PC-01, with a test that an unpaired controlled row has exactly one Pair control in compact and wide layouts. Check both in the targeted F-PC-01 round.
- **Next round's scope, at the user's request (2026-12-01): `Full Re-Audit`, not a targeted delta.** It covers the whole cumulative 661 change against origin/personal (all slices T-2…T-7, PC-F1, PC-F2 and the F-PC-01 / UI-001 fix), plus the autobyteus-network program. All structural checks, the size audit of every changed source file, and the full scorecard. Architecture gets particular attention:
  - data-flow spines;
  - ownership and boundaries;
  - one owned rule where a rule repeats (e.g. card-width layout);
  - security paths (caller identity, grants, signed requests);
  - persisted-data transition;
  - dead code.

---

# Full Re-Audit of the cumulative 661 change, with F-PC-01 and UI-001 (CRR-045)

## Review Round Meta

- Entry point: `Implementation Review`. Scope: **`Full Re-Audit`**, at the user's request (2026-12-01).
- Trigger: IR-013. Code commit **5922c13e52** (F-PC-01, UI-001); ticket documents f6c695e179 (design-spec UI-001). Both are local. The worktree has no tracked changes.
- Reviewed against origin/personal **b835c56f5c**: 175 production source files, +7,522 / −1,746 lines (303 files with tests). Also `AutoByteus/autobyteus-network` **cd8421a** against its `main` (30 files, +3,935).
- Basis: `requirements-doc.md` (REQ-001…REQ-021); `design-spec.md` (DS-1…DS-9, Ownership Map, Dependency Rules, Removal Plan, AR-001…AR-006, UI-001); `pairing-contract.md`; the approved UI spec private-network-661; DESIGN.md rules 7, 9, 10, 11, 13.
- Earlier reviews, CRR-001…CRR-044, are navigation, not proof. Every check below was run again on 5922c13e52 / cd8421a.
- Large / High, unchanged.

## How the audit was run

| Area | Method | Result |
| --- | --- | --- |
| Removal plan (design § Removal) | `git grep` over production source, outside the migration's frozen code, for every removed name: `peer-pairing-service`, `peer-request-signature`, `RemoteCollaborationCapability`, `remoteCollaborationCapability(Store)`, `abpi_`, `createPeerInvite`, `acceptPeerInvite`, `setRemoteCollaborationEnabled`, `peer-address-resolver`, `peerSecret`, `ENABLE_REMOTE_COLLABORATION`, `peer-pairing-exchanges`, `inviteText` | **0 hits.** The test hits assert the removal, or are the released build's own pairing in 677's upgrade suite. |
| Dependency rules (design § Dependency Rules) | `git grep` | The core imports no extension code; only catalog URLs mention the extensions repository. Peer headers are produced only through `PeerRequestSigner.headers`: peer-client, peer-pairing-client, peer-relay-client, run observation. The verifier reuses the signer's `peerSignedText`, so the signed text has one owner. Every outbound peer request goes through `PeerConnector.target`; there is no raw `fetch` to a peer elsewhere. Peer records are written through `PeerDirectory`: `PeerPairing` saves and removes. Owner rename and change-address, and the sandbox manager's removal of its own sandbox's record, are directory operations, as accepted in T-3. |
| Security spine (DS-2, DS-6) | read `node-access-gate.ts`, `network-admission.ts`, `node-route-permissions.ts`, `node-key-peer-verifier.ts` | A handed-over connection is admitted only by its private-network mark, never as loopback. The verifier requires a record with a key, the receiver named, ±300 s and not before start, the signature, then the caller's machine equal to `record.machine`, then a fresh nonce. Every refusal is the same `credentialInvalid`. The exempt routes are exactly pair, pair-accepted, pair-rejected and info. `/rest/private-network/*` is owner-only. Uses of an empty `remoteAddress` were audited in T-4 and are unchanged. |
| Private-network role (design: "explicit result, never a silent fallback") | read `private-network-role.ts` | Resolved per call. With no provider, every action throws `PRIVATE_NETWORK_NOT_SET_UP`; `overview` maps that to `notSetUp`. Answers are parsed strictly (`PRIVATE_NETWORK_BAD_ANSWER`). |
| Process lookups (Principle 16) | read `private-network-composition.ts` | `processNetworkRelay`, `processPairingPrivateNetwork` and `currentPrivateNetworkContext`: the T-4 ruling (C-02) holds. Everything is composed before listen, a missing one fails loudly, and there is no cycle. No new evidence. |
| Persisted data | merge-2 review (CRR-043) plus `git grep` | Migration `20261201_peers_to_node_keys`, appended after the released 677 migration; no stale old ID. |
| Electron routing (DS-7, CR-T6-002) | `git grep` for `fetch` / `http.request` in `electron/` | The main process's node requests use `nodeRequestFetch`. `globalThis.fetch` is used only to read the embedded node's own private-network state on loopback. |
| Size (`>500` / `>220`) | effective lines of every changed source file, at base and at head | **Nothing over 500.** At the edge: `peer-client.ts` 498 (base 493), `build-studio-server.ts` 498 (497), `electronApplication.ts` 478 (466; unchanged since T-6). The `>220` changes are new cohesive owners (`peer-pairing.ts` 402, `PrivateNetworkCard.vue` 339, `privateNetworkNodesStore.ts` 303) or `NodeRow.vue` (297 → 400), all reviewed in their slices. |
| Dead code: compiler | `tsc --noUnusedLocals --noUnusedParameters` (server `tsconfig.build.json`; web `vue-tsc` on `tsconfig.json`; Electron `tsconfig.typecheck.json`), filtered to the 661-changed files | Server: 0 of 56 unused declarations are in changed files. Web and Electron: 1 of 77, an `event` callback parameter in `preload.ts:30` that predates 661 and is positional, so not dead. |
| Dead code: exports, methods, store members | `git grep -w` for each export, class method and returned store member in the changed files, outside their own file and tests | Three items are read only by tests, or by nothing (CR-PC-02 below). |
| Network program | `go vet`; `gofmt -l`; `staticcheck -checks U1000`, with the release tags | All clean. Largest file: `internal/membership/network.go`, 420 lines. Packages map one-to-one to the design's owners: membership, relay, handover, control, program, callersocket. PC-F1 was reviewed in CRR-043. |
| F-PC-01 (5922c13e52) | read every changed component | Card-width layout, as the codebase does it: scoped `@container` CSS per component, like `ProjectTaskBoard` and `AgentRuntimeRow`, because Tailwind 3.4 here has no container-query plugin. Containers: `.this-node-card`, `.pn-section`, `.lnf-section` and the existing `.nodes-card`. One threshold, 36 rem; the add band also uses 56 rem. A part with no container keeps the stacked layout, which is safe. `PairByAddressPanel`'s 26 rem field applies only from 36 rem. Nothing is left on a viewport breakpoint in the 661 parts. The probe's fixture page is installed temporarily and removed in `finally`, as in about ten other probes. |
| UI-001 (5922c13e52) | `nodeRowStatus.ts`, `nodeListStore.ts`, `NodeRow.vue`, the connector | See CR-PC-01. |

## Supported Product Scenario Basis (UI-001)

| Scenario | Kind | Path | Validity |
| --- | --- | --- | --- |
| SC-1: the owner adds a node by address without an access code (AddNodePanel: "Without a code, the node is listed and asks for one"), or this desktop's credential is revoked (CR-T6-004). The node is not paired. | User, normal | `nodeListStore.ask`: the unauthenticated identity probe succeeds, so `nodeId` is learned and the row is reachable. `api.peers()` is refused, so `remote: null`. `rowViewOf` takes the `!row.peer && row.nodeId` branch: `agentsOff` with `fix: needsConnecting ? 'turnOn' : null`, here `turnOn`. `NodeRow` shows the Needs-connecting notice (code box, Connect) **and** the line "Agents here can't work with {name} yet." with **Pair**. The row's own Pair is hidden (`!needsConnecting`). | Supported Normal Scenario |

## Candidate Finding And Mechanism Gate

| ID | Observation | Basis | Disposition | Scope | Reason |
| --- | --- | --- | --- | --- | --- |
| CR-PC-01 | On SC-1 the line's Pair cannot succeed. `runFix('turnOn')` → `dialog.request('connect')` → `planConnect` reads `other.peers()` with this desktop's refused credential, so the plan fails. The row hides its own Pair for exactly this reason. UI-001 keeps the line's button "only when the row has no Pair of its own", and the only unpaired row without its own Pair is this one. To decide it, `rowViewOf` needs `needsConnecting`, which `nodeListStore.needsConnectingOf` copies rule for rule from `NodeRow`'s `needsConnecting` (`accessEntryId` + `stateOf === 'needs_connecting'`): one fact in two owners (Principle 11). | SC-1; UI-001; one notice, one fixing button (654) | **Promote** | This ticket. **Design Impact**: UI-001's text requires the button, so changing it is a design decision. | Proportionate response (Solution Designer's call): an unpaired row's line never has a button. Either the row's Pair or the Needs-connecting notice's Connect is the action. `rowViewOf` then needs no `needsConnecting`, and the copy in `nodeListStore` goes. If the rule stays as written, the row's "offers its own Pair" fact must have one owner that both the store and `NodeRow` read. |
| CR-PC-02 | Production members only tests read (DESIGN.md rule 11, Principle 7), all added by 661: `LocalNetworkAnnouncer.isAnnounced()`, read only by `local-network.test.ts`; `export const PEERS_TO_NODE_KEYS_MIGRATION_ID`, an alias of the private `MIGRATION_ID` read only by the migration test; `thisNodeAccessStore.controllersLoaded`, written and returned but read by nothing at all. | DESIGN.md rule 11; Principle 7 | **Promote** | This ticket, **Local Fix** (implementation) | Remove them. Make the tests observe real effects: the announcer test watches the mDNS fake's publish and unpublish, and the migration test reads the registered definition's ID. |
| C-3 | `PrivateNetworkCard.vue` holds three sections chosen by `part` | Principle 12/13 | Reject | — | Accepted in CRR-018: one store and shared helpers. No new evidence (Rulings hold). |
| C-4 | `PairingPrivateNetwork` has a method per field of one machine (`machineAccount`, `machineOnline`, `machineAddress`), so one pairing calls the extension's `machines` action twice | Principle 10/11 | Reject as finding | — | No problem it causes: pairing is rare, and each call is cheap and strict. **Suggestion:** one `machine(id) → { account, online, address } \| undefined`. |
| C-5 | The same split CSS (column, then row from 36 rem) repeated in five scoped blocks | Principle 11 | Reject | — | This is the codebase's established scoped-`@container` pattern. The parts change for their own content (the add band also uses 56 rem). A global utility would be new shared structure with no named problem. |
| C-6 | Peer records are written outside `PeerPairing`: rename, change address, sandbox removal | Design Dependency Rules | Reject | — | All go through `PeerDirectory`, the store's owner; accepted in T-3. |

## Structural / Design Checks (cumulative)

| Check | Result | Evidence |
| --- | --- | --- |
| Design basis preserved | Pass | Spines DS-1…DS-9 map to their owners in code: program, extension, `PrivateNetworkListener`, `PrivateNetworkRole`, `FoundNodes`, `PeerPairing`, `PeerConnector`/`PeerRequestSigner`/`NodeKeyPeerVerifier`, `PrivateNetworkProxy`, announcer/browser, migration. |
| Behavior-defining supplements | Fail — CR-PC-01 | UI-001 as written produces a button that cannot succeed |
| Data-flow spine clarity | Pass | Above |
| Ownership boundaries | Pass | Dependency rules hold (grep evidence above) |
| Off-spine concerns | Pass | — |
| Capability reuse | Pass | Extension Manager actions, the gate's verifier slot, existing app-data migrations |
| Reusable owned structures | Pass | — |
| Shared-structure tightness, one fact one owner | Fail — CR-PC-01 | `needsConnecting` is derived in two owners |
| Repeated coordination | Pass | — |
| Empty indirection (P13) | Pass | Ports at real boundaries: the role behind the Extension Manager; `PairingPrivateNetwork` composed after remote collaboration |
| SoC / file responsibility | Pass | — |
| Dependency direction | Pass | — |
| Visible dependencies (P16) | Pass | C-02 ruling holds |
| Authoritative boundary | Pass | Routes read the caller only through the gate (`getPrivateNetworkCaller`) |
| File placement | Pass | — |
| Interface clarity | Pass | Suggestion C-4 |
| Naming / one vocabulary | Pass | Access code is the envelope; setup code is its inner secret (`AccessCodeFields.setupCode`, `connectNode(entryId, setupCode)`), consistently. Network relay and provider relay are kept apart. |
| Duplication | Pass | apart from CR-PC-01 |
| Patch-on-patch control | Pass | 45 rounds; the cumulative shape is still the design's |
| Dead code in touched files | Fail — CR-PC-02 | three test-only or unread members |
| Tests | Pass | |
| API/E2E readiness | Blocked by CR-PC-01 | |

## Docs-Impact Verdict (for delivery's sync)

- `autobyteus-web/docs/settings.md` describes the row's card-width layout (654, line 316) and "at most one notice with one fixing button" (line 374). It does not yet say:
  - that 661's parts (This node's private-network line and access-code panel, Asking to pair, both Found lists, Pair by address, outgoing requests, the add band) also switch by their card's width, at 36 rem; the add band also at 56 rem;
  - UI-001's line rule, once CR-PC-01 is settled.

## Legacy / Backward-Compatibility Verdict

- Pass. There is no compatibility path. A row without `publicKey` reads "Pair again", and the verifier refuses it. The only historical-schema code is the migration's frozen reader.

## Review Scorecard (cumulative 661)

| # | Category | Score | Why | Holding it down | Improve |
| --- | --- | --- | --- | --- | --- |
| 1 | Data-Flow Spine | 9.3 | Each DS spine has a named owner in code | — | — |
| 2 | Ownership / Boundaries | 9.3 | One signer, one connector, one verifier; the role behind the Manager | — | — |
| 3 | API / Interface | 9.0 | Strict role actions; explicit refusals | Per-field `PairingPrivateNetwork` methods | C-4 |
| 4 | Separation / Placement | 9.0 | `src/private-network/`, `channel/`, `pairing/` as designed | Three files at 478–498 lines | Split them before they grow again |
| 5 | Data-Model Tightness | 8.7 | Contract §1 record is tight | `needsConnecting` in two owners | CR-PC-01 |
| 6 | Naming / Readability | 9.2 | One vocabulary held | — | — |
| 7 | API/E2E Readiness | 8.8 | Probes cover the new layout states | CR-PC-01 open | — |
| 8 | Runtime Correctness | 8.7 | Security spine re-verified | A button that cannot succeed (SC-1) | CR-PC-01 |
| 9 | No Legacy / Dead Code | 8.9 | Removal plan complete (0 hits) | Three test-only members | CR-PC-02 |

## Checks I Ran

- The greps, size audit and compiler unused-code runs above. `go vet`, `gofmt -l` and `staticcheck U1000` on cd8421a: clean.
- I did not rerun the handoff's suites: web 6,563 passed / 0 failed; typecheck at baseline; MN-P 12/12; layout probe 15/15, and 12 failures on the old components. The server is unchanged since CRR-043's checks (server unit 9,468 / 0).

## Latest Authoritative Result (CRR-045)

- **Fail.**
  - CR-PC-01: **Design Impact** (UI-001) → `/solution_designer`.
  - CR-PC-02: **Local Fix** (implementation), to be done in the same round.
- F-PC-01 itself: **resolved.** The card-width layout is correct and consistent.
- Large / High unchanged.
- After the design decision and the fix: a targeted review of the UI-001 rule, the `needsConnecting` owner and CR-PC-02, then API/E2E (MN-P, the layout probe and a rendered Needs-connecting unpaired row).
- The Solution Designer decided CR-PC-01 as proposed (2026-12-01; design-spec § UI-001 revised). An unpaired node's line is text only, never with a button. The `needsConnecting` copy in `nodeListStore` goes. CR-PC-02 goes to implementation as written. Suggestion C-4 is not taken in this ticket (scope).
- Next round's targeted review must check:
  1. `rowViewOf` / `lineOf` gives `fix: null` for every unpaired line, and has no `needsConnecting` input;
  2. `nodeListStore.needsConnectingOf` is removed, with nothing else deriving needs-connecting outside `NodeRow` / `nodeAccessStore`;
  3. a Needs-connecting unpaired row shows only the notice's Connect (no line button), and an unpaired row that can pair shows exactly one Pair;
  4. `isAnnounced`, `PEERS_TO_NODE_KEYS_MIGRATION_ID` and `controllersLoaded` are gone, and the tests observe real effects;
  5. the size and unused-code checks are re-run on the touched files.

## Targeted review of IR-014: CR-PC-01 and CR-PC-02 (CRR-046)

- Commits: code **35f360dedb**, docs 26a263f36e; reviewed with `git show`. The worktree's only tracked changes are the Solution Designer's `design-spec.md` and `solution-revision-record.md`, which are ticket documents, not code. Scope: `Targeted Delta Review` of the CRR-045 findings, on top of CRR-045's full re-audit.

| Check | Result | Evidence |
| --- | --- | --- |
| 1. Every unpaired line has `fix: null`; `rowViewOf` has no `needsConnecting` | Pass | `lineOf`: `agentsOff` / `notRegisteredHereInfo` return `fix: null`; the input and parameter are removed. `turnOn` is gone from `RowFix`, `FIX_LABEL`, `runFix` and the en/zh-CN `line.fixTurnOn`. `git grep -w turnOn` hits only unrelated code (model-router test, iOS UI test, notification spec). |
| 2. One owner of "needs connecting" on the Nodes page | Pass | `nodeListStore.needsConnectingOf` is removed. On the Nodes page only `NodeRow.vue:251` derives it, from `nodeAccessStore.stateOf`. `ExtensionsManager.vue` keeps its own check for the window's node, a different subject that predates this round. |
| 3. Rendered states | Pass (spec) | `NodeRow.spec`: unpaired and able to pair → exactly one Pair (`node-pair-*`), no `node-fix-*`. Needs connecting → `node-access-connect-*`, with no row Pair and no line button. The rendered proof stays with API/E2E. |
| 4. CR-PC-02 | Pass | `isAnnounced`, `PEERS_TO_NODE_KEYS_MIGRATION_ID` and `controllersLoaded` are gone (0 hits outside tickets). The announcer test watches the mDNS fake (`network.live()`, the destroyed stack). The migration test checks that the registry's last definition is a `PeersToNodeKeysMigration` with ID `20261201_peers_to_node_keys`. |
| 5. Unused code and size, re-run on the touched files | Pass | `vue-tsc` and `tsc --noUnusedLocals --noUnusedParameters`: nothing in the touched files. `nodeRowStatus.ts` 166 → 161, `nodeListStore.ts` 279 → 273, `NodeRow.vue` 400 → 399, `thisNodeAccessStore.ts` 82. |

- Ran, under `env -i` with a fresh HOME:
  - web `nodeRowStatus`, `nodeListStore` and `NodeRow` specs: **3 files, 47/47**;
  - server `local-network.test.ts` and the peers-to-node-keys migration tests: **2 files, 14/14**.
- Recorded by implementation: web suite 6,564 passed / 0 failed; server 74/74 in the affected folders; typechecks at baseline; MN probe and layout probe pass.
- Scorecard update from CRR-045: Data-Model Tightness 8.7 → 9.2; Runtime Correctness 8.7 → 9.2; No Legacy / Dead Code 8.9 → 9.3; API/E2E Readiness 8.8 → 9.2. The rest are unchanged.

### Latest Authoritative Result (CRR-046)

- **Pass.** CR-PC-01 and CR-PC-02 are resolved. F-PC-01 was resolved in CRR-045. No open findings. Large / High.
- Next: `/api_e2e_engineer` reruns MN-P, the layout probe and a rendered Needs-connecting unpaired row. Then phase C round 2.
- Docs for delivery (from CRR-045):
  - `settings.md` should say that 661's parts switch by their card's width (36 rem; the add band also at 56 rem);
  - an unpaired node's line is information only.
