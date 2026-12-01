# Code Review Report — autobyteus-661 build slice T-4 (private-network identity, discovery, relay route)

The T-3 result stays in `code-review-report.md` (CRR-002 Pass, CRR-003 test review). This file is slice T-4's canonical report. Both share `code-review-revision-record.md`.

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements: `requirements-doc.md` (REQ-003…REQ-005, REQ-010, REQ-018; AC-002, AC-003, AC-013)
- Design: `design-spec.md` (DS-2, DS-3, DS-6 relay half, DS-8, AR-003, AR-005, AR-006 T-4 rows; Dependency Rules)
- Supplements: `pairing-contract.md` §1 (`visible`, `visibleOnLocalNetwork`), §2 `info`, §4, §4b
- Architecture review: ARCH-REV-004
- Implementation handoff: `implementation-handoff-t4.md` (IR-003; § CRR-004 round, IR-004)
- Code Review Revision Record: `code-review-revision-record.md`; Current Revision ID: `CRR-005`
- Current Review Round (T-4): 2. Review Scope: `Targeted Delta Review` (round 1 was a `Full Review`).
- Review Scope Evidence: `git diff a40c8b4766..1bd18104ff` (excluding the T-3 API/E2E commits and d68bd559e1). 168b42bb24 changes only `server-part-host.ts` (`load` prepares `ctx.dir`; `start` calls the module at once), `extension-manager.ts` (background start re-checks its token after the load; `stopAll` waits for the log), `extension-log.ts` (`idleAll`) and one test. 9aa7ee17ff changes a type in the T-3 e2e; 1bd18104ff is an indent. No other spine, owner or shape changed; round 1's checks carry forward.
- Commits reviewed:
  - 7f723d717b, 9d91e02118, 6da933a048, 7131a0fdb7, 805bda4598, d7b715ba48;
  - c32948f4b8 (Windows workflow and tests), 420ed0898d (Secret Gate allowlist), 754bdc46f3 (docs), a40c8b4766.
  - Excluded: T-3's commits (f31a8818e6 and b59628b4bf, already reviewed), API/E2E's T-3 commits (39d52539b7, 048f6bb1f1), and d68bd559e1 (test title fix, CRR-003).

## Routing Classification Review

- `Large` / `High`. Confirmed: a new admission source and an exempt route, outbound routing of every peer sender, and an owner route that hands out a credential.

## Review Scope

- Server, `src/private-network/*`:
  - listener, visibility, info responder, role, FoundNodes, mDNS adapter, announcer, browser.
- Server, elsewhere:
  - `api/rest/{private-network,remote,extensions,index}.ts` and `api/graphql/types/{private-network,remote-collaboration-settings}.ts`;
  - the gate, admission and route permissions;
  - `peer-connector.ts` and the four senders, `peer-client.ts` (`fetchNodeId` with a machine, `fetchNodeInfo`), `peer-pairing.ts` (pairing with a machine, the probe back through the relay);
  - the extension `provides`, `ctx.privateNetwork`, `enabledProvider` and role-taken changes;
  - the compositions (private network, remote collaboration, extensions, studio server).
- Also checked:
  - every use of the client address that grants local trust (`remoteAddress`, `isLoopbackClientAddress`);
  - the Windows workflow;
  - the `.gitleaks.toml` entry;
  - the module doc, and node access model lines NA-6 and NAS-54.
- I reran no checks. IMP-T4-01…09 ran on the reviewed code.

## Upstream Behavior And Production-Path Basis Confirmation

- Behavior-basis status: `Confirmed`.

| Behavior | Status | Evidence |
| --- | --- | --- |
| REQ-003: only handed-over connections carry a caller | Confirmed | `PrivateNetworkListener` marks the socket after a strict preamble (5 s, ≤ 2 KB; Unix socket 0600 in a 0700 folder, or a per-start named pipe). The gate passes `privateNetwork` to admission and the caller to the verifier. Routes read it only through `getPrivateNetworkCaller`. A header on the TCP port cannot set it. |
| No local trust from a handed-over connection | Confirmed | Its `remoteAddress` is undefined. Admission admits it as private-network, not loopback (`network-admission.ts:82`). The MCP gateway's admission has no flag, so it refuses it. The agent-tools gate is a separate loopback listener. `client-facing-url-resolver` only picks a URL. |
| REQ-004/005: Found; Visible off answers no discovery question | Confirmed | `FoundNodes` asks every online machine but its own, 16 at a time with 3 s each, through the relay. `NodeInfoResponder` answers only on the network the node is visible on, and otherwise with Fastify's exact 404. |
| REQ-018/AC-013: local announce, browse, withdraw | Confirmed | Announcer: switch, local network allowed, listening; syncs once a minute; withdraws on off or close. Browser: strict entries; stops after 10 idle minutes. Library socket errors are caught. |
| DS-6/AR-003: private-network peers only through the relay | Confirmed | `PeerConnector.target` → `relayed` (undici `Agent` whose `connect` opens a CONNECT tunnel with Basic `autobyteus:<credential>`), or `unavailable` with its reason. It never falls back to direct. All four senders pass the dispatcher, including the WebSocket upgrade. |
| DS-3: pairing over the private network | Confirmed | `pair(machine)`: must be joined and the machine listed; this node offers only its private address; the record keeps the machine and the account. `receivePair` probes back through the relay at the caller's machine. |
| NAS-54: relay route owner only | Confirmed | `/rest/private-network/*` is an owner action; `no-store`; 409 without a provider, 502 when the extension cannot answer |
| Stage-1 contract optional fields | Confirmed | `provides` (unknown value → none; part of the package/catalog equality). `ctx.privateNetwork` is a getter given only to the provider. One enabled provider per role (`EXTENSION_ROLE_TAKEN`; a second install stays Off). |

## Supported Product Scenario And Reachability Gate

| ID | Kind | Scenario | Validity | Use |
| --- | --- | --- | --- | --- |
| S-1 | System | A tailnet machine connects through the program; the node sees its caller | Supported Normal (DS-2) | Use |
| S-2 | User | Owner opens Found; nodes visible on the network appear | Supported Normal (AC-003) | Use |
| S-3 | User | Owner pairs with a found node, both ways over the relay | Supported Normal (DS-3) | Use |
| S-4 | Contract | A local process of the same OS user writes a forged preamble on the caller socket | Out of model ("software already running as the user", node access model) | Reject |
| S-5 | User/System | Turning Off or Removing an extension in the moment after its `start` begins (after install, at node start, after On) | Explicit Edge in the design ("Stop during start: turning Off while start() runs calls stop()"); the window here is one `mkdir` | Use, only for the test contract (CR-001) |

### Candidate Finding And Mechanism Gate

| ID | Observation | Basis | Path / Consequence | Evidence | Disposition | Scope | Reason |
| --- | --- | --- | --- | --- | --- | --- | --- |
| C-01 | FU-661-03's flaky test ("removes: … Install works again") has a deterministic cause in the host: `start` awaits `ensureDir()` (an `fs.mkdir`) **before** calling `module.start`, while `stop` calls `module.stop` at once | Design guidance "Stop during start…" (stop must not leave the module starting afterwards); a flaky test in the suite this ticket edits | (1) The install ends and `startInBackground` begins `part.start()`, which is pending on `mkdir`. (2) Remove calls `unload` → `part.stop()`, and the steered module records `stop`. (3) `mkdir` completes and the module records `start` **last**, so `calls.at(-1)` is "start" and the test fails. Under load the two fs operations finish in any order. In the product, the extension's `start` then runs after its stop (a voice worker or a network program left running for an Off or removed extension). The window is one `mkdir`, which a person rarely hits (S-5). | `server-part-host.ts:127-141` at a40c8b4766 (from 516); `extension-manager.test.ts:263-271`; `extension-packages.ts:58-68` | Promote → CR-001 | This ticket | T-4 edits `server-part-host.ts`, `extension-manager.ts` and the test file, and the fix is small. FU-661-03 says "not this ticket's code path", but its path runs through `ServerPartHost.start`. |
| C-02 | The private-network side is reached through process lookups (`processNetworkRelay`, `processPairingPrivateNetwork`, `currentPrivateNetworkContext`) instead of being passed in (design Dependency Rules) | Principle 16 | All three conditions hold: (1) every composition finishes in `buildStudioServer` before listen; (2) a missing private network gives an explicit "not set up / not on", never a silent fallback to direct; (3) the subsystems only ask each other questions (relay, own address, machine account), and neither drives the other's sequence. | composition files | Reject as finding | — | The conditions hold. The handoff states only "read at use". Note: building `PrivateNetworkRole` (which needs only the Extension Manager) before remote collaboration and passing it in would remove the lookups; a suggestion. |
| C-03 | `GET /rest/remote-access/status` (exempt) still answers a node ID over the private network while Visible is off | REQ-005 ("answers no discovery question") | `info` is the discovery question and is refused. The status route is the identity probe pairing needs. | contract §2 | Reject | — | Meets REQ-005 as written. Residual: any tailnet machine can still learn the node ID by asking the status route. |
| C-04 | undici 7 `Agent` passed to Node 22's built-in `fetch` and `WebSocket` (bundled undici 6) | AR-003 | It works (IMP-T4-09 probe, `peer-connector.test.ts`, two-server 61/61) | evidence | Reject | — | Residual: re-check when the server's Node runtime changes. |
| C-05 | A pair over the private network keeps an offered address without checking that its IP is the caller's `ip` | contract §2 | The address must answer with the asker's node ID through the relay, and the record keeps the caller's machine (the verifier enforces it) | `peer-pairing.ts` `receivePair` | Reject | — | Not required by the contract; the machine check binds requests. |

## Structural / Design Checks

| Check | Result | Evidence | Action |
| --- | --- | --- | --- |
| Design health preserved | Pass | Owners as designed: listener, role, FoundNodes, announcer/browser, info responder; the connector is still the only route | — |
| Matches supplements | Pass | Contract §1/§2/§4/§4b; NA-6 adds `info`; NAS-54 | — |
| Spine clarity | Pass | DS-2, DS-3, DS-6 and DS-8 are traceable | — |
| Ownership / boundaries | Pass | Routes read the caller only from the gate; the role resolves the provider at each call | — |
| Off-spine concerns | Pass | `local-network-mdns.ts` is the one library adapter (catches socket errors) | — |
| Capability reuse | Pass | Settings service, admission facts, extension actions, the identity probe | — |
| Structures tight | Pass | Role answers read strictly; `PrivateNetworkContext` is 2 fields; `FoundOnPrivateNetwork` / `FoundOnLocalNetwork` are distinct | — |
| Repeated coordination | Pass | Relay dispatcher kept once per relay start | — |
| Empty indirection | Pass | `Mdns` interface: a real boundary (library adapter plus an in-memory network in tests) | — |
| SoC / files | Pass | — | — |
| Dependency direction | Pass | `remote-collaboration` imports nothing from `private-network` | — |
| Visible dependencies (P16) | Pass — conditions hold (C-02) | Three process lookups; order, failure and cycle conditions met | Suggestion only |
| Authoritative boundary | Pass | — | — |
| Placement / layout | Pass | `src/private-network/` per design | — |
| Interfaces | Pass | GraphQL `foundNodes`, `nodeVisibility`, `setNodeVisibility` (owner); `pairWithNode(machine)` | — |
| Naming | Pass | Visible on my private/local network; network relay vs provider relay; Found | — |
| Duplication / patch-on-patch | Pass | — | — |
| Dead code | Pass | The T-3 "unavailable until T-4" path is replaced | — |
| Tests aligned | Pass | Listener (incl. Windows 7/7), gate, info, resolver, role, connector through a CONNECT stand-in, found (incl. over a network), local network (in-memory plus a gated real run), pairing over the network | — |
| No stale or flaky tests | Pass (round 2) | CR-001 fixed; FU-661-03 removed; FU-661-04 shown pre-existing on the base | — |
| API/E2E readiness | Pass after CR-001 | No two-server private-network e2e yet; the real program is PoC/T-2/T-5 | — |

## Source File Size And Structure Audit

| File | Before (base) | After | >500 | Classification |
| --- | --- | --- | --- | --- |
| `channel/peer-client.ts` | 493 | 495 | Pass (468 after T-3, +27 here) | Pass; near the limit, so the next change should move code out |
| `compositions/build-studio-server.ts` | 486 | 491 | Pass | Pass; near the limit |
| `services/server-settings-service.ts` | 483 | 487 | Pass | Pass |
| `extensions/services/extension-manager.ts` | 414 | 442 | Pass | Pass |
| `pairing/peer-pairing.ts` | 0 | 396 | Pass | Pass |
| New `src/private-network/*` | 0 | ≤ 116 each | Pass | Pass |

## Legacy / Backward-Compatibility Verdict

- Pass. No direct fallback for machine records; new settings absent = off (no migration); `provides` is an optional contract field (contract version unchanged, as the design decided).

## Docs-Impact Verdict

- Docs impact: `Yes`. The module doc `private_network.md`, the extension contract in `extensions.md`, NA-6, NAS-54 and GLOSSARY were added consistently.
- Recommended doc addition: C-03's residual (the status route answers a node ID with Visible off), worded for the node access model or the module doc.

## Review Scorecard

- Overall: 9.39 / 10 (average; not the decision rule)

| # | Category | Score | Why | Weak | Improve |
| --- | --- | --- | --- | --- | --- |
| 1 | Data-Flow Spine | 9.4 | DS-2/3/6/8 are clear | — | — |
| 2 | Ownership & Boundaries | 9.4 | One route owner; the caller only from the gate | — | — |
| 3 | API / Interface | 9.4 | Strict role reads; explicit refusals | — | — |
| 4 | SoC & Placement | 9.3 | New area per design | `peer-client.ts` 495, `build-studio-server.ts` 491 | Next change splits |
| 5 | Shared-Structure Tightness | 9.4 | — | — | — |
| 6 | Naming | 9.4 | — | — | — |
| 7 | API/E2E Readiness | 9.3 | Strong units; Windows run; gated mDNS; extension suite stable (10 runs) | No two-server private-network e2e yet | API/E2E |
| 8 | Runtime Correctness | 9.4 | Gate, relay and pairing are correct; host and manager keep start/stop order | Inside an extension: FU-661-05 | — |
| 9 | No Legacy | 9.5 | — | — | — |
| 10 | Cleanup | 9.4 | — | — | — |

## Findings

No open findings.

- **T-4 CR-001: resolved** (168b42bb24, IR-004).
  - **Host:** `ServerPartHost.load` prepares `ctx.dir` (failure → `ServerPartLoadError`). `start` and `stop` now call the module with nothing awaited first, so the module sees them in call order.
  - **Manager:** the background start re-checks its token after `loadedPart` resolves, so Off, Remove, Update or shutdown during the load means no start. This was a second path to the same fault: `unload` drops the token, then awaits the same load.
  - **Shutdown:** `stopAll` waits for `ExtensionLog.idleAll()`, so no log line lands in a folder being deleted (a second flake, `ENOTEMPTY`).
  - **Test:** "T-4 CR-001" in `extension-parts.test.ts` asks start and stop back to back and expects `start,stop`, and checks that `ctx.dir` exists after load. It failed 3 of 3 on the old code.
  - **Runs:** extensions tests 10 runs with 0 failures; the heavy combination 3 × 634/634. FU-661-03 is removed.
- **Checked for side effects:**
  - Loading now creates `<id>/data`. Loads happen only for installed packages (the list skips extensions being removed, actions are refused while busy, and the start's load began before Remove's unload awaited it), so Remove cannot have its folder recreated.
  - `call` still prepares the folder before an action, which is needed after the data folder is deleted.
- **Remaining, inside an extension:** Voice Input's own `start` awaits a file read before spawning its worker, so a stop in that moment can still be followed by a spawn. It is outside this ticket's repository: recorded as **FU-661-05** (with the rule for the T-5 Private Network server part).

## Follow-ups

- Follow-ups this review added: **FU-661-05** (Voice Input's start/stop inside the extension). FU-661-03 is resolved by CR-001 and removed. FU-661-04 (a sandbox expiry test with fixed ticks, failing 1 of 15 on the base) is correctly a follow-up: this ticket only re-indented that test file.

## Classification

- None: the review passes. Round 1's CR-001 (Local Fix) is resolved.

## Recommended Recipient

- `/api_e2e_engineer` for T-4; `/implementation_engineer` gets an informational notice.

## Residual Risks

- Two choices to confirm when T-2 builds the program: its port (8000) and relay user (`autobyteus`). Both are implementation choices consistent with DS-2 and the contract examples.
- Two choices made inside the design, accepted here:
  - the app, not the node, leaves controlled nodes out of Found;
  - the relay route is owner-only and not limited to this computer. The owner credential is the rule, and the relay listens on 127.0.0.1 of its own node.
- The status route reveals the node ID to tailnet machines even with Visible off (C-03).
- undici 7 dispatcher with the runtime's built-in `fetch` (C-04).
- A second node with the same computer name on one LAN is not announced (handoff Known Risks).
- Same IP on two tailnets (design risk).
- No two-server private-network e2e yet (handoff hint).

## Latest Authoritative Result

- Review Decision: `Pass` (T-4 round 2, Targeted Delta Review)
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score Summary: 9.39 average; every category 9.3–9.5.
- Recommended Recipient: `/api_e2e_engineer`
- Notes:
  - Reviewed head 1bd18104ff.
  - Still to cover with executable checks: a two-server private-network e2e through the stand-in relay (pair over the private network, then delegate); FoundNodes and info through real servers; the relay route's 409/502; the Windows pipe (done, run 45976524880).
  - The real program, PoC and Electron proxy come with T-1, T-2, T-5 and T-6.
