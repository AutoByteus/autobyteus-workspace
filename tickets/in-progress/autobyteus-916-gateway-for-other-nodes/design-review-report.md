# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` (SR-005; approved by Ryan as SR-004)
- Upstream Investigation Notes: `investigation-notes.md`
- Upstream Solution Revision Record: `solution-revision-record.md`
- Reviewed Design Spec: `design-spec.md` at `d851dba879`
- Supplemental Task Artifacts Reviewed: `solution-handoff.md`, `follow-ups.md`, `implementation-handoff.md`, `evidence/poc-https.mjs`, `poc-https.out`, `pin-check.mjs`, `pinned-fetch-connector.mjs`
- Relevant Solution Revision IDs: SR-004, SR-005
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: ARCH-REV-002
- Current Review Round: 2. Trigger: SR-005, corrections of AR-001 to AR-006. Prior round: 1 (ARCH-REV-001, Fail). Latest authoritative round: 2
- Current-State Evidence Basis: code at `d851dba879`, where only documents changed since round 1 (base `origin/personal` @ `08e2a74b86`, not moved); this review's probes in `evidence/architecture-review/` (output `probes.out`; the scripts ran from a scratch folder that held the compiled server files)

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
- Statements about existing code: all hold

| UC ID | UC Status | Alignment | Trigger And Evidence | Spines And Outcome | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | Changed | Pass | Pass | Pass, https window included | Confirmed | - |
| UC-002 | Changed | Pass | Pass | Pass: the row on macOS (EV-3); on Linux no row, and the docs say what to allow; Windows app untested, no row | Confirmed | - |
| UC-003 | Changed | Pass | Pass | Pass, the message on a tool call included | Confirmed | - |
| UC-004 | Passing through | Pass | Pass | Pass | Confirmed | - |

## The Point The Designer Asked About: Vault Reads With Sharing Off

Confirmed. A certificate alone opens nothing.

| Caller, over the node's TLS, no network admission | Answer | Evidence |
| --- | --- | --- |
| No credential, or an unknown one | 401 before the handler | `node-access-gate.ts:83-93`; e2e NAS-84 over node TLS |
| A valid access key, sharing off | 403 `VAULT_SHARING_OFF`, before any key is read | `vault-sharing.ts` `authorize`, first line of `list` and `read`; `test-vault-selection.e2e.test.ts:92-95` over https |
| Any other route or method, `HEAD` and `OPTIONS` included | Network admission as today | `isSharedVaultRead`, `node-access-gate.ts:62-72` |

A node that never turned sharing on has no access keys, so it always answers 401. NA-3 already allows this path.

## The Pinned Connection

It holds. Checked in undici 7.30.1 and the MCP SDK 2.3.1, and by probe:

- The socket reaches undici only after the comparison. A wrong certificate got 0 requests, at connect and in an open session whose address another node took over.
- `maxCachedSessions: 0` stores no session, so every connection has a certificate to compare.
- A redirect goes through the same `fetch`, stays within the origin, and is never followed to http (`fetchWithinOrigin`).
- An `http` address would fail the comparison too, because a plain socket has no certificate.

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
| Local network accepted | `NodeNetwork.localNetwork.allowed`, admission | One owner | Pass: both read the same store |

## Dependency Graph Verdict

Module graph: the project's own `scripts/module-cycles/check.mjs`, type-only imports included, on a scratch clone of `d851dba879` with the planned files and imports, `listensOn` included: 0 new reciprocal pairs, exit 0. The vault module-graph and shared-vault client tests of `autobyteus-ts` pass on that clone (13 tests).

The planned graph is explicit: `Pass`.

| Common Dependency Break | Adds Or Extends? | Evidence | Cause And Move | Verdict |
| --- | --- | --- | --- | --- |
| Cycle between modules | No | Checker as above. `autobyteus-ts/src/node-certificate/` is a leaf | - | Pass |
| Edge against a spine | No | - | - | Pass |
| Low-level module depending on a feature | No | - | - | Pass |
| Boundary bypass | No | - | - | Pass |
| Hidden dependency | No | Certificate and network report are passed in | - | Pass |
| Unused or missing edge | No | - | - | Pass |

On the server the plan adds no reciprocal pair. `node-https` joins the server's existing large folder group (78 to 79 at depth 1), through the type-only import of `remote-access/domain/models.ts`, which imports nothing. No file cycle results, so this is acceptable. The design records it.

## Interface Boundary Verdict

| Interface | Subject | Singular | Identity | Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| The addresses route | Pass | Pass | Pass | Low | Pass |
| `pinnedFetchFor(url)`, the three fingerprint functions | Pass | Pass | Pass | Low | Pass |

Empty indirection check: `Pass`.

## Subsystem, Structure, File And Placement Verdicts

| Item | Verdict | Notes |
| --- | --- | --- |
| `node-https/node-https-addresses.ts` | Pass | `server-addressing/` would close a pair with `remote-access/` |
| `mcp-gateway/mcp-gateway-addresses.ts`, `pinned-fetch.ts`, `mcp-gateway.ts` (REST) | Pass | One concern each |
| `node-certificate/certificate-fingerprint.ts` | Pass | Its own leaf folder |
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
| Server on loopback only | No rows, no line |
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

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass`. All six findings of round 1 are resolved in the current documents. The design is ready for implementation.

## Findings

None open. AR-001 to AR-006 are resolved; the evidence is in `architecture-review-revision-record.md`, ARCH-REV-002.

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

Overall: 10. Pass bar 9.5 in every category: met. Rescored in this round: 1, 2, 5, 6, 7, 9 and 11, whose sections changed. Carried from ARCH-REV-001: 3, 4, 8 and 10.

## Classification

N/A, passed

## Recommended Recipient

`/implementation_engineer`

## Residual Risks

- AC-002, a second machine, stays unproven. API/E2E needs a test-owned virtual machine with its own network address.
- Docker with the Windows app is untested, so it has no row.

Notes for implementation:

- The docs step for Docker on Linux should also say that the node reads `AUTOBYTEUS_ALLOWED_CLIENT_NETWORKS` at its start, so it needs a restart.
- The in-process E2E helper (`studio-runtime-test-server.ts`) gives `buildStudioServer` no `listen`. By rule 1 the route then returns no addresses, so a route test there must pass one.

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 10; no category below 10
- Notes: task size Medium, architectural risk High
