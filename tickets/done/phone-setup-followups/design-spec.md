# Design Spec

## Solution And Approval Basis

- Current solution revision ID: `SR-006` (D-2 replaced: an ATS decision test in a hosted unit-test target, after the diagnostic run excluded firewall and routes, P-9; SR-005 PFU-001 D-6; SR-004 transport diagnostics; SR-003 ARCH-REV-001; first design SR-002)
- Approved requirements baseline / revision, who approved, and approval reference: `requirements-doc.md` at SR-005, REQ-001 … REQ-011 and AC-001 … AC-020. REQ-001 … REQ-010 were approved by the Solution Designer within the direction (user informed: message to `/project_task_manager`, 2026-12-05, and the SR-003 note). REQ-011 was approved by the user on 2026-12-06 (DEC-008 A; DEC-011).
- Behavior-defining supplements and their approval references: None
- User approval of the design, when the direction requires it: `Not required`
- Design status: `Ready` (PFU-001 … PFU-005)
- Canonical investigation-notes path: `/Users/normy/autobyteus-org/autobyteus-task-worktrees/phone-setup-followups-20261205/tickets/in-progress/phone-setup-followups/investigation-notes.md`
- Authorities read (design reading gate; 2026-12-05): `references/architecture-design.md`, `references/design-principles.md`, `DESIGN.md` (repository root; its Node Access Model and Glossary pointers), `references/project-documents.md`, `references/handoff.md`. `references/design-examples.md`: not used.
- Project design-principle conflicts or discrepancies: None. The sentence "It runs no Tailscale command" stops being true with REQ-004. It is in the server feature doc (`autobyteus-server-ts/docs/features/remote_access.md` l.95) and in the class comment of `NodeNetworkService` (`node-network-service.ts` l.94). Both change in this change.

## Current-State Read

Four independent, small deltas share one ticket.

1. **iOS transport policy (PFU-002).** `AutoByteusMobile/Info.plist` l.59-73 is the app's only ATS policy. `URLSession` users in the app process: `ConnectionValidator` (status check before pairing and on every reconnect, `AppShellCoordinator.swift` l.12-44, l.139) and `NodeMediaHTTP`/`AuthorizedMediaLoader` (native player). The WebView is already exempt (`NSAllowsArbitraryLoadsInWebContent`). `ios-release-contract-check.py` (run first in `release-ios.yml` `build-ios`, l.179) checks the plist only for export compliance (l.352-360). UI tests run in the app; core tests have no host (`project.yml` l.88-99), so ATS can only be observed by a UI test. The Can't reach screen shows no error text (`CantReachReason.swift`), so the discriminator is "the node opens" vs. "Can't reach".
2. **Tailscale Serve port (PFU-004).** The web store computes the https candidate from `tailscaleServeHttpsPortFor` (`tailscaleServeCommand.ts` l.20-33: 8443 + position, `null` for the desktop's own node = 443) and passes it to `composeConnectionWays` (`phoneConnectionWays.ts` l.114-138). `PhoneWayTab.vue` l.204-208 builds the command with that port. Nothing reads Serve. The renderer runs no program; the embedded node (a host process) owns this computer's network facts (`NodeNetworkService`, `node-network-service.ts`) and already runs one program (`scutil`, `computer-name.ts`). `/rest/remote-access/network/*` is already an owner action (`node-route-permissions.ts` l.71-72).
3. **Phone-facing name (PFU-003).** `phoneAccessStore.ts` l.102-106 `nodeName`: computer name for the embedded node, else the registry name; it is the QR's `serverName` (l.247) and the name in the panel's texts (`PhoneWayTab.vue` l.132, l.197).
4. **RELEASE.md (PFU-005).** Text at l.77-92.

## Task Size And Architectural Risk (Mandatory)

- Task size: `Medium`
- Size rationale and supporting evidence: four concerns in existing owners, about 15 files across iOS (plist, one UI test class, one script, contract check), the release workflow (one step), the server (one route, one reader, one service method, types), the web (store, two utils, one component line, strings) and docs. No new subsystem; each change extends its current owner.
- Architectural risk: `High`
- Risk rationale and supporting evidence: a security policy changes (ATS relaxed for four private ranges, QR-001); a new node API route (additive, owner-only); the node runs a new external program on the host (read-only); the release workflow's core-test step runs one more hosted test target (no runner network change since SR-006). Each is bounded, but security and contract surfaces are touched.
- Escalation trigger if implementation or validation discovers new impact: on the base, `100.64.0.10` is **not** refused with -1022 (the PFU-002 cause is not established; back to the Solution Designer as `Unclear`); a must-be-refused case is not -1022 on the base or the branch; the hosted test target cannot run on the runner; `serve status --json` has a different shape on another platform than P-1; any need to change admission or the pairing URL policy.

## Architecture Investigation Evidence

| Source / Command / Probe | Exact Path / Reference | Observation | Design Decision Supported | Remaining Uncertainty |
| --- | --- | --- | --- | --- |
| iOS 17 release notes 101967030; DTS threads 747421, 731217 | investigation notes, Source Log | CIDR keys in `NSExceptionDomains` supported; specific subnets work | D-1 | Early 17.x (RSK-001) |
| `project.yml` | l.88-99 | Core tests have no test host; UI tests run the app in a separate process | D-2 (hosted unit-test target) | — |
| `release-ios.yml` | l.170-216, l.276, l.336 | `build-ios` builds, runs core tests and smoke; publish jobs only on request; runner `xcode-27` | D-2 | — |
| CI run `47618063469` (P-9) | `host-precheck-47618063469.txt` | All five lo0 aliases time out from the host; firewall and pf disabled; every route `lo0`; the fake node logged nothing | D-2 no longer needs any address to answer | Cause not established (local-network privacy plausible) |
| Node prototype of the Serve read | investigation notes P-1; `execFile(…/Tailscale, ["serve","status","--json"], {timeout: 2000})` | 50 ms; parsed ports `[443,8443,8444,8445,8446]` and web proxies; `tailscale` is not on the PATH on macOS (ENOENT) | D-3, D-4 | Other platforms' JSON (RSK-002) |
| `node-route-permissions.ts` | l.71-72 | `/rest/remote-access/network/` prefix is an owner action | D-3: no permission change | — |
| `phoneAccessStore.ts` | l.120-150, l.102-106, l.247 | Where facts, port and name are composed | D-4, D-5 | — |
| `nodeListStore.ts` | l.22-26 | Names like `192.168.2.92` are valid registry names | D-5 (IPv4 detection) | — |
| `useAddWithAccessCode.ts` l.56-57; `phoneConnectionWays.ts` l.76-90 (`recognizeNodeKind`); `tailscaleServeCommand.ts` l.23-29 | ARCH-REV-001 AR-001 / MP-001 | A Docker node added with its access code is in the registry at this computer's Tailscale or LAN address (`http://100.65.37.54:8001`), is recognized as `local_container`, and has no position port (only loopback entries get one) | D-4 (no-preferred-port rows) | — |
| `ios-release-contract-check.py` l.430-433 | `--repo-root` argument | The check can run against a temp copy of the repository | D-2 (AC-004 check) | — |

## Design Decisions

The rows above and below cite these.

- **D-1. ATS mechanism.** Four CIDR `NSExceptionDomains` keys, each with only `NSExceptionAllowsInsecureHTTPLoads: true`. Nothing else in the ATS dictionary changes (requirements DEC-001, DEC-002).
- **D-2. Proof of the ATS change** (SR-006; it replaces the alias-based UI test of SR-002…SR-004; investigation P-6, P-9; requirements DEC-012).
  - *Principle.* ATS decides on the URL **before** any connection: a refused load fails at once with `NSURLErrorAppTransportSecurityRequiresSecureConnection` (-1022). An allowed load goes to the network and then succeeds or fails for a network reason (timeout, unreachable, refused, no such host). So a test that asserts on the **error code** of the app's own `URLSession` request proves the ATS decision without any address having to answer. No loopback aliases, fake node, host precheck or sudo are needed, and the runner's local-network behaviour (P-9) no longer matters.
  - *Where.* A new **hosted** unit-test target `AutoByteusMobileAppHostedTests` (`bundle.unit-test`) with `TEST_HOST = $(BUILT_PRODUCTS_DIR)/AutoByteus.app/AutoByteus` and `BUNDLE_LOADER = $(TEST_HOST)`, depending on `AutoByteusMobile`. Its tests run inside the app process, so ATS applies the app's own `Info.plist`. This is the reason the host-less core tests could not prove it. The target goes into the scheme's test targets. It is test code only (DESIGN.md rule 11).
  - *Test.* `TransportSecurityPolicyTests`: one ephemeral `URLSession` with `timeoutIntervalForRequest = 5` and `waitsForConnectivity = false`, and one GET per URL to `http://<host>:9/rest/remote-access/status`. Port 9 (discard) means nothing is expected to answer.
    - **Must not be refused by ATS** (the error code is anything except -1022, or the request succeeds): `100.64.0.10`, `100.127.255.10`, `10.255.0.10`, `172.31.0.10`, `192.168.255.10`.
    - **Must be refused by ATS** (-1022): `203.0.113.10` (public IP), `100.128.0.10` (just above `100.64/10`) and `ats-check.autobyteus.example` (public host name; the reserved TLD never resolves, so a non-ATS failure would be a different code).
    - The test records every URL's outcome (code and elapsed time) as an XCTest attachment and in the log, so the evidence shows the decision, not only pass or fail.
  - *Run.* `release-ios.yml` `build-ios`'s core-test `xcodebuild` step gains `-only-testing:AutoByteusMobileAppHostedTests` next to `-only-testing:AutoByteusMobileCoreTests`. The smoke is unchanged.
  - *Red first.* On a commit without the plist change, `100.64.0.10` and `100.127.255.10` must fail with -1022, which establishes the PFU-002 cause on the simulator (UNK-001 for the simulator, ASM-001). The must-be-refused cases must pass. The RFC 1918 cases are expected to pass already (P-2); if one fails, that is recorded, not an escalation. With the plist change, every case passes.
  - *Removed* from the branch (they never reached the base): `PrivateAddressTransportUITests.swift`, its three `AutoByteusMobileUITests/Info.plist` keys, `scripts/ios-transport-check.sh`, the smoke's `-skip-testing:…/PrivateAddressTransportUITests` line and the workflow's transport step.
  - *Contract check.*
    - `check_transport_security` is unchanged.
    - `check_transport_wiring` now requires three things: `project.yml` declares `AutoByteusMobileAppHostedTests` with a `TEST_HOST` of the app, the scheme's test targets include it, and the `build-ios` core-test step names `-only-testing:AutoByteusMobileAppHostedTests`.
    - The AC-004 check runs `ios-release-contract-check.py --repo-root <temp copy>` on mutated temporary copies, one mutation each: a fifth range added, one range removed, `NSAllowsArbitraryLoads` true, an extra key in a range entry, and the hosted-test `-only-testing` removed from the workflow. Each must exit non-zero, and the unmutated copy must pass. This is the implementation's check, recorded by API/E2E.
  - *What it does not prove* (DEC-012): that a phone actually opens a node at a Tailscale or Wi-Fi address. That is network reachability, not ATS. The pairing path itself is exercised by the existing smoke at loopback, and the end-to-end check stays the user's optional iPad check after the next beta (AC-005).
- **D-3. Serve read.** The embedded node reads `serve status --json` through `NodeNetworkService` (facts-source seam) and the owner route `GET /rest/remote-access/network/tailscale-serve`. The contract is below.
- **D-4. Serve port rule** (REQ-004…006; requirements DEC-004…006, DEC-010). Apply it in this order:
  1. *Preferred port* (`preferredTailscaleServePort(kind, entryId, entries): number | null`):
     - `embedded` → 443;
     - a non-embedded entry with a loopback registry address → 8443 + position (unchanged rule);
     - a `local_container` registered at this computer's Tailscale/LAN/VPN address (MP-001) → `null`, meaning no preferred port;
     - never called for `remote`.
  2. *Choice* (`chooseTailscaleServePort({ preferredPort: number | null, nodePort, serve }): { port: number; portUnconfirmed: boolean }`):

| Serve state | Preferred port present | No preferred port (MP-001) |
| --- | --- | --- |
| `read`, one or more ports have `localPort === nodePort` | That port; when several do, the preferred port if it is among them, else the lowest. `portUnconfirmed: false` | The lowest of them. `portUnconfirmed: false` |
| `read`, no port forwards to the node | The preferred port if not in `servedPorts`, else the first port from 8443 to 8542 not in `servedPorts`. `portUnconfirmed: false` | The first port from 8443 to 8542 not in `servedPorts`. `portUnconfirmed: false` |
| `read`, all of 8443…8542 used (Technically Possible but Unsupported/Contrived: 100 Serve ports) | The preferred port. `portUnconfirmed: true` (caution) | 8443. `portUnconfirmed: true` |
| `unreadable` | The preferred port. `portUnconfirmed: true` | 8443. `portUnconfirmed: true` (requirements DEC-010: the first port of the range other nodes use, never the desktop's 443) |

  3. *Composition.* `composeConnectionWays({ …, tailscaleHttpsPort: number })` builds `https://<name>` for 443 and `https://<name>:<port>` otherwise. The store passes the chosen port for `embedded` and `local_container`. For `remote` it passes 443: a remote node's candidate is that computer's default Serve name `https://<name>`, as today. That is a real port (the https default), not a placeholder, and Advanced is not offered for `remote`. No `null` stays in the parameter, so no "missing means 443" rule remains.
  4. *Command.* `buildTailscaleServeCommand({ platform, nodePort, httpsPort })` gives `serve --bg <nodePort>` for 443, else `serve --bg --https=<httpsPort> <nodePort>`. The caution sentence (`advanced.checkPortFree`) shows when `portUnconfirmed` is true.
- **D-5. Phone-facing name** (`phoneFacingNodeName({ kind, registryName, nodePort, targetNetwork, hostComputerName })`, REQ-008). `isAddressLikeName(name)` is true when the trimmed name:
  - contains `://`; or
  - with an optional `:<digits>` suffix removed, is an IPv4 address (the parser exported from `phoneConnectionWays.ts`), `localhost`, or a bracketed or colon-containing IPv6 literal.

  `nodePort` is `portOfBaseUrl(registry baseUrl)`, the port the desktop reaches the node at; on this computer it is the published port. When the registry URL has no port (`null`), "Docker <nodePort>" becomes "Docker". When a remote node's network report could not be read (`targetNetwork` is `null`), its kind is `remote` and the name is the registry name, as today.

| Kind (how recognized) | Registry name not address-like | Registry name address-like |
| --- | --- | --- |
| `embedded` | `targetNetwork.computerName` or else the registry name (unchanged) | same (unchanged) |
| `local_container` (`recognizeNodeKind`) | registry name | `<hostComputerName> — Docker <nodePort>`; without a host computer name: `Docker <nodePort>` |
| `remote` with `targetNetwork.runsInContainer === false` | registry name | `targetNetwork.computerName`; when empty (the node's fallback is the host name, so it is not empty in practice), the registry name |
| `remote` with `targetNetwork.runsInContainer === true` (a Docker node on another computer) | registry name | `Docker <nodePort>` (a container's computer name is its container ID, not a name) |

- **D-6. Allow on a network refusal** (PFU-001; REQ-011; requirements DEC-008 A, DEC-011). Web only; the server's admission and its allow route are used as they are (P-8).
  1. *Check.* `phoneAccessStore.checkAddresses` asks each candidate through the existing `probeNodeIdentity(address, { timeoutMs: ADDRESS_CHECK_TIMEOUT_MS })` (`utils/nodeIdentityProbe.ts`) instead of `fetchRemoteAccessStatusFromBaseUrl`. The probe is the existing owner of "which node answers at this address, or why not", and it already reads `NODE_NETWORK_REFUSED` in the desktop window. Two outcomes are kept:
     - `reachedAddresses`: `ok` and `nodeId === targetNodeId`, unchanged in meaning;
     - `networkRefusedAddresses` (new): cause `network_refused`.

     `fetchRemoteAccessStatusFromBaseUrl` stays for `useTypedAddress`.
  2. *Offer.* A pure function `wifiAllowOffer({ composed, readiness, networkRefusedAddresses }): { address: string } | null` lives in `phoneConnectionWays.ts`. It is non-null only when all three hold:
     - `local_network` is not ready;
     - `composed.localNetwork.allowed` is false;
     - a `local_network` candidate is in `networkRefusedAddresses` (the first such candidate is returned).

     It does not depend on the node's kind. For the desktop's own node, self-admission makes it null in practice; for a container, admission makes it null. The store exposes `localNetworkAllowable = wifiAllowOffer(...) !== null`. Timeouts, unreachable addresses and another node's ID never produce an offer (AC-019), and an already allowed network never does (AC-020).
  3. *Press.* `showCode` for `local_network` when not ready but allowable runs `allowThenConfirm`:
     - `writeLocalNetworkAllowed(true)` (existing; the keeper decides the target, `target` for a remote node);
     - then up to three rounds, one second apart: `checkAddresses()`. Stop when `local_network` is ready, or when no `local_network` candidate is network-refused any more. The node refreshes its admission when the allow is written, so the retries only cover that refresh;
     - ready: `createCode('local_network', readiness.local_network.address, false)`, with `trustedPrivateHttpAcknowledged` true as today;
     - not ready: `writeLocalNetworkAllowed(false)` (DEC-011), no code, and `codeError` is the new text `wifi.notConfirmed`.

     If the first write fails, its error shows and nothing is taken back. If the take-back write fails, its error is appended, and the "allowed" row then shows the network as allowed. The owner can switch it off there, and the failure is visible, not silent.
  4. *View.* In `PhoneWayTab.vue`:
     - the status uses `status.local_network.notAllowedYet` when `way === 'local_network' && !ready && store.localNetworkAllowable`;
     - the Allow question block shows when `ready || allowable`;
     - the button is enabled when `ready || (way === 'local_network' && allowable)`;
     - the label stays "Allow and show QR code".
  5. *Texts* (en / zh-CN):
     - `status.local_network.notAllowedYet`: en "This node doesn't accept devices on this Wi-Fi or LAN yet." zh-CN "此节点尚未接受这个 Wi-Fi 或局域网上的设备。"
     - `wifi.notConfirmed`: en "The node still didn't answer at its Wi-Fi or LAN address, so the network was not kept. Check that this computer and the node are on the same network." zh-CN "节点仍未在其 Wi-Fi 或局域网地址上响应，因此未保留该网络。请确认这台电脑和节点在同一网络中。"

     The wording may be polished in the existing tone.
  6. *Trust* (DEC-008 A). The allow is written only for the node's own local network ID, only after the node itself refused this network at its own Wi-Fi/LAN address, and only through the desktop's authenticated owner connection. It is kept only when an address then answers with the node's ID. Every device still needs a credential (NA-1). No server rule changes.

## Intended Change

- iOS: four CIDR exceptions, a contract check, and an in-app UI test with its runner script and workflow step.
- Node: a read-only `GET /rest/remote-access/network/tailscale-serve` answering this computer's Serve ports.
- Web: Phone Setup reads it for nodes on this computer, uses the port that already serves the node or proposes a free one, warns when it cannot read; the phone-facing name is never an address.
- RELEASE.md text.
- Web (PFU-001): when a node's Same Wi-Fi/LAN address answers "network not allowed", Phone Setup names that refusal and offers "Allow and show QR code". It allows the network, re-checks, shows the QR code on confirmation, and takes the allow back otherwise (D-6).

## Change Scope (Mandatory)

- In scope: UC-001 … UC-005. Areas: iOS app transport policy and its checks; the release workflow's `build-ios` job (one step); the node's remote-access network route and service; Phone Setup's way composition, Advanced command and node name; Phone Setup's Same Wi-Fi readiness and Allow flow (PFU-001, web only); docs for these; RELEASE.md.
- Derived consumers: the QR `serverName` value feeds the phone's saved node name (iOS `SavedNodeEntry.knownName`, Android equivalent) and the panel's texts (`advanced.body`, `company.notThisNode`): they show the new name, no code change. The `TailscaleServeStatus` response is read only by `phoneAccessStore`.
- Deliberately left alone: Android (cleartext already allowed); `NSAllowsArbitraryLoadsInWebContent`; admission and the pairing URL policy; Manage Nodes and the registry; remote nodes' Tailscale https candidate (stays `https://<name>`); `ios-simulator-smoke.sh` behaviour apart from skipping the new class; the server's network admission rules and allow route (unchanged, PFU-001 uses them as they are); the "Check again" button set (Same Wi-Fi keeps none); the not-ready text for other causes (no address, or an address that does not answer).
- Follow-ups: FU-001 (duplicate node ID on `normymac-1`).

## Relevant Behavior And Production-Path Map (Mandatory)

| Behavior ID | Kind | Approved Requirement / AC IDs | Approved Trigger | Existing Behavior And Evidence | Approved Change Or Preserved Outcome | Target Production Path / Spine |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001 | User | REQ-001…003; AC-001, AC-003, AC-004 | Scan / type `http://100.64.x:<port>` | ATS refusal → Can't reach | Allowed; public IP/name still refused | DS-001 |
| BEH-002 | User | REQ-001; AC-002 | Same with RFC 1918 | Worked on 26.1 simulator (P-2) | Explicitly allowed | DS-001 |
| BEH-003 | User | REQ-004…007; AC-006…010 | Phone Setup → Tailscale for a node on this computer | Blind port | Existing mapping found, else free port; caution when unreadable | DS-002, DS-003 |
| BEH-004 | User | REQ-008, REQ-009; AC-011…013 | Show QR code | Address as name | Computer-based name | DS-004 |
| BEH-005 | Operational | REQ-010; AC-014 | Finalization | Stale names | Corrected text | N/A (document) |
| BEH-006 | User | REQ-011; AC-016…AC-020 | Phone Setup → Same Wi-Fi for a node that refuses this network | Dead end: "isn't on a Wi-Fi or LAN network", button disabled (P-7) | Refusal named; allow → re-check → QR, or the allow taken back | DS-005 |

## Relevant Supplemental Task Artifacts

| Artifact Path | Purpose | Related IDs | Relationship To This Design | Status |
| --- | --- | --- | --- | --- |
| `/Users/normy/autobyteus-org/autobyteus-workspace/tickets/done/phone-setup-lan-self-admission/docker-node-ios-reach-findings.md` | Prior evidence | REQ-001, REQ-004, REQ-008 | Cause analysis this design builds on | Final, read-only |

## Task Design Health Assessment (Mandatory)

- Change posture: `Bug Fix` (PFU-002, PFU-004, PFU-003) and documentation fix (PFU-005)
- Current design issue found: `Yes`, small: Phone Setup decides a Serve port from an assumption instead of the fact it depends on (PFU-004); ATS policy narrower than the product's documented ways (PFU-002).
- Structural triggers that fire:
  - *Data contract* (new route response): designed and validated below (Principle 17).
  - *Capability-area reuse*: the Serve read extends `NodeNetworkService` (this computer's network facts) rather than a new service; the port policy extends `tailscaleServeCommand.ts`.
  - *Several kinds or forms*: the port rule serves two node kinds (embedded, local_container) and two registry forms of `local_container` (loopback with a position port; non-loopback without, MP-001); each has its column in the D-4 table (DS-002); remote kind explicitly unchanged at 443. The name rule serves three kinds and both forms of remote; each has its row (D-5).
  - *Behavior by absence*: "cannot read" is an explicit `unreadable` state with its own visible result (REQ-006), not a silent default.
  - *Empty indirection*: no new interface or wrapper; the reader is a function used through the existing facts-source seam of `NodeNetworkService` (which exists for test fakes of host facts).
  - Not firing: persisted-data transition (nothing stored), backward dependency, hidden dependency (no new singleton; the route uses the existing `getNodeNetworkService()` as its neighbours do).
- Deliberate deviations: None.
- Root cause classification: `Missing Invariant` (PFU-004: "a proposed port is not in use"; PFU-003: "a phone-facing name is not an address"); PFU-002 `Local Implementation Defect` in configuration.
- Refactor needed now: `No`
- Evidence: owners exist and are healthy; files stay under 500 lines (`phoneAccessStore.ts` 389 → about 420).
- Design response: extend the owners as below.
- Intentional deferrals and residual risk: RSK-001…003; the remote case of PFU-001 is proven by store tests against a simulated refusal, not on two real computers (P-3…P-5).

## Terminology

- **Serve port**: a port on this computer's tailnet name that Tailscale Serve answers (`https://<name>.ts.net:<port>`). Its **local port** is the loopback port its web root forwards to.
- **Preferred Serve port**: 443 for the desktop's own node; 8443 + position for another node on this computer registered at a loopback address (unchanged rule); none for a node on this computer registered at a non-loopback address (D-4).
- **Port unconfirmed**: Phone Setup could not confirm the chosen Serve port is free (Serve unreadable, or every port of 8443…8542 used); the Advanced tab shows the caution sentence.
- **Phone-facing name**: the node name Phone Setup shows and puts in the QR (`serverName`).
- Glossary: `GLOSSARY.md` "Node network" gains one sentence for the Serve read (it is a separate route, not part of `NodeNetwork`).

## Legacy Removal Policy (Mandatory)

- Obsolete legacy paths and files in this scope: `tailscaleServeHttpsPortFor`'s `null` meaning "443" (replaced by an explicit port number); `buildTailscaleServeCommand`'s `httpsPort: null` branch becomes `httpsPort === 443`.
- Compatibility wrappers, dual paths, or legacy fallbacks this design keeps: `None`.

## Data Contract (Mandatory When The Change Stores Or Exchanges Data)

- Contract location: this section; documented in `autobyteus-server-ts/docs/features/remote_access.md` (Node Network And Ways To Connect) in the same change.
- Shown to the user: in the result message after design (no contract decision needs the user: additive, read-only, no stored data).

| Record / Message | Boundary | Field | Meaning | Written By | Read By |
| --- | --- | --- | --- | --- | --- |
| `TailscaleServeStatus` | `GET /rest/remote-access/network/tailscale-serve` → `{ tailscaleServe: TailscaleServeStatus }` (node → desktop renderer) | `status` | `"read"`: the node read this computer's Serve configuration; `"unreadable"`: it could not (no Tailscale program, error, timeout 2 s, unparsable output, or the node runs in a container) | `NodeNetworkService.getTailscaleServe()` | `phoneAccessStore` → `chooseTailscaleServePort` |
| | | `servedPorts` (only with `read`) | Every Serve port in use on this computer, ascending | same | `chooseTailscaleServePort` (free-port test) |
| | | `servedPorts[].port` | The tailnet port (from the keys of `TCP`) | same | same |
| | | `servedPorts[].localPort` | The loopback port its web root `/` proxies to (`Web["<name>:<port>"].Handlers["/"].Proxy` = `http://127.0.0.1:<n>` or `http://localhost:<n>`), else `null` (TCP forward, path handlers, file/text handlers, other hosts) | same | `chooseTailscaleServePort` (which port serves this node) |
| QR payload `serverName` (existing field) | Pairing session → phone | value | The phone-facing name (D-5) | `phoneAccessStore.createCode` | Phone apps (stored name) |

- Identities and relationships: a Serve port is identified by its number; `localPort` refers to a node by its published/listening port on this computer (the registry port of a node on this computer, `portOfBaseUrl`).
- Invariants and lifecycle: computed per request; nothing stored; the node never writes Serve.
- Examples:

```json
{ "tailscaleServe": { "status": "read", "servedPorts": [
  { "port": 443,  "localPort": 29695 },
  { "port": 8443, "localPort": 8001 },
  { "port": 8444, "localPort": 5193 },
  { "port": 8445, "localPort": 4851 },
  { "port": 8446, "localPort": 5233 } ] } }
```
```json
{ "tailscaleServe": { "status": "read", "servedPorts": [] } }
```
```json
{ "tailscaleServe": { "status": "unreadable" } }
```

### Data Contract Validation

| Use Case / Scenario ID | Flow Step | Reads | Writes | Served? |
| --- | --- | --- | --- | --- |
| SCN-003 (user's state today) | Docker node, registry port 8001 | `servedPorts` → entry with `localPort 8001` → port 8443 | candidate `https://normymac…:8443` | Yes |
| SCN-003 (embedded) | Embedded node port 29695 | entry 443 → 29695 | candidate `https://normymac…` | Yes |
| SCN-004 (the collision of 2026-12-05) | 8443 → 4771, 8444-8446 used, nothing → 8001; Docker node preferred 8443 | ports in use | command `--https=8447 8001` | Yes |
| SCN-004 (embedded, 443 taken by another app) | 443 → 3000 | ports in use | candidate and command at the first free port ≥ 8443 | Yes |
| SCN-004 (no Serve at all) | `servedPorts []` | — | preferred port | Yes |
| SCN-004 (two ports forward to the node) | 8443 → 8001 and 8450 → 8001; preferred 8444 | ports with `localPort 8001` | 8443 (lowest; preferred not among them) | Yes |
| MP-001 (Docker node added with its access code, registry `http://100.65.37.54:8001`, no preferred port), mapping exists | 8443 → 8001 | ports with `localPort 8001` | candidate `https://normymac…:8443` | Yes |
| MP-001, no mapping | used {443, 8443, 8444} | ports in use | command `--https=8445 8001`; never 443 (the desktop's own node) | Yes |
| MP-001, `unreadable` | — | — | 8443 + caution (DEC-010) | Yes |
| Remote node | no Serve read | — | `https://<remote dns>` (443, as today) | Yes, unchanged |
| REQ-006 | `unreadable` | — | preferred port + caution | Yes |
| Refusal | Phone credential on the route | — | 403 `NODE_ROUTE_NOT_PERMITTED` (owner action prefix) | Yes, unchanged rule |

- Checks run against real dependencies: the Node prototype over the live `tailscale serve status --json` on this Mac (investigation P-1, Architecture evidence): read-only, parsed to the five entries above.
- Contract changes the validation caused: `localPort` nullable (non-proxy handlers still occupy the port).

## Persisted Data / State Transition Decision

- Decision: `Not Affected`. Nothing is stored; registry names unchanged (REQ-009); already-paired phones keep the name they received.

## Data-Flow Spine Inventory

| Spine ID | Scope | Related Behavior | Start | End | Governing Owner | Why It Matters |
| --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary End-to-End | BEH-001/002 | Phone scans QR / types address | Node opens or Can't reach | iOS `AppShellCoordinator` + system ATS | The policy decides before any packet |
| DS-002 | Primary End-to-End | BEH-003 | Phone Setup opens / Check again | Tailscale way readiness + Advanced command | `phoneAccessStore` | Port choice must precede composition |
| DS-003 | Secondary | BEH-003 | Route call | `TailscaleServeStatus` | `NodeNetworkService` | Host fact read |
| DS-005 | Primary End-to-End | BEH-006 | Same Wi-Fi tab, network refused | QR code, or the allow taken back | `phoneAccessStore` | Allow only kept on confirmation |
| DS-004 | Primary End-to-End | BEH-004 | Show QR code | Phone's stored name | `phoneAccessStore` | Name derivation |

## Primary Execution Spine(s)

- DS-001: `QR / typed URL -> AppShellCoordinator -> ConnectionValidator (URLSession) -> ATS policy (Info.plist) -> node /rest/remote-access/status -> WebShell opens`
- DS-002: `PhonesPanel load / checkAgain -> phoneAccessStore.readNetworkFacts -> recognizeNodeKind -> (embedded or local_container with Tailscale facts) GET embedded node /remote-access/network/tailscale-serve -> chooseTailscaleServePort -> composeConnectionWays(tailscaleHttpsPort) -> checkAddresses (node ID) -> PhoneWayTab (ready / Advanced command / caution)`
- DS-003: `GET /rest/remote-access/network/tailscale-serve -> node access gate (owner) -> route -> NodeNetworkService.getTailscaleServe -> facts.tailscaleServeStatus() -> execFile(Tailscale, serve status --json, 2 s) -> parse -> response`
- DS-004: `showCode -> phoneAccessStore.nodeName (phoneFacingNodeName) -> POST pairing-sessions { serverName } -> QR -> phone stores knownName -> "Can't reach <name>"`
- DS-005: `PhonesPanel load / checkAgain -> checkAddresses (probeNodeIdentity per candidate) -> networkRefusedAddresses -> wifiAllowOffer -> PhoneWayTab (notAllowedYet, Allow question, button enabled) -> showCode -> allowThenConfirm -> writeLocalNetworkAllowed(true) via keeper -> checkAddresses (≤3 rounds, 1 s) -> createCode(local_network) | writeLocalNetworkAllowed(false) + wifi.notConfirmed`

## Spine Narratives (Mandatory)

| Spine ID | Short Narrative | Main Domain Subject Nodes | Governing Owner | Key Off-Spine Concerns |
| --- | --- | --- | --- | --- |
| DS-001 | The app's own HTTP request to a private address passes ATS because the address falls in a CIDR exception; any other http address still fails before connecting | status check, transport policy | App (system enforces the plist) | Contract check, UI test |
| DS-002 | After the node's kind is known and this computer runs Tailscale, the store asks the embedded node which Serve ports exist, picks this node's port (the one forwarding to it, else the preferred free one, else the next free one), composes the ways with it and checks them by node ID | node kind, Serve status, Serve port, way | `phoneAccessStore` | port policy (pure function) |
| DS-003 | The embedded node runs the Tailscale program read-only and turns its JSON into the tight contract; any failure is `unreadable` | Serve status | `NodeNetworkService` | Tailscale reader |
| DS-004 | The phone-facing name is derived once from kind, registry name, computer names and port; every Phone Setup text and the QR use it | phone-facing name | `phoneAccessStore` | name rule (pure function) |

## Spine Actors / Main-Line Nodes

`AppShellCoordinator`/`ConnectionValidator` (iOS); `phoneAccessStore`; the remote-access route; `NodeNetworkService`.

## Ownership Map

- `Info.plist`: the app's transport policy (one place).
- `NodeNetworkService`: this computer's network facts, now including the Serve status (owns: container rule, delegating the host read to its facts source).
- `tailscale-serve-status.ts` (new, server): runs the program and parses its JSON (transformation; no policy).
- `phoneAccessStore`: sequencing of facts → port → ways → checks; owns `nodeName`.
- `tailscaleServeCommand.ts`: Serve port policy (preferred port, choice) and the command text.
- `phoneNodeName.ts` (new, web): the phone-facing name rule.

## Thin Entry Facades / Public Wrappers

| Facade | Governing Owner | Why It Exists | Must Not Secretly Own |
| --- | --- | --- | --- |
| `GET /remote-access/network/tailscale-serve` route | `NodeNetworkService` | Transport boundary | Parsing or policy |

## Removal / Decommission Plan (Mandatory)

| Item | Why It Becomes Unnecessary | Replaced By | Notes |
| --- | --- | --- | --- |
| `null`-means-443 in `tailscaleServeHttpsPortFor` / `buildTailscaleServeCommand` / `composeConnectionWays.tailscaleServePort` | The port is always an explicit number | `preferredTailscaleServePort` + `chooseTailscaleServePort`; `composeConnectionWays({ tailscaleHttpsPort })` | Callers and tests updated |
| `tailscaleServeHttpsPort` computed in `phoneAccessStore` (l.124-126) | Replaced by the chosen port state | `tailscaleServePort` (chosen) | — |
| `RELEASE.md` `codex/<ticket-name>` and the `autobyteus_org/…-superrepo` path | Wrong | `<ticket-branch>`, real path | — |
| Doc sentence "It runs no Tailscale command" | Wrong after this change | "It runs one Tailscale command, read-only: `serve status --json` …" | server `remote_access.md` l.95 |
| Class comment of `NodeNetworkService` "It runs no Tailscale command and changes nothing on the network." | Wrong after this change | "It runs one Tailscale command, read-only (`serve status --json`, through its facts source), and changes nothing on the network." | `node-network-service.ts` l.94 |
| `tailscaleServeHttpsPortFor` | Renamed and given the no-preferred-port case | `preferredTailscaleServePort` | Callers and tests updated |

## Return Or Event Spine(s)

N/A — request/response only.

## Bounded Local / Internal Spines

N/A.

## Off-Spine Concerns Around The Spine

| Off-Spine Concern | Spine | Serves | Responsibility | Why | Risk If On Main Line |
| --- | --- | --- | --- | --- | --- |
| ATS contract check | DS-001 | Release | Exact exception set | REQ-003 | — |
| Hosted ATS decision test | DS-001 | Validation | Proves AC-001…003's ATS decision in the app process | REQ-001/002 | — |
| Tailscale reader (`tailscale-serve-status.ts`) | DS-003 | `NodeNetworkService` | Program run + JSON parse | Host fact | Policy leaking into the parser |
| Port policy (`chooseTailscaleServePort`) | DS-002 | `phoneAccessStore` | Pure choice | REQ-004/005 | Store bloat |
| Name rule (`phoneFacingNodeName`) | DS-004 | `phoneAccessStore` | Pure derivation | REQ-008 | — |

## Ownership Boundaries

- The renderer never runs programs; it asks the embedded node (this computer) through the owner route. For a `local_container` window it asks the embedded node the same way it already asks for this computer's network (`requestEmbeddedNode`, `phoneAccessStore.ts` l.59-69); for the embedded window through `apiService`.
- The node never changes Serve (REQ-007): the reader passes exactly `["serve", "status", "--json"]`.

## Boundary Encapsulation Map

| Authoritative Boundary | Internal Mechanism | Callers | Forbidden Bypass | Fix If Too Thin |
| --- | --- | --- | --- | --- |
| `NodeNetworkService.getTailscaleServe()` | `readTailscaleServeStatus` (facts source) | the route | route calling the reader directly | extend the service |
| `phoneAccessStore` | `chooseTailscaleServePort`, `phoneFacingNodeName`, `composeConnectionWays` | `PhoneWayTab`, `PhonesPanel` | component computing ports or names | expose store state |

## Dependency Rules

- `phoneAccessStore` → `tailscaleServeCommand.ts`, `phoneNodeName.ts`, `phoneConnectionWays.ts` (pure utils). Utils depend on types only.
- `PhoneWayTab.vue` reads `store.tailscaleServePort`, `store.tailscaleServePortUnconfirmed`; builds the command with `buildTailscaleServeCommand` (as today).
- Server route → `getNodeNetworkService()` (existing lookup used by its neighbours; unchanged pattern). `NodeNetworkService` receives `tailscaleServeStatus` through its existing constructor-injected `NodeNetworkFactsSource` (`systemFactsSource` gets the real reader). No new binding or singleton.

## Interface Boundary Mapping

| Interface | Subject | Responsibility | Identity Shape | Notes |
| --- | --- | --- | --- | --- |
| `GET /rest/remote-access/network/tailscale-serve` | This computer's Serve configuration | Read-only report | none (the node's own computer) | Owner action (existing prefix) |
| `NodeNetworkFactsSource.tailscaleServeStatus(): Promise<TailscaleServeStatus>` | Host fact | Read | — | Existing seam, one more fact |
| `NodeNetworkService.getTailscaleServe(): Promise<TailscaleServeStatus>` | Serve status | Container rule + read | — | — |
| `preferredTailscaleServePort(kind: 'embedded' \| 'local_container', entryId, entries): number \| null` | Preferred port | D-4 step 1: 443 for embedded; 8443 + position for a loopback non-embedded entry; `null` for a non-loopback `local_container` | entry ID | Replaces `tailscaleServeHttpsPortFor`; not called for `remote` |
| `chooseTailscaleServePort({ preferredPort: number \| null, nodePort: number, serve: TailscaleServeStatus }): { port: number; portUnconfirmed: boolean }` | Port choice | D-4 step 2 table (REQ-004…006, DEC-010) | ports | Pure; always returns a number |
| `composeConnectionWays({ …, tailscaleHttpsPort: number })` | Ways | D-4 step 3: chosen port for embedded/local_container, 443 for remote | — | No `null` |
| `buildTailscaleServeCommand({ platform, nodePort, httpsPort: number })` | Command text | `443` → `serve --bg <nodePort>`; else `--https=<p>` | — | Unchanged otherwise |
| `isAddressLikeName(name: string): boolean` | Name test | D-5 | — | Pure |
| `phoneFacingNodeName({ kind, registryName, nodePort: number \| null, targetNetwork: { computerName, runsInContainer } \| null, hostComputerName: string \| null }): string` | Name | D-5 table (REQ-008) | — | Pure; `nodePort` `null` only when the registry URL has no port, then "Docker" without a number |

## Interface Boundary Check

| Interface | Singular? | Identity Explicit? | Ambiguous Selector Risk | Corrective Action |
| --- | --- | --- | --- | --- |
| tailscale-serve route | Yes | Yes | Low | — |
| `chooseTailscaleServePort` | Yes | Yes | Low | — |
| `phoneFacingNodeName` | Yes | Yes | Low | — |

## Main Domain Subject Naming Check

| Node / Subject | Name | Natural? | Same Meaning Everywhere? | Drift Risk | Action |
| --- | --- | --- | --- | --- | --- |
| Serve status | `TailscaleServeStatus`, route `tailscale-serve` | Yes | Yes | Low | Glossary line |
| Serve port | `tailscaleServePort` (store), `servedPorts` (contract) | Yes | Yes | Low | — |
| Phone-facing name | `nodeName` (store, existing), `phoneFacingNodeName` | Yes | Yes | Low | — |

## Existing Capability / Subsystem Reuse Check

| Need | Existing Area | Decision | Why |
| --- | --- | --- | --- |
| Host fact read | `NodeNetworkService` + facts source | Extend | Owns this computer's network facts |
| Port policy | `tailscaleServeCommand.ts` | Extend | Owns the Serve port rule |
| Owner route | `api/rest/remote-access.ts` | Extend | Neighbouring routes |
| iOS ATS proof | Xcode hosted unit-test target (`TEST_HOST`) | New target, standard mechanism | Runs in the app process with its `Info.plist`; no fake node needed (SR-006) |

## Subsystem / Capability-Area Allocation

| Area | Concerns | Spine | Decision |
| --- | --- | --- | --- |
| iOS app | ATS policy, UI test, scripts | DS-001 | Extend |
| Release workflow | Hosted test in the core-test step | DS-001 | Extend |
| Server remote-access | Serve read, route, types | DS-003 | Extend |
| Web phone setup | Port choice, name, composition | DS-002, DS-004 | Extend |

## Final File Responsibility Mapping

| File | Owner | Concrete Concern |
| --- | --- | --- |
| `autobyteus-ios/AutoByteusMobile/Info.plist` | App | Add four `NSExceptionDomains` keys: `100.64.0.0/10`, `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`, each `{ NSExceptionAllowsInsecureHTTPLoads: true }`; keep the rest |
| `autobyteus-ios/scripts/ios-release-contract-check.py` | Release contract | `check_transport_security`: `NSAllowsArbitraryLoads` false, `NSAllowsArbitraryLoadsInWebContent` true, exception keys exactly `{localhost, the four ranges}`, each only `NSExceptionAllowsInsecureHTTPLoads: true`; `check_transport_wiring`: `build-ios` runs the transport script after the smoke, the smoke script carries `-skip-testing:AutoByteusMobileUITests/PrivateAddressTransportUITests`, and the transport script runs `-only-testing:` that class (D-2) |
| `autobyteus-ios/AutoByteusMobileAppHostedTests/TransportSecurityPolicyTests.swift` (new) | Validation | D-2 test: per URL one GET, assert -1022 or not; attach the outcomes |
| `autobyteus-ios/project.yml` | Build | New target `AutoByteusMobileAppHostedTests` (`bundle.unit-test`, iOS 17.0, `TEST_HOST`/`BUNDLE_LOADER` = the app, `GENERATE_INFOPLIST_FILE: YES`, bundle ID `org.autobyteus.mobile.app-hosted-tests`), dependency `AutoByteusMobile`; added to the scheme's test targets |
| `autobyteus-ios/AutoByteusMobileUITests/Info.plist` | Validation | Remove the three transport keys added on the branch |
| `autobyteus-ios/scripts/ios-transport-check.sh`, `AutoByteusMobileUITests/PrivateAddressTransportUITests.swift` | Validation | Delete (added on the branch only; replaced by the hosted test) |
| `autobyteus-ios/scripts/ios-simulator-smoke.sh` | Smoke | Remove the branch's `-skip-testing:…/PrivateAddressTransportUITests` line and its comment (back to the base) |
| `.github/workflows/release-ios.yml` | Release | `build-ios` core-test step: add `-only-testing:AutoByteusMobileAppHostedTests`; remove the branch's transport step |
| `autobyteus-ios/README.md`, `docs/ios_mobile_access.md` | Docs | "Private HTTP and ATS": the four ranges and why; the hosted ATS test and what it proves (the decision, not reachability) |
| `autobyteus-server-ts/src/remote-access/services/tailscale-serve-status.ts` (new) | Server | `readTailscaleServeStatus(platform, runFile = execFileAsync)`: programs to try: darwin `/Applications/Tailscale.app/Contents/MacOS/Tailscale` then `tailscale`; others `tailscale`. Args exactly `["serve","status","--json"]`, timeout 2000 ms, no shell. Parse: ports = keys of `TCP` (integers), `localPort` from `Web["*:<port>"].Handlers["/"].Proxy` when it is `http://127.0.0.1:<n>`, `http://localhost:<n>` or `http://[::1]:<n>`; empty output or `{}` → `read`, `[]`; any error → `unreadable` |
| `autobyteus-server-ts/src/remote-access/services/node-network-service.ts` | Server | `NodeNetworkFactsSource.tailscaleServeStatus`; `getTailscaleServe()`: container → `unreadable`, else the facts source; `systemFactsSource` wires the reader |
| `autobyteus-server-ts/src/remote-access/domain/models.ts` | Server | `TailscaleServeStatus` type |
| `autobyteus-server-ts/src/api/rest/remote-access.ts` | Server | `GET /remote-access/network/tailscale-serve` → `{ tailscaleServe }` |
| `autobyteus-web/types/remoteAccess.ts` | Web | `TailscaleServeStatus` |
| `autobyteus-web/utils/phoneAccess/tailscaleServeCommand.ts` | Web | `preferredTailscaleServePort`, `chooseTailscaleServePort`, `buildTailscaleServeCommand(httpsPort: number)` |
| `autobyteus-web/utils/phoneAccess/phoneConnectionWays.ts` | Web | `composeConnectionWays({ …, tailscaleHttpsPort: number })`: `https://<name>` for 443, else `https://<name>:<port>`, for embedded and local_container; remote unchanged; export the IPv4 parser for the name rule |
| `autobyteus-web/utils/phoneAccess/phoneNodeName.ts` (new) | Web | `isAddressLikeName`, `phoneFacingNodeName` |
| `autobyteus-web/stores/phoneAccessStore.ts` | Web | In `readNetworkFacts`: keep `hostComputerName`; when kind ≠ remote and the facts have Tailscale, read the Serve status from the embedded node (error → `unreadable`), compute `preferredTailscaleServePort` and `chooseTailscaleServePort` (D-4), compose with the chosen port (443 for remote); expose `tailscaleServePort: number`, `tailscaleServePortUnconfirmed: boolean`; `nodeName` via `phoneFacingNodeName` (D-5) |
| `autobyteus-web/components/settings/phone/PhoneWayTab.vue` | Web | Command with `store.tailscaleServePort`; the caution line `advanced.checkPortFree` under the command when `store.tailscaleServePortUnconfirmed` |
| `autobyteus-web/localization/messages/{en,zh-CN}/settings.ts` | Web | `advanced.checkPortFree`: en "Check that this port is free first: run `tailscale serve status`." / zh-CN "请先确认这个端口未被占用：运行 `tailscale serve status`。" |
| `autobyteus-web/docs/remote_access.md`, `docs/android_mobile_access.md` l.55 | Docs | Advanced: existing mapping used, free port proposed, caution; name rule |
| `autobyteus-server-ts/docs/features/remote_access.md` | Docs | The route and contract; the l.95 sentence |
| `GLOSSARY.md` | Docs | One sentence under "Node network" |
| `RELEASE.md` | Docs | REQ-010 |
| `autobyteus-web/stores/phoneAccessStore.ts` (PFU-001) | Web | D-6: `checkAddresses` through `probeNodeIdentity`, `networkRefusedAddresses`, `localNetworkAllowable`, `allowThenConfirm` in `showCode` |
| `autobyteus-web/utils/phoneAccess/phoneConnectionWays.ts` (PFU-001) | Web | `wifiAllowOffer` (pure) |
| `autobyteus-web/components/settings/phone/PhoneWayTab.vue` (PFU-001) | Web | D-6 view rules |
| `autobyteus-web/localization/messages/{en,zh-CN}/settings.ts` (PFU-001) | Web | `status.local_network.notAllowedYet`, `wifi.notConfirmed` |
| `autobyteus-web/docs/remote_access.md` l.85, l.123 | Docs | A node that refuses this network gets the Allow question on the refusal; the allow is kept only when the address then answers with the node's ID |
| Tests: `tailscale-serve-status.test.ts` (new; fixture = P-1 JSON, `{}`, TCP-forward, path handler, ENOENT, timeout, bad JSON), `node-network-service` test (container rule), route test (owner action; phone refused), `tailscaleServeCommand.spec.ts` (new or extended: AC-006…009 and one case per cell of the D-4 table, both columns, including the two-mappings tie-break and the all-used case), `phoneConnectionWays.spec.ts` (443 / port URL; remote stays `https://<name>`), `phoneNodeName.spec.ts` (new: one case per row and column of the D-5 table, plus `isAddressLikeName` for bare IPv4, `localhost:8001`, `http://…`, `[::1]:8000` and a plain name), `phoneAccessStore.spec.ts` (store wiring incl. a non-loopback `local_container` entry, unconfirmed path, AC-013 no rename call; PFU-001: AC-016…AC-020 with a mocked probe, including retries, the take-back and both write failures), `phoneConnectionWays.spec.ts` (`wifiAllowOffer`: each condition alone false), `PhonesPanel.spec.ts` or a `PhoneWayTab` test (enabled button and the new status text in the allowable state) | | |
| AC-004 check (no file) | Implementation / API/E2E | `ios-release-contract-check.py --repo-root <temp copy>` on five mutated copies (D-2) and the unmutated one; record exit codes | |

## Applied Patterns

None beyond the existing facts-source seam.

## Concrete Examples / Shape Guidance

| Topic | Good Example | Bad / Avoided Shape | Why |
| --- | --- | --- | --- |
| ATS keys | `<key>100.64.0.0/10</key><dict><key>NSExceptionAllowsInsecureHTTPLoads</key><true/></dict>` | `NSAllowsArbitraryLoads=true`; `0.0.0.0/0` (DTS bug r.114040682); `NSIncludesSubdomains` on an IP key | Exact ranges only |
| Port choice | preferred 8443, used {443, 8443, 8444, 8445, 8446}, none → 8001 ⇒ 8447; a port whose `localPort` = 8001 ⇒ that port | Proposing 8443 because it is the position port | The collision of 2026-12-05 |
| Port choice, no preferred port | Docker node at `http://100.65.37.54:8001`: used {443, 8443} ⇒ 8444; unreadable ⇒ 8443 + caution | `null` turning into `https://<name>` (443), the desktop's own node | AR-001 |
| Name | `http://localhost:8001` (Docker, on NormyMac) ⇒ `NormyMac — Docker 8001`; `Office` ⇒ `Office`; `192.168.2.40` on remote "Studio" ⇒ `Studio`; `100.87.168.124:8001` on another computer, `runsInContainer` ⇒ `Docker 8001` | Renaming the registry entry; a container ID as the name | REQ-009 |
| Reader | `execFile(bin, ["serve","status","--json"], { timeout: 2000 })` | `exec("tailscale serve status")` through a shell; any `serve` with other args | REQ-007, QR-002 |

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Why Considered | Decision | Replacement |
| --- | --- | --- | --- |
| Keep `null` = 443 alongside numbers | Fewer call-site edits | Rejected | Explicit port numbers |
| Desktop falls back when the node lacks the new route (older node) | Mixed versions | Rejected (DESIGN.md rule 9); a failed request is simply `unreadable` by REQ-006's rule for any read failure | — |

## Change / Refactor Sequence

1. **Red first (iOS):** on the branch, remove the alias machinery (D-2 *Removed*), and add the hosted target, `TransportSecurityPolicyTests` and the workflow's `-only-testing`, **without** the plist change. Dispatch `release-ios.yml` (publish off): `100.64.0.10` and `100.127.255.10` must fail with -1022, and the must-be-refused cases must pass. Record the run URL and the attached outcomes. (If `100.64.0.10` is not -1022 on the base, stop: escalation trigger.)
2. Add the four exceptions and `check_transport_security` / `check_transport_wiring` (D-2); run the contract script locally (Python, no Xcode) on the tree and on the mutated temp copies (AC-004); dispatch again: every case passes.
3. Server: reader + service method + route + tests.
4. Web: utils + store + component + strings + tests.
5. Docs, GLOSSARY line, RELEASE.md.
6. PFU-001 (D-6): `wifiAllowOffer` and its tests, then the store (probe, offer, `allowThenConfirm`), the view, the strings and the docs. This is independent of the iOS steps.

## Key Tradeoffs

- Node vs. Electron main for the Serve read: the node already owns this computer's facts, has the facts-source seam for tests and works for any window of this computer; Electron main would need a new IPC channel and preload API for one read.
- Separate route vs. a field in `NodeNetwork`: a field would make every node (remote ones too) run the program on every network report though only nodes on this computer need it.
- ATS decision test vs. an end-to-end open: ATS is the only part of the PFU-002 path that differs from Android, and it is decided before any connection, so the error code is the exact, environment-independent proof. Making a Tailscale or private address answer on the runner failed for reasons outside the app (P-6, P-9).

## Risks

- RSK-001 (early iOS 17.x CIDR), RSK-002 (Serve JSON on other platforms / Linux permission → `unreadable`, safe), RSK-003 (`100.64/10` also CGNAT).
- R-4: a failing transport step blocks a release run; intended (it guards REQ-001/002).

## Guidance For Implementation

- Reproduction to start from: none exists yet for PFU-002; step 1 of the sequence creates it (the UI test on the base). For PFU-004 use the P-1 JSON (investigation notes) as the parser fixture.
- `fake-mobile-server.py` stays unchanged; the ATS test needs no node (SR-006).
- The contract check must stay runnable without Xcode (it runs on this Mac).
- Do not run any `tailscale serve` command other than `status` on the user's Mac; API/E2E reads the user's live Serve read-only.
