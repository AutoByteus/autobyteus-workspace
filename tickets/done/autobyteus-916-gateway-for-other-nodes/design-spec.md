# Design Spec

## Solution And Approval Basis

- Current solution revision ID: SR-007
- Approved requirements: SR-004, by Ryan (2026-12-22; his words are in the requirements doc). SR-005 only says when the Docker row is true; SR-006 (Ryan) adds the beta release and does not change this design
- Behavior-defining supplements: none
- User approval of the design: `Not required`
- Design status: `Ready`
- Investigation notes: `investigation-notes.md` in this folder
- Authorities read (2026-12-22): `references/design-principles.md`, `/DESIGN.md`
- Conflicts with project principles: none

## Current-State Read

The gateway page builds one http address in the web from its window's node address. The node's port already answers https once the node has its own certificate, which only Key Vault creates. Key Vault's client recognises that certificate by a fingerprint in its access key; our MCP client has no such check and refuses it. Key Vault also already builds the list of a node's https addresses.

## Task Size And Architectural Risk (Mandatory)

- Task size: `Medium`. `autobyteus-ts` (client), server (one route, one moved file), web (one panel), docs
- Architectural risk: `High`. Security: certificate checking on a connection that carries a token. Contract: the form of the address
- Escalation trigger: any change to network admission, the token rule or Key Vault's behavior

## Architecture Investigation Evidence

Investigation notes: Architecture facts, EV-1, EV-3. Architecture review ARCH-REV-001 and its probes (`evidence/architecture-review/`).

## Intended Change

The node lists its gateway's https addresses, each carrying the node's certificate fingerprint. The page shows them. A node that gets such an address connects only when that certificate answers.

## Change Scope (Mandatory)

- In scope: UC-001 to UC-004. The gateway's address list, the MCP client's connection, the gateway page, docs
- Derived consumers: Key Vault's Sharing tab uses the moved address list; its output stays the same
- Left alone: what network admission accepts (it only gains a question others can ask), token, node access gate, https port, certificate storage; Key Vault's client except one shared hash function; MCP server forms, import, storage and GraphQL
- Follow-ups: FU-001, FU-003

## Terminology

- Fingerprint: SHA-256 of the node certificate's DER bytes, base64url, 43 characters. As in the vault access key.

## Use Cases And Production Paths (Mandatory)

| UC ID | Status | Current Path | Target Path | Spine IDs |
| --- | --- | --- | --- | --- |
| UC-001, UC-002 | Changed | Panel -> window address -> one row | Panel -> node lists its addresses -> rows -> pick -> config -> copy | DS-001 |
| UC-003 | Changed | MCP client -> http -> admission -> token -> tool | MCP client -> https, certificate checked -> admission -> token -> tool | DS-002 |
| UC-004 | Passing through | As UC-001 | First row, picked at first, not waiting for the node's list | DS-001 |

## Relevant Supplemental Task Artifacts

`evidence/poc-https.mjs`, `pin-check.mjs`, `pinned-fetch-connector.mjs`, `poc-https.out` (EV-3). Prototype, not product code.

## Task Design Health Assessment (Mandatory)

- Change posture: `Feature`
- Current design issue found: `Yes`, small: a node's https address list sits in `key-vault/`, though it is about the node's https port. A second user now needs it
- Structural triggers: duplicated policy. Response: move the list to `node-https/`; one function for the fingerprint, which is computed in two places today and would be in three
- Deliberate deviations: `pinned-fetch` does not reuse `requestSharedVault`. That is one bounded JSON request per socket; MCP needs a `fetch` with streams and reused connections. The shared rule (the fingerprint) has one owner
- Root cause classification: `File Placement Or Responsibility Drift`
- Refactor needed now: `Yes`, the move and the shared function
- Deferrals: none

## Data Contract

### Gateway address

```text
https://192.168.2.158:29695/mcp/gateway#cert-sha256=<43 characters>
```

- Everything before `#` is the ordinary address. The part after `#` stays in the connecting node; HTTP never sends it.
- It is not a secret. It is the only place where the fingerprint travels.
- An MCP server entry stores it as its `url`, unchanged.

| Address in an MCP server entry | Meaning |
| --- | --- |
| No `#cert-sha256=` part | As today |
| `https` with a valid part | Only this certificate is accepted. A public certificate does not count |
| Malformed part, or on `http` | Refused before connecting |

### `GET /rest/mcp-gateway/addresses?address=<the window's node address>`

Owner route, by the existing prefix rule. The parameter is the one Key Vault's Sharing uses. It says how the owner reaches the node; the port comes from it only in a container (rule 1).

| Field | Meaning | Written By | Read By |
| --- | --- | --- | --- |
| `addresses[].reach` | `docker-same-computer`, `local-network`, `private-network` | `mcp-gateway-addresses.ts` | Panel |
| `addresses[].url` | Gateway address as above | same | Panel |
| `localNetworkRefused` | The node has a local network and does not accept it | same | Panel |

```json
{ "addresses": [
    { "reach": "docker-same-computer", "url": "https://host.docker.internal:29695/mcp/gateway#cert-sha256=…" },
    { "reach": "local-network", "url": "https://192.168.2.158:29695/mcp/gateway#cert-sha256=…" },
    { "reach": "private-network", "url": "https://100.127.30.107:29695/mcp/gateway#cert-sha256=…" } ],
  "localNetworkRefused": false }
```

Local network not allowed: no `local-network` entry, `localNetworkRefused: true`. A node in a container opened at a loopback address: `addresses: []`, `false`. Opened at its Tailscale address: one `private-network` entry, because that node accepts every arrival.

### Data Contract Validation

| UC ID | Flow Step | Served? |
| --- | --- | --- |
| UC-001, 002 | Page shows, picks, copies | Yes, EV-3 for the copied form |
| UC-001 | Import, store, connect | Yes, EV-3: stored unchanged |
| UC-003 | Right, wrong, missing fingerprint; wrong token | Yes, EV-3 |
| UC-004 | Works without this answer | Yes |

- Shown to the user: in the message that carried SR-004.

## Persisted Data / State Transition Decision

`Directly Usable — No Migration`. The stored `url` is free text. Entries without the part behave as today. The certificate is created when missing, and an existing one is used.

## Data-Flow Spine Inventory

| Spine ID | Scope | Use Case(s) | Start | End | Governing Owner | Why It Matters |
| --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary End-to-End | UC-001, 002, 004 | Panel opens | Address or config on the clipboard | `McpGatewayPanel.vue`; the list: `mcp-gateway-addresses.ts` | What the user sees and copies |
| DS-002 | Primary End-to-End | UC-003 | A node connects to an MCP server entry | Tool result | `http-managed-mcp-server.ts` | Where the token is sent |

- DS-001: `Panel -> GET /rest/mcp-gateway/addresses -> mcpGatewayAddresses -> NodeCertificate.ensure + NodeNetwork -> nodeHttpsAddresses -> withCertificateFingerprint -> Panel rows -> picked address -> config -> clipboard`
- DS-002: `HttpManagedMcpServer.createClientSession -> pinnedFetchFor(url) -> SDK transport -> TLS -> fingerprint compared -> request with token -> node https port -> McpGatewayAccessGate -> tool -> result`

## Spine Narratives

DS-001: the page shows the window's own row at once and asks the node for the rest. The node makes sure it has a certificate, takes its network report, drops what the gateway would refuse, and returns finished addresses.

DS-002: when an MCP server entry's address names a certificate, the client gives the SDK a `fetch` whose every new connection is checked after the handshake and before undici gets the socket. So no byte of a request, the token included, reaches another computer. Reused connections were checked when they opened.

## Ownership Map

```text
autobyteus-ts/src/node-certificate/certificate-fingerprint.ts (planned)
- Decides: how a fingerprint is computed, and how an address carries one
- Exports: certificateFingerprint(der), withCertificateFingerprint(url, fingerprint), certificateFingerprintOf(url)
  The last returns null without the part and throws when it is malformed or not on https

autobyteus-ts/src/tools/mcp/server/pinned-fetch.ts (planned)
- Decides: whether a new connection reaches the named node
- Creates: one undici Agent per MCP session; close() ends it
- Its fetch rejects with OtherNodeAnsweredError itself, not with "fetch failed" around it, so the message arrives
  at connect and on a tool call in an open session

autobyteus-ts/src/tools/mcp/server/http-managed-mcp-server.ts (existing, modified)
- After: passes that fetch to the SDK transport when the address names a certificate, and registers its close before
  the transport's, so it runs last

autobyteus-server-ts/src/node-https/node-https-addresses.ts (moved from key-vault/sharing-addresses.ts)
- Decides: a node's https addresses by reach. Same rules and output

autobyteus-server-ts/src/mcp-gateway/mcp-gateway-addresses.ts (planned)
- Decides: which of them the gateway accepts, and their full form

McpGatewayPanel.vue (existing, modified)
- Decides: which address is picked
```

## Existing Capability / Subsystem Reuse Check

| Need | Existing Holder | Decision |
| --- | --- | --- |
| https addresses by reach | `key-vault/sharing-addresses.ts` | Reuse, moved |
| Certificate and its fingerprint | `NodeCertificate.ensure()` | Reuse |
| Hash of a certificate | `node-certificate.ts`, `shared-vault-https.ts`, same line twice | Extract |
| Checked TLS connection for `fetch` | None; `buildConnector` from undici does the TLS | Create |
| Local network accepted? | `NetworkAdmission`. `NodeNetwork.localNetwork.allowed` is only the Phone Setup answer; `AUTOBYTEUS_ALLOWED_CLIENT_NETWORKS` accepts networks too (CR-001) | Extend: admission answers it |

## Rules For `mcp-gateway-addresses.ts`

1. Address given to `nodeHttpsAddresses`:
   - Outside a container: `http://<host of the window's address>:<listen.port>`. The node knows its port, so an https window gets the same rows. Without a known `listen`: no addresses.
   - In a container: the window's address, because only it has the published port. An https one there gives no addresses: another certificate answers at it.
2. Report given to it: only what the gateway answers. of the local-network addresses, those for which admission says yes (next section), whatever `localNetwork.allowed` says; `vpnAddresses` empty; outside a container also without the local-network and Tailscale addresses the server does not listen on (`listensOn`).
3. Keep the reaches `local-network` and `private-network`, and `docker-same-computer` only on macOS. `same-computer` is the page's own first row; `https` is an address behind another certificate.
4. Add `/mcp/gateway`, then the fingerprint.
5. `localNetworkRefused` = not in a container, the server listens on at least one local-network address, and admission says no for every one of them. So allowing it in Phone Setup always brings the row, and the line never shows beside a local-network row.

The Docker row, by computer:

| The node runs on | A container's connection arrives as | Row |
| --- | --- | --- |
| macOS | This computer (EV-1, EV-3) | Yes |
| Linux | The container's bridge address: refused, 403 (review probe MP-1) | No |
| The Windows app (node in WSL) | Not tested | No |

`McpGatewayAddresses` gets this as a value, `dockerArrivesAsThisComputer`, set in the composition root from `process.platform === "darwin"`. Admission does not change. Key Vault keeps its row everywhere: its two reads skip admission.

## What Admission Answers

`NetworkAdmission` gets one read-only question. Which connections it admits does not change.

```ts
/** Whether this node accepts computers of the local network that `localAddress`, an address of this computer, is on. */
acceptsNetworkOf(localAddress: string): Promise<boolean>
```

- The network is the subnet in `NetworkAdmissionFacts.localNetwork.subnets` that contains the address. No such subnet: no.
- Yes when the owner allowed the local network, or when a network from `AUTOBYTEUS_ALLOWED_CLIENT_NETWORKS` overlaps that subnet.
- **A listed network that covers only part of the subnet counts as yes.** The owner chose which computers get in, and for those the address works. "This node doesn't accept your local network" would be untrue. A computer outside the listed part is refused with today's 403.
- Each address is judged by its own subnet, so a computer on two local networks shows only the accepted one.
- It reads the facts again before it answers (`refresh()`), so a network that was just allowed or just changed counts. The page asks only when it opens.
- The VPN in use needs no part here: its accepted ranges never contain a local subnet (`vpn-facts.ts`, the holes).
- The overlap of two networks is a function beside `createIpNetworkSet` in `node-access/domain/ip-network.ts`.

`mcp-gateway-addresses.ts` gets the question as a function argument from the composition root, where admission already is. Phone Setup and Key Vault keep reading `allowed`: Phone Setup asks about its own permission, and Key Vault does not use it.

## Pinned Connection

```ts
const connect = buildConnector({ rejectUnauthorized: false, maxCachedSessions: 0 });
new Agent({ connect: (options, callback) => connect(options, (error, socket) => {
  // compare certificateFingerprint(peer certificate) here; on a mismatch destroy the socket and call back with an OtherNodeAnsweredError
}) });
const fetch = (input, init) => undiciFetch(input, { ...init, dispatcher }).catch((error) => {
  throw error.cause instanceof OtherNodeAnsweredError ? error.cause : error;
});
```

- `rejectUnauthorized: false` appears only in this file, and the comparison always follows it. A missing certificate is a mismatch.
- `maxCachedSessions: 0`: every connection does a full handshake, so the certificate is always there to compare.
- `close()` ends the agent with undici's `destroy()`, not its `close()`: that one waits for a pending connect, about 10 s when the other computer does not answer, and stopping an agent or saving the entry waits with it (CR-002). The MCP transport is closed first and has ended its requests by then.
- Without the part in the address, no custom `fetch` is given: today's path, unchanged.

## Ownership Overlap Check (Mandatory)

| Pass | Item | Owners | Verdict | What Changes |
| --- | --- | --- | --- | --- |
| 1 | Address list | Key Vault, gateway | One owner | Moved to `node-https/` |
| 1 | Fingerprint | `NodeCertificate`, vault client, MCP client | One owner | Extracted |
| 1 | "Is it the right node?" | Vault client, MCP client | Separate owners | The vault also accepts a public certificate (779 C6); MCP with a fingerprint does not |
| 1 | Accepted networks | Admission, address list | One owner | Corrected in pass 2 |
| 2 | Accepted networks | Admission (`allowed` and the configured networks), address list (`allowed` only) | One owner: admission | The list asks `acceptsNetworkOf` instead of reading `allowed` (CR-001) |
| 3 | - | - | Nothing new | - |

## Dependency Rules

| From | To | Allowed / Forbidden |
| --- | --- | --- |
| `http-managed-mcp-server.ts` | `pinned-fetch.ts` | Allowed |
| `pinned-fetch.ts`, `shared-vault-https.ts`, `node-certificate.ts`, `mcp-gateway-addresses.ts` | `certificate-fingerprint.ts` | Allowed |
| `key-vault.ts`, `mcp-gateway-addresses.ts` | `node-https/` | Allowed |
| `mcp-gateway/` | `key-vault/` | Forbidden |
| `node-https-addresses.ts` | `remote-access/domain/models.ts` (type only), `server-addressing/ip-address-ranges.ts` | Allowed |
| `mcp-gateway-addresses.ts` | `server-addressing/listen-address.ts` (`listensOn`), `remote-access/domain/models.ts` (type only) | Allowed |
| `mcp-gateway-addresses.ts` | `NetworkAdmission` (import) | Forbidden: it gets the one question as a function |
| `mcp-gateway-addresses.ts` | `NodeNetwork.localNetwork.allowed` (reading it) | Forbidden: that is only one of admission's two ways |
| `autobyteus-ts/src/node-certificate/` | Any other folder of the package | Forbidden: it stays a leaf |
| Web | Building or reading the `#cert-sha256` part | Forbidden: it only shows and copies |

Module cycles: the review ran `check:module-cycles` with this plan and `node-certificate/` as a folder: no new pair. `node-https/` joins the server's existing large folder group through the type-only import; accepted, because it makes no file cycle and the imported file imports nothing. The placement in `utils/` was dropped: `utils/gemini-helper.ts` already imports `secrets/`.

`mcp-gateway-addresses.ts` gets the certificate, the network report, `listen` and the Docker value as arguments from the composition root. The one `NodeCertificate` already created by `composeVaultSharing` is passed on; no second one.

## Target Subsystem / Folder / File Mapping

| Path | Change | Responsibility |
| --- | --- | --- |
| `autobyteus-ts/src/node-certificate/certificate-fingerprint.ts` | Add | Above |
| `autobyteus-ts/src/tools/mcp/server/pinned-fetch.ts` | Add | Above |
| `autobyteus-ts/src/tools/mcp/server/http-managed-mcp-server.ts` | Modify | Above |
| `autobyteus-ts/src/secrets/shared-vault-https.ts` | Modify | Use `certificateFingerprint` |
| `autobyteus-server-ts/src/node-https/node-certificate.ts` | Modify | Use `certificateFingerprint` |
| `autobyteus-server-ts/src/key-vault/sharing-addresses.ts` | Rename/Move | To `node-https/node-https-addresses.ts`, `nodeHttpsAddresses` |
| `autobyteus-server-ts/src/key-vault/key-vault.ts` | Modify | Import |
| `autobyteus-server-ts/src/mcp-gateway/mcp-gateway-addresses.ts` | Add | Above |
| `autobyteus-server-ts/src/node-access/services/network-admission.ts` | Modify | `acceptsNetworkOf`; the snapshot keeps the local subnets |
| `autobyteus-server-ts/src/node-access/domain/ip-network.ts` | Modify | Whether two networks overlap |
| `autobyteus-server-ts/src/api/rest/mcp-gateway-token.ts` | Rename/Move | To `mcp-gateway.ts`; add the addresses route |
| `autobyteus-server-ts/src/api/rest/index.ts`, `compositions/node-access-composition.ts`, `compositions/build-studio-server.ts` | Modify | Wiring |
| `autobyteus-web/components/tools/McpGatewayPanel.vue` | Modify | Rows, pick, config, the two lines |
| `autobyteus-web/localization/messages/{en,zh-CN}/tools.generated.ts` | Modify | Texts below |
| `autobyteus-web/utils/mcp/mcpGatewayAddresses.ts` and its spec | Remove | Made for SR-003; the node builds the list now |
| `autobyteus-server-ts/docs/modules/mcp_gateway.md`, `docs/design/node_access_model.md` (NA-10: when the certificate is created; the scenario rows below), `autobyteus-web/docs/tools_and_mcp.md` | Modify | Use from another node; the new route; both pages say the panel lists tools, which it does not |

Scenario rows for `node_access_model.md`, with the next free numbers:

| Who | Credential | Request | Result |
| --- | --- | --- | --- |
| Another node on an accepted network | Gateway token | `/mcp/gateway` over node TLS | Works, as over http |
| The same on a network not accepted | Gateway token | Same | 403 `NODE_NETWORK_REFUSED`: node TLS opens nothing for the gateway |
| The same without or with a wrong token | None or wrong | Same | 401 `MCP_GATEWAY_TOKEN_REQUIRED` |
| A node whose copied address is answered by another certificate | Gateway token held locally | Connect, or a tool call in an open session | No request and no token sent |

Tests: `certificate-fingerprint`, `pinned-fetch` and `http-managed-mcp-server` against real TLS servers (AC-005 at connect and on a tool call in an open session; AC-006; closing while an event stream is open); `mcp-gateway-addresses` for macOS, Linux, WSL, a container, an https window, a loopback-only server, a local network accepted only by the setting; `acceptsNetworkOf` for allowed, listed, listed in part, neither, and two local networks; closing while the connect is pending; the route; Key Vault's address list, which has no test today: write it before the move, so "same output" is guarded; Key Vault's existing sharing and node-https tests unchanged in what they expect; the panel spec, whose API mock must answer by path.

## The Page

```text
Endpoint
(o) For this computer                                        [Copy]
    http://127.0.0.1:29695/mcp/gateway
( ) For Docker on the same computer                          [Copy]
    https://host.docker.internal:29695/mcp/gateway#cert-sha256=er_cw…
( ) For your local network                                   [Copy]
    https://192.168.2.158:29695/mcp/gateway#cert-sha256=er_cw…
( ) For your private network                                 [Copy]
    https://100.127.30.107:29695/mcp/gateway#cert-sha256=er_cw…
The https addresses are for other AutoByteus nodes.
```

- The card keeps its frame, colors and place. Native radio buttons in a `fieldset` whose `legend` is "Endpoint". With one row there is no radio button and no https line.
- The part from `#` is shown in gray, cut to one line with an ellipsis. Copy and the config always hold the whole address.
- The config follows the picked row. The token placeholder stays. "Copied" shows only on the pressed button.
- The first row shows at once. A failed request adds nothing and shows no error.
- `localNetworkRefused`: one line with a link to `/nodes?nodeTab=phoneSetup`.

| Key (`tools.components.tools.McpGatewayPanel.`) | English | Chinese |
| --- | --- | --- |
| `address_this_computer` | For this computer | 用于本机 |
| `address_docker_same_computer` | For Docker on the same computer | As Key Vault's text |
| `address_local_network` | For your local network | As Key Vault's text |
| `address_private_network` | For your private network | As Key Vault's text |
| `https_for_nodes` | The https addresses are for other AutoByteus nodes. | https 地址用于其他 AutoByteus 节点。 |
| `local_network_not_allowed` | This node doesn't accept your local network yet. | 此节点尚未允许本地网络访问。 |
| `allow_in_phone_setup` | Allow it in Phone Setup | 在手机设置中允许 |
| `configure_external_clients` (changed) | Pick the address for where the client runs, then copy it or the JSON below. The tools come from your configured MCP servers. | 按客户端所在位置选择地址，然后复制该地址或下面的 JSON。工具来自已配置的 MCP 服务器。 |

Message when another node answers, shown where a failed connection shows today: "Another computer answered at this address. Copy the address again from the node's MCP Gateway page."

## Docs: "Use it from another node"

1. On the node that has the tools: MCP Servers -> MCP Gateway, pick the address, Copy JSON.
2. On the other node: MCP Servers -> Bulk Import, paste, replace the placeholder with the first node's gateway token, import, then Discover tools.
3. Both nodes need a version with this feature.
4. If the page says the local network is not accepted: allow it in Phone Setup, or list it in `AUTOBYTEUS_ALLOWED_CLIENT_NETWORKS` and restart the node.
   A Docker node on the same Linux computer: add Docker's network to `AUTOBYTEUS_ALLOWED_CLIENT_NETWORKS` on the node that has the tools, then use the local-network address.
5. A program that is not AutoByteus refuses the node's certificate. On another computer it can use `http://<address>:<port>/mcp/gateway`; over a local network that is not encrypted.

## Legacy Removal Policy, Removal Plan And Compatibility

Removed: the web's address rules from f83a55219e; the old paths of the two moved files. No compatibility path: `None`. An address without a fingerprint is not a legacy form: it is every other MCP server.

## Change Sequence

Test of Key Vault's address list; shared function and moves, with Key Vault's tests green; client; server route; page; docs.

## Key Tradeoffs

- The address is long. The other choice was a new field in the form, the import, storage and the API, and two things to copy.
- A node with a new certificate (its data folder was deleted) needs its address copied again, as with a vault access key.

## Risks

- Once the certificate exists, the port answers TLS. With Key Vault sharing off, its two shared reads can then be reached over TLS without network admission and are refused by that owner. This is today's state after sharing was turned on and off once, but more nodes will be in it. Confirmed by the review: 401 without a valid access key, 403 with one, before any key is read.
- AC-002 needs a test-owned virtual machine with a bridged network card, not Ryan's Linux node.

## Design Walk (Mandatory)

| Walk | Result | What Failed And What Changed |
| --- | --- | --- |
| UC-001 allowed / refused / no network | Pass | - |
| UC-001 in the window of a node on another computer | Pass | Its own http row and its https rows |
| UC-001 in an https window | Fixed | The node takes its port from `listen` (AR-003). Not allowed, then allowed: the row appears |
| UC-001 on a server that listens on loopback only | Fixed | No local or private network row and no "Allow" line. On macOS the Docker row stays: Docker reaches loopback |
| UC-001, local network accepted by the setting only | Fixed | The list read one of admission's two ways and said "not accepted"; it now asks admission (CR-001) |
| UC-001, only part of the local network listed | Fixed | Row, no line |
| UC-003, the agent stops or the entry is saved while the other computer is asleep | Fixed | Waited about 10 s; `destroy()` (CR-002) |
| UC-002 on macOS | Pass | - |
| UC-002 on Linux | Fixed | The row led to a 403; left out, docs say what to do (AR-002) |
| UC-002 on the Windows app | Fixed | Untested, so left out |
| A Docker node's own window | Fixed | At loopback: no https row. At its Tailscale address: one, and it is true (AR-006) |
| UC-003 right / other node / wrong token / refused network | Fixed | "fetch failed" said nothing; own message, at connect and on a tool call (AR-004) |
| UC-003 with http plus a fingerprint | Fixed | Would have sent the token unencrypted; refused |
| UC-004 with a failed request | Pass | - |
| Key Vault sharing | Pass | Same list, same hash |

## Guidance For Implementation

- SR-007 changes only: `network-admission.ts`, `ip-network.ts`, `mcp-gateway-addresses.ts`, `node-access-composition.ts`, `pinned-fetch.ts`, their tests, and the lines in `mcp_gateway.md` that name when an address is listed. The page does not change.
- Start from `evidence/pinned-fetch-connector.mjs`; it is a prototype and trusts its input.
- The token must never reach a log or an error message; the fingerprint may.
- Isolated data and test nodes only, never Ryan's nodes, containers or MCP servers.
