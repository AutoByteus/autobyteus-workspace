# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` (SR-007; approved by Ryan as SR-004, the beta release as SR-006)
- Upstream Investigation Notes: `investigation-notes.md`
- Upstream Solution Revision Record: `solution-revision-record.md`
- Reviewed Design Spec: `design-spec.md` at `8f5cb97bc5`
- Supplemental Task Artifacts Reviewed: `solution-handoff.md`, `follow-ups.md`, `implementation-handoff.md`, `code-review-report.md`, `evidence/code-review/probes.txt`, `evidence/poc-https.mjs`, `poc-https.out`, `pin-check.mjs`, `pinned-fetch-connector.mjs`
- Relevant Solution Revision IDs: SR-004 to SR-007
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: ARCH-REV-003
- Current Review Round: 3, changed parts only. Trigger: SR-007, corrections after code review CRR-001 (CR-001, CR-002). Prior rounds: ARCH-REV-001 (Fail), ARCH-REV-002 (Pass). Latest authoritative round: 3
- Current-State Evidence Basis: code at `8f5cb97bc5`, implemented up to SR-005. `origin/personal` moved from `08e2a74b86` to `47e03d9139`; none of its changes touches a file of this branch. This review's probes in `evidence/architecture-review/` (output `probes.out`; the scripts ran from scratch folders; round 3 on a clone with a prototype of the SR-007 plan)

## Routing Classification Review

- Task size: `Medium`. Architectural risk: `High`
- Rationale reviewed: certificate checking on a connection that carries a token; a new address form
- Independent Architecture Review required: `Yes`. The classification holds

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`
- Intended behavior: the gateway page shows https addresses other AutoByteus nodes can use, and only addresses the gateway accepts (DEC-005); the connecting node checks the certificate before it sends the token (REQ-006)
- Existing behavior confirmed in code: one window address in the panel; the gateway checks admission and token over TLS as over http (`mcp-gateway-access.ts:37-49`); TLS is dropped without a certificate (`node-https-port.ts:51`); only `HttpManagedMcpServer` opens an HTTP MCP connection
- Scope guardrail confirmed. Every blocking finding cites an approved ID: `Yes`
- Remaining ambiguity: none that needs Ryan
- Use cases missing: none
- AC-004 now names both ways a local network is accepted. That is REQ-001's and REQ-003's own word "accepts", so it needs no new approval. REQ-007 and AC-007 (beta release) are Ryan's words
- Statements about existing code: all hold

| UC ID | UC Status | Alignment | Trigger And Evidence | Spines And Outcome | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | Changed | Pass | Pass | Pass: https window; local network accepted by the setting | Confirmed | - |
| UC-002 | Changed | Pass | Pass | Pass: the row on macOS (EV-3); on Linux no row, and the docs say what to allow; Windows app untested, no row | Confirmed | - |
| UC-003 | Changed | Pass | Pass | Pass: message on a tool call; closing does not wait | Confirmed | - |
| UC-004 | Passing through | Pass | Pass | Pass | Confirmed | - |

## The Point The Designer Asked About: Vault Reads With Sharing Off

Confirmed. A certificate alone opens nothing.

| Caller, over the node's TLS, no network admission | Answer | Evidence |
| --- | --- | --- |
| No credential, or an unknown one | 401 before the handler | `node-access-gate.ts:83-93`; e2e NAS-84 over node TLS |
| A valid access key, sharing off | 403 `VAULT_SHARING_OFF`, before any key is read | `vault-sharing.ts` `authorize`, first line of `list` and `read`; `test-vault-selection.e2e.test.ts:92-95` over https |
| Any other route or method, `HEAD` and `OPTIONS` included | Network admission as today | `isSharedVaultRead`, `node-access-gate.ts:62-72` |

A node that never turned sharing on has no access keys, so it always answers 401. NA-3 already allows this path.

## What Admission Answers (SR-007)

It holds. A prototype of `acceptsNetworkOf` was compared with `admits` for every client address of a /24, in ten settings: it says yes exactly when at least one other computer of that network is admitted (`probes.out`, round 3).

Each way `NetworkAdmission.matches` can say yes, against the page:

| Way | On the page |
| --- | --- |
| Over the private network program; this computer | Not about another computer's address on a listed network; no row needed |
| Tailscale client at this computer's Tailscale address | `private-network` row |
| Local network allowed in Phone Setup | `acceptsNetworkOf` |
| `AUTOBYTEUS_ALLOWED_CLIENT_NETWORKS` | `acceptsNetworkOf`. ARCH-REV-002 missed this one |
| The VPN in use | Never contains a local subnet: run with the real `describeVpns`, routes unreadable, full tunnel, and a route over the local network. VPN addresses stay unlisted (DEC-005) |
| In a container: everything | The list has no address of its own to ask about |

- **Reading the facts again** is right. The page opens rarely; one read took 6 ms here, and several addresses asked together share it. It uses the existing `refresh()`, so `admits` gets newer facts at most, never other rules. A failed read keeps the previous facts, and at the first read answers no.
- **Its place** is right. The rule needs the configured networks, which only admission holds, and the snapshot, which only it keeps. Putting it elsewhere would copy the rule, which is what went wrong. The page gets one yes/no question, not the snapshot.
- **Listed in part counts as yes** is right: "doesn't accept your local network" would be false, and the row works for the computers the owner chose.

## The Pinned Connection

It holds. Checked in undici 7.30.1 and the MCP SDK 2.3.1, and by probe:

- The socket reaches undici only after the comparison. A wrong certificate got 0 requests, at connect and in an open session whose address another node took over.
- `maxCachedSessions: 0` stores no session, so every connection has a certificate to compare.
- A redirect goes through the same `fetch`, stays within the origin, and is never followed to http (`fetchWithinOrigin`).
- An `http` address would fail the comparison too, because a plain socket has no certificate.
- `destroy()` (SR-007): closing took 4 ms while the other side never answered TLS, and 3 ms with a tool call in flight and an event stream open; both calls were rejected at once. After the close the other side received nothing. No unhandled rejection; a second close is harmless.

## Supplemental Artifact Coherence Verdict

| Artifact | Clear | Linked | Complete | Consistent | Status Clear | Action |
| --- | --- | --- | --- | --- | --- | --- |
| EV-3 probe files | Pass | Pass | Pass | Pass | Pass | - |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence |
| --- | --- | --- |
| Present, root cause explicit | Pass | The list and the hash sit with one user and get a second |
| Refactor decision explicit and supported | Pass | The move and the shared function |

## Data Contract Verdict

| Record / Message | Fields | Identity And Lifecycle | Walked, With Examples | Checked Against Real Dependencies | Layers Follow It | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| Gateway address `#cert-sha256=` | Pass | Pass | Pass | Pass (EV-3) | Pass | Pass |
| `GET /rest/mcp-gateway/addresses` | Pass | Pass | Pass | Pass | Pass | Pass |

## Persisted-Data Transition Verdict

| Subject | Decision | Evidence | Proportionate | Migration Safety | Verdict |
| --- | --- | --- | --- | --- | --- |
| MCP server `url`; node certificate | Directly Usable | Pass: stored unchanged in EV-3; `ensure()` never replaces | Pass | N/A | Pass |

## Spine Inventory Verdict

| Spine | Readable | Narrative | Governing Owner | Naming | Call Order | Off-Spine | Attached | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-002 | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |

## Boundary Encapsulation Verdict

| Boundary | Entry Point | Internals Stay Internal | Bypass Controlled | Verdict |
| --- | --- | --- | --- | --- |
| `certificate-fingerprint.ts`: the web never builds or reads the part | Pass | Pass | Pass | Pass |
| `NodeCertificate`: one instance, passed on | Pass | Pass | Pass | Pass |

## Existing Capability Reuse And Ownership Overlap Verdict

Searched in all packages: `getPeerCertificate`, `X509Certificate`, `rejectUnauthorized`, `undici`, `digest('base64url')`, `host.docker.internal`.

| Item | Owners | Design's Verdict | Holds? |
| --- | --- | --- | --- |
| Address list | `key-vault/sharing-addresses.ts` | One owner, moved | Pass |
| Certificate hash | `node-certificate.ts:33`, `shared-vault-https.ts:51` | One owner | Pass, no third copy exists |
| "Is it the right node?" | `shared-vault-https.ts:51-54`, MCP client | Separate | Pass: the vault also accepts a public certificate |
| Local network accepted | `NetworkAdmission`; `NodeNetwork.localNetwork.allowed` is one of its inputs | One owner: admission | Pass. The verdict of ARCH-REV-002 ("both read the same store") was wrong: the configured networks are not in that store (CR-001) |

## Dependency Graph Verdict

Module graph: the project's own `scripts/module-cycles/check.mjs`, type-only imports included, on a scratch clone of `8f5cb97bc5` with the SR-007 prototype: 0 new reciprocal pairs, exit 0. The server compiles. The vault module-graph and shared-vault client tests of `autobyteus-ts` passed in round 2 (13 tests).

The planned graph is explicit: `Pass`.

| Common Dependency Break | Adds Or Extends? | Evidence | Cause And Move | Verdict |
| --- | --- | --- | --- | --- |
| Cycle between modules | No | Checker as above. `autobyteus-ts/src/node-certificate/` is a leaf | - | Pass |
| Edge against a spine | No | - | - | Pass |
| Low-level module depending on a feature | No | - | - | Pass |
| Boundary bypass | No | The list no longer reads one of admission's inputs | - | Pass |
| Hidden dependency | No | Certificate, network report and admission's question are passed in | - | Pass |
| Unused or missing edge | No | - | - | Pass |

On the server the plan adds no reciprocal pair. `node-https` joins the server's existing large folder group (78 to 79 at depth 1), through the type-only import of `remote-access/domain/models.ts`, which imports nothing. No file cycle results, so this is acceptable. The design records it.

## Interface Boundary Verdict

| Interface | Subject | Singular | Identity | Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `acceptsNetworkOf(localAddress)` | Pass | Pass | Pass: an address of this computer | Low | Pass |
| The addresses route | Pass | Pass | Pass | Low | Pass |
| `pinnedFetchFor(url)`, the three fingerprint functions | Pass | Pass | Pass | Low | Pass |

Empty indirection check: `Pass`.

## Subsystem, Structure, File And Placement Verdicts

| Item | Verdict | Notes |
| --- | --- | --- |
| `node-https/node-https-addresses.ts` | Pass | `server-addressing/` would close a pair with `remote-access/` |
| `mcp-gateway/mcp-gateway-addresses.ts`, `pinned-fetch.ts`, `mcp-gateway.ts` (REST) | Pass | One concern each |
| `node-certificate/certificate-fingerprint.ts` | Pass | Its own leaf folder |
| Network overlap in `node-access/domain/ip-network.ts` | Pass | Beside the parser and the set it uses |
| Shared structures; one word, one meaning | Pass | "Fingerprint" as in the vault access key |

## Removal And Legacy Verdict

| Item | Verdict | Notes |
| --- | --- | --- |
| The web address rules of `f83a55219e`; the old paths | Pass | Replacements named |
| Compatibility path | Pass | None |

## Change Safety, Examples And Design Walk Verdict

- Sequence and examples: `Pass`
- Design Walk: `Pass`. Walked again with the code:

| Walk | Result |
| --- | --- |
| https window, local network not allowed, then allowed | The "Allow" line, then the row: the port comes from `listen` (`server-runtime.ts:212`) |
| Server on loopback only | No network row, no line; the Docker row on macOS |
| Local network accepted by the setting only, whole or in part | Row, no line |
| Two local networks, one accepted | Its row, no line |
| Closing while the other computer does not answer | Ends at once |
| Docker: macOS, Linux, Windows app | Row, no row, no row |
| Linux, by the docs: Docker's network allowed, local-network address | The container arrives at that address as `172.17.0.3` (probe), so `AUTOBYTEUS_ALLOWED_CLIENT_NETWORKS` admits it |
| A Docker node's own window, at loopback and at its Tailscale address | No https row; one true row |
| Another certificate, at connect and on a tool call | The clear message, no request |

## Material Premise Validation

### MP-1: a container on a Linux computer reaches the gateway from a refused address

- Requirement and use case: REQ-001, DEC-005, UC-002. Initiating basis: `User`
- Trigger: the owner opens the gateway page on a Linux computer and sets up a Docker node there. The README offers the desktop app for Linux and the Docker launcher for Linux
- Path: page at `http://127.0.0.1:…` -> row for Docker -> the container connects through the bridge -> `NetworkAdmission.matches`
- State: the node sees `client 172.17.0.3, local 172.17.0.1`. That is not loopback and not the node's own address, and the `docker` interface is left out of the local network
- Reachability: `Reachable` (probe). Consequence: AR-002, resolved in SR-005

### MP-2: another certificate answers in an open MCP session

- Requirement and use case: AC-005, UC-003. Initiating basis: `Operational`
- Trigger: the node's data folder is deleted and it makes a new certificate (the design's own Key Tradeoffs), or the network gives its address to another node, while the connected node keeps its MCP session
- Path: `BaseManagedMcpServer.callTool` -> new connection -> mismatch
- Reachability: `Reachable` (probe). Consequence: AR-004, resolved in SR-005

### MP-3: the gateway page in a window whose node address is https

- Requirement and use case: REQ-001, AC-004, UC-001. Initiating basis: `User`
- Trigger: a node is added by its https address (`nodeEndpoints.ts:45-57` accepts it), for example through Tailscale Serve. The design walks this case itself
- Reachability: `Reachable`. Consequence: AR-003, resolved in SR-005

### MP-4: a local network accepted only by the setting

- Requirement and use case: REQ-001, REQ-003, UC-001. Initiating basis: `User`
- Trigger: the owner lists his network in `AUTOBYTEUS_ALLOWED_CLIENT_NETWORKS`, as the Nodes page tells him (`nodesPage.ts:139`, NAS-35), and opens that node's gateway page
- Reachability: `Reachable`. Consequence: CR-001, resolved in SR-007

### MP-5: closing while the other computer does not answer

- Requirement and use case: UC-003. Initiating basis: `User`
- Trigger: the other computer sleeps; the owner stops the agent or saves the entry while it connects (`base-managed-mcp-server.ts:70`)
- Reachability: `Reachable`. Consequence: CR-002, resolved in SR-007

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass`. SR-007 resolves CR-001 and CR-002 in the design, and the unchanged parts carry over. It is ready for implementation.

## Findings

None open. AR-001 to AR-006 were resolved in ARCH-REV-002.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 10 | - |
| 2 | Data Contract And Persisted Data | 10 | - |
| 3 | Data-Flow Spines | 10 | - |
| 4 | Boundary Encapsulation | 10 | - |
| 5 | Ownership Overlap And Reuse | 10 | - |
| 6 | Dependency Graph | 10 | - |
| 7 | Interface Boundaries | 10 | - |
| 8 | Shared Structures | 10 | - |
| 9 | Owner-To-File Mapping | 10 | - |
| 10 | Removal And Legacy | 10 | - |
| 11 | Design Walk | 10 | - |

Overall: 10. Pass bar 9.5 in every category: met. Rescored in this round: 1, 4, 5, 6, 7, 9 and 11, whose sections changed. Carried from ARCH-REV-002: 2, 3, 8 and 10.

## Classification

N/A, passed

## Recommended Recipient

`/implementation_engineer`

## Residual Risks

- AC-002, a second machine, stays unproven. API/E2E needs a test-owned virtual machine with its own network address.
- Docker with the Windows app is untested, so it has no row.

Notes for implementation:

- Ask for all addresses together (`Promise.all`), so they share one read of the facts.
- Rule 5's "every one of them" means the local-network addresses the server listens on.
- `mcp_gateway.md`: besides the `local-network` row and step 4, the end of step 5 ("listed while the local network is allowed") also names only one way.
- `evidence/architecture-review/` holds the two round 3 probes; they can start the tests the design asks for. The code comment on `close` in `pinned-fetch.ts` ("Waits for requests in flight") changes with it.

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 10; no category below 10
- Notes: task size Medium, architectural risk High
