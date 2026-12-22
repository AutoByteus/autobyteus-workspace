# Code Review Report: autobyteus-916

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Upstream documents reviewed (all in this folder): `requirements-doc.md`, `investigation-notes.md`, `solution-revision-record.md`, `design-spec.md`, `design-review-report.md`, `implementation-handoff.md`, `implementation-revision-record.md`, `follow-ups.md`, `evidence/IMP-*`
- Relevant revision IDs: SR-005, SR-006, ARCH-REV-002, IR-001. API/E2E and delivery: `N/A`
- Code Review Revision Record: `code-review-revision-record.md`, current `CRR-001`
- Current Review Round: 1. Review Scope: `Full Review`. Prior round: none. Latest authoritative round: 1
- Trigger: implementation handoff IR-001
- Reviewed commit: `1cd81f15d9` (code at `a6bf3377fe`), base `08e2a74b86`

## Routing Classification Review

- Task size `Medium`, architectural risk `High`: confirmed (certificate checking on a connection that carries a token; a new address form)
- Independent source review required: `Yes`

## Review Scope

- Reviewed: every changed source file in `autobyteus-ts`, `autobyteus-server-ts` and `autobyteus-web`, their direct callers (network admission, node network report, MCP instance manager and save path, SDK transport), the docs, tests, catalog entry and evidence
- Excluded: prototypes in `evidence/`

## Use Cases And Behavior Basis

- Behavior-basis status: `Contradicted` in one part of UC-001 (CR-001), otherwise confirmed
- Remaining ambiguity: none in the requirements. REQ-001 and REQ-003 say "accepts"; the design narrowed that to "allowed in Phone Setup"

| UC ID | Status | Implementation path and evidence |
| --- | --- | --- |
| UC-001 | `Contradicted` in part | Panel -> `/rest/mcp-gateway/addresses` -> `mcpGatewayAddresses` -> rows. Right when the network is allowed in Phone Setup or not accepted at all (IMP-10 A1, B1). Wrong when the node accepts the network through `AUTOBYTEUS_ALLOWED_CLIENT_NETWORKS` (CR-001) |
| UC-002 | Confirmed | `dockerArrivesAsThisComputer` on macOS only (`node-access-composition.ts:157`); Linux by the docs |
| UC-003 | Confirmed, one lifecycle defect (CR-002) | `pinnedFetchFor` -> connector -> compare -> socket handed to undici. Another certificate gets no byte, at connect and in an open session; 401 and 403 as over http |
| UC-004 | Confirmed | Window row first, picked, shown before the list arrives; the config is the same as before |

## Supported Product Scenario And Reachability Gate

| ID | Related | Kind | Actor and goal | Entry and path | Shape | Independent evidence | Validity | Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S-1 | UC-001; REQ-001, REQ-003; NA-3, NAS-35 | User | Owner of a server node on another computer in his local network. He listed that network in the node's `AUTOBYTEUS_ALLOWED_CLIENT_NETWORKS`, then opens that node's MCP Gateway page | Desktop window on `http://192.168.2.158:…` -> gateway page -> address list | Normal | The Nodes page itself gives this instruction (`localization/messages/en/nodesPage.ts:139`); contract row NAS-35 (`node_access_model.md:201`); design walk "UC-001 in the window of a node on another computer" | Supported Normal Scenario | Use |
| S-2 | UC-003 | User | The other computer is asleep or off. An agent on this node is connecting to its gateway; the owner stops that agent, or saves the MCP server entry | `BaseManagedMcpServer.close()` while connecting | Normal | The save-while-connecting case is named in the code (`base-managed-mcp-server.ts:70`); laptops sleep | Supported Normal Scenario | Use |

### Candidate Gate

| ID | Observation | Basis | Consequence and evidence | Disposition | Scope |
| --- | --- | --- | --- | --- | --- |
| C-1 | The list decides "accepted" from `localNetwork.allowed` alone; admission also accepts configured networks | S-1 | Probe P1: admission accepts a client the list calls refused | Promote: CR-001 | This ticket |
| C-2 | `pinned.close()` waits for a pending connect | S-2 | Probes P2, P3: 10.35 s against 1 ms | Promote: CR-002 | This ticket |
| C-3 | A VPN in use is also accepted but not listed | DEC-005, Non-Goals | Left out on purpose, and the page says nothing false about it | Reject | - |
| C-4 | `mcp-gateway-addresses.ts` imports the `NodeNetwork` type from `remote-access/domain/models.ts`; Dependency Rules do not list that edge | Dependency Rules | It is the type of the network report the plan passes in; the file imports nothing | Reject as a finding; the design should list it | - |
| C-5 | `node-https` joins the server's cyclic folder group | Principle 11 | Accepted by ARCH-REV-002; no file cycle, 0 new reciprocal pairs (IMP-05) | Reject | - |
| C-6 | "Allow it in Phone Setup" needs one more step and also turns Phone access on | REQ-003, DEC-004 | The approved link; the network can be allowed there (IMP-10 A5) | Reject | - |
| C-7 | A loopback-only server on macOS keeps the Docker row | REQ-001 | The row is true (IMP-11). Only the design walk's words are wrong | Reject; the design should correct the walk row | - |
| C-8 | The certificate is made only when there is a row | NA-10 | Same answer, documented | Reject | - |
| C-9 | `#Cert-SHA256=` in other capitals is read as "no part" | - | The page never produces it; over https it is still refused | Reject (contrived) | - |

## Structural / Design Checks

| Check | Category | Result | Evidence |
| --- | --- | --- | --- |
| Runtime correctness | 1 | Fail | CR-001, CR-002. All other paths traced and right |
| Behavior-defining supplements | 1 | N/A | None |
| Data contract followed | 2 | Pass | The part travels only in `url`; both route fields have one writer and one reader |
| Persisted-data decision | 2 | Pass | `url` stored unchanged; `ensure()` never replaces a certificate |
| Reusable owned structures; tightness | 2 | Pass | One hash function, one address list |
| Spines; off-spine concerns | 3 | Pass | DS-001 and DS-002 in the designed order |
| Design health assessment kept | 4 | Pass | The move and the shared function are done; Key Vault's list tested before the move |
| Ownership, reuse, coordination, duplication | 4 | Pass | No second hash, list or certificate instance |
| Empty indirection; Authoritative Boundary Rule | 4 | Pass | - |
| Dependency graph | 5 | Pass | `check:module-cycles`, IMP-05: 0 new reciprocal pairs; the five edges match the plan, C-4 aside. `node-certificate/` is a leaf; `mcp-gateway/` does not import `key-vault/` |
| Visible dependencies | 5 | Pass | Certificate, network, listen and the Docker value are passed in |
| Interface clarity | 6 | Pass | - |
| File responsibility, placement, layout | 7 | Pass | - |
| Naming | 8 | Pass | "Fingerprint" as in the vault access key |
| Patch-on-patch | 9 | Pass | - |
| Tests: clear, reusable, none stale | 11 | Pass | Real TLS; received bytes are asserted; NAS-90 to NAS-93 named |
| Test plan and placement | 11 | Pass | Nothing outside the picked groups; new tests in their groups' folders; one catalog line added; `check:test-catalog` passes |
| API/E2E readiness | 11 | Pass, after the findings | - |

## Source File Size And Structure Audit

Non-empty lines (`grep -c '[^[:space:]]'`), base -> branch.

| Source file | Before | After | Verdict |
| --- | --- | --- | --- |
| `autobyteus-server-ts/src/compositions/build-studio-server.ts` | 473 | 473 | Pass |
| `autobyteus-server-ts/src/compositions/node-access-composition.ts` | 143 | 155 | Pass |
| `autobyteus-server-ts/src/key-vault/key-vault.ts` | 228 | 228 | Pass |
| `autobyteus-server-ts/src/mcp-gateway/mcp-gateway-addresses.ts` | - | 64 | Pass |
| `autobyteus-server-ts/src/api/rest/mcp-gateway.ts` (was `mcp-gateway-token.ts`) | 19 | 30 | Pass |
| `autobyteus-server-ts/src/node-https/{node-certificate,node-https-addresses}.ts` | 50, moved | 51, 44 | Pass |
| `autobyteus-ts/src/node-certificate/certificate-fingerprint.ts` | - | 26 | Pass |
| `autobyteus-ts/src/tools/mcp/server/{pinned-fetch,http-managed-mcp-server}.ts` | -, 38 | 47, 44 | Pass |
| `autobyteus-web/components/tools/McpGatewayPanel.vue` | 194 | 253 | Pass, one card |

## Legacy / Dead Code

No compatibility path, no old behavior kept, no dead code in the touched files. FU-003 is rightly a follow-up: its file is not touched and the page does not use it.

## Docs-Impact Verdict

Docs are updated with the change and match the code. After CR-001, check `mcp_gateway.md` ("Addresses For Other Nodes": the `local-network` row and `localNetworkRefused`; "Use It From Another Node": steps 4 and 5) against the corrected rule.

## Upstream Material Premises

MP-1, MP-2 and MP-3 of ARCH-REV-002: `Confirmed`. New premises are S-1 and S-2 above.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Runtime Correctness And Behavioral Fidelity | 7 | CR-001 (High), CR-002 (Medium) |
| 2 | Data Contract And Data-Model Tightness | 10 | - |
| 3 | Data-Flow Spine Clarity And Preservation | 10 | - |
| 4 | Ownership Clarity And Boundary Encapsulation | 10 | - |
| 5 | Dependency Graph And Direction | 10 | - |
| 6 | API / Interface / Query / Command Clarity | 10 | - |
| 7 | Separation Of Concerns And File Placement | 10 | - |
| 8 | Naming Quality And Local Readability | 10 | - |
| 9 | No Backward-Compatibility / No Legacy Retention | 10 | - |
| 10 | Cleanup Completeness | 10 | - |
| 11 | Tests And API/E2E Readiness | 10 | - |

Overall 9.7. Pass bar 9.2 in every category: not met (category 1).

## Findings

### CR-001: the page says the node refuses a local network it accepts

- Severity `High`, category 1. Protects REQ-001 ("for the local network while this node accepts it"), REQ-003 and UC-001. Gate: C-1, S-1
- Problem: network admission accepts a local network in two ways: allowed in Phone Setup, or listed in `AUTOBYTEUS_ALLOWED_CLIENT_NETWORKS` (`node-access/services/network-admission.ts:110`; `compositions/node-access-composition.ts:115`). The list knows only the first (`mcp-gateway/mcp-gateway-addresses.ts:42` and `:67`). On a node set up the second way, the page shows no local-network address and says "This node doesn't accept your local network yet", even to an owner who reaches the node through that very network. Its link then has him allow the network again and turn Phone access on, which he does not need. The second way is what our own Nodes page tells him to do for a node in his local network (`nodesPage.ts:139`)
- Evidence: probe P1 in `evidence/code-review/probes.txt`: admission answers `true` for 192.168.2.77, the list answers `{"addresses":[],"localNetworkRefused":true}`
- Origin: the code follows the design. Rules 2 and 5 and the overlap row "Accepted networks" (`design-spec.md:177`, `:180`, `:215`) take `NodeNetwork.localNetwork.allowed` as the whole answer. ARCH-REV-002 agreed because "both read the same store"; the configured networks are not in that store
- Required action: the design decides how the list learns what admission really accepts, configured networks included, for `local-network` rows and for `localNetworkRefused`, with admission staying the one owner of that rule. Say what a configured network that covers only part of the local network means. Then code, one test for this case, and the docs lines above. Admission itself and DEC-005's exclusion of VPN addresses do not change
- Classification: `Design Impact`, Solution Designer

### CR-002: closing a connection to a node that does not answer takes up to 10 seconds

- Severity `Medium`, category 1. Protects UC-003 and the existing "a save can close this instance while it is still connecting" (`base-managed-mcp-server.ts:70`). Gate: C-2, S-2
- Problem: `pinned.close()` is undici's `Agent.close()` (`pinned-fetch.ts:48`, registered at `http-managed-mcp-server.ts:30`). It waits for a pending connect, even though the transport has already aborted the request, until undici's 10 s connect timeout. With the other computer asleep, stopping an agent (`mcp-server-cleanup-step.ts`) or saving the MCP server entry (`mcp-config-service.ts:279`, inside its write lock, so other MCP saves wait too) can hang that long. An address without a fingerprint closes at once
- Evidence: probe P2: 10,350 ms against 1 ms. Probe P3: `destroy()` instead of `close()` takes 2 ms
- Required action: end the connections without waiting. `dispatcher.destroy()` is enough, because the transport is closed first; correct the comment at `pinned-fetch.ts:19`, and the design's words on `close()`. Add a test that closes while the connect is pending
- Classification: `Local Fix`, implementation. It goes along with the design correction, so there is one round

## Follow-ups

- Added by this review: None. The two base reds of IMP-09 are known. `server-package-contents.test.ts` also fails on any built server (probe P4); autobyteus-512 and autobyteus-910 already recorded it

## Classification

`Design Impact` (CR-001), with one `Local Fix` (CR-002) in the same round.

## Recommended Recipient

`/solution_designer`

## Residual Risks

- AC-002 (a second machine), AC-003 (a Docker node's tool call), real Linux, WSL and Windows, and the installed app are still unproven; they are API/E2E's
- To carry to delivery: a new beta release after the merge (REQ-007, AC-007; it replaces "No release"). Beta notes, user action: both nodes need the new version before one can use the other's https address

## Latest Authoritative Result

- Review Decision: `Fail`
- Supported Product Scenario Gate: `Pass`. Material-Premise Gate: `Pass`
- Score: overall 9.7; category 1 at 7 (CR-001, CR-002)
- Recommended Recipient: `/solution_designer`
- Notes: the certificate check itself, the point the implementer asked to look at hardest, holds. No request byte reaches a socket before the comparison, a missing certificate is a mismatch, and `rejectUnauthorized: false` appears only there
