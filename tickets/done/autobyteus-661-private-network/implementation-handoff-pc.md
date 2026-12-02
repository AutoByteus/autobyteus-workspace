# Implementation Handoff — autobyteus-661, PoC phase C findings: PC-F1 (T-2) and PC-F2 (T-6)

Earlier slices keep their own handoffs (T-3 `implementation-handoff.md`, T-2, T-4, T-5, T-6, T-7). The findings and their
evidence: `poc-report.md` → Phase C (PC-F1, PC-F2). The Solution Designer's decisions (2026-12-01): both are in-scope
implementation gaps, no requirement or design change; fix after phase C cleanup; then targeted code review and API/E2E;
then phase C round 2 with fresh test machines.

Classification unchanged: **Large / High** (design `## Task Size And Architectural Risk`).

## PC-F1 — the network program listened on every interface on macOS (T-2; REQ-014)

**Finding.** On this Mac the joined program held a TCP listener on `*:<port>` that accepted from the LAN (reset at the
first request). Source: Tailscale's peer API server in tsnet (tailscale.com v1.106.1, `ipn/ipnlocal/peerapi.go`): in
netstack mode its kernel listener has an empty host; darwin and Windows have no interface pinning there (Linux binds it
to the tunnel interface, here `lo`; FreeBSD and Android skip it).

**Fix: a supported knob of the pinned version, not a fork, patch or env knob.** Tailscale's modular feature tag
`ts_omit_peerapiserver` (`feature/featuretags`: `peerapiserver`, "PeerAPI server support"; `ImplementationDetail`, like
the other omit tags its build tooling accepts) makes `LocalBackend.initPeerAPIListenerLocked` return at once, so no
peer API listener is opened on any platform. Only features we do not use depend on it (exit node's ExitDNS, Taildrop).
The program is already built with Tailscale's `ts_omit_logtail` the same way.

| Repository / branch | Commit | What |
| --- | --- | --- |
| `AutoByteus/autobyteus-network` `codex/autobyteus-661-network-program` (pushed) | cd8421a | `main.go`: `releaseTags = "ts_omit_logtail,ts_omit_peerapiserver"`; a build with the peer API server in it (`buildfeatures.HasPeerAPIServer`) refuses to start, like the log-upload guard. CI and release workflows build with both tags; README "Privacy" and the build command say so. New `listeners_test.go` and a step in `TestTheProcessAgainstTheTestNetwork`: after a real join (Tailscale's in-process test control), the process's TCP listeners are listed with each platform's own view (darwin `lsof`; Linux `/proc/<pid>/fd` socket inodes against `/proc/<pid>/net/tcp{,6}` LISTEN rows; Windows `netstat -ano`) for 5 s, and every one must be loopback; the relay on 127.0.0.1 must be seen (so the listing is known to work). `TestABuildWithThePeerAPIServerRefusesToStart`. |

**Scope note (for review).** REQ-014 / the designer's goal is "no listener on a non-loopback host interface". WireGuard's
UDP socket (`*:<port>` UDP) stays: it is the tunnel's own transport, as in every Tailscale client, and serves nothing of
the node. The proof lists TCP listeners only.

**Checks.**
- Reproduced first: the new socket step failed on the old build (`joined, the program listens on 0.0.0.0:58436, beyond loopback (all its listeners: [127.0.0.1:52497 0.0.0.0:58436])`).
- After the fix, `go test ./... -count=1` on this Mac: all 6 packages ok (cmd 41.8 s, program 96 s); `go vet`, gofmt clean.
- **CI run 46578636079 on cd8421a: success on ubuntu-24.04, macos-15 and windows-2022, and "Build every platform".** The socket step runs on all three (the Windows check is in the existing windows-2022 job; no new workflow).
- gitleaks on the commit: no leaks.
- Not run here: a real join on this Mac against Tailscale (the designer: only if really needed; the test-control join exercises the same tsnet path, and phase C round 2 lists the sockets on the real network).

## PC-F2 — one-click Pair of own nodes did not use the private network (T-6, with the server's pairing)

**Finding.** `nodeCollaborationConnector.ts` (`pair` step) called `createGrant` without `forMachine` and `pairWith`
without `machine`, so the asking node sent `/rest/remote/pair` directly, offered its interface addresses, and stored
`machine: null`; the receiver stored the caller its program saw (in phase C, the founder's system Tailscale's machine).

**Fix.**
- Web (`autobyteus-661-private-network` worktree):
  - `utils/privateNetworkMachines.ts` (new): `privateNetworkMachinesOf` reads `{ machine, machines }` from a node's
    `privateNetwork` answer (null unless joined); `privateNetworkPairRoute(here, there)` gives
    `{ forMachine: here.machine, machine: there.machine }` only when both are joined, the machines differ, and the other
    node's machine is in this node's list; otherwise `null` (pair by plain address, as before).
  - `GetPrivateNetworkMachines` query (`privateNetwork { state machine { id } machines { id } }`); `generated/graphql.ts`
    regenerated with `codegen:local`.
  - Each machine comes from **its own server, read fresh**: this node's through `privateNetworkNodesStore.readMachines()`
    (network-only; never the window's `overview`), the other node's through `nodeCollaborationApi.privateNetworkMachines()`
    (no-cache; a node from before Private Network or not answering the field → `null`).
  - The connector's `pair` step reads both, passes `forMachine` to the other node's `createGrant` and `machine` to this
    node's `pairWithNode`. Connector dependency `here.privateNetworkMachines()` wired in `windowNodeCollaborationConnector.ts`.
- Server: with `machine`, `PeerPairing.pair` now tries the other node **first at its private address from this node's own
  machine list** (new `PairingPrivateNetwork.machineAddress`, composed from the role's machine list), then the given
  addresses. Needed because a window's address of a controlled node, and a grant's `addresses` (the node's interface
  candidates), may be ones the network relay cannot reach; with `machine`, every probe goes through the relay.
- Docs: `autobyteus-web/docs/settings.md` (Pair on a controlled node), `autobyteus-server-ts/docs/modules/private_network.md`.

**Tests.**
- Connector unit (`nodeCollaborationConnector.spec.ts`): case 1 with both values (grant names this machine; Pair asks at
  the other's; both read from their servers); plain address when this node is not joined, the other is not joined or is
  older, the two are on different networks, or this node's read fails.
- API unit (`nodeCollaborationApi.spec.ts`): `forMachine` forwarded; `privateNetworkMachines` joined / not joined / an
  older node's validation error → `null`; no-cache.
- Server unit (`peer-pairing.test.ts`): "PC-F2 one click with a machine, where the window and the grant name only plain
  addresses": A asks first at B's private address through its relay; both records keep the machine; signed requests both
  ways. **Fails without the server change** (`PEER_UNREACHABLE` at the plain address).
- **E2E on the test network** (new; `autobyteus-web/tests/integration/private-network-one-click-pair.integration.test.ts`,
  gated `RUN_PRIVATE_NETWORK_E2E=1`, after the server build): the app's real `useNodeCollaborationConnector` with its real
  stores and the other node's real settings API, against two real built servers on the private test network; checks
  relay A was asked for B's machine and relay B for A's, both peer records (`machine-b` / `machine-a`, private addresses,
  account), and signed requests both ways through each relay. **Fails with the old connector** (`expected [] to include
  '100.64.0.2:8000'`: the pair bypassed the relay). The test network's setup moved out of the server's PN suite into
  `autobyteus-server-ts/tests/e2e/helpers/private-network-test-network.ts`, shared by both; PN suite unchanged otherwise
  and rerun: 7 passed, PN-08 skipped (its AGY gate).

**Why the existing E2E missed it.** The server's PN-04 calls `createPairingGrant(forMachine)` and `pairWithNode(machine)`
itself, with the values contract §3 says the app passes, so it proved the server path and not the app's. The app's Pair
was covered by the connector unit spec (mocks, which asserted the old call without the machine) and by API/E2E's
rendered probes on loopback (API-T6D-01, own grant, loopback), where `machine: null` is right. Nothing drove the app's
one-click Pair over the private network until phase C. The new E2E drives exactly that.

## Commits

- PC-F1: autobyteus-network **cd8421a** (pushed; CI 46578636079 green on all three platforms).
- PC-F2: workspace **7e06a756f2** (`codex/autobyteus-661-private-network`, local; with the origin/personal merge that follows, per the Solution Designer).
- Then the origin/personal merge **426d1b06e8** (to b835c56f5c, v1.5.15-beta.5; IR-012): its conflicts, ports and checks are in `merge-semantic-check.md` → "Merge 2". The PC-F2 checks below were rerun on the merged head: the one-click pairing E2E 1/1, the PN suite 8/8, web 6,562/6,562, server unit 9,468/9,468.
- Note for review: with the merge, the 661 migration's ID is now `20261201_peers_to_node_keys` (appended after 677's released one, guideline §4).

## Checks Run (this round)

| Check | Result |
| --- | --- |
| Server typecheck | PASS, 0 production errors, 972 test errors in 299 files (baseline) |
| Web typecheck (incl. cross-package tests) | PASS, 0 production errors, 85 in 35 (baseline) |
| Web specs: `services/nodeCollaboration`, `utils` | 113 files, 818 tests pass (before the API case); API spec 5/5 |
| Server: `peer-pairing.test.ts` | 21/21 |
| Server: unit remote-collaboration + private-network, integration remote-collaboration + private-network, architecture | 50 files / 353 tests pass. Three architecture tests did not: `tracked-imports` named the new helper (untracked until the commit; passes after it, 2/2); `application-framework-boundaries` (SR-011, AFB tree) and `runtime-labels-source-check` hit vitest's 5 s default (whole-tree scans, 6.8 s on this machine even alone) and **pass with `--testTimeout=120000`** (21/21). Not caused by this round; noted for review |
| PN two-server E2E (refactored) | 7 passed, 1 skipped (PN-08, AGY gate) |
| New one-click E2E | 1/1; fails with the old connector |
| Full web suite | 1,952 files, 6,469 tests: 6,429 passed, 39 skipped, 1 failed: the demo coverage check (the new `GetPrivateNetworkMachines` must be answered or listed). Listed under "peers" in `demo/graphql/unreachable-operations.json`; `mobileBuildChecks.spec.ts` then 8/8 |
| Secret Gate (`scripts/check_secrets.sh HEAD~1..HEAD`) | PASS |
| File size (effective lines) | connector 196, API 81, store 303, utils 25, peer-pairing 402, composition 120, test-network helper 196 |

## Local Fix round: F-PC-01 (CRR-044) and UI-001 (O-PC-01, design-spec UI-001)

Classification Large / High, unchanged. IR-013.

### F-PC-01: 661's parts of Manage Nodes switch by their card's width, not the window's

API/E2E round 16: in an 800 px window This node's Private network sentence was squeezed into a 145 px column (69 px at Extra large) beside "Set up Private Network": `sm:` (window ≥ 640 px) decided the row layout of a card that sits beside the 320 px sidebar (about 26 rem). The reviewer traced the same pattern through 661's other parts (since T-6, e16624f693).

Every one is now a container query on its card, in the component's scoped style (the pattern NodeRow and the agent-runtime rows use; no global classes), one threshold, **36 rem of the card**: stacked below (the spec's narrow order and wrapping, VIS-N-01…05, unchanged), side by side from there:

| Component | Was | Now |
| --- | --- | --- |
| `ThisNodeCard.vue` | (no container) | `.this-node-card { container-type: inline-size }`: This node's parts (the private network line, the access-code panel) query it |
| `PrivateNetworkCard.vue` | `sm:flex-row`… on the setup / not-ready line, the Asking-to-pair rows, the Found rows; `sm:self-auto`; `pl-5 sm:pl-0` | `.pn-split` (`--center` for the setup line), `.pn-setup-action`, `.pn-actions`; the requests and Found sections are containers (`.pn-section`) |
| `LocalNetworkFoundCard.vue` | `sm:flex-row`, `pl-5 sm:pl-0` | `.lnf-split`, `.lnf-actions`; the section is a container |
| `PairByAddressPanel.vue` | `sm:flex-row`, `sm:w-[26rem]` | `.pba-split`, `.pba-field` (26 rem from a 36 rem card; it fits: 26 + gap + button ≤ 33.5 rem inside the padding) |
| `NodeCodePanel.vue` | `sm:flex-row` | `.ncp-split` |
| `NodeList.vue` (outgoing requests) | `sm:flex-row`, `pl-5 sm:pl-0` | `.nl-split`, `.nl-actions` (in `.nodes-card`) |
| `AddNodePanel.vue` | `md:grid-cols-2`, `xl:grid-cols-[…4…]`, `md:col-span-2 xl:col-span-1` | `.anp-grid`, `.anp-wide`: one column below 36 rem of the card, two from there, one line from 56 rem (the `xl:` window breakpoint was the same defect) |
| `NodeRow.vue` | `sm:ml-[2.75rem]`, `sm:pl-[2.75rem]` (notices, details under a row) | `.nr-indent-m`, `.nr-indent-p`: indented to the name from 36 rem of the card |

`NodeConnectionDetails.vue` and `NodeManager.vue` keep their pre-661 breakpoints (out of scope, per CRR-044). No text changed.

### UI-001: one Pair per row

An unpaired node's line (`agentsOff`, `notRegisteredHereInfo`) keeps its text and has **no button** while the row shows its own Pair (`!paired && nodeId && !needsConnecting`); it keeps its button only when the row has no Pair. `nodeRowStatus.ts`: `RowLine.fix` is `RowFix | null`; `rowViewOf` takes `needsConnecting`, and that branch's fix is `turnOn` only then (for an unpaired row, `paired` is false: no `privateMark`, no `legacy`). `nodeListStore.ts` passes `needsConnecting` from the node-access store (the row's first entry, never the embedded node), as NodeRow decides it. `NodeRow.vue` renders the line's button only with a fix. No text change.

### Checks

| Check | Result |
| --- | --- |
| Specs: `nodeRowStatus` (no button beside the row's Pair; `turnOn` while it needs connecting), `nodeListStore` (`fix: null`), `NodeRow` (new: an unpaired controlled row has exactly one Pair, its own; the line keeps its text, no `node-fix`) | pass; settings + stores + demo coverage: 193 files, 1,688 tests |
| Web typecheck | PASS, 0 production errors, 85 in 35 (baseline) |
| **MN probe** (real servers, `nuxt dev`, Chrome; API/E2E's MN-P with its squeeze rule, plus UI-001: one visible Pair per unpaired controlled row) | **Pass, MN-01…08 and MN-P**: 12/12 (800 px and 2560 px × Default/Large/Extra large × en/zh-CN): card 26.8 / 23.5 / 20.9 rem stacked, 80 rem wide; nothing squeezed; one Pair per unpaired controlled row in both layouts |
| **New: `tests/e2e/nodes-sections-layout-probe.mjs`** (fixture page `fixtures/nodes-sections-layout.page.vue` in the app layout, invented data, server calls stubbed; the states MN-P cannot reach) | **Pass 15/15**: at 800 px × Default/Extra large × en/zh-CN, This node not set up / not on the network yet / joined, the access-code panel (made), Asking to pair (by address and over the network), both Found lists, Pair by address, two outgoing requests (made by the store's own `pairByAddress`): every part stacked, nothing squeezed (round 16's rule), no sideways scroll; at 1440 px every part side by side again, no sideways scroll. Screenshots per section. **Against the old components: Fail, 12 failures**, e.g. the setup sentence 145 px of a 429 px card (Default), 69 px of 417 (Extra large), and a local Found row squeezed at Extra large. The access-code panel is shown in a card of This node's width and container, as the control appears in This node only in a desktop window |
| Full web suite (env -i) | 1,980 files; 6,566 tests: **6,563 passed, 0 failed**, 3 skipped (the source audits included) |

## Local Fix round 2: CR-PC-01 (UI-001 revised) and CR-PC-02 (CRR-045)

Classification Large / High, unchanged. IR-014. **This supersedes the UI-001 part of the round above**: design-spec § UI-001 (revised after CR-PC-01) is authoritative.

### CR-PC-01: an unpaired node's line is information only

- `agentsOff` and `notRegisteredHereInfo` always have `fix: null`. Their action is the row's own Pair, or, for a row that needs connecting, the Needs-connecting notice's Connect. A Pair there could not succeed: the plan reads the other node with a refused credential.
- `rowViewOf` no longer takes `needsConnecting`. `nodeListStore.needsConnectingOf`, the copy of NodeRow's rule, is gone, so the fact has one owner, `NodeRow.vue`.
- `turnOn` is removed: from `RowFix`, from NodeRow's `FIX_LABEL` and `runFix`, and the `line.fixTurnOn` message from en and zh-CN. Nothing else used them. No other text changed.
- Tests:
  - `nodeRowStatus`: both line kinds `fix: null`.
  - `nodeListStore`: `fix: null`; its node-access mock is back to what the store reads.
  - `NodeRow`: an unpaired controlled row has exactly one Pair, its own (round 1's case). New: an unpaired row that needs connecting shows Connect (`node-access-connect`), with no Pair, no line button and no "Pair" button at all.
  - MN-P (rendered) keeps counting one Pair per unpaired controlled row in both layouts.

### CR-PC-02: production members read only by tests, or by nothing

| Removed | Test now observes |
| --- | --- |
| `LocalNetworkAnnouncer.isAnnounced()` | the mDNS fake's published services: announced → `network.live()` has it; after a stack failure the announcement is withdrawn (`live()` empty) and the stack destroyed |
| `export const PEERS_TO_NODE_KEYS_MIGRATION_ID` | the registered definition: the registry's last definition is a `PeersToNodeKeysMigration` with ID `20261201_peers_to_node_keys` |
| `thisNodeAccessStore.controllersLoaded` | (read by nothing) |

The reviewer's single-method `PairingPrivateNetwork` suggestion is not taken in this ticket (Solution Designer).

### Checks

| Check | Result |
| --- | --- |
| `git grep -w` for every removed name (outside tickets) | none left |
| Server: `tests/unit/private-network`, `tests/app-data-migrations/peers-to-node-keys`, `tests/unit/app-data-migrations` | 12 files, 74 tests pass |
| Server typecheck | PASS, 0 production errors, 971 in 298 (baseline) |
| Web typecheck | PASS, 0 production errors, 85 in 35 (baseline) |
| Web: `components/settings`, `stores` | 192 files, 1,681 tests pass |
| MN probe (real servers; MN-P with the squeeze rule and one Pair per unpaired controlled row) | **Pass**, MN-01…08 and MN-P |
| Layout probe (`nodes-sections-layout-probe.mjs`) | **Pass**, 15/15 |
| Full web suite (env -i) | 1,980 files; 6,567 tests: **6,564 passed, 0 failed**, 3 skipped |
