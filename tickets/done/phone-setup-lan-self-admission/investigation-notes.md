# Investigation Notes

## Investigation Meta

- Package identifier: `phone-setup-lan-self-admission` (no Project Task key was given)
- Request / ticket: Phone Setup "Same Wi-Fi or LAN" says "This computer isn't on a Wi-Fi or LAN network" on NormyMac, which has working Wi-Fi
- Workspace root: `/Users/normy/autobyteus-org/autobyteus-task-worktrees/phone-setup-lan-self-admission-20261205`
- Repository mode: `Git`
- Task worktree / branch: the worktree above, branch `task/phone-setup-lan-self-admission-20261205`
- Resolved base remote / branch / revision: `origin/personal` at `e46b225c78` (fetched 2026-12-05)
- Finalization target remote / branch: `origin/personal`
- Bootstrap result: worktree created from refreshed `origin/personal`; ticket folder `tickets/in-progress/phone-setup-lan-self-admission/`
- Bootstrap blocker: None
- Current solution revision ID: `SR-001`
- Authorities read (2026-12-05): `references/requirements-engineering.md`, `references/finding-the-cause.md`, `references/ticket-scope.md` (requirements gate); `references/architecture-design.md`, `references/design-principles.md`, project `DESIGN.md`, `autobyteus-server-ts/docs/design/node_access_model.md` (NA-3, NA-4, scenario table), `docs/design-cases.md` (format) (design gate); `references/handoff.md`, `references/project-documents.md`
- Investigation status: Complete. Root cause `Reproduced` on the live app and `Measured` with a probe.

## Initial Request And Clarifications

- Original request (from `/project_task_manager`): investigate and fix the false "This computer isn't on a Wi-Fi or LAN network" on Phone Setup. Find the source of `node-network-service.js`, find out how and where the server runs (host or container), find the root cause, fix it at the source if a code fix is appropriate and safe, otherwise document the environment fix, validate, and report.
- User-supplied facts: `/Users/normy/normy-projects/Anna_Lernt_Deutsch/network-investigation/task-result.md`: Wi-Fi en0 `192.168.2.92/24` by DHCP, router `192.168.2.1`, Local Network permission ON for AutoByteus, Tailscale connected, default route on en0.
- Constraint: no destructive change to the installed app or the active Tailscale/VPN session without asking first. Respected: every live check was a read-only request or a separate throwaway process.
- Initial hypothesis given: the server runs in a container and does not see en0. **Disproved** (below).

## Product And Domain Understanding

- Product area: Phone Access, Settings → Phones ("Phone Setup"), way "Same Wi-Fi or LAN" (`local_network`); Node Access network admission.
- Actors: the owner at the desktop app; the desktop's own (embedded) node; a phone on the same Wi-Fi.
- Purpose: the panel shows each way to connect a phone. A way is "ready" only when this computer reached the node at that way's address and the node answered with its own node ID (REQ-003 of the phone-setup ticket). On the Wi-Fi tab, a ready way shows "Allow and show QR code"; pressing it is the owner's decision to allow this local network (DEC-011 of autobyteus-437), stored in `allowed-local-networks.json`.
- Terms (GLOSSARY / node access model): *network admission*, *allowed local network*, *this computer*, *embedded node*.

## Source Log

| Date | Source Type | Exact Source / Command / Query | Why Consulted | Relevant Finding | Follow-Up |
| --- | --- | --- | --- | --- | --- |
| 2026-12-05 | Code | `autobyteus-server-ts/src/remote-access/services/node-network-service.ts` | The source of the dist file named in the request | Container branch only when `runsInContainer()`; otherwise classifies `os.networkInterfaces()` | — |
| 2026-12-05 | Code | `autobyteus-server-ts/src/server-addressing/runs-in-container.ts` | How "container" is decided | `fs.existsSync("/.dockerenv")` | `/.dockerenv` absent on the host |
| 2026-12-05 | Code | `src/remote-access/services/network-interface-classifier.ts` l.29-139 | Interface filtering | en0 `192.168.2.92` (private, has MAC, not excluded) is a local address; `utun4` `100.65.37.54` is Tailscale | Classification is correct for this Mac |
| 2026-12-05 | Code | `autobyteus-web/stores/phoneAccessStore.ts` l.142-153 | What "ready" means | A way is ready only when a candidate URL answers `GET /rest/remote-access/status` with this node's ID | The readiness check is a real HTTP request to the node |
| 2026-12-05 | Code | `autobyteus-web/components/settings/phone/PhoneWayTab.vue` l.5-7, l.15-20, l.72 | Which text and controls show | Not ready → "This computer isn't on a Wi-Fi or LAN network"; the Allow question and the button need `ready` | The owner can allow the network only after the check succeeds |
| 2026-12-05 | Code | `autobyteus-server-ts/src/node-access/services/network-admission.ts` l.81-94 | Why the check fails | "This computer" is only `127.0.0.0/8` / `::1`; a local-network client is admitted only while the network is allowed | A self-connection over en0 is refused before the network is allowed |
| 2026-12-05 | Code | `src/api/security/node-access-gate.ts` l.46-51; `node-access-plugin.ts` l.59-76 | Where admission runs | Every request, exempt endpoints (`/rest/remote-access/status`) included | — |
| 2026-12-05 | Doc | `autobyteus-server-ts/docs/design/node_access_model.md` NA-3 (l.101), NAS-14 | The governing contract | NA-3 defines this computer as `127.0.0.0/8`, `::1` | The contract must be updated with the fix |
| 2026-12-05 | Doc | `tickets/done/node-universal-authentication-437/requirements-doc.md` DEC-002, DEC-011; `design-spec.md` M-6 | Origin of the rule | DEC-011 assumed "phones paired over a home LAN already allowed it"; no flow for the first pairing on a LAN was traced through admission | Root-cause origin |
| 2026-12-05 | Runtime | `ps`, `lsof -nP -a -p 92392 -iTCP -sTCP:LISTEN` | Where the server runs | Host process `AutoByteus …/server/dist/app.js --port 29695`, listening on `*:29695` (all IPv4 addresses). Not in a container. | — |
| 2026-12-05 | Runtime | `docker ps` | Other nodes on the Mac | Container `autobyteus-server-0` published on `127.0.0.1:8001` and `100.65.37.54:8001` | Not the node this panel reported on (the text is the embedded-node wording) |
| 2026-12-05 | Command | `ifconfig`; `route -n get default`; `arp -n 192.168.2.1` | Host facts the node reads | en0 `192.168.2.92/24`; default route en0 via `192.168.2.1`; gateway MAC `cc:58:30:c3:5:6c` | Node network facts are readable |
| 2026-12-05 | Runtime | `curl` on `/rest/remote-access/status` and `/network` at `127.0.0.1`, `192.168.2.92`, `100.65.37.54` (ports 29695, 8001) | Reproduce the check | See Runtime findings | Root cause |
| 2026-12-05 | Data | `/Users/normy/.autobyteus/server-data/remote-access/allowed-local-networks.json` | Was the network ever allowed? | File absent: no network allowed | Confirms the deadlock state |
| 2026-12-05 | Code | `/Applications/AutoByteus.app/Contents/Resources/server/dist/node-access/services/network-admission.js` l.63-75; app version `1.5.15-beta.10` | Installed build equals source? | Same rules as source | The source fix applies to the installed release line |

## Relevant Existing Behavior And Supported Product Paths

| Behavior ID | Kind | Supported Trigger Or Governing Contract | Current Supported Product Behavior Path / Lifecycle | Current Outcome / Invariants | Evidence | Confidence / Unknown |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001 | User | Owner opens Settings → Phones in the desktop's own node window, Wi-Fi network not yet allowed | Panel reads `/remote-access/network` (via loopback, admitted) → composes `http://192.168.2.92:29695` as the Wi-Fi candidate → requests `GET http://192.168.2.92:29695/rest/remote-access/status` → node's admission sees client `192.168.2.92`, not loopback, network not allowed → 403 `NODE_NETWORK_REFUSED` → not ready | "This computer isn't on a Wi-Fi or LAN network"; no "Allow and show QR code"; the network can never be allowed from the panel | Runtime R-1, R-2; code above | High (`Reproduced`) |
| BEH-002 | User | Same panel, Tailscale way | Candidate `http://100.65.37.54:29695` → self-connection, client `100.65.37.54` is in 100.64/10 and the local address is this computer's Tailscale address → admitted → ready | Tailscale way ready | R-1 | High |
| BEH-003 | System | A phone or another device on the Wi-Fi connects | Client e.g. `192.168.2.40` → admitted only while the network is allowed; otherwise 403 | NA-3, NAS-06/07 | `network-admission.ts` l.91; tests NAS-06/07 | High |

## Relevant Codebase And Technical Facts

| Path / Component / Contract | Current Responsibility Or Behavior | Requirement Implication | Architecture Question / Design Implication |
| --- | --- | --- | --- |
| `NetworkAdmission.matches` (`network-admission.ts` l.81-94) | Admits loopback, Tailscale-on-Tailscale, allowed local network, configured networks, container | Must admit this computer's own connections over its LAN address | The "this computer" rule is the owner of the fix |
| `ConnectionAddresses` (`network-admission-facts.ts` l.21-29) | Carries `clientAddress` (`socket.remoteAddress`) and `localAddress` (`socket.localAddress`) | Both addresses are already available | No new data needed |
| `NodeNetworkService` / classifier | Correctly reports en0 as the local network on this Mac | No change | Out of scope |
| `phoneAccessStore.checkAddresses` | Real HTTP check per candidate, counts only a matching node ID | Preserve: the check stays honest | No frontend change needed |
| Node Access Model NA-3 | Canonical admission contract | Update "this computer" in the same change (DESIGN.md: Node access and security) | Doc update in Change Scope |

## Structural And Payload Surface Inventory

### Payload Or Content Surfaces

- None. No stored record, API payload or message changes.

### Structural Surfaces

- Security control: network admission's "this computer" rule (`network-admission.ts`).
- Contract document: `node_access_model.md` NA-3 and its scenario table.
- Evidence paths: above.

### Potential Structural Impacts To Investigate

- API or external-contract change: none (refusal codes, routes unchanged).
- Persistence schema or invariant change: none.
- Security or privacy boundary change: yes, narrow: what counts as "this computer". Investigated below (spoofing, other kinds of client).
- Concurrency or lifecycle change: none (no snapshot facts needed).
- Deployment etc.: none.

## Runtime, Probe, Or Reproduction Findings

| Method / Command | Scenario | Observation | Established | Requirement Implication | Artifact / Evidence Path |
| --- | --- | --- | --- | --- | --- |
| R-1: `curl -s http://<addr>:29695/rest/remote-access/status` for `127.0.0.1`, `192.168.2.92`, `100.65.37.54` (read-only, exempt endpoint) | The panel's own readiness check, from this Mac to the running embedded node | `127.0.0.1` → 200 `{"nodeId":"srv_7z7M…"}`; `100.65.37.54` → 200 same ID; **`192.168.2.92` → 403 `NODE_NETWORK_REFUSED`** | `Reproduced` | The Wi-Fi way fails only because admission refuses this computer's own request | Commands in this table; outputs quoted |
| R-2: `curl …/rest/remote-access/network` at the same addresses | Facts endpoint | `192.168.2.92` → 403 `NODE_NETWORK_REFUSED`; loopback → 401 (needs the desktop's credential) | `Reproduced` | Same refusal | — |
| P-1: `/tmp/sd-probe/self-conn.mjs` (Node 26 HTTP server on `0.0.0.0:<random>`, fetch to each address, prints `socket.remoteAddress`/`localAddress`) | What a self-connection looks like to the server | `127.0.0.1 → {remote 127.0.0.1, local 127.0.0.1}`; `192.168.2.92 → {remote 192.168.2.92, local 192.168.2.92}`; `100.65.37.54 → {remote 100.65.37.54, local 100.65.37.54}` | `Measured` | A connection this computer makes to its own address arrives with client address = local address; the loopback-only rule misses it | Probe source below |
| R-3: `ls /.dockerenv`; `ps` | Container hypothesis | Absent; server is a host child process of the app | `Measured` | Container hypothesis disproved | — |

- Temporary diagnostics: None in any worktree or in the live app. The probe ran as a separate process from `/tmp/sd-probe/` on a random port.
- Reproduction for implementation to start from: R-1 on any machine with the desktop app (`curl -s http://<this computer's Wi-Fi address>:<embedded port>/rest/remote-access/status` → 403 before the fix, 200 with the node ID after). Unit-level: in `tests/unit/node-access/network-admission.test.ts`, `admits({ clientAddress: "192.168.2.10", localAddress: "192.168.2.10" })` with `localNetwork.allowed: false` resolves `false` today (by reading of l.81-94; the test file has no such case). Probe source:

```js
// /tmp/sd-probe/self-conn.mjs — run: node /tmp/sd-probe/self-conn.mjs 127.0.0.1 <wifi-ip> <tailscale-ip>
import http from "node:http";
const server = http.createServer((req, res) => res.end(JSON.stringify({ remote: req.socket.remoteAddress, local: req.socket.localAddress })));
server.listen(0, "0.0.0.0", async () => {
  const port = server.address().port;
  for (const host of process.argv.slice(2)) {
    try { const r = await fetch(`http://${host}:${port}/`); console.log(host, "->", await r.text()); }
    catch (e) { console.log(host, "-> ERR", e.message); }
  }
  server.close();
});
```

## Stakeholder And User Evidence

| Source / Actor | Need, Problem, Or Constraint | Evidence Strength | Requirement Implication | Open Question |
| --- | --- | --- | --- | --- |
| User (via task-result.md and screenshots) | Wants to set up a phone over home Wi-Fi; the panel says the Mac is not on Wi-Fi | Strong (screenshots, host checks) | The first pairing on a LAN must be possible | None |

## External Contracts, Standards, And Dependencies

| Contract / Dependency | Version / Authority | Relevant Behavior Or Constraint | Evidence | Unknown / Risk |
| --- | --- | --- | --- | --- |
| Kernel TCP source-address selection (macOS; Linux the same by its local routing table) | OS | A connection to one of the host's own addresses uses that address as its source | P-1 on macOS 26 (Darwin 25.6.0) | Linux and Windows not measured here (see RSK-001) |
| TCP handshake | RFC 9293 | A client cannot complete a connection from an address it does not receive replies at; replies to a spoofed "own address" source go to this computer itself | Same argument as autobyteus-437 design M-6 "Spoofing" | None new |

## Persisted Data And State Facts

- Affected stored subject: none. `allowed-local-networks.json` is read and written as today; its absence on NormyMac is the state that exposes the bug.

## Product Design Request Context

- Product Design request in the current input: `Not stated`. No UI change.

## Product Design Findings

- N/A — not applicable.

## Supplemental Artifact Inventory

| Artifact Path | Owner | Purpose | Scope | Related Requirement / AC IDs | Status | Approval Applicability / State |
| --- | --- | --- | --- | --- | --- | --- |
| `/Users/normy/normy-projects/Anna_Lernt_Deutsch/network-investigation/task-result.md` and screenshots `01`–`06` | Earlier host investigation (outside this repo) | Host network facts | Evidence | REQ-001 | Final | Evidence only |
| `/tmp/sd-probe/self-conn.mjs` (source quoted above) | Solution Designer | Probe P-1 | Disposable | REQ-001, REQ-002 | Disposable | Evidence only |
| `docker-node-ios-reach-findings.md` (this folder) | Solution Designer | Investigation of the separately reported iPad "Can't reach http://localhost:8001" for the Docker node; outside this ticket (FU-002, FU-003) | Related report, not this ticket's scope | None of this ticket's IDs | Final for now; awaiting the Safari check | Evidence only; no approval impact |

## Assumptions, Unknowns, And Risks

| ID | Type | Description | Why It Matters | Resolution / Owner | Status |
| --- | --- | --- | --- | --- | --- |
| RSK-001 | Risk | Self-connection source = destination was measured on macOS only | The desktop also runs on Linux and Windows | Linux: kernel local routing picks the destination as source (standard behavior); Windows: same for a connection to a local address. A unit test covers the rule; platforms where it would not hold keep today's behavior (no regression). API/E2E may confirm on Linux if available | Open, low |
| UNK-001 | Unknown | Remote-node variant: the desktop on computer A checks node B's LAN addresses; B refuses A until B's network is allowed | Same "not ready, cannot allow" shape for a node on another computer | Recorded as FU-001; admitting another computer is a security decision, not this fix | Follow-up |

## Architecture Investigation Findings

- Execution path (current, from code):
  `PhoneWayTab (renderer) → phoneAccessStore.load → readNetworkFacts (loopback) → composeConnectionWays → checkAddresses: fetch http://192.168.2.92:29695/rest/remote-access/status → Fastify onRequest (node-access-plugin l.59) → origin rule (passes: same app origin as on loopback) → NodeAccessGate.decide (l.46-51) → NetworkAdmission.admits → matches → refused → 403 → readiness local_network = not ready → "isn't on a Wi-Fi or LAN network"`.
- The Host rule passes for the LAN address (the response is a network refusal, not a host refusal: R-1).
- `matches` already receives `localAddress` for every connection (gate l.49; MCP gateway `mcp-gateway-access.ts` l.29).
- Root-cause classification: `Missing Invariant` in the right owner. Network admission's "this computer" rule identifies this computer only by loopback addresses; a connection this computer makes to its own non-loopback address is equally from this computer but is classified as a local-network client. Introduced by autobyteus-437 (2026-11-08); the Phone Setup readiness check (a client of the node from this computer over the LAN address) was not traced through the new gate, and its frontend tests mock `fetch`.
- MCP gateway (`mcp-gateway-access.ts` l.29) uses the same admission; it gains the same rule (a local MCP client using the LAN address is this computer too). Token still required (NA-12).

## Requirement Implications

- The fix must not weaken DEC-002/DEC-011: other devices on a not-allowed network stay refused (NAS-07).
- No frontend change: once admission admits the self-connection, the existing readiness check, Allow question and QR flow work as designed.

## Notes For Architecture Design

- Scenario IDs: SCN-001 (first Wi-Fi pairing), SCN-002 (café: other devices refused), SCN-003 (Tailscale unchanged).
- Verified: client = local for self-connections (P-1); `localAddress` already reaches `matches`.
- Normalize both addresses (`normalizeClientAddress`) before comparing: a dual-stack listener reports IPv4-mapped `::ffff:` forms.
