# Implementation Handoff — autobyteus-661 Stage 2, build slice T-4: private-network identity, discovery, relay route

T-3's handoff (reviewed, CRR-002 Pass, with API/E2E) stays in `implementation-handoff.md`. This file is the current slice.

## Upstream Artifact Package

- Requirements: `requirements-doc.md` (Approved; REQ-003…REQ-005, REQ-010, REQ-018; AC-002, AC-003, AC-013).
- Design: `design-spec.md` (ARCH-REV-004 Pass): DS-2, DS-3, DS-6 (relay half), DS-8, AR-003 (the connector's relay), AR-005, AR-006 (T-4 rows).
- Contract: `pairing-contract.md` §1 (`visible`, `visibleOnLocalNetwork`), §2 `info`, §4, §4b.
- The Solution Designer's direction for T-4 (2026-11-27): build what does not need real Tailscale now. That covers:
  - the listener and hand-over against a test program;
  - the gate identity;
  - FoundNodes with a test role;
  - local mDNS;
  - the relay route.

  T-2/T-5 stay provisional until the PoC. Check 12 (Windows named pipe on a GitHub Actions runner) is the implementation engineer's. The branch push for it was approved with a Secret Gate condition (2026-11-27).
- Base: `origin/personal` @ 80420a8bf6. Branch `codex/autobyteus-661-private-network` (pushed to `origin` for check 12; no release, tag or merge). Worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-661-private-network`.
- T-4 commits, in order:

  | Commit | What |
  | --- | --- |
  | 7f723d717b | Part 1: the caller socket and the gate |
  | 9d91e02118 | Part 2: the visibility switches and `POST /rest/remote/info` |
  | 6da933a048 | Part 3: the extension role (`provides`, `ctx.privateNetwork`, `PrivateNetworkRole`) |
  | 7131a0fdb7 | Part 4: the relay route and the CONNECT tunnel |
  | 805bda4598 | Part 5: Found on the private network, and pairing over it |
  | d7b715ba48 | Part 6: local DNS-SD discovery |
  | c32948f4b8 | The Windows hand-over check |
  | 420ed0898d | Secret Gate allowlist for T-3's fixture values |
  | 754bdc46f3 | Docs |
  | a40c8b4766 | The Unix socket path is POSIX on any computer (found by the Windows runner) |

  The CRR-001 commits f31a8818e6 and b59628b4bf in between are T-3's, already reviewed.

  After them on the branch:
  - API/E2E's T-3 commits 39d52539b7 and 048f6bb1f1;
  - **d68bd559e1**: the CRR-003 text fix delivery asked for (2026-11-27). In `tests/e2e/remote-collaboration/pairing-requests-real-servers.e2e.test.ts`, PRQ-03's title, the `describe` title and the header named NAS-51 (the forged acceptance) for the withdrawn-request case. They now name NAS-50. Titles and header only, no behavior change. Architecture tests 71/71.

## CRR-004 round (T-4 CR-001, Local Fix)

The code reviewer found that an extension's `start` could run after its `stop`. That was the cause of the flaky "removes: …" test, which I had wrongly recorded as FU-661-03 ("not this ticket's code path"). Fixed in **168b42bb24**; FU-661-03 is removed from follow-ups.md.

- **Host** (`server-part-host.ts`): `load` prepares `ctx.dir` (an unpreparable folder is a `ServerPartLoadError`). `start` and `stop` then call the module with nothing awaited before it, so the module sees them in the order asked. Before, `start` awaited a `mkdir` first, so a `stop` asked right after reached the module before it.
- **Manager** (`extension-manager.ts`): the background start checks its token after the part has loaded. Off, Remove, Update or shutdown during the load (`unload` and `stopAll` drop the token at once) now means no start after the stop. Before, which of the two continuations ran first decided it.
- **Shutdown**: `stopAll` waits until every log line is written (`ExtensionLog.idleAll`). A queued line such as "start failed" no longer lands in an extension's folder after the node stopped; that was the `ENOTEMPTY` seen when the folder was deleted under load.
- **Test** (`extension-parts.test.ts`, "T-4 CR-001"): start and stop asked back to back reach the module as `start,stop`, and `ctx.dir` exists after load. On the old code it gave `stop,start` in 3 runs of 3 (deterministic).
- **Checks**: the extensions tests 10 runs in a row, 0 failures. The heavy combination (private-network, remote-collaboration, extensions, api, architecture) 3 runs, 634/634 each. Server typecheck PASS. Whole `test:unit`: see IMP-T4-10.
- **Also** (**9aa7ee17ff**): API/E2E's new `pairing-requests-real-servers.e2e.test.ts` typed its `spawn` child as `ChildProcessWithoutNullStreams`. It is a `ChildProcessByStdio<null, …>`, so the file was the server typecheck's one error above its baseline (973 against 972). It is now typed `ChildProcess`; a type only.

## Current Implementation Summary

Everything the node does for Private Network, except what needs the real program. The program's side is played in tests by stand-ins:
- a CONNECT relay that can also open a tunnel into another node's caller socket with the caller line;
- a stubbed role.

Module doc: `autobyteus-server-ts/docs/modules/private_network.md`.

**Inbound (DS-2, REQ-003)**, part 1:
- `PrivateNetworkListener`:
  - the socket is `<data>/private-network/caller.sock` (0600 in a 0700 folder), or on Windows the named pipe `\\.\pipe\autobyteus-private-network-<random per start>`;
  - it reads the `AUTOBYTEUS-CALLER {"machine","account","ip"}` line, marks the socket and emits `connection` on the node's HTTP server;
  - a connection without a valid line is closed.
- The gate admits marked connections (`privateNetwork: true`). It gives the caller to the peer verifier and to `getPrivateNetworkCaller(request)`.

**Visibility and who-is (REQ-004/005/018, contract §1/§2)**, part 2:
- `NodeVisibility`:
  - two settings, `PRIVATE_NETWORK_VISIBLE` and `LOCAL_NETWORK_VISIBLE`, off by default;
  - the local switch refuses `LOCAL_NETWORK_NOT_ALLOWED` while the node does not accept its local network;
  - a `changed` hook (part 6).
- `NodeInfoResponder` answers `POST /rest/remote/info` (exempt): `{nodeId, name}` only on the network the node is visible on; otherwise Fastify's exact 404.
- GraphQL `nodeVisibility` and `setNodeVisibility` (owner).

**The extension role (Stage 1 contract optional fields)**, part 3:
- `extension.json` may say `provides: "private-network"`. An unknown value reads as no role.
- At most one enabled provider per role:
  - `setEnabled(true)` on a second one refuses `EXTENSION_ROLE_TAKEN` (409);
  - an install of a second one stays Off.
- Only the provider's server part gets `ctx.privateNetwork {callerSocketPath, nodePort}` (a getter, current values).
- `manager.enabledProvider(role)`.
- `PrivateNetworkRole` resolves the provider at every call and reads `status`, `machines` and `relay` strictly:
  - no provider: `PRIVATE_NETWORK_NOT_SET_UP` "Private Network is not set up on this node.";
  - another answer shape: `PRIVATE_NETWORK_BAD_ANSWER`.

**Outbound through the network relay (DS-6, AR-003)**, part 4:
- `PeerConnector.target()` is now async. A record with a `machine` gets `kind: "relayed"` with an undici dispatcher whose `connect` opens the tunnel:
  - `CONNECT <ip>:<port>` to `127.0.0.1:<relay port>`;
  - `Proxy-Authorization: Basic base64("autobyteus:" + credential)`;
  - 10 s to open; TLS over the tunnel for `https:`.
- One dispatcher per relay start; a new start replaces it and closes the old one.
- Every sender passes the dispatcher:
  - `PeerClient` (requests and the identity probe);
  - `PeerPairingClient`;
  - `PeerRelayClient`;
  - the run-observation WebSocket (Node's `WebSocket` takes `dispatcher`).
- Without the relay the peer is unavailable with the reason; it is never reached directly.
- `GET /rest/private-network/relay` (owner; `/rest/private-network/*` added to owner actions) returns `{port, credential}` with `no-store`. Without a provider: 409. An extension that cannot answer: 502 (NAS-54).
- The connector reads the relay at use (`processNetworkRelay`). Its connections close with the server.

**Found on the private network, and pairing over it (DS-3, contract §4)**, part 5:
- `FoundNodes` (GraphQL `foundNodes`, owner) asks each online machine but this one, at once (16 at a time, 3 s each). The question is `POST /rest/remote/info` at `http://<ip>:8000`, through the relay.
- It lists visible nodes that are neither this node nor paired. Each is marked `mine` (the owner's account, not shared) or someone else's (`account`, `sharedBy`).
- States: notSetUp, the program's states, and unreachable (with its message).
- The app leaves out the nodes it controls (only the app knows them; T-6).
- `pairWithNode(..., machine)`:
  - the other node is asked through the relay;
  - this node offers only its private address (`http://<own ip>:8000`, from `status`);
  - the record keeps the peer's machine and the account the network lists;
  - not joined: `PRIVATE_NETWORK_NOT_JOINED`; machine not listed now: `PEER_UNREACHABLE`.
- A pair message arriving over the private network is probed back through the relay at the caller's machine.
- `PeerClient.fetchNodeId(address, timeout, machine)` goes through the connector; `fetchNodeInfo` is new.

**Local network (DS-8, contract §4b, REQ-018)**, part 6:
- `LocalNetworkAnnouncer` announces `_autobyteus._tcp` (instance name = node name, ≤ 63 bytes; port; TXT `id`) while all hold:
  - the switch is on;
  - the node accepts its local network;
  - the server listens.

  It syncs at listen, at every switch change and each minute. Off or close withdraws (goodbye packets).
- `LocalNetworkBrowser` browses while the Nodes tab looks:
  - the first look waits 1.5 s; a refresh re-queries and waits 0.8 s;
  - it stops after 10 idle minutes;
  - entries are read strictly (TXT id, name, port; IPv4 first, link-local last, then global IPv6).
- FoundNodes merges the local list without this node, peers, or nodes already found on the private network.
- The stack is `bonjour-service` (pure JS). Its socket errors are caught: the library would otherwise throw them and end the process.

**Windows (AR-005, check 12):** the hand-over tests run on every platform. `.github/workflows/private-network-windows.yml` runs them on windows-2022 for this ticket's branches and pull requests touching the listener.

## Routing Classification (Mandatory)

- Task size: `Large`. Architectural risk: `High` (node access: a new admission source and an exempt route; outbound routing of every peer sender; an owner route that hands out a credential). Unchanged.
- Next recipient: `/code_reviewer`.

## Reviewed Behavior Implementation Trace

| Behavior | Where | Proof |
| --- | --- | --- |
| REQ-003: the program hands connections over; only they carry a caller | `PrivateNetworkListener`, `NodeAccessGate`, `network-admission.ts` | private-network-listener.test.ts (macOS here; **Windows runner** run 45976524880, 7/7); node-access gate tests; NAS-47 |
| REQ-004 / AC-003: Found on the private network, Visible off removes it | `FoundNodes`, `PeerClient.fetchNodeInfo`, `NodeInfoResponder` | found-nodes.test.ts (rules) and "AC-003 … over a network" (through a stand-in relay into a real caller socket and route) |
| REQ-005 / REQ-018: two switches, off by default; info answers by them | `NodeVisibility`, `NodeInfoResponder`, `/rest/remote/info` | node-info.test.ts; private-network-resolver.test.ts NAS-08 |
| REQ-018 / AC-013: announce, find, withdraw on the local network | `LocalNetworkAnnouncer`, `LocalNetworkBrowser`, `FoundNodes` | local-network.test.ts (in-memory network); gated real-stack test (`RUN_LOCAL_NETWORK_MDNS=1`, this Mac); two computers: PoC 2a |
| DS-6 / AR-003: private-network peers only through the relay, every sender | `PeerConnector` and the four senders | peer-connector.test.ts (request, pairing message, run-view upgrade through a CONNECT stand-in; signatures verify; Host = private address; stale credential refused; no relay = unavailable) |
| DS-3: pairing over the private network (both cases) | `PeerPairing.pair(machine)`, `receivePair` probe | peer-pairing.test.ts "a node found on the private network" (3 cases) |
| Stage 1 contract `provides` / `ctx.privateNetwork` | `extension-description.ts`, `server-part-host.ts`, `extension-manager.ts` | extension-parts.test.ts, extension-manager.test.ts (role test) |
| `PrivateNetworkRole` | `private-network-role.ts` | private-network-role.test.ts |
| NAS-54: relay route owner only | `api/rest/private-network.ts`, `node-route-permissions.ts` | node-info.test.ts NAS-54 (+ 409/502) |

## Key Files Or Areas

- New, in `src/private-network/`:
  - `private-network-listener.ts`, `node-visibility.ts`, `node-info-responder.ts`;
  - `private-network-role.ts`, `found-nodes.ts`;
  - `local-network-{announcer,browser,mdns}.ts`.
- New elsewhere: `src/api/rest/private-network.ts`, `src/api/graphql/types/private-network.ts`, `src/compositions/private-network-composition.ts`.
- Changed:
  - `remote-collaboration/channel/{peer-connector,peer-client,peer-pairing-client,peer-relay-client,peer-run-observation-client}.ts`;
  - `pairing/peer-pairing.ts`, `remote-collaboration-services.ts`;
  - `extensions/{domain,server-parts,services}`;
  - the node-access gate and admission, `node-route-permissions.ts`;
  - the compositions.
- Test helpers: `tests/helpers/fake-network-relay.ts` (the program's stand-in).

## Important Assumptions (please check in review)

- **The program's interface** (T-2 must match; module doc § The program's interface):
  - it listens on port **8000** at its machine's private address (design DS-2 "tsnet listener :8000"; contract examples `100.88.80.80:8000`);
  - its relay takes Basic credentials with user `autobyteus`;
  - the caller line is as in DS-2.
- **Controlled nodes** are left out of Found by the app, not the node, because only the app knows them (T-6). The server leaves out this node and its peers.
- **A pair over the private network probes back through the relay.** A pair message arriving with a caller is answered only if the asking node answers through this node's relay at the caller's machine. One T-3 unit case was changed to offer the asker's private address instead of a plain one.
- **The relay route is owner-only**, as the design's route table says. It is not also limited to callers on this computer: the owner credential is the rule (NA-1), and the desktop reaches its own node with it.
- **The Stage-1 contract** is updated where it lives today (`docs/modules/extensions.md`, "The extension contract (version 1)"). The done ticket's `extension-contract.md` (autobyteus-516) is left as its record.

## Known Risks

- **mDNS name conflict.** `bonjour-service` handles a taken instance name by logging and stopping the service, without an event. So a second node with the same computer name on one LAN is not announced. This is rare: computer names are usually unique on a LAN, and a bridged Docker node cannot announce anyway.
- **Probe load.** A tailnet with many online machines is asked 16 at a time, 3 s each. Found then takes up to ⌈n/16⌉ × 3 s for unresponsive machines.
- **Same IP on two tailnets.** With the system's Tailscale and the embedded network on the same IP, the relay route wins for records with a machine (design risk, unchanged).

## Task Design Health Assessment Implementation Check

- Ownership follows the design.
  - `PeerConnector` stays the only route to a peer. The relay is its dependency, read at use, so `remote-collaboration` imports nothing from `private-network`.
  - `FoundNodes` gets peers and the info read as narrow inputs.
- Two additions beyond the design's file list:
  - `local-network-mdns.ts`: the small mDNS interface, plus the library adapter that catches its errors;
  - `tests/helpers/fake-network-relay.ts`.
- `build-studio-server.ts` is at 497 lines (limit 500): it only passes the new composition inputs.

## Legacy / Compatibility Removal Check

- The machine-record "unavailable until T-4" path is replaced by the relay. Without a relay it stays explicitly unavailable.
- No fallback to a direct connection.

## Persisted Data Transition Check

- New settings `PRIVATE_NETWORK_VISIBLE` and `LOCAL_NETWORK_VISIBLE` (absent = off). No migration.
- The caller socket file is created at start and removed at close.

## Environment Or Dependency Notes

- New dependencies (server):
  - `undici ^7.30.1`: already in the workspace for autobyteus-ts; its `Agent` works with Node 22's own `fetch` and `WebSocket` (proved by a probe first);
  - `bonjour-service ^1.4.4`: MIT, pure JS, on `multicast-dns`.
- New workflow `.github/workflows/private-network-windows.yml`, with narrow triggers.
- The Secret Gate needed one allowlist entry, for T-3's made-up `peerSecret` fixture values (base64url of "secret-paired/-sandbox/-null"):
  - exactly those values, the generic rule only, that one test file;
  - checked by shape and context;
  - the gate then passed over all commits before the push.

## Checks Run

| ID | Check | Result |
| --- | --- | --- |
| IMP-T4-01 | Server `pnpm typecheck` | PASS (0 production errors; tests at baseline 972/299) |
| IMP-T4-02 | Web `pnpm typecheck` after `codegen:local` | PASS (0 production errors; tests at baseline 85/35). A first run showed 4 errors in `modules/electron/index.ts` (two `vite` copies); they came from this worktree's filtered installs, not from the lockfile (which only adds the two dependencies), and went away after `pnpm install --frozen-lockfile` |
| IMP-T4-03 | Server `pnpm test:unit` (whole: unit, app-data-migrations, architecture, work journal) | **1107 files / 9227 tests pass**, 5 files skipped. Architecture: node-access boundaries name NAS-54; tracked imports; web generated GraphQL current |
| IMP-T4-04 | Server `test:integration:prepare` + whole `test:integration` (TESTING.md: required inputs of owners tests build changed) | **93 files / 534 tests pass**, 22 skipped (gated) |
| IMP-T4-05 | Windows runner (check 12, AR-005) | run 45975970710: the four hand-over tests passed over the named pipe; the Linux location check failed (Windows path join), fixed in a40c8b4766. **Run 45976524880 at a40c8b4766: 7/7 pass** on windows-2022. Logs: `evidence/t4-windows-named-pipe/` |
| IMP-T4-06 | Gated real mDNS (`RUN_LOCAL_NETWORK_MDNS=1`, this Mac, test-only type) | PASS (announce → found with name, node ID, address → off → gone, 2.3 s). `evidence/t4-local-mdns/gated-run.txt`. A throwaway two-process probe (`bonjour-service` publishing in one process, browsing in another, test-only type) showed the same first, with the LAN IPv4 address |
| IMP-T4-07 | Two-server e2e (fresh build of 048f6bb1f1, which contains all T-4 code; clean env, temp HOME), because every sender's path and the pairing probe changed | **61/61 pass** (835 s): grant pairing, signing, Unpair, delegations, run views, the provider relay, the gate cases. Evidence `evidence/t4-two-server/` (receipt and five servers' logs; scanned: no private key, owner credential or grant) |
| IMP-T4-08 | Secret Gate (`scripts/check_secrets.sh`) before each push | PASS over all branch commits (after the allowlist entry); PASS over the two later commits |
| IMP-T4-09 | Throwaway probe before adding undici | Node 22's `fetch` and `WebSocket` with an undici 7 `Agent` whose `connect` opens a CONNECT tunnel: 200 with the private Host header, WebSocket upgrade with its header, both through the relay |
| IMP-T4-10 | Whole server `test:unit` on the CR-001 fix (168b42bb24) | 1106 files / 9227 tests pass; 1 failure: the sandbox expiry test (autobyteus-581), which is **pre-existing**: base 80420a8bf6 1 failed run of 15, this branch 0 of 15 (FU-661-04). The extensions tests: 0 failures in 10 runs |

## Frontend Rendered-Result Check

- Not applicable: no UI in T-4. Web change: `generated/graphql.ts` only (`codegen:local`). The Manage Nodes UI, Found sections and switches are T-6.

## Downstream Coverage Hints / Suggested Scenarios

- PoC 2a (T-1), with the real program (T-2/T-5):
  - sign-in;
  - the program's listener handing over to `caller.sock`;
  - the relay with the real credential;
  - Found across two machines and a shared one;
  - pair over the network both ways;
  - mDNS across two computers;
  - Electron's PAC through `/rest/private-network/relay` (T-6).
- Two real servers in one test with the stand-in relay: one pairs with the other over the "private network" and then delegates. The units cover each hop; no two-server private-network e2e exists yet.

## API / E2E / Executable Coverage Investigation And Execution Still Required

- Everything that needs the real AutoByteus Network program (T-1, T-2, T-5).
- The desktop's proxy (T-6).
