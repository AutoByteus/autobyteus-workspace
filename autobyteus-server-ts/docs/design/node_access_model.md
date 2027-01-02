# Node Access Model

The canonical model for who may reach an AutoByteus node and what proves it:
which networks a node accepts connections from, which credentials each kind of
client holds and how it gets them, which client kinds may use which endpoints,
and how every refusal looks. Read it before designing or reviewing any change
to a node's routes, WebSockets, request gate, pairing (phones, desktops, peers),
the desktop app's connection to nodes, the Docker launcher's published ports,
or any new client of a node.

This document holds the model, its reasons and the scenarios it must satisfy.
The module docs hold the mechanics and link here. Where the code does not yet
match the model, the gap is listed in
[Current State Versus Target](#5-current-state-versus-target). Every scenario in
[section 4](#4-scenario-contract) has a test that names its ID.

## 1. Vocabulary

Defined in the project [Glossary](../../../GLOSSARY.md#nodes): **node**, **node
ID**, **peer**, **client address**, **allowed host**, **allowed origin**,
**allowed local network**, **way to connect**, and the words below, which this
model introduces.

- **Credential**: the secret a client presents to a node; the node keeps only
  its hash (a peer proves itself with a signature instead, NA-9). One word for every kind; the
  UI says "access code" (the setup code travels inside it, autobyteus-661) and "pair", never a second word for the same thing.
- **Credential kinds**:
  - **Owner credential** (`own_…`): a desktop's, one per desktop per node; full
    authority over the node. The **launch credential** is the owner credential
    the desktop app creates each time it starts its own node; it is never
    stored.
  - **Phone credential** (`mra_…`): a paired phone's.
  - **Node key** (autobyteus-661): each node's own Ed25519 key pair
    (`<data>/remote-collaboration/node-key.pem`, mode 0600); its private half
    never leaves the node and signs each request to a peer; a peer keeps its
    public half.
  - **Memory sync source credential** (`mhub_…`): a memory sync source's.
- **Setup code**: a one-time code a desktop exchanges for an owner credential.
  It is readable only on the node's own computer, or created by a desktop that
  is already an owner.
- **Pairing grant** (autobyteus-661): a one-time grant a node's owner makes
  for one pair from one node the same app controls (`forNodeId`; 10 minutes, in
  memory). A pair without a grant waits for the owner's Accept.
- **Network admission**: whether a node accepts a connection, by where it
  arrived (NA-3).
- **Client identity**: what the gate established for a request: owner
  (credential ID), phone (device ID), peer (node ID), vault client (grant ID) or memory sync source
  (credential ID; the hub binds a credential to its source on the first batch).
- **Exempt endpoint**: an endpoint a client needs before it can hold a
  credential (NA-6).

## 2. The Gate: Five Checks, In Order

Every HTTP request and WebSocket upgrade to a node's main port meets one gate.
Each check runs only if the one before it passed; the first refusal ends the
request before any handler runs.

| Order | Check | Question | Refusal |
| --- | --- | --- | --- |
| 1 | Host rule | Is the request addressed to one of this node's names? | 403 `REMOTE_ACCESS_HOST_REFUSED` |
| 2 | Origin rule | If a browser sent it, is the page's origin allowed? `Origin: null` is allowed only on an application page route ([Application pages](#application-pages)) | 403 `REMOTE_ACCESS_ORIGIN_REFUSED` |
| 3 | Network admission | Accepted network, or one of the two direct TLS shared reads (NA-3)? | 403 `NODE_NETWORK_REFUSED` |
| 4 | Credential | Does it carry a valid credential, and of which client? | 401 `NODE_CREDENTIAL_REQUIRED` / `NODE_CREDENTIAL_INVALID`; phone-specific 403 codes as before |
| 5 | Route permission | May this kind of client use this endpoint? | 403 `NODE_ROUTE_NOT_PERMITTED`; a phone on another WebSocket: `PHONE_ACCESS_ROUTE_REFUSED` |

The gate decides every request, WebSocket upgrades included. A refused upgrade is answered with its HTTP status and never upgraded, except on the node's gated `/ws/*` routes, where it is accepted and closed with 4401 (credential) or 4403 (the others) before any handler runs, so the client can tell the reason. The
MCP gateway (`/mcp/gateway`) is a tool endpoint with its own token; it applies
checks 1–3 the same way and its token as check 4 (NA-12).

### Application pages

An installed application's page runs in an opaque origin (autobyteus-39): Studio loads it in an iframe with
`sandbox="allow-scripts allow-forms allow-modals"`, and the node sends `Content-Security-Policy: sandbox allow-scripts
allow-forms allow-modals` with everything it serves for a page (its assets, its backend route responses, and the icon
route). So its requests carry `Origin: null`, and the desktop still attaches the owner credential to them.

- **Application page path:** `/application-pages/<applicationId>/<pageToken>`. The page's assets
  (`/rest/application-pages/…/assets/*`), its backend gateway routes (`…/backend/{queries,commands,graphql,routes/*}`), its
  computer list (`…/computers`), its required extensions (`…/required-extensions`) and its four WebSockets (`/ws/application-pages/…/backend/notifications`,
  `…/backend/routes/*`, `…/agent-communication/*`, `…/computers/:computerId/desktop`) live only there. The computer list
  and screen are the owner's and, through the phone page pass, a paired phone's (NAS-70, NAS-71; autobyteus-986). Studio gets the path from `GET /rest/applications/:applicationId/page` (`{ pagePath, entryAssetPath }`)
  and builds the iframe src and the bootstrap transport from it. The descriptor gives an owner the page token and a paired
  phone its phone page pass (autobyteus-781).
- **Application page token:** `base64url(HMAC-SHA256(processSecret, applicationId))`, 43 characters; the secret is made at
  process start and never stored or logged, so a restart makes new tokens (`ApplicationPageTokens`). It is not a credential:
  the owner credential is still required (NA-1). It tells the application's own page from every other `null`-origin
  content (previewed HTML files, extension pages, another application's page), which cannot know it.
- **Phone page pass (autobyteus-781):** a phone's page is an iframe in the node's `/mobile` page, and an iframe cannot add
  the phone's `Authorization` header to its requests. So a phone's page path carries `pp.<deviceId>.<mac>` in the token's
  place, with `mac = base64url(HMAC-SHA256(processSecret, "phone-page-pass\0" + applicationId + "\0" + deviceId))`. It
  is a credential form of its own: the gate reads it only on an application page route (the route pattern matched,
  `isApplicationPageRoute`), as one of the request's forms (with a header or a query credential beside it, two forms:
  401 `NODE_CREDENTIAL_INVALID`), and the phone credential's own check decides its device (paired, not revoked, Phone
  Access on; `PhoneCredentialVerifier.verifyDevice`), so a revocation or Phone Access turned off ends it at once. The
  pass names one phone on one application's page routes for this process's life: on another application's page path, or
  tampered, it is no credential form (401 `NODE_CREDENTIAL_REQUIRED`), and anywhere else it is only a path. The route
  permissions then apply as to the phone credential. `ApplicationPageTokens` is
  its only parser.
- **The rule:** the origin hook and the CORS grant make one decision (`node-access-plugin.ts` with
  `application-page-origin.ts`): `Origin: null` is admitted only when the request matched an application page route pattern,
  or, for `OPTIONS`, when its path is under `/rest/application-pages/` or `/ws/application-pages/` (a preflight is answered
  before a specific route runs, and never runs a handler). Every page route then checks the token in its own hook: a wrong
  token is 404 `APPLICATION_PAGE_NOT_FOUND` before any handler runs, and a WebSocket is not upgraded. An upgrade the gate
  already refused keeps the gate's close code. The page's `ui/` files (its document, scripts and other assets under
  `…/assets/`, and the catalog's copies under `/rest/application-bundles/`) are sent with `Referrer-Policy: no-referrer`
  (`sendApplicationUiAsset`), so a request the page's document makes elsewhere does not send its path (token or pass) on
  (NA-8). The page's backend answers (`…/backend/*`) are data, not documents, and carry no such header.
- **Left as accepted:** the page can still cause no-cors GET loads or navigations to node URLs, which carry the owner
  credential and no Origin. It cannot read the answers, as with a previewed HTML file (NAS-17).

### Shared key reads

A **vault client** is a node trusted to read every shared keyring. It is not
a paired peer or an owner. The two reads are `GET /rest/vault/shared/keyrings`
and `POST /rest/vault/shared/read`. The list gives organizations and key
availability, never a value. A read names `keyring` and `organizationId` and
returns one key, or 404 if the organization or its key is gone. Only those registered method/route pairs
over the node's **own TLS** skip client-network admission. Host, origin,
credential, route and sharing checks remain. No WebSocket qualifies.
Forwarded HTTPS needs normal admission and `x-forwarded-proto: https`.
A plaintext client must not send a grant. Enabling sharing does not allow
the local network for other requests.

The owner enables sharing (off by default) and creates a grant. The vault
access key combines a random 32-byte secret and the node certificate's
fingerprint. The owner sees it once; the issuer retains a hash of the secret.
The client's HTTPS transport checks the fingerprint or a publicly valid
certificate for the address **before** sending the secret. The fingerprint
stays client-side. A connected node stores its grant encrypted. See
[Key Vault](../modules/secret_management.md#sharing-and-connection) for
cache, revocation and outage semantics.

### MCP gateway over node TLS

Another node uses `/mcp/gateway` over the node's own TLS under the same rules as
over http: network admission and the gateway token. TLS opens nothing for the
gateway. Its copied address names the node's certificate
(`#cert-sha256=<fingerprint>`); the connecting node compares it on every new
connection **before** sending a request or the token. See
[General MCP Gateway](../modules/mcp_gateway.md#addresses-for-other-nodes).

## 3. Rules

| Rule | Statement | Why |
| --- | --- | --- |
| NA-1 | **No credential, no access.** Every endpoint of a node's main port needs a valid credential, whatever network the request came from, this computer included. Only the exempt endpoints (NA-6) answer without one. | A network is not proof of who is calling: anyone on the same Wi-Fi, any program on the computer, and anything forwarded by Tailscale Serve (which arrives from this computer) would otherwise be trusted. |
| NA-2 | **Deny by default.** An endpoint added later needs a credential without anyone listing it, and it is the owner's: a new REST route, WebSocket or GraphQL operation is closed to phones until the phone list names it (NA-7). | Security must not depend on remembering to protect a new route. |
| NA-3 | Exception: the two [shared key reads](#shared-key-reads) over direct node TLS bypass network admission only. **Network admission comes first, by the client address.** A node that sees real client addresses (not in a container) accepts a connection whose client address is: this computer (`127.0.0.0/8`, `::1`, or the client address equals the connection's own local address: this computer reaching one of its own addresses, phone-setup-lan-self-admission); a Tailscale address (`100.64.0.0/10`, `fd7a:115c:a1e0::/48`) arriving on one of this computer's Tailscale addresses; inside the subnet of the local network this computer is on, only while the owner allowed that network (allowed local network); or inside a network listed in `AUTOBYTEUS_ALLOWED_CLIENT_NETWORKS`; inside the accepted ranges of the VPN a routed network provider (Your VPN, autobyteus-736) uses, while it is in use (the private ranges routed through that VPN's interface: never another interface's own network or a subnet routed through another interface (whether or not the routes can be read), a public range or `0.0.0.0/0`; during a provider switch the old VPN's ranges stay accepted until the switch ends); a connection the network provider's program hands over on the node's caller socket (autobyteus-661: a Unix socket in the data folder, on Windows a named pipe; the network proved its machine, which the request then carries) is admitted too. The destination address alone never admits (the operating system accepts a packet for any of its addresses on any interface) — "this computer" is decided by the client address being this computer's own, not by which of its addresses the request reached. Everything else is refused, the exempt endpoints included. Admission is never a substitute for a credential (NA-1). | No new party is trusted: a local program, or anything it forwards (NAS-14), already reaches the node as this computer over loopback, and a remote device cannot complete a TCP connection with this computer's own address as its source (the reply is delivered locally, not to it). A phone's credential travels unencrypted over plain `http://` on Wi-Fi; refusing networks the owner did not allow (a café, a hotel) means it is never sent there, and strangers cannot even probe the node. Tailscale is encrypted and only the owner's devices reach it. Your VPN's ranges are accepted only after the owner chose that VPN (Use this network), only while it is connected, and only for private addresses the VPN itself routes, so a Wi-Fi the owner did not allow stays refused even under a full-tunnel VPN; credentials still apply. |
| NA-4 | **A node in a container is limited by where its port is published.** Inside a container the arrival address cannot tell this computer from the local network, so admission accepts every arrival and the launcher publishes the port on this computer and, when one of this computer's network interfaces has it (the Tailscale CLI names it also while Tailscale is off), on the computer's Tailscale address; `--allow-local-network` publishes it on every address. | Measured: a container sees host and LAN requests from the same address. |
| NA-5 | A vault client receives a vault access key created by the owner in Key Vault → Sharing. **Each client kind gets its credential one way.** The desktop app's own node: a launch credential, created at each start and handed to the node privately. An evaluation instance a node starts (autobyteus-927): a launch credential that node creates for it and hands it the same way. Another node (Docker, remote): an owner credential, once, for a setup code, which travels inside an **access code** (autobyteus-661: `abps_` + base64url of `{nodeId, address, otherAddresses?, setupCode, expiresAt}`; `address` is the default one, `otherAddresses` (autobyteus-944) the node's other accepted local-network ones, at most 8 and left out when none; the app checks the node and the expiry before it connects). When a node is added (Add node, Control on a found row), the setup code is sent only to an address the code names: a found row's address is announced by anyone on the network. A "Needs connecting" row sends it to its own address, which the owner put into his list himself (autobyteus-944 DEC-007). A setup code is created on demand, whatever the node's owners: on the node's own computer through its local control socket (`<data dir>/node-access/local-control.sock`, mode 0600; Windows: a current-user named pipe), which `autobyteus-docker access-code <node>` and the node-access CLI (`access-code`) use, or by an existing owner desktop (Create access code, shown only when the node has an address another computer reaches: its private-network address, or a VPN, Tailscale or allowed local-network address the node really listens on, never loopback). A phone: by pairing (QR), or, just added to the node's own VPN, by the pairing link of `added-phone` (NA-6, autobyteus-945). The local control socket also starts the node's VPN for the cloud command (`vpn-start`) and answers its join code, which is a way onto the network and no credential of the node. The same socket accepts `application-install` with one absolute built folder path. Only the local account can ask; it issues no credential and installs no archive. A peer: by pairing (a grant from its owner, or the owner's Accept; autobyteus-661). A memory sync source: from the hub node's owner. | Each path is one step the owner takes once (or none); no credential is guessed or taken over by whoever comes first. |
| NA-6 | **Exempt endpoints** are only those a client needs before it holds a credential: `GET /rest/health`, `GET /rest/remote-access/status` (no secret), the phone page `/mobile` and its assets, the two exchanges (`POST /rest/remote-access/pairing-exchanges`, `POST /rest/node-access/setup-exchanges`), the pairing messages `POST /rest/remote/pair`, `/rest/remote/pair-accepted` and `/rest/remote/pair-rejected` and the identity question `POST /rest/remote/info` (autobyteus-661, listed before the peer routes), the two questions of a phone just added to the node's own VPN, `GET` and `POST /rest/remote-access/added-phone` (autobyteus-945), and CORS preflights. `info` answers `{nodeId, name}` only over the private network while the node is visible there, or on another connection while it is visible on its local network; otherwise it answers exactly as a server without the route. `added-phone` answers only a private-network connection of the provider that is on, whose device the owner added as a phone at most 30 minutes ago and which has not paired yet, while Phone Access is on: `GET` the node's name, `POST` an ordinary single-use pairing link at the node's private address; anyone else is answered as by a server without the route. Which device asks comes from the connection, never from the request. Each exchange accepts a valid, unused, unexpired code only; `pair` pairs only with a valid grant and otherwise waits for the owner's Accept; `pair-accepted` and `pair-rejected` are taken only for a request this node sent. Because `pair` is exempt, the asker's offered addresses are bounded: at most 8 are asked, at once, each within 5 s, all on the fixed identity route `GET /rest/remote-access/status`, and only the node ID in the answer is compared (autobyteus-661 CR-002 residual). | Without them no client could ever get a credential. |
| NA-7 | Only a vault client may use the two shared reads; it may do nothing else. All other Key Vault routes are owner-only. **Permissions by client kind.** Owner: every endpoint and every GraphQL operation except the shared key reads, the peer routes (`/rest/remote/*`) and the memory sync hub routes, which only peers and memory sync sources use. Phone: **the phone list and nothing else** (`src/api/security/phone-permissions.ts`, autobyteus-782): the REST routes, WebSocket routes and GraphQL queries and mutations the phone page uses. GraphQL is one endpoint, so its operations are checked at each root field, whatever alias, fragment or other field a request puts beside them; a refused field does not run. With that list a phone opens and continues runs, reads their files and changes, chooses models and runtime accounts, creates workspaces, starts and configures applications (autobyteus-781; a configuration save never sets or clears a secret; stop, reload and link trust stay the owner's, autobyteus-749), uses an application's page, including the list and screens of the computers that application's own agents created (autobyteus-986; no other computer of the node), reads what an application's required extensions are (autobyteus-72), dictates through `/rest/voice-input` (autobyteus-848; every `/rest/extensions*` route is the owner's), uses the node's desktop, and uses the node's computers as the Computers view does: it lists them, starts a kept one and watches or controls a ready one's screen (autobyteus-996, NAS-69). Everything else is the owner's: saved keys, settings, runtime sign-ins, definitions, skills, writing files, pairing and devices, node update, owner credentials, peers, extensions, application packages and the listing, Shared folders and, of computers, creating, stopping, restarting, editing, deleting and closing them, their access codes and the Computer Engine (an application's page on a phone still reaches only that application's computers). **A phone reads no file of AutoByteus itself:** of the node's data folder it reads only the content folders (the default workspace, memory, media, downloads, draft and received files, Projects and ad-hoc Tasks, skills and skill sources, agent, team and org definitions, agent and application packages, internal workspaces, computers' workspaces and each application's `workspace`), through any route, workspace, search or live view. Outside it, it reads nothing of the system's process information (`/proc` on Linux) or of a Docker or WSL node's server packages folder, where AutoByteus keeps its own secrets too (NAS-98; `src/node-files/phone-file-access.ts`). Peer: only `/rest/remote/*`. Memory sync source: only the memory sync hub routes. | Each kind reaches what it is for; what nobody wrote down as a phone's is the owner's. |
| NA-8 | **Credentials never leave their owner.** Not in URLs (except the browser WebSocket `access_token`, which the phone needs, and the phone page pass in a phone's application page path, autobyteus-781: it opens only that application's page routes for that phone, and pages send no referrer), never in logs, errors, page code or agent context. The desktop app keeps its credentials in its main process, encrypted at rest, and attaches them to the app window's requests itself; the in-app browser and the agents' browser get none. The phone's credential is kept by the node's own `/mobile` page (its storage in the app's WebView, or the browser) and sent as `Authorization: Bearer`. In the phone apps the page hands it to the app's media player for one playback over the shell bridge, which only the node's origin and main frame have (`playMedia`, autobyteus-574, autobyteus-642): the app keeps it in memory until the player closes, sends it only as that header to a file route of the same node's origin, follows no redirect, and never logs, stores or passes it in an Intent or URL. An [evaluation instance](../modules/evaluation_instances.md)'s credential (autobyteus-927) lies in one file for the calling agent's script, in the instance's folder, which is for this user only (0700): it opens only that instance, and it is deleted with it, as the instance's key database is. File tools are not closed for that file: the script has to read the credential, and a tested agent can read it anyway, since its sandbox leaves its own instance's folder open and without a sandbox it works with the user's rights (autobyteus-1050). | A credential that a page, a log or an agent can read is no longer secret. |
| NA-9 | **Peers sign, they do not send.** Two nodes pair once and each keeps the other's public node key (autobyteus-661); every request between them carries an Ed25519 signature with the sender's node key over the sender's and the receiver's node IDs, the timestamp (ms), a nonce, the method, the node route with its query (the path the receiving node sees: without a gateway's base path, such as `/autobyteus` in `https://gateway.example.com/autobyteus`) and the body's hash. A pair never replaces a key this node holds: a pair request for a peer with another key is refused, with or without a grant (Unpair first; the same key pairs again). A node accepts a request only when the sender's record has a key, it is the receiver, within ±300 s, not earlier than its own start, once per nonce, and, over the private network, from the paired machine; the gate checks the received body against the signed hash before any handler runs. A node ID alone proves nothing. The peer gateway checks that the request's `fromNodeId` is the authenticated peer. | A captured request reveals no secret and cannot be replayed; node IDs are public; a key stolen from one machine does not work from another over the private network. |
| NA-10 | Vault grants are shown once and hashed on the issuer. The node keeps its certificate and private key under `node-certificate/` with owner-only permissions. It creates them the first time they are needed (the owner turns Key Vault sharing on or makes an access key, or the MCP gateway panel has an https address to list) and never replaces them; from then on its port also answers https. **Secrets are random and stored safely.** Credentials and codes: at least 32 (codes 18) random bytes; nodes store hashes and compare in constant time; node keys and the MCP gateway token (which its owner must be able to copy) are stored with mode 0600; setup codes exist only as hashes in the node's memory; the desktop encrypts its store with the OS keychain. Codes are single-use: pairing codes 5 minutes, pairing grants 10 minutes, setup codes 30 minutes. A setup code is never written to a file or a log; it is shown only where it was asked for. | Guessing must be infeasible and a copied disk file must not be a credential. |
| NA-11 | Removing a vault grant refuses its next request. Clients refresh on demand after 60 seconds; a refusal clears cached keys. Network loss is not refusal, and a grant cannot recall values already obtained. **Every credential can be revoked from the owner's desktop.** Phones (Phone Setup), owner credentials (a node's connected desktops; "Disconnect" revokes the desktop's own), peers (Unpair forgets the peer's key on this node and tells the peer). A revoked credential is refused on the next request, and every open WebSocket of that client is closed at once (4403 with the revocation code): the gate keeps open sockets by client identity, and each credential's owner tells it when it revokes. A client does not reconnect a socket closed for a refused credential (4401, or 4403 with a revocation code; autobyteus-435). | Losing a device must not mean losing the node. |
| NA-12 | **Tool endpoints use their own credential the same way.** The MCP gateway needs its token from every client, this computer included. The token is the node setting `AUTOBYTEUS_MCP_GATEWAY_TOKEN` when set; otherwise the node creates one (`mcpg_…`) and keeps it for its owner, who sees it in the MCP gateway panel and can regenerate it. | Same reason as NA-1. |
| NA-13 | **One refusal shape.** HTTP: status and `{ code, message }`; WebSocket: close code and the code as reason. One log line per refusal with the code, the route (credentials redacted) and the client address. A client shows the message of a code it does not know. | Setups can be diagnosed without exposing secrets. |
| NA-14 | **Upgrades never fall back to the old rule.** After an update the desktop's own node and paired phones work with no step; every other node shows "Needs connecting" and every peer without a node key "Pair again" until the owner's one-time step. Nothing is served without a credential in the meantime. | A grace period would be the hole this model closes. |
| NA-15 | **The launch credential reaches no other program.** The desktop app hands it to its node in the node process's environment only; the node removes it from its environment before any other code loads, so agent runtimes, terminal shells, application workers and every other program the node starts never see it. A node hands an evaluation instance it starts that instance's own launch credential the same way (NA-8 names the one file the calling agent reads it from). | A credential an agent can read with `env` would give every agent owner authority. |

## 4. Scenario Contract

Each row is one supported scenario or one attack the model must stop. Tests
name the scenario ID. "Owner" is the user on his desktop app.

| ID | Who / where | Credential | Request | Expected |
| --- | --- | --- | --- | --- |
| NAS-01 | Desktop app, its own node, this computer | Launch credential (attached by the app) | Any screen: runs, files, HTML preview, applications, terminal, node desktop | Works; no step |
| NAS-02 | Desktop app, a Docker node on this computer, not yet connected | None | Any | 401 `NODE_CREDENTIAL_REQUIRED`; Nodes page shows "Needs connecting" |
| NAS-03 | Owner connects that Docker node | Access code from `autobyteus-docker access-code <node>` (its setup code inside) | Setup exchange, then any | Owner credential issued; everything works, node update included |
| NAS-04 | Second desktop connects a node | Access code created by an existing owner desktop (Create access code; its setup code inside) | Setup exchange | Owner credential issued for that desktop |
| NAS-05 | Phone over Tailscale (tailnet address or Tailscale Serve) | Phone credential | Phone screens | Works |
| NAS-06 | Phone on home Wi-Fi the owner allowed | Phone credential | Phone screens | Works |
| NAS-07 | Phone on a café Wi-Fi (not allowed) | Phone credential | Any | 403 `NODE_NETWORK_REFUSED`; the credential is never checked |
| NAS-08 | Phone | Phone credential | An owner action (settings, pairing, node update, peers) | `NODE_ROUTE_NOT_PERMITTED` (REST 403; a GraphQL error) |
| NAS-09 | Phone | Phone credential | Terminal WebSocket | Refused `PHONE_ACCESS_ROUTE_REFUSED` |
| NAS-10 | Revoked phone | Revoked phone credential | Any, including an open WebSocket | 403 `REMOTE_ACCESS_DEVICE_REVOKED`; WebSocket closed |
| NAS-11 | Stranger on a café Wi-Fi | None | Any endpoint, exempt ones included | 403 `NODE_NETWORK_REFUSED` |
| NAS-12 | Stranger on the owner's allowed home Wi-Fi | None or a made-up credential | GraphQL, a workspace file, `/ws/terminal`, `createWorkspace` | 401; nothing runs |
| NAS-13 | Stranger on the allowed Wi-Fi | Guessed codes | Pairing and setup exchanges | 401; codes are single-use and expire (NA-10) |
| NAS-14 | Any program on this computer, or a tailnet device through Tailscale Serve | None | Any non-exempt endpoint | 401 |
| NAS-15 | A web page in a browser on this computer | Whatever the browser sends | Any | 403 `REMOTE_ACCESS_ORIGIN_REFUSED` (Origin rule) |
| NAS-16 | A page in the in-app browser or an agent's browser | None (no credential is attached there) | A node URL | 401 |
| NAS-17 | HTML file previewed in the app window | Its scripts run in an opaque origin (`sendUserFile`) | A request to the node | 403 `REMOTE_ACCESS_ORIGIN_REFUSED` |
| NAS-18 | Installed application's page in the app window (opaque origin, `Origin: null`) | Owner (attached by the app) | Its own page path: assets, backend routes, its three WebSockets | Works; Studio gets the page path from `GET /rest/applications/:id/page` (autobyteus-39) |
| NAS-19 | Two nodes the desktop owns | Owner credentials on both | "Pair" | One action pairs both; each holds the other's public node key |
| NAS-20 | Paired peer | Signature with its node key | Delegation, messages, run observation | Works in both directions |
| NAS-21 | Anyone claiming a peer's node ID | No or wrong signature | `/rest/remote/*` | 401 |
| NAS-22 | Replay of a captured peer request | The captured signature | Same request again, or after 300 s | 401 |
| NAS-23 | Peer paired before node keys | No node key on record | `/rest/remote/*` | 401; UI shows "Pair again" |
| NAS-24 | Peer | Peer signature | An endpoint outside `/rest/remote/*` | 403 `NODE_ROUTE_NOT_PERMITTED` |
| NAS-25 | MCP client on this computer | Gateway token | `/mcp/gateway` | Works; without the token: 401 |
| NAS-26 | Memory sync source | `mhub_` credential | Memory sync hub routes | Works; elsewhere: 403 |
| NAS-27 | Docker node published on this computer (and Tailscale; with Tailscale off, this computer only) | — | A request from the local Wi-Fi | Connection refused by the host |
| NAS-28 | Phone over a company VPN or proxy network | Phone credential | Any | 403 until the network is listed in `AUTOBYTEUS_ALLOWED_CLIENT_NETWORKS`; then works |
| NAS-29 | Any refusal | — | — | One log line with code, redacted route, client address; no credential, code or secret in any log |
| NAS-30 | Desktop updated, nodes and peers not yet connected or paired | — | Any | NAS-01 and phones work; others "Needs connecting" / "Pair again"; nothing served without a credential |
| NAS-31 | An agent's terminal or runtime on the desktop's own node | — | `env` / reading its environment | No credential of any kind is present |
| NAS-32 | Owner lost the desktop's credential store (reinstall) | Access code from `autobyteus-docker access-code <node>` (or the CLI `access-code`) on the node's computer | Setup exchange (the setup code inside) | Connected again; the node still has owners from before |
| NAS-33 | The only owner pressed "Disconnect" | Access code as in NAS-32 | Setup exchange | Connected again |
| NAS-34 | Docker node created before this model, after an in-place update | — | A request from the local Wi-Fi | Answered only by exempt endpoints (NA-1) until `autobyteus-docker access-code <node>`, `start` or `upgrade` recreates the container; then refused by the host (NAS-27) |
| NAS-35 | Desktop reaching a server node on another computer over a local network, after the update | — | Any | 403 `NODE_NETWORK_REFUSED`; Nodes page explains: use its Tailscale address, or list the network in `AUTOBYTEUS_ALLOWED_CLIENT_NETWORKS` there; then NAS-02/NAS-03 |
| NAS-36 | A captured request from node A to node B, presented to node A | The captured signature | Same request | 401 (the receiver in the signature is B) |
| NAS-37 | Owner disconnects a desktop, removes a peer, or revokes a phone while it has open WebSockets | — | — | Those sockets close at once with 4403 and the revocation code |
| NAS-38 | Peer request whose body was changed in transit | Valid signature of the original body | `/rest/remote/*` POST | 401 before any handler runs |
| NAS-39 | Phone (or owner) taps a file path outside the run's folder | Phone credential | `GET /rest/node-files/content?path=<absolute>` | The file, read-only, with the user-file headers, unless a phone asks for one of AutoByteus's own (NAS-96, NAS-98); a folder or relative path 400, a missing file 404 (autobyteus-436) |
| NAS-40 | Peer or memory sync source | Its credential | `GET /rest/node-files/content` | 403 `NODE_ROUTE_NOT_PERMITTED` |
| NAS-41 | Paired peer that delegated a run to this node | Peer signature | `POST /rest/remote/delegated-run-states` (a run's delegation state, autobyteus-591) | Works for the runs its own delegations started: closed records and stops the run, open lists it again; another peer's run `REMOTE_TARGET_NOT_PERMITTED`, no such run `REMOTE_TARGET_NOT_FOUND`; unpaired 401 |
| NAS-42 | Desktop app, a window of any node | Owner credential (launch or issued) | Extensions: GraphQL `extensions`, `extensionLog`, the lifecycle mutations; `POST /rest/extensions/:id/actions/:action`; `GET /rest/extensions/:id/ui/*` (autobyteus-516) | Works |
| NAS-43 | Phone, or no credential | Phone credential or none | The same extension endpoints | Phone: `NODE_ROUTE_NOT_PERMITTED` (GraphQL error; REST 403): neither the operations nor the routes are on the phone list. No credential: 401 everywhere |
| NAS-44 | Paired peer relayed through this node (a computer with AutoByteus, or a node its owner set up; autobyteus-581, autobyteus-739) | Peer signature over the call and its body | `/rest/remote/provider-relays/<relay>/<kind><provider path>` (any method, raw body up to 32 MiB) | The provider call with this node's credential of the declared kind; every reply marked `x-autobyteus-relay-reply`; a login-token call while this node's login-token setting is off `RELAY_LOGIN_TOKENS_OFF`; a path outside the relay's list `PATH_NOT_ALLOWED`; one provider relay activity line each |
| NAS-45 | A node not paired with this one, or a removed peer, or another node's key | Its signature | `/rest/remote/provider-relays/*` | 401 before the handler (the relayed node shows `RELAY_PEER_NOT_ACCEPTED`); no provider call, no activity line |
| NAS-46 | A computer with AutoByteus this node created (`computer: true` in its peer record; autobyteus-739) | Peer signature | Any `/rest/remote/*` route | As any paired peer (DEC-111): the mark only labels the peer and lets this node's start remove it. Each such request counts as the computer's use (it keeps it from idle removal); it never changes the answer |
| NAS-47 | A caller over the private network with a peer's key but on another machine, or on the same machine ID through another network provider (autobyteus-661, autobyteus-737) | Valid signature | `/rest/remote/*` | 401: the caller must be the record's machine on the record's provider (the node stamps the provider that is on; the program never names it); a peer paired by plain address is not taken from the private network either |
| NAS-48 | A node the same app controls | A pairing grant made by this node's owner | `POST /rest/remote/pair` with the grant | Paired at once (relation from the grant); a used, expired, unknown or other-machine grant 403 `PAIRING_GRANT_INVALID`, nothing stored |
| NAS-49 | Any node, without a grant | None | `POST /rest/remote/pair` with a request ID | 202, waits for this node's owner (at most 20, one per node); nothing stored until Accept |
| NAS-50 | Anyone | None | `POST /rest/remote/pair-accepted` or `/pair-rejected` for a request this node did not send, or withdrew | 403 `PAIR_REQUEST_NOT_FOUND`, nothing stored |
| NAS-51 | A forged acceptance naming this node's request | Its own node key | `POST /rest/remote/pair-accepted` | This node confirms with a signed `pair-confirm` at the address it asked; that node refuses it, so 403 `PAIR_NOT_CONFIRMED` and nothing stored |
| NAS-52 | Paired peer | Peer signature | `POST /rest/remote/unpaired` | This node removes its record of the caller; its open sockets close (NA-11) |
| NAS-53 | Anyone claiming a paired peer's node ID with another node key | Its own node key, with or without a grant | `POST /rest/remote/pair` | 409 `PEER_KEY_CONFLICT` ("Unpair it first"); no pending request, the peer's key unchanged; a grant also works only for the node it names (`forNodeId`), otherwise 403 `PAIRING_GRANT_INVALID` (CR-001) |
| NAS-54 | The node's owner (the desktop's proxy), a phone, or no credential (autobyteus-661) | Owner credential | `GET /rest/private-network/relay` | The owner gets the network relay's port and its per-start credential (`no-store`); a phone 403, no credential 401; without a private network 409 `PRIVATE_NETWORK_NOT_SET_UP`; an extension that cannot answer 502 with its reason |
| NAS-55 | The node's owner, a phone, or no credential (autobyteus-661) | Owner credential | `GET /rest/node-access/access-codes/address`, `POST /rest/node-access/access-codes`, `GET /rest/node-access/local-network?address=` (autobyteus-944) | The owner gets where a code would point by default (`null` hides Create access code), a new access code (409 `NODE_NO_REACHABLE_ADDRESS` when no other computer could reach this node), and whether an address is on a local network of this node and accepted from there (`none`, `accepted`, `notAccepted`; a question only, admission is unchanged); a phone 403, no credential 401 |
| NAS-56 | Installed application's page | Owner (attached), `Origin: null`, its own page token | Its assets, `…/backend/{queries,commands,graphql,routes/*}`, CORS preflights, its notifications, backend-route and agent-communication WebSockets | Works; CORS grants `null` on page paths only |
| NAS-57 | Installed application's page | Owner (attached), `Origin: null` | `/graphql`, any other REST route (Studio, owner actions), any other WebSocket, an unmatched path under `/rest/application-pages/` | 403 `REMOTE_ACCESS_ORIGIN_REFUSED`, no handler runs, no CORS grant |
| NAS-58 | Application A's page | Owner (attached), `Origin: null`, A's token | Application B's page path | 404 `APPLICATION_PAGE_NOT_FOUND` (the token is not B's), no handler runs, no WebSocket upgrade |
| NAS-59 | HTML file previewed in the app window, or an extension page | Owner (attached), `Origin: null`, no page token | An application's page path with a guessed token | 404 `APPLICATION_PAGE_NOT_FOUND`, no handler, no upgrade; elsewhere 403 as NAS-17 |
| NAS-60 | Desktop app, a window of any node | Owner credential (launch or issued) | The Applications page: GraphQL `applicationListing`, `installListedApplication`, `updateListedApplication`, `applicationPackages`, `applicationPackageDetails`, `importApplicationPackage`, `reloadApplicationPackage`, `removeApplicationPackage` | Works |
| NAS-61 | Phone, or no credential (autobyteus-46) | Phone credential or none | The same application package and listing endpoints | Phone: `NODE_ROUTE_NOT_PERMITTED` (GraphQL error): none is on the phone list; nothing is installed, updated, reloaded or removed. No credential: 401 everywhere |
| NAS-63 | Phone (autobyteus-749, REQ-008; narrowed by autobyteus-781) | Phone credential | `POST /rest/applications/:applicationId/backend/stop`, `…/backend/reload`; `GET` and `PUT …/link-settings` | 403 `NODE_ROUTE_NOT_PERMITTED`: no application stops, reloads or changes its link trust. An owner credential works as before. The reads (`GET …/backend/status`, `…/page`, `…/configuration`, the execution resources) stay open to phones; starting and configuring are NAS-75 |
| NAS-64 | A node or device on the owner's VPN while Your VPN is in use on this node (autobyteus-736) | Its credential (owner, phone, peer signature) or none | Any | Admitted by NA-3 (no restart after Use); then the credential decides as always: none 401. `/rest/remote/info` answers while "Visible on my private network" is on |
| NAS-65 | The same address while Your VPN is not in use: the VPN app disconnected, Stop using, Your VPN off or removed, or a different VPN connected and not chosen | Any | Any | 403 `NODE_NETWORK_REFUSED` (a different VPN is offered, never used silently; removing Your VPN also turns "Visible on my private network" off) |
| NAS-66 | A full-tunnel VPN in use; a device on this computer's Wi-Fi/LAN (not allowed), or a public address | Any | Any | 403 `NODE_NETWORK_REFUSED`: only private ranges routed through the VPN are accepted, minus every other interface's own network and every subnet routed through another interface, also when the routes cannot be read |
| NAS-67 | Phone, or no credential (autobyteus-736) | Phone credential or none | GraphQL `useVpnNetwork`, `stopUsingVpnNetwork`; `GET`/`POST /rest/private-network/provider-switch` | Phone: `NODE_ROUTE_NOT_PERMITTED` (GraphQL error; REST 403): not on the phone list; no credential 401. A node in a container never offers Your VPN (`notAvailableHere`, `container`) |
| NAS-62 | Owner, Phone Setup's own readiness check of this computer's Wi-Fi/LAN address, on its first setup over that network (phone-setup-lan-self-admission) | — | `GET /rest/remote-access/status` from this computer to its own Wi-Fi/LAN address, network not yet allowed | 200 with the node ID (client address = local address = this computer); the Wi-Fi way shows ready and "Allow and show QR code"; a different device on that same not-yet-allowed network still 403 `NODE_NETWORK_REFUSED` (NAS-07) |
| NAS-68 | Desktop app, a window of this node (autobyteus-739; list autobyteus-808) | Owner credential (launch or issued) | `GET /rest/computers`, `/ws/computer-desktop?computerId=&mode=view\|control` | The node's computers (the Computers tab shows the viewed run's and the kept ones); one computer's screen through the View/Control input filter, in one viewer count with the node desktop (4 on the node). The owning run is not checked: the owner owns every run |
| NAS-69 | Paired phone (autobyteus-996), or no credential (autobyteus-739) | Phone credential or none | `GET /rest/computers`, `POST /rest/computers/:computerId/start`, `/ws/computer-desktop?computerId=&mode=view\|control` | Phone: the node's list (the Computers view shows the open run's and the kept ones; the owning run is not checked, as in NAS-68), Start of a kept computer, and one ready computer's screen through the View/Control input filter, in the node's one viewer count (4 on the node, 2 per phone). Removing the phone or turning Phone Access off closes an open screen (NA-11). A computer's Shared folders can be opened on its screen, so through it a phone reaches files that the node would not serve it (NA-7); an agent started from the phone can already read them. No credential: 401 |
| NAS-70 | Installed application's page, in Studio (autobyteus-752) | Owner (attached), `Origin: null`, its own page token | `GET /rest/application-pages/:applicationId/:pageToken/computers`, `/ws/application-pages/:applicationId/:pageToken/computers/:computerId/desktop?mode=view\|control` | The computers its own agents created (the run lookup decides; never another application's or a user's); one of them that is ready on the page, through the View/Control input filter, in the node's one viewer count. A wrong page token: 404 `APPLICATION_PAGE_NOT_FOUND`; another application's or an unknown computer's screen: 4404 `COMPUTER_DESKTOP_UNAVAILABLE` |
| NAS-71 | Installed application's page on a paired phone, or a phone with its credential (autobyteus-986) | Its phone page pass in the page path, `Origin: null`; or the phone credential with the page token | The same page computer routes | As NAS-70: the path's application's computers only, the ready one's screen through the View/Control input filter, in the node's one viewer count; another application's, a kept, a user run's or an unknown computer: 4404. Removing the phone or turning Phone Access off closes an open screen (NA-11). No credential: 401 |
| NAS-72 | Installed application's page on a paired phone (autobyteus-781) | Its phone page pass in the page path (no header), `Origin: null` | `GET /rest/applications/:applicationId/page` with the phone credential, then the page's assets, `…/backend/{queries,commands,graphql,routes/*}` and its notifications, backend-route and agent-communication WebSockets | The descriptor gives the phone its own pass; with it the page works as NAS-56, its assets with `Referrer-Policy: no-referrer` |
| NAS-73 | Application A's page on a phone, or other `null`-origin content in the phone (autobyteus-781) | A's pass, a tampered pass, or none | Application B's page path; A's page path with a tampered or another device's pass; a pass beside a header or query credential; B's computer on A's own path | B's path or a tampered pass: no credential form, 401 `NODE_CREDENTIAL_REQUIRED` (WebSocket 4401), no handler; two forms: 401 `NODE_CREDENTIAL_INVALID`; another application's computer by A's own pass: 4404 (NAS-71) |
| NAS-74 | A revoked phone's page, or any phone page while Phone Access is off (autobyteus-781) | Its pass | Its page routes | 403 `REMOTE_ACCESS_DEVICE_REVOKED` / `PHONE_ACCESS_DISABLED` from the device check; its open page WebSockets close with the phone's other sockets (NA-11) |
| NAS-75 | Phone (autobyteus-781, DEC-003, DEC-016, DEC-017) | Phone credential | `POST …/backend/ensure-ready`; `PUT …/configuration`; `PUT` and `DELETE …/execution-resource-configurations/:slotKey` | Works: a phone starts and configures an application. A configuration save that sets a secret or clears a secret field is refused whole: 403 `APPLICATION_SECRET_OWNER_ONLY`, nothing saved (`ApplicationConfigurationService.saveNonSecretChanges`) |
| NAS-76 | Phone (autobyteus-781) | Phone credential | `/ws/applications/running` | Works: the running applications with the node's instance ID, which changes at each node start |
| NAS-77 | Desktop app, a window of this node (autobyteus-808) | Owner credential (launch or issued) | `POST /rest/computers`, `/rest/computers/:id/start\|stop\|restart\|close\|access-code`, `PATCH` and `DELETE /rest/computers/:id`, `POST /rest/computer-engine/restart`, `GET /rest/shared-folders`, `POST /rest/shared-folders/added`, `PATCH` and `DELETE /rest/shared-folders/added/:name`, `PUT /rest/shared-folders/autobyteus-shared` | Works: the user's kept computers, the Shared folders list and the engine's restart. An access code is for a kept computer's own node at `127.0.0.1:<port>`, one use, added to this desktop app's nodes |
| NAS-78 | Phone, a peer, or no credential (autobyteus-808) | Phone or peer credential, or none | The same routes | Phone: 403 `NODE_ROUTE_NOT_PERMITTED` (not on the phone list), Start excepted (NAS-69, autobyteus-996); peer: 403 (only `/rest/remote/*`); no credential: 401. A refused call creates, changes or lists nothing |
| NAS-79 | Phone or owner (autobyteus-848, N-1) | Phone or owner credential | `GET /rest/voice-input` | Works: `{ available }`, true when this node's Voice Input is installed, on and ready; a node without it answers false |
| NAS-80 | Phone or owner (autobyteus-848, N-2) | Phone or owner credential | `POST /rest/voice-input/transcribe` with an `audio/wav` body | Works: Voice Input's `transcribe` output, or the action route's codes (`EXTENSION_NOT_INSTALLED`, `EXTENSION_OFF`, `EXTENSION_BUSY`, `RECORDING_TOO_LONG`, `ACTION_FAILED`). Neither the audio nor the text is logged |
| NAS-81 | Phone (autobyteus-848) | Phone credential | `POST /rest/extensions/voice-input/actions/:action` (`setLanguage`, the generic `transcribe`), and every other extension route | 403 `NODE_ROUTE_NOT_PERMITTED`, as NAS-43: dictation is the phone's only way to Voice Input |
| NAS-82 | A peer (autobyteus-848) | Peer credential | `GET /rest/voice-input`, `POST /rest/voice-input/transcribe` | 403 `NODE_ROUTE_NOT_PERMITTED` (only `/rest/remote/*`) |
| NAS-83 | Trusted node outside admitted networks | Valid vault grant | Shared list or read over node TLS, sharing on | Allowed; no network permission added |
| NAS-84 | Untrusted client | No valid grant | Same read | No key or list |
| NAS-85 | Vault client | Valid grant | Management, other route or socket | Refused |
| NAS-86 | Phone | Phone credential | Key Vault view or write | Refused |
| NAS-87 | Connected node | Revoked grant or sharing off | Next shared request | Refused; discard cached values on refusal |
| NAS-88 | Forwarder on unaccepted network | Forwarded HTTPS | Shared read | Network check still required |
| NAS-89 | Wrong certificate and no valid public chain | Grant held locally | Connect to replacement node | No credential sent |
| NAS-90 | Another node on an accepted network (autobyteus-916) | Gateway token | `/mcp/gateway` over node TLS | Works, as over http |
| NAS-91 | The same on a network not accepted | Gateway token | Same | 403 `NODE_NETWORK_REFUSED`: node TLS opens nothing for the gateway |
| NAS-92 | The same on an accepted network | None or wrong token | Same | 401 `MCP_GATEWAY_TOKEN_REQUIRED` |
| NAS-93 | A node whose copied address is answered by another certificate | Gateway token held locally | Connect, or a tool call in an open session | No request and no token sent |
| NAS-94 | Phone (autobyteus-782) | Phone credential | A GraphQL operation that is not on the phone list (saved keys, settings, runtime sign-ins, writing files or skills, …), also under an alias, in a fragment or beside a listed field | `NODE_ROUTE_NOT_PERMITTED` for that field, which does not run |
| NAS-95 | Phone (autobyteus-782) | Phone credential | A REST route or WebSocket that is not on the phone list, or a path no route matches | 403 `NODE_ROUTE_NOT_PERMITTED`; a WebSocket is refused (4403) |
| NAS-96 | Phone (autobyteus-782) | Phone credential | A file of the node's data folder outside its content folders, by its path, a link, another name or letter case, `..`, or a workspace at, in or above the data folder: the file routes, file content, folder listing, search and live view | `NODE_FILE_CLOSED_TO_PHONE` (REST 403; a GraphQL error; a folder listing answers the message; search leaves the file out; the live view of a workspace whose own folder is closed does not open, 4004). The owner reads it |
| NAS-97 | Phone (autobyteus-782) | Phone credential | A file in a content folder of the data folder | The file |
| NAS-98 | Phone (autobyteus-782) | Phone credential | A file of the system's process information (`/proc` on Linux), or of the server packages folder of a Docker or WSL node, by its path, a link, a process's open-file or root link, or a workspace on or above it: the file routes, file content, folder listing, search and live view | `NODE_FILE_CLOSED_TO_PHONE`, as NAS-96. The owner reads it |
| NAS-99 | The owner's own paired node (autobyteus-834) | Signed peer request (NA-9) | `/rest/remote/extension-messages`, `/rest/remote/extension-streams` | Reaches the extension, when it is installed and on |
| NAS-100 | A teammate's node, or a computer made for agents | Signed peer request | Same | Refused `NOT_AN_OWN_NODE`; the extension is not asked |
| NAS-101 | Anyone else: a phone, the owner's desktop, or no credential | Phone or owner credential, or none | Same | Refused as for every `/rest/remote/*`: 403 `NODE_ROUTE_NOT_PERMITTED` (a phone's stream upgrade: 403 `PHONE_ACCESS_ROUTE_REFUSED`), or 401 `NODE_CREDENTIAL_REQUIRED` |
| NAS-102 | A phone just added to the node's own VPN (autobyteus-945), no credential yet | None | `GET`, `POST /rest/remote-access/added-phone` over the network, then `POST /rest/remote-access/pairing-exchanges` | The node's name; a pairing link; the paired record keeps the VPN device, and removing that device revokes the phone |
| NAS-103 | Anyone else: another device of the VPN, that phone after it paired or after 30 minutes, Wi-Fi, this computer, another network provider, or Phone Access off | None | `GET`, `POST /rest/remote-access/added-phone` | The answer of a server without the route (404) |
| NAS-104 | Studio's screens, on the desktop or a paired phone (autobyteus-72) | Owner or phone credential | `GET /rest/applications/:applicationId/required-extensions` | Works: the id, name, translations and state of each extension the application declares, and nothing else of the node's extensions (their own routes stay the owner's, NAS-81). No credential: 401 |
| NAS-105 | Installed application's page, in Studio or on a paired phone (autobyteus-72) | Its page token, or the phone's page pass in the page path; `Origin: null` | `GET /rest/application-pages/:applicationId/:pageToken/required-extensions` | The same list, for the page's own application only; the token or pass is checked as on every page route (NAS-56, NAS-73) |
| NAS-106 | Studio or paired phone | Owner or phone credential | `/ws/user-action-requests` | The bound node’s open requests: request IDs and run IDs only. |
| NAS-107 | Local developer, same computer account | Local socket permission, no node credential | `application-install` with an absolute folder | Link or reload it and report any problem; STARTING before readiness, REFUSED with a reason otherwise. No owner added. |

Out of the model: protection against software already running as the user on
the same computer (it can read the user's files directly), and what a run or
application that a phone starts can do: it works as the node's user, so its agent
can read or change any file, the saved keys included (autobyteus-441,
autobyteus-310).

## 5. Current State Versus Target

Status as of autobyteus-437 slice 1 (implementation). Update this table when a change lands.

| Item | Status | Notes |
| --- | --- | --- |
| NA-1, NA-2, NA-6, NA-7, NA-13, NA-14 | **Holds** (slice 1) | The gate (`src/api/security/node-access-gate.ts`) decides every request after the Host and Origin rules; route permissions in `node-route-permissions.ts`, the phone list in `phone-permissions.ts` (checked for GraphQL at each root field by `graphql-operation-permissions.ts`); refusal codes in `src/node-access/domain/node-access-refusal.ts`. |
| NA-3 | **Holds** (slice 1; Your VPN autobyteus-736) | Network admission on the client address (`src/node-access/services/network-admission.ts`), with `AUTOBYTEUS_ALLOWED_CLIENT_NETWORKS` and the in-use VPN's accepted ranges (`NetworkAdmissionFacts.vpnNetwork`, read from `src/remote-access/services/vpn-facts.ts`). |
| NA-4 | **Holds** for Docker nodes made or recreated by the launcher (slice 1) | The launcher publishes on `127.0.0.1` and, while the host has it, the host's Tailscale address, or every address with `--allow-local-network` (config hash `v10`). A node created by an older launcher keeps its publishing until `access-code`, `start` or `upgrade` recreates it (NAS-34). |
| NA-5 | **Holds** (slice 1; access codes autobyteus-661) | Launch credential (`AUTOBYTEUS_LAUNCH_OWNER_CREDENTIAL`, taken by `src/node-access/launch-credential-intake.ts`); access codes (`src/node-access/domain/access-code.ts`, `AccessCodeService`) from the local control socket (`dist/node-access-cli.js access-code`, `autobyteus-docker access-code`) and from an owner desktop (`POST /rest/node-access/access-codes`). |
| NA-8 | **Holds** (slice 1) | Phone, owner and memory sync credentials are kept hashed; refusal lines carry codes only; an application backend never receives the node credential. An application page token (NAS-56) is not a credential, but it is kept out of logs the same way: refusal and access log lines redact it, Studio logs an application page's application and launch IDs, never its URL, and the desktop log redacts it from the console lines and load failures it records (`electron/rendererConsoleDiagnostics.ts`) (autobyteus-39). A phone page pass sits in the same path segment and is redacted the same way; page responses carry `Referrer-Policy: no-referrer` (autobyteus-781). The phone apps' media player gets the phone credential per playback, in memory, as a header to the node's origin only (autobyteus-574, autobyteus-642: Android `media/NativeMediaPlayback.kt`, `NodeMediaHttp.kt`; iOS `NodeMediaPlayRequest.swift`, `NodeMediaHTTP.swift`; their tests). |
| NA-9 | **Holds** (autobyteus-661) | Peers pair with a grant or by Accept (`src/remote-collaboration/pairing/peer-pairing.ts`); requests are signed with the node key (`channel/peer-request-signer.ts`) and checked by `channel/node-key-peer-verifier.ts`. Pairs from before node keys show "Pair again" (migration `20261201_peers_to_node_keys`). The private-network machine check takes the caller from the private-network listener (its own build slice). |
| NA-10 | **Holds** (slice 1) | Setup codes 30 min, pairing grants 10 min, phone pairing codes as before; all single use; a wrong, expired or used code is refused 401 (a grant 403). |
| NA-11 | **Holds** (slice 1) | Owner credential, phone, peer and memory sync revocations close open sockets at once (`open-socket-registry.ts`). |
| NA-12 | **Holds** (slice 1) | The MCP gateway needs admission and its token (`src/mcp-gateway/mcp-gateway-token-service.ts`). |
| NA-15 | **Holds for phones** (slice 1, NAS-98); for agents autobyteus-441 | The node takes the launch credential out of its environment before anything spawns. |
| Application pages (NAS-18, NAS-56…NAS-59) | **Holds** (autobyteus-39) | `src/api/security/application-page-origin.ts` (the rule), `src/api/rest/application-pages.ts` and `src/api/websocket/application-pages.ts` (the page routes and their token hook), `src/application-platform/page-access/application-page-tokens.ts`. Page tokens are redacted from refusal and access log lines (`redact-sensitive-url.ts`). Verified by `tests/unit/api/rest/app-pages/application-pages.test.ts`. |
| Node files (NAS-39, NAS-40) | **Holds** (autobyteus-436) | `GET /rest/node-files/content?path=<absolute>`: on the phone list; `src/node-files/node-file-reader.ts` serves one regular file by its real path, read-only, through `sendUserFile`, and never logs the path. Verified by `tests/e2e/node-files/node-files.e2e.test.ts`. |
| Phone list and AutoByteus's own files (NAS-94…NAS-98) | **Holds** (autobyteus-782) | One list (`src/api/security/phone-permissions.ts`); its GraphQL part equals the operations the web records as sent by a phone (`tests/architecture/others/phone-permissions-match-phone-page.test.ts`). File rule in `src/node-files/phone-file-access.ts`. Verified by `tests/e2e/node-access/phone-list-surface.e2e.test.ts` and `phone-owner-boundary.e2e.test.ts`; NAS-98 on Linux and a Docker node by `phone-closed-system-files-docker.e2e.test.ts` (gated: needs Docker). |
| What a phone still reaches, credential expiry, application-scoped credentials | **Later** (autobyteus-441, autobyteus-310) | A run or application a phone starts works as the node's user, so its agent can read or change any file, the saved keys included. On a node with a desktop, the phone's desktop screen also controls it. A phone reads files outside the data folder, read-only (autobyteus-436), except AutoByteus's own (NAS-98); other programs' files are among them, for example an SSH key. In a workspace above the data folder, live file-change messages can name, not show, a file inside it. So a lost phone must still be removed in AutoByteus right away. |

Verification: `tests/e2e/node-access/node-access-model.e2e.test.ts` (server-checkable scenarios), the
remote collaboration two-server e2e (NAS-19, NAS-20), unit tests, the Electron specs and the launcher tests;
`tests/architecture/others/node-access-boundaries.test.ts` checks that every scenario ID is named by a test.

## 6. Where The Mechanics Live

- The gate, route permissions, the phone list and refusals: `src/api/security/`
  ([Remote Access](../features/remote_access.md) for the Host and Origin rules).
- Credentials, setup codes, network admission: `src/node-access/`.
- Phone pairing and phone credentials: `src/remote-access/`,
  [Remote Access](../features/remote_access.md).
- Peer pairing and signing: `src/remote-collaboration/`,
  [Collaboration Model](collaboration_model.md) CM-12.
- The desktop app's credentials: `autobyteus-web/electron/nodeAccess/`.
- Docker publishing and `access-code`: `scripts/public/docker/`,
  [Docker README](../../docker/README.md).
