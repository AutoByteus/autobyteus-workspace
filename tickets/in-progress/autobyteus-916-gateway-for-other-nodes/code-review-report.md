# Code Review Report: autobyteus-916

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Upstream documents reviewed (all in this folder): `requirements-doc.md`, `investigation-notes.md`, `solution-revision-record.md`, `design-spec.md`, `design-review-report.md`, `implementation-handoff.md`, `implementation-revision-record.md`, `follow-ups.md`, `evidence/IMP-*`
- Relevant revision IDs: SR-007, ARCH-REV-003, IR-002. API/E2E and delivery: `N/A`
- Code Review Revision Record: `code-review-revision-record.md`, current `CRR-002`
- Current Review Round: 2. Prior round: 1 (`CRR-001`, Fail). Latest authoritative round: 2
- Review Scope: `Targeted Delta Review`. Evidence: outside `tickets/`, `git diff a6bf3377fe 3e3a8976d4` is 10 files, +198 / -18, and all of it serves CR-001 or CR-002. It adds one read-only method to network admission with one caller; no wire shape, stored data or admission decision changes. Because one step of DS-001 and a shared class are touched, the runtime, spine, ownership, dependency, interface, placement, naming and test checks were done again on the delta; the rest is carried from round 1
- Trigger: implementation handoff IR-002
- Reviewed commit: `3e3a8976d4` (code at `ed661ff131`, docs `413846f82b`), base `08e2a74b86`. `origin/personal` (`47e03d9139`) changes no file this branch changes

## Routing Classification Review

- Task size `Medium`, architectural risk `High`: confirmed (certificate checking on a connection that carries a token; a new address form)
- Independent source review required: `Yes`

## Review Scope

- Reviewed: the whole delta, the callers of what it changes, the changed tests, docs and evidence IMP-12 to IMP-19. Prior findings first
- No check was run again: the recorded ones ran on the reviewed code and their results are clear
- Excluded: prototypes in `evidence/`

## Use Cases And Behavior Basis

- Behavior-basis status: `Confirmed`. SR-007 corrected the design; AC-004 now names both ways a network is accepted
- Remaining ambiguity: none

| UC ID | Status | Implementation path and evidence |
| --- | --- | --- |
| UC-001 | Confirmed | Panel -> `/rest/mcp-gateway/addresses` -> `mcpGatewayAddresses` -> `NetworkAdmission.acceptsNetworkOf` for each listened local address -> rows. Right when allowed in Phone Setup (IMP-10) and when the setting alone accepts the network, whole or in part; the "not accepted" line only when none is accepted (IMP-19 J1 to J4) |
| UC-002 | Confirmed | `dockerArrivesAsThisComputer` on macOS only (`node-access-composition.ts:157`); Linux by the docs |
| UC-003 | Confirmed | `pinnedFetchFor` -> connector -> compare -> socket handed to undici. Another certificate gets no byte, at connect and in an open session; 401 and 403 as over http. Closing ends a pending connect at once (`pinned-fetch.ts:52`) |
| UC-004 | Confirmed | Window row first, picked, shown before the list arrives; the config is the same as before |

## Supported Product Scenario And Reachability Gate

| ID | Related | Kind | Actor and goal | Entry and path | Shape | Independent evidence | Validity | Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S-1 | UC-001; REQ-001, REQ-003; NA-3, NAS-35 | User | Owner of a server node on another computer in his local network. He listed that network in the node's `AUTOBYTEUS_ALLOWED_CLIENT_NETWORKS`, then opens that node's MCP Gateway page | Desktop window on `http://192.168.2.158:…` -> gateway page -> address list | Normal | The Nodes page itself gives this instruction (`localization/messages/en/nodesPage.ts:139`); contract row NAS-35 (`node_access_model.md:201`); design walk "UC-001 in the window of a node on another computer" | Supported Normal Scenario | Use |
| S-2 | UC-003 | User | The other computer is asleep or off. An agent on this node is connecting to its gateway; the owner stops that agent, or saves the MCP server entry | `BaseManagedMcpServer.close()` while connecting | Normal | The save-while-connecting case is named in the code (`base-managed-mcp-server.ts:70`); laptops sleep | Supported Normal Scenario | Use |

### Candidate Gate

| ID | Observation | Basis | Consequence and evidence | Disposition | Scope |
| --- | --- | --- | --- | --- | --- |
| C-1 | The list decides "accepted" from `localNetwork.allowed` alone; admission also accepts configured networks | S-1 | Probe P1: admission accepts a client the list calls refused | Promoted in round 1: CR-001, resolved | This ticket |
| C-2 | `pinned.close()` waits for a pending connect | S-2 | Probes P2, P3: 10.35 s against 1 ms | Promoted in round 1: CR-002, resolved | This ticket |
| C-3 | A VPN in use is also accepted but not listed | DEC-005, Non-Goals | Left out on purpose, and the page says nothing false about it | Reject | - |
| C-4 | `mcp-gateway-addresses.ts` imports the `NodeNetwork` type from `remote-access/domain/models.ts`; Dependency Rules do not list that edge | Dependency Rules | It is the type of the network report the plan passes in; the file imports nothing | Reject as a finding; the design should list it | - |
| C-5 | `node-https` joins the server's cyclic folder group | Principle 11 | Accepted by ARCH-REV-002; no file cycle, 0 new reciprocal pairs (IMP-05) | Reject | - |
| C-6 | "Allow it in Phone Setup" needs one more step and also turns Phone access on | REQ-003, DEC-004 | The approved link; the network can be allowed there (IMP-10 A5) | Reject | - |
| C-7 | A loopback-only server on macOS keeps the Docker row | REQ-001 | The row is true (IMP-11). Only the design walk's words are wrong | Reject; the design should correct the walk row | - |
| C-8 | The certificate is made only when there is a row | NA-10 | Same answer, documented | Reject | - |
| C-10 | A network listed only in part shows this node's address, though computers outside the listed part are refused | SR-007, ARCH-REV-003 | A design decision, stated in `mcp_gateway.md`; no computer gets in that did not before | Reject | - |
| C-11 | While the network facts cannot be read, the answer is "no" | NA-3 | The safe side, and tested; the network report the list needs comes from the same service | Reject | - |
| C-9 | `#Cert-SHA256=` in other capitals is read as "no part" | - | The page never produces it; over https it is still refused | Reject (contrived) | - |

## Structural / Design Checks

| Check | Category | Result | Evidence |
| --- | --- | --- | --- |
| Runtime correctness | 1 | Pass | CR-001 and CR-002 resolved. `matches`, which decides who gets in, is unchanged |
| Behavior-defining supplements | 1 | N/A | None |
| Data contract followed | 2 | Pass | The part travels only in `url`; both route fields have one writer and one reader |
| Persisted-data decision | 2 | Pass | `url` stored unchanged; `ensure()` never replaces a certificate |
| Reusable owned structures; tightness | 2 | Pass | One hash function, one address list |
| Spines; off-spine concerns | 3 | Pass | DS-001 with the new question before the rows are built, as SR-007 says; DS-002 unchanged |
| Design health assessment kept | 4 | Pass | The move and the shared function are done; Key Vault's list tested before the move |
| Ownership, reuse, coordination, duplication | 4 | Pass | No second hash, list or certificate instance. Admission alone decides what is accepted; the list no longer reads `localNetwork.allowed` |
| Empty indirection; Authoritative Boundary Rule | 4 | Pass | - |
| Dependency graph | 5 | Pass | `check:module-cycles` from the ticket's base, IMP-17: 0 new reciprocal pairs, the same three review items and five edges as round 1 (accepted, C-5). The delta adds no edge: the question is passed in by the composition. `node-certificate/` is a leaf; `mcp-gateway/` does not import `key-vault/` |
| Visible dependencies | 5 | Pass | Certificate, network, listen, the Docker value and the admission question are passed in |
| Interface clarity | 6 | Pass | `acceptsNetworkOf(localAddress)`: one subject, one answer, no effect on admission |
| File responsibility, placement, layout | 7 | Pass | - |
| Naming | 8 | Pass | "Fingerprint" as in the vault access key |
| Patch-on-patch | 9 | Pass | - |
| Tests: clear, reusable, none stale | 11 | Pass | Real TLS; received bytes are asserted; NAS-90 to NAS-93 named. The new tests fail on the code before the fix (IMP-12) and pass after it (IMP-13 to IMP-15) |
| Test plan and placement | 11 | Pass | Nothing outside the picked groups; new tests in their groups' folders; one catalog line added; `check:test-catalog` passes |
| API/E2E readiness | 11 | Pass | Open points under Residual Risks |

## Source File Size And Structure Audit

Non-empty lines (`grep -c '[^[:space:]]'`), base -> branch.

| Source file | Before | After | Verdict |
| --- | --- | --- | --- |
| `autobyteus-server-ts/src/compositions/build-studio-server.ts` | 473 | 473 | Pass |
| `autobyteus-server-ts/src/compositions/node-access-composition.ts` | 143 | 156 | Pass |
| `autobyteus-server-ts/src/key-vault/key-vault.ts` | 228 | 228 | Pass |
| `autobyteus-server-ts/src/mcp-gateway/mcp-gateway-addresses.ts` | - | 70 | Pass |
| `autobyteus-server-ts/src/node-access/services/network-admission.ts` | 122 | 152 | Pass |
| `autobyteus-server-ts/src/node-access/domain/ip-network.ts` | 27 | 31 | Pass |
| `autobyteus-server-ts/src/api/rest/mcp-gateway.ts` (was `mcp-gateway-token.ts`) | 19 | 30 | Pass |
| `autobyteus-server-ts/src/node-https/{node-certificate,node-https-addresses}.ts` | 50, moved | 51, 44 | Pass |
| `autobyteus-ts/src/node-certificate/certificate-fingerprint.ts` | - | 26 | Pass |
| `autobyteus-ts/src/tools/mcp/server/{pinned-fetch,http-managed-mcp-server}.ts` | -, 38 | 51, 44 | Pass |
| `autobyteus-web/components/tools/McpGatewayPanel.vue` | 194 | 253 | Pass, one card |

## Legacy / Dead Code

No compatibility path, no old behavior kept, no dead code in the touched files. FU-003 is rightly a follow-up: its file is not touched and the page does not use it.

## Docs-Impact Verdict

Docs match the code. `mcp_gateway.md` (the `local-network` row, `localNetworkRefused`, steps 4 and 5) now names both ways a network is accepted. `docs/design-cases.md` gains Case 62; that number is free on `origin/personal`.

## Upstream Material Premises

MP-1, MP-2 and MP-3 of ARCH-REV-002: `Confirmed`. S-1 and S-2 (round 1) are the basis of SR-007. No new premise.

## Review Scorecard

| # | Category | Score | Open finding IDs | Basis |
| --- | --- | --- | --- | --- |
| 1 | Runtime Correctness And Behavioral Fidelity | 10 | - | Was 7; CR-001 and CR-002 resolved in the current code |
| 2 | Data Contract And Data-Model Tightness | 10 | - | carried from CRR-001 |
| 3 | Data-Flow Spine Clarity And Preservation | 10 | - | checked again |
| 4 | Ownership Clarity And Boundary Encapsulation | 10 | - | checked again |
| 5 | Dependency Graph And Direction | 10 | - | checked again |
| 6 | API / Interface / Query / Command Clarity | 10 | - | checked again |
| 7 | Separation Of Concerns And File Placement | 10 | - | checked again |
| 8 | Naming Quality And Local Readability | 10 | - | checked again |
| 9 | No Backward-Compatibility / No Legacy Retention | 10 | - | carried from CRR-001 |
| 10 | Cleanup Completeness | 10 | - | carried from CRR-001 |
| 11 | Tests And API/E2E Readiness | 10 | - | checked again |

Overall 10. Pass bar 9.2 in every category: met.

## Findings

None open.

### CR-001 (High): the page says the node refuses a local network it accepts: resolved

`mcp-gateway-addresses.ts` asks `NetworkAdmission.acceptsNetworkOf` for each listened local address, and shows the "not accepted" line only when none is accepted. Admission answers from both ways: allowed in Phone Setup, or a network in `AUTOBYTEUS_ALLOWED_CLIENT_NETWORKS` that overlaps the address's own subnet. Two tests of the list and three of admission fail on the old code (IMP-12) and pass now; the real page is right for the setting alone, in part, elsewhere and unset (IMP-19).

### CR-002 (Medium): closing a connection to a node that does not answer takes up to 10 seconds: resolved

`close` is `dispatcher.destroy()` (`pinned-fetch.ts:52`) and both comments are right. The new test closes `HttpManagedMcpServer` while the other computer is silent: 10.5 s before, under its 2 s limit now, and nothing is sent when that computer answers later.

## Follow-ups

- Added by this review: None. `NAS-86` (IMP-18) and `test:native-input-history` are red on the base too, and are tracked by autobyteus-782 and autobyteus-827

## Classification

`Pass`

## Recommended Recipient

`/api_e2e_engineer`, then an informational note to `/implementation_engineer`

## Residual Risks

- Not proven yet, for API/E2E: AC-002 (a second machine), AC-003 (a tool call from a Docker node), closing against a silent computer through a running node (proven only at the client's `close()`), real Linux, WSL and Windows, and the installed app
- To carry to delivery: a new beta release after the merge (REQ-007, AC-007; it replaces "No release"). Beta notes, user action: both nodes need the new version before one can use the other's https address

## Latest Authoritative Result

- Review Decision: `Pass`
- Supported Product Scenario Gate: `Pass`. Material-Premise Gate: `Pass`
- Score: overall 10, no category below 10
- Recommended Recipient: `/api_e2e_engineer`
- Notes: the round 1 rulings hold: the Phone Setup link (C-6), the Docker row on a loopback-only macOS server (C-7), the certificate made only when there is a row (C-8), `node-https` in the cyclic folder group (C-5)
