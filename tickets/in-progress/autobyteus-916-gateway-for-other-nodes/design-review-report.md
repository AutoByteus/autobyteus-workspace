# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` (SR-004, approved by Ryan)
- Upstream Investigation Notes: `investigation-notes.md`
- Upstream Solution Revision Record: `solution-revision-record.md`
- Reviewed Design Spec: `design-spec.md` at `ef7b11d6a5`
- Supplemental Task Artifacts Reviewed: `solution-handoff.md`, `follow-ups.md`, `implementation-handoff.md`, `evidence/poc-https.mjs`, `poc-https.out`, `pin-check.mjs`, `pinned-fetch-connector.mjs`
- Relevant Solution Revision IDs: SR-004
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: ARCH-REV-001
- Current Review Round: 1. Trigger: first handoff. Prior round: none. Latest authoritative round: 1
- Current-State Evidence Basis: code at `ef7b11d6a5` (base `origin/personal` @ `08e2a74b86`, not moved); this review's probes in `evidence/architecture-review/` (output `probes.out`; the scripts ran from a scratch folder that held the compiled server files)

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
- Statements about existing code: all hold except rule 3's "the node's own port is then unknown" (AR-003)

| UC ID | UC Status | Alignment | Trigger And Evidence | Spines And Outcome | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | Changed | Pass | Pass | Fail in an https window | Needs Correction | AR-003 |
| UC-002 | Changed | Pass | Pass | Pass on macOS (EV-3); Fail on a Linux computer | Needs Correction | AR-002 |
| UC-003 | Changed | Pass | Pass | Pass, except the message on a tool call | Needs Correction | AR-004 |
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
| Refactor decision explicit and supported | Pass | The move and the shared function; where the function goes is AR-001 |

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

Module graph: the project's own `scripts/module-cycles/check.mjs`, type-only imports included, on a scratch clone of `ef7b11d6a5` with the planned files and imports.

The planned graph is explicit: `Pass` with one gap, included in AR-001's update.

| Common Dependency Break | Adds Or Extends? | Evidence | Cause And Move | Verdict |
| --- | --- | --- | --- | --- |
| Cycle between modules | Yes | `secrets/shared-vault-https.ts -> utils/certificate-fingerprint.ts`, while `utils/gemini-helper.ts:2-3 -> secrets/`. Checker: 3 new pairs, exit 1 | AR-001 | Fail |
| Edge against a spine | No | - | - | Pass |
| Low-level module depending on a feature | No | - | - | Pass |
| Boundary bypass | No | - | - | Pass |
| Hidden dependency | No | Certificate and network report are passed in | - | Pass |
| Unused or missing edge | No | - | - | Pass |

On the server the plan adds no reciprocal pair. `node-https` joins the server's existing large folder group (78 to 79 at depth 1), through the type-only import of `remote-access/domain/models.ts`, which imports nothing. No file cycle results, so this is acceptable. The checker asks for a recorded disposition.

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
| `utils/certificate-fingerprint.ts` | See AR-001 | One responsibility; only its folder is wrong |
| Shared structures; one word, one meaning | Pass | "Fingerprint" as in the vault access key |

## Removal And Legacy Verdict

| Item | Verdict | Notes |
| --- | --- | --- |
| The web address rules of `f83a55219e`; the old paths | Pass | Replacements named |
| Compatibility path | Pass | None |

## Change Safety, Examples And Design Walk Verdict

- Sequence and examples: `Pass`
- Design Walk: `Fail` (AR-002, AR-003, AR-004)

## Material Premise Validation

### MP-1: a container on a Linux computer reaches the gateway from a refused address

- Requirement and use case: REQ-001, DEC-005, UC-002. Initiating basis: `User`
- Trigger: the owner opens the gateway page on a Linux computer and sets up a Docker node there. The README offers the desktop app for Linux and the Docker launcher for Linux
- Path: page at `http://127.0.0.1:…` -> row for Docker -> the container connects through the bridge -> `NetworkAdmission.matches`
- State: the node sees `client 172.17.0.3, local 172.17.0.1`. That is not loopback and not the node's own address, and the `docker` interface is left out of the local network
- Reachability: `Reachable` (probe). Consequence: AR-002

### MP-2: another certificate answers in an open MCP session

- Requirement and use case: AC-005, UC-003. Initiating basis: `Operational`
- Trigger: the node's data folder is deleted and it makes a new certificate (the design's own Key Tradeoffs), or the network gives its address to another node, while the connected node keeps its MCP session
- Path: `BaseManagedMcpServer.callTool` -> new connection -> mismatch
- Reachability: `Reachable` (probe). Consequence: AR-004

### MP-3: the gateway page in a window whose node address is https

- Requirement and use case: REQ-001, AC-004, UC-001. Initiating basis: `User`
- Trigger: a node is added by its https address (`nodeEndpoints.ts:45-57` accepts it), for example through Tailscale Serve. The design walks this case itself
- Reachability: `Reachable`. Consequence: AR-003

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Fail`. The security core is sound and does not need rework. Four bounded corrections are needed.

## Findings

All are `Design Impact`, `Within Approved Scope`, change no approved behavior, and go to the Solution Designer.

### AR-001 — `Medium`, category 6: the shared fingerprint function closes a new import cycle

- Protects: REQ-006, through the project's required gate (`TESTING.md:295-300`: a nonzero exit blocks acceptance)
- Problem: `secrets/` would import `utils/`, and `utils/` already imports `secrets/`. `pnpm check:module-cycles` fails with 3 new pairs
- Ownership cause: the fingerprint identifies a node; it is not a general helper. `utils/` also holds `gemini-helper.ts`, which works with credentials
- Required update: give the fingerprint its own folder in `autobyteus-ts/src`, for example `node-certificate/certificate-fingerprint.ts`. I ran the checker with that path: no new pair, exit 0. Moving `gemini-helper.ts` is not needed here. In Dependency Rules also list `node-https-addresses.ts -> remote-access/domain/models.ts` and `-> server-addressing/ip-address-ranges.ts`, with the disposition above
- Proportionate: one path changes

### AR-002 — `Medium`, category 11: on a Linux computer the page offers a Docker address the gateway refuses

- Protects: REQ-001, DEC-005 ("without what this gateway would refuse"), UC-002
- Problem: rules 1 and 2 keep `docker-same-computer` on every computer. On Linux the container's connection is refused with 403 `NODE_NETWORK_REFUSED`, even when the local network is allowed. The launcher also does not give containers the name `host.docker.internal` there. EV-1 and EV-3 ran on macOS, where Docker Desktop's connections arrive as this computer
- Evidence: MP-1; `network-admission.ts:92-112`; `network-interface-classifier.ts:32-50`. Key Vault may keep the row, because its two reads skip admission
- Required update: add a rule in `mcp-gateway-addresses.ts` for when the Docker row is true, and walk UC-002 for macOS, Linux and the Windows app (the node runs in WSL; `NodeNetwork.wslNetworking` tells it apart from a Linux computer). Where the gateway would refuse, leave the row out. State the Windows case as unproven if it stays untested. Do not change admission
- Proportionate: one condition. A wrong row costs the owner the guessing this ticket removes

### AR-003 — `Medium`, category 11: rule 3 rests on a false statement and leaves a dead end

- Protects: REQ-001, REQ-003, AC-004, UC-001
- Problem: in an https window the page shows no https address, though the local network and Tailscale would work. With the local network not allowed, rule 5 still shows "Allow it in Phone Setup". The owner allows it, and still no address appears
- Evidence: outside a container the node knows its port. `build-studio-server.ts:325` passes `listen` to `startNodeAccess`, and `reachableAddressFor` (`node-access-composition.ts:35-53`) already builds addresses from it
- Required update: outside a container take the port from `listen`, which makes rule 3 unnecessary there. If you keep rule 3 for a reason, record it, and set `localNetworkRefused` to false when no address could follow
- Proportionate: uses a value the composition already holds

### AR-004 — `Medium`, category 11: a tool call still says "fetch failed" when another node answers

- Protects: AC-005, UC-003 ("the message says so")
- Problem: the design lets `http-managed-mcp-server.ts` show the message. That file handles only the connect; tool calls run in `base-managed-mcp-server.ts:115-129`. In an open session the agent gets `TypeError: fetch failed`
- Evidence: MP-2; `probes.out`, last line of the first probe
- Required update: let `pinned-fetch.ts` reject with `OtherNodeAnsweredError` itself, instead of leaving it as the cause of `fetch failed`. The SDK passes it through at connect and on a tool call (I ran both). `http-managed-mcp-server.ts` then needs no translation. Add the tool call to the AC-005 test
- Proportionate: a few lines in the owner of the check

### AR-005 — `Low`, category 11: the node access model gets no scenario rows

- Protects: UC-003, REQ-004
- Problem: `DESIGN.md` asks for rules and scenarios in `node_access_model.md` when a new client of a node is added. The inventory names only NA-10
- Required update: add rows for a node that calls the gateway over node TLS (allowed; network refused; wrong token) and for another certificate at the address

### AR-006 — `Low`, category 11: the walk of a Docker node's own window is not fully right

- Protects: UC-002; the rejected scenario "the page of a Docker node"
- Problem: the walk says "No https rows". By the rules, a Docker node opened at its Tailscale address gets a `private-network` row (probe). The row is true, because that node accepts every arrival
- Required update: say which one is meant, in the walk and the contract text

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 10 | - |
| 2 | Data Contract And Persisted Data | 10 | - |
| 3 | Data-Flow Spines | 10 | - |
| 4 | Boundary Encapsulation | 10 | - |
| 5 | Ownership Overlap And Reuse | 10 | - |
| 6 | Dependency Graph | 8 | AR-001 |
| 7 | Interface Boundaries | 10 | - |
| 8 | Shared Structures | 10 | - |
| 9 | Owner-To-File Mapping | 10 | - |
| 10 | Removal And Legacy | 10 | - |
| 11 | Design Walk | 8 | AR-002, AR-003, AR-004, AR-005, AR-006 |

Overall: 9.6. Pass bar 9.5 in every category: not met in 6 and 11.

## Classification

`Design Impact`

## Recommended Recipient

`/solution_designer`

## Residual Risks

Suggestions, not findings:

- **Closing order.** Register the dispatcher's `close()` before the transport's, as `poc-https.mjs` does, so it runs last. In the other order it never returned while a server held the event stream open. One line in the design would keep it.
- **Key Vault's address list has no test of its own** (searched for its reach names in all tests). "Same output" is then not guarded. A small test before the move would guard it.

Remaining risks:

- AC-002, a second machine, stays unproven, as the package says.

## Latest Authoritative Result

- Review Decision: `Fail`
- Material-Premise Gate: `Pass`
- Score: overall 9.6; Dependency Graph 8 (AR-001); Design Walk 8 (AR-002 to AR-006)
- Notes: the pinned connection, the address form, the route, the placement of the address list and the sharing-off refusal are accepted. A next round needs only the changed parts
