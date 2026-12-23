# Implementation Handoff: autobyteus-916

Worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-916-gateway-for-other-nodes`, branch
`codex/autobyteus-916-gateway-for-other-nodes` (not pushed), target `origin/personal`. Round 2 (rework) code is at
`ed661ff131`, its docs at `413846f82b`; later commits add only ticket documents and evidence.

**Release: a new beta after the merge into `personal`** (REQ-007, AC-007, DEC-008; SR-006). It replaces the Task's
"No release". Beta notes, user action: **both nodes need the new version** before one can use the other's `https`
address.

## Upstream Artifact Package

All in `tickets/in-progress/autobyteus-916-gateway-for-other-nodes/`.

- Upstream review applicability and handoff-rule result: independent architecture review selected (Medium, High);
  ARCH-REV-003 Pass
- Requirements doc: `requirements-doc.md` (approved SR-004; SR-006 adds the beta; SR-007 states AC-004 for both ways
  of accepting)
- Investigation notes: `investigation-notes.md`
- Solution revision record: `solution-revision-record.md`
- Design spec: `design-spec.md` (SR-007, "What Admission Answers")
- Supplemental task artifacts: `solution-handoff.md`, `follow-ups.md`, the designer's prototypes in `evidence/`
- Design review report: `design-review-report.md`
- Architecture review revision record: `architecture-review-revision-record.md`
- Triggering rework report: `code-review-report.md` (`code-review-revision-record.md` CRR-001, CR-001 and CR-002)

## Current Implementation Summary

The MCP Gateway page lists, under this window's address, the node's `https` gateway addresses for other AutoByteus
nodes. Each ends in `#cert-sha256=<fingerprint of the node's certificate>`. Our MCP client, given such an address,
checks the certificate after the TLS handshake and before any request byte, so the token goes only to that node. An
address without the part connects as before. Admission, the token rule, the https port and Key Vault's behaviour are
unchanged.

Round 2 changed two things:

- The list now asks admission which local-network addresses it accepts, so a network listed in
  `AUTOBYTEUS_ALLOWED_CLIENT_NETWORKS` counts, not only one allowed in Phone Setup.
- Closing a connection with a fingerprint no longer waits for a pending connect.

- Implementation cycle: `Rework`
- Implementation revision record: `implementation-revision-record.md`
- Current implementation revision ID: `IR-002`
- Related solution revision IDs: SR-005 and SR-007 (implemented), SR-006 (release only)
- Related architecture-review revision IDs: ARCH-REV-003
- Related code-review / API/E2E / delivery revision IDs: CRR-001
- Triggering finding IDs: CR-001, CR-002

### Review Findings (CRR-001)

| Finding | Disposition | What Was Done | Proof |
| --- | --- | --- | --- |
| CR-001 (High): the page calls a network refused that admission accepts | Fixed (design SR-007) | `NetworkAdmission.acceptsNetworkOf(localAddress)`: true when the owner allowed the local network, or a listed network overlaps the address's subnet (in part counts). `mcpGatewayAddresses` gets it as a function from the composition root, asks for all local addresses together, and builds the `local-network` rows and `localNetworkRefused` from the answers. It no longer reads `localNetwork.allowed`. Admission's own rules are unchanged. `mcp_gateway.md` lines corrected | IMP-12 (red), IMP-14, IMP-19 |
| CR-002 (Medium): close takes about 10 s when the other computer does not answer | Fixed | `pinned-fetch.ts`: `close()` calls undici `destroy()`, comments corrected. Test: close while the connect is pending | IMP-12 (red, 10.8 s), IMP-13 |

## Routing Classification (Mandatory)

- Task size: `Medium`
- Architecture risk: `High`
- Design classification section / evidence reference: design spec, "Task Size And Architectural Risk"
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale: three packages (`autobyteus-ts` client, one server route and a moved module, one web panel),
  +380 / -73 source lines for the whole branch (round 2 adds a read-only question to network admission); certificate
  checking on a connection that carries a token, and a new address form
- Selected route: `Code Review`
- Lightweight implementation self-review completed for the direct route: `Not Applicable`
- New design impact or escalation trigger: `None`. What admission admits, the token rule and Key Vault's behaviour were
  not changed

## Reviewed Behavior Implementation Trace

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-001 | The owner picks the local-network address and copies it or the config; it is listed while the node accepts that network, by either way | `McpGatewayPanel.vue` → `GET /rest/mcp-gateway/addresses` (`api/rest/mcp-gateway.ts`) → `mcp-gateway/mcp-gateway-addresses.ts` → node network report, `NetworkAdmission.acceptsNetworkOf`, `NodeCertificate.ensure()`, `node-https/node-https-addresses.ts`, `withCertificateFingerprint` | Real page: allowed in Phone Setup (IMP-10) and accepted by the setting alone, also in part (IMP-19). Built client from this computer (IMP-10). Not proven from a second machine (AC-002) |
| UC-002 | A Docker node on this computer gets its own address; Linux has a docs step | Same path; `docker-same-computer` only when the node's platform is macOS (`node-access-composition.ts`) | Row rendered; Docker Desktop reaching a loopback listener observed (IMP-11). A tool call from a Docker node was not run (AC-003) |
| UC-003 | An agent on the other node calls a tool; a wrong computer gets nothing; closing does not wait for a silent computer | `HttpManagedMcpServer` → `pinnedFetchFor(url)` (`tools/mcp/server/pinned-fetch.ts`) → SDK `StreamableHTTPClientTransport` → node https port → gateway access gate | Right, other, renewed, malformed and `http` cases against real TLS; close while connecting returns at once and sends nothing later (IMP-13); a real https port with the gateway routes and our client, NAS-90..93 (IMP-14) |
| UC-004 | The MCP client on this computer works as before, its address picked at first | `McpGatewayPanel.vue`: the window row is first and picked, and does not wait for the list | Same config as before; with the list request failing, only that row, no radio (IMP-10 A3, F1) |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Key Files Or Areas

Paths are under the worktree.

- Client: `autobyteus-ts/src/node-certificate/certificate-fingerprint.ts` (new),
  `autobyteus-ts/src/tools/mcp/server/pinned-fetch.ts` (new; the only `rejectUnauthorized: false`, always followed by
  the comparison; round 2: `destroy()`), `.../http-managed-mcp-server.ts`
- Server: `autobyteus-server-ts/src/mcp-gateway/mcp-gateway-addresses.ts` (new); `src/api/rest/mcp-gateway.ts`
  (renamed from `mcp-gateway-token.ts`); `src/node-https/node-https-addresses.ts` (moved from
  `key-vault/sharing-addresses.ts`, same rules); `src/compositions/{node-access-composition,build-studio-server}.ts`
- Round 2, server: `src/node-access/services/network-admission.ts` (`acceptsNetworkOf`),
  `src/node-access/domain/ip-network.ts` (`ipNetworksOverlap`)
- Web (no change in round 2): `autobyteus-web/components/tools/McpGatewayPanel.vue`,
  `localization/messages/{en,zh-CN}/tools.generated.ts`; `utils/mcp/mcpGatewayAddresses.ts` removed
- Docs: `autobyteus-server-ts/docs/modules/mcp_gateway.md`, `autobyteus-server-ts/docs/design/node_access_model.md`,
  `autobyteus-web/docs/tools_and_mcp.md`; `TEST-CATALOG.md` (`node-certificate` folder in `ts-other`)

## Important Assumptions

- The `address` parameter is the window's own node address, as Key Vault's Sharing tab sends it.
- Docker's row is offered on macOS only: Linux refuses Docker's source network, and the Windows app is unproven.

## Known Risks

- A local network listed only in part shows its address, and computers outside the listed part are still refused. This
  is the design's choice (SR-007) and `mcp_gateway.md` says so.
- **Phone Setup, one step more than the line suggests.** "Allow it in Phone Setup" opens that page on its recommended
  way (Tailscale when it is on). The local network is asked on the "Same Wi-Fi or LAN" tab, and the one button there,
  "Turn on, allow and show QR code", also turns Phone access on (IMP-10 A4, A5). The link is the designed one (REQ-003,
  DEC-004); nothing was changed for this.
- A loopback-only server on macOS keeps the Docker row (design rules 1-5), although the design walk says "No rows".
  I followed the rules: Docker Desktop does reach a `127.0.0.1` listener (IMP-11).
- The first row reads "For this computer" also in a window that is on another node, as designed.
- `ensure()` runs only when there is at least one row (DS-001 names it first). Same answer; a node with nothing to list
  does not create a certificate.
- FU-001 stays: two nodes that add each other's gateway can loop.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: `Feature`
- Reviewed root-cause classification: `File Placement Or Responsibility Drift` (the https address list in `key-vault/`)
- Reviewed refactor decision: `Refactor Needed Now` (the move, one fingerprint function)
- Implementation matched the reviewed assessment: `Yes`
- If challenged, routed as `Design Impact`: `N/A`
- Evidence / notes: Key Vault's address list was given a test through `KeyVault.sharing` before the move (15 cases); it
  passes unchanged after it. Round 2 keeps admission the one owner of what is accepted: the list imports neither
  `NetworkAdmission` nor reads `localNetwork.allowed`

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed: `Yes`
- Dead code found elsewhere, added to `follow-ups.md`: FU-003
- Shared structures remain tight: `Yes`
- Canonical shared design guidance was reapplied: `Yes`
- Deviations from a design principle: `None`
- Changed source files within size guardrails: `Yes`. Largest is `build-studio-server.ts` (473 non-empty lines, one
  line changed); the panel is 253 (+95 / -33); `network-admission.ts` is 152

## Persisted Data Transition Check

- Approved decision: `Directly Usable — No Migration`
- Design-spec decision reference: "Persisted Data / State Transition Decision"
- Implementation follows the decision without a migration or version-specific fallback: `Yes`
- Direct-use evidence: the entry's `url` is stored unchanged; entries without the part take today's path (IMP-13); an
  existing certificate is used, a missing one is created by the existing `ensure()`
- Deviation: `None`

## Environment Or Dependency Notes

- Server tests read `autobyteus-ts` from its build: run `pnpm -C autobyteus-ts build` first.
- The E2E helper `studio-runtime-test-server.ts` passes no `listen`, so the new route answers no addresses there. A
  route test built on it must pass one.
- Untracked `autobyteus-application-{backend-sdk,sdk-contracts}/dist/` in the worktree are build outputs, not part of
  the branch.
- `origin/personal` is at `47e03d9139` (autobyteus-910, autobyteus-150); no file in common with this branch. Not
  merged.

## Test Impact Plan

Written before the source changes of this round (design SR-005); it replaces the plan of the paused SR-003 round. Rows
marked *added* joined it as the change grew. Round 2's part is below it.

Picked groups: every group whose feature the change touches, and every group the catalog names for this kind of change.

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `mcp-and-tool-lists` | The gateway's new address list, its owner route and the MCP Gateway panel | — |
| `node-access` | A new route; the node certificate and the https address list move; Key Vault's list | — |
| `ts-tools` | The MCP client checks the certificate an address names | — |
| `ts-other` | `secrets/shared-vault-https.ts` uses the shared fingerprint; new folder `node-certificate/` | — |
| `web-shell` | Texts change in English and Chinese | — |
| `server-lifecycle`, `migrations`, `projects`, `remote-collaboration`, `app-runtime` | The server composition passes the certificate, network report and listen address to the REST routes | 9 (server composition) |
| `others` | Every ticket | — |

Unaffected areas:

- The node's network report, admission rules and phone pairing are read or left alone, not changed: `remote-access`,
  `phone`, `ios-app`, `android-app`
- No change to a run, runtime, agent tool set, conversation, stored data, application or desktop shell: all other groups

Search: every name the change removes or renames, and every owner it changes.

| Name Or Owner | Command | Tests Found |
| --- | --- | --- |
| `sharingAddresses`, `sharing-addresses` (moved, renamed) | `grep -rln` over `autobyteus-server-ts/tests`, `autobyteus-ts/tests`, `autobyteus-web` | none |
| `mcp-gateway-token.ts`, `registerMcpGatewayTokenRoutes` (renamed) | same | `tests/e2e/mcp/mcp-gateway-token.e2e.test.ts` (by file name only; it calls the route) |
| `NodeCertificate`, `shared-vault-https` (hash moves) | same | `secret-vault-lifecycle.test.ts`, `test-shared-vault.test.ts`, `node-https-port.test.ts`, `shared-vault-client.test.ts` |
| `HttpManagedMcpServer` | same | `unit/tools/mcp/{http-managed-mcp-server,server-instance-manager}.test.ts`, `integration/tools/mcp/{http-managed-mcp-server,secret-reference-resolution}.test.ts` |
| `McpGatewayPanel`, `utils/mcp/mcpGatewayAddresses` (removed) | same | `McpGatewayPanel.spec.ts`, `ToolsManagementWorkspace.reloadSchema.spec.ts` (stubs the panel), `utils/mcp/__tests__/mcpGatewayAddresses.spec.ts` |
| `KeyVault.sharing` | `grep -rn "vault/sharing"` | `tests/e2e/node-access/node-access-model.e2e.test.ts` (calls the route; asserts no address) |

Coverage decisions:

| Test Path Or Case | Group | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| `server/tests/unit/secret-management/node-access/key-vault-sharing-addresses.test.ts` | `node-access` | Add, before the move | Preserved: Key Vault sharing | The list had no test; through `KeyVault.sharing` so it runs unchanged after the move |
| `ts/tests/unit/node-certificate/certificate-fingerprint.test.ts` (catalog line added to `ts-other`) | `ts-other` | Add | AC-005, AC-006 | Add, read, refuse malformed and `http` |
| `ts/tests/integration/tools/mcp/pinned-fetch.test.ts`, `tls-front.ts` | `ts-tools` | Add | AC-005, AC-006 | Real TLS: right, other, renewed certificate; nothing sent |
| `ts/tests/integration/tools/mcp/http-managed-mcp-server.test.ts` | `ts-tools` | Needs Update | AC-005, AC-006 | TLS cases at connect, on a tool call, close with an open event stream |
| `ts/tests/unit/tools/mcp/*`, `secret-reference-resolution.test.ts` | `ts-tools` | Still Valid | AC-006 | Addresses without a fingerprint take today's path |
| `ts/tests/unit/secrets/shared-vault-client.test.ts` | `ts-other` | Still Valid | — | Injects the sender |
| `server/tests/unit/secret-management/node-access/{secret-vault-lifecycle,test-shared-vault}.test.ts`, `unit/node-access/node-https-port.test.ts` | `node-access` | Still Valid | Preserved: Key Vault sharing | Same certificate and hash |
| `server/tests/unit/mcp-gateway/mcp-gateway-addresses.test.ts` | `mcp-and-tool-lists` | Add | AC-001, AC-004 | macOS, Linux, WSL, container, https window, loopback-only server, `localNetworkRefused` |
| `server/tests/integration/mcp-gateway/mcp-gateway-owner-routes.integration.test.ts` | `mcp-and-tool-lists` | Add | REQ-001 | The addresses route and its `address` parameter |
| *added* `server/tests/integration/mcp-gateway/mcp-gateway-node-tls.integration.test.ts` | `mcp-and-tool-lists` | Add | AC-005, AC-006, UC-003; NAS-90..93 | The node's own https port, the gateway routes and our client together |
| *added* `server/tests/unit/node-access/node-route-permissions.test.ts` | `node-access` | Needs Update | REQ-004 | The new route is an owner action |
| `server/tests/e2e/mcp/mcp-gateway-token.e2e.test.ts`, `e2e/node-access/node-access-model.e2e.test.ts` | `mcp-and-tool-lists`, `node-access` | Still Valid | REQ-004 | Token, admission and route prefix rules do not change |
| `web/components/tools/__tests__/mcp-and-tool-lists/McpGatewayPanel.spec.ts` | `mcp-and-tool-lists` | Needs Update | AC-001, AC-004 | Rows from the route, pick, "not accepted" line, failed request; the description text changed |
| `web/utils/mcp/__tests__/mcpGatewayAddresses.spec.ts` | `mcp-and-tool-lists` | Stale / Remove | — | Its module goes: the node builds the list |
| Server composition users (rule 9 groups) | rule 9 | Still Valid | — | No start order, migration or lifecycle change; only arguments to the REST routes. Run the composed-server tests that reach these routes, and both typechecks |

- Selected to run: IMP-01..IMP-11

Round 2 (CR-001, CR-002; design SR-007), written before its source changes. Picked groups: `node-access` (admission
gains a question), `mcp-and-tool-lists` (which rows the list has), `ts-tools` (how the client closes), `others`.
Searched: `NetworkAdmission`, `ip-network.js`, `mcpGatewayAddresses` (its sources gain `acceptsNetworkOf`),
`pinnedFetchFor`.

| Test Path Or Case | Group | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| `server/tests/unit/node-access/network-admission.test.ts` | `node-access` | Needs Update | AC-004 | `acceptsNetworkOf`: allowed, listed, listed in part, neither, two networks, read again, facts unreadable |
| `server/tests/unit/mcp-gateway/mcp-gateway-addresses.test.ts` | `mcp-and-tool-lists` | Needs Update | AC-004 | A network accepted by the setting alone; one of two accepted; the sources gain the question |
| `ts/tests/integration/tools/mcp/http-managed-mcp-server.test.ts` | `ts-tools` | Needs Update | UC-003, CR-002 | Close while the connect is pending: at once, and nothing sent later |
| `ts/tests/integration/tools/mcp/pinned-fetch.test.ts` | `ts-tools` | Still Valid | AC-005, AC-006 | The certificate check does not change |
| `server/tests/unit/private-network/provider-switch.test.ts` (search hit), `e2e/node-access/node-access-model.e2e.test.ts` | their groups | Still Valid | REQ-004 | What admission admits does not change |

- Selected to run: IMP-12..IMP-19, and IMP-10 again

## Checks Run

Environment unless said otherwise: macOS (Darwin 25.5.0, arm64), Node 22, under `env -i` with a temporary HOME. Evidence
files are in `tickets/in-progress/autobyteus-916-gateway-for-other-nodes/evidence/`.

Current results. Round 2 rows replace round 1's IMP-01, 02, 03 and 08 (their files stay in `evidence/`). Rows from
round 1 stand where round 2 did not reach their code.

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-12 | The new round 2 tests against the code before the fix | `4845ab6bb0` + the three test files | as above | admission, list, client close | CR-001, CR-002 | **Fail as expected** | `IMP-12-red-before-fix.log` | 5 server tests and the close test fail |
| IMP-13 | `vitest run tests/integration/tools/mcp tests/unit/tools/mcp tests/unit/node-certificate tests/unit/secrets` | `ed661ff131` | as above | ts MCP client, fingerprint, secrets | AC-005, AC-006, CR-002 | Pass | `IMP-13-ts-mcp-and-certificate.log` | `200 passed \| 1 skipped` |
| IMP-14 | `vitest run` of `mcp-gateway` and `node-access` unit and integration, Key Vault node access, provider switch | `ed661ff131` | as above | gateway, node access, Key Vault sharing, NAS-90..93 | AC-001, 004, 005, 006; REQ-004 | Pass | `IMP-14-server-gateway-and-node-access.log` | `248 passed (248)` |
| IMP-15 | `vitest run` of the gateway token E2E, node access model E2E and studio server HTTP contract | `ed661ff131` | as above | the composed server | REQ-004 | Pass | `IMP-15-server-composed.log` | `35 passed (35)` |
| IMP-16 | `pnpm typecheck` in server; `tsc -p autobyteus-ts/tsconfig.json --noEmit` | `413846f82b` | as above | server, autobyteus-ts | — | Pass | `IMP-16-typechecks.txt` | server `production errors: 0`, test errors at baseline; ts `error TS lines: 203`, none in the branch's files |
| IMP-17 | `check:test-catalog`, `check_licensing.py`, `check_repository_artifact_hygiene.py`, `check:module-cycles --ticket` | `413846f82b` | as above | whole repository | — | Pass | `IMP-17-gates.txt` | `no new reciprocal folder pair (exit 0)`; 3 review findings, below |
| IMP-18 | Group `others`, server and ts | `413846f82b` | as above | server, autobyteus-ts | — | **Fail: one red that is on the base**; the rest pass | `IMP-18-others-group.log` | server `162 passed`, `1 failed` (`NAS-86`); ts `4 passed` |
| IMP-10 | `node evidence/IMP-10-rendered-gateway-page.mjs <worktree> <evidence dir>` after building server and ts | `413846f82b` | built node on 0.0.0.0 with test data, `nuxt dev`, headless Chrome | the real page, its route, the built client | UC-001..004; AC-001, AC-004, AC-005 | Pass | `IMP-10-rendered-gateway-page.txt`, `.png` files | 23 `PASS`, 0 `FAIL` |
| IMP-19 | `node evidence/IMP-19-accepted-by-setting.mjs <worktree> <evidence dir>` after building the server; the node restarted with each value of `AUTOBYTEUS_ALLOWED_CLIENT_NETWORKS` | `413846f82b` | as IMP-10 | the real page and its route on a node never allowed in Phone Setup | AC-004 | Pass | `IMP-19-accepted-by-setting.txt`, `.png` files | J1 whole network and J2 one other computer of it: row, no line; J3 another network and J4 unset: no row, the line |
| IMP-04 | `pnpm test:nuxt` of the web files of `mcp-and-tool-lists` and `web-shell` | `a6bf3377fe` | as above | panel, texts, shell (unchanged since) | AC-001, AC-004 | Pass | `IMP-04-web-tools-and-shell.log` | `78 passed (78)`, `479 passed` |
| IMP-05 | Web guards and literal audit (its other gates are redone by IMP-17) | `60a8dff9ab` | as above | autobyteus-web (unchanged since) | — | Pass | `IMP-05-gates.txt` | guards pass |
| IMP-06 | `pnpm typecheck` in web (server is redone by IMP-16) | `a6bf3377fe` | as above | autobyteus-web (unchanged since) | — | Pass | `IMP-06-typechecks.txt` | web test errors at baseline |
| IMP-07 | `vitest run` of the `ts-tools` and `ts-other` groups (their MCP, certificate and secrets files are redone by IMP-13) | `60a8dff9ab` | as above | autobyteus-ts outside the MCP client (unchanged since) | — | Pass | `IMP-07-ts-groups.log` | `162 passed \| 1 skipped`, `1045 passed \| 1 skipped` |
| IMP-09 | Group `others` web and scripts, `test:conversation-order`, `test:native-input-history` (server and ts are redone by IMP-18) | `60a8dff9ab` | as above | web and scripts (unchanged since) | — | **Fail: one red that is on the base**; the rest pass | `IMP-09-others-group.log` | web 18, scripts 116, conversation order 85 passed; native-input-history `Failed to resolve import` |
| IMP-11 | A throwaway `docker run --rm` curl container asks a listener bound to `127.0.0.1` on this Mac | `60a8dff9ab` (no product code) | Docker Desktop | the Docker row's premise | UC-002, DEC-005 | Pass | `IMP-11-docker-reaches-loopback.txt` | `HTTP 200`, source `127.0.0.1` |

One mutation check during round 1, not saved: with `pinned-fetch` changed to accept any certificate, four certificate
tests fail.

**Module-cycle review findings (IMP-17, the same three as round 1), disposition: accepted.** `node-https` joins the
server's existing cyclic group at depths 1-3 because the moved address list imports `remote-access` types and
`server-addressing`, the same two imports it had inside `key-vault` (already a member). `mcp-gateway → node-https` is
the design's one owner of the https address rules. No new reciprocal folder pair.

**Reds that are on the base, not from this branch:**

- `node-access-boundaries` names exactly `NAS-86` (IMP-18): deliberate until autobyteus-782.
- `pnpm test:native-input-history` cannot load
  `~/services/agentCollaboration/agentRunCollaborationChildHydration` (IMP-09), removed on the base by `c17a11f2ef`
  (autobyteus-461). Already recorded as autobyteus-823 FU-001 (Task autobyteus-827), so no new row here.

- Base merged this round: `No`
- Not run, and why:
  - AC-002, a second machine: needs a test-owned virtual machine with its own address (bridged NIC). This computer is
    always admitted on its own address (NA-3), so refusal and admission cannot be shown from here. So IMP-19 shows what
    the page lists for each setting, not that a second computer gets in or is refused
  - AC-003, a gateway tool call from a Docker node
  - CR-002 through a running node (stop an agent, or save the MCP entry, while its connect hangs): proven at
    `HttpManagedMcpServer.close()`, which the review names as the path of both
  - Linux, WSL and container-node address lists on real systems (unit tests with fake facts only); Windows; the
    installed desktop app
  - The rest of the rule 9 groups (`server-lifecycle`, `migrations`, `projects`, `remote-collaboration`, `app-runtime`)
    beyond IMP-15 and the built node of IMP-10
  - Browser probes under `tests/e2e`, and `others`' `native-video-node.mjs` helper (phone video, not reached)

## Frontend Rendered-Result Check

- Affected surfaces / journeys: Tools → MCP Servers → MCP Gateway tab; its link to Nodes → Phone Setup
- References: design spec (panel, texts), REQ-001..003, AC-001, AC-004
- Design system and neighbours reviewed: the panel's own cards and Copy buttons; native radios;
  the `/nodes?nodeTab=phoneSetup` link used by the Nodes page's local-allow prompts
- Rendered surface: `nuxt dev` against a test-owned built node, headless Chrome (TESTING.md, browser probes)
- Inspected: local network not accepted and accepted through Phone Setup itself (IMP-10); accepted by the setting alone,
  in whole and in part, and listed elsewhere (IMP-19); pick, Copy, Copy JSON; arrows, Tab, Enter; 1280px and 420px;
  failed list request; English and Chinese
- Found and corrected: round 1, at 420px the part from `#` had no width, so an `https` address looked like it had none
  (`a6bf3377fe`; IMP-10 E0, E1 measure it). Round 2 changes no web code; no new defect seen
- Evidence and limits: IMP-10, IMP-19. The screenshots show this computer's private addresses and a masked token. Not
  inspected: the installed desktop window, a screen reader

## Downstream Coverage Hints / Suggested Scenarios

- AC-002: a test-owned virtual machine with a bridged NIC as the second node: import the copied address, call a tool;
  then no token (401), local network not allowed (refused), and another certificate at the same address. Also the node
  accepting it by `AUTOBYTEUS_ALLOWED_CLIENT_NETWORKS` alone.
- AC-003: a test-owned container node with this branch's build against a host node, using `host.docker.internal`.
- CR-002 on real systems: with the other computer asleep, stop the agent or save its MCP entry.
- A node opened in a container window at a Tailscale or loopback address (`addresses` has one private-network entry, or
  none).
- Work in your own detached worktree of the exact commit under test.
- IMP-10's and IMP-19's scripts are reusable; each starts its node on `0.0.0.0` with its own data and credential.

## API / E2E / Executable Coverage Investigation And Execution Still Required

Yes: AC-002, AC-003 and the group pick of its own. After the merge, delivery releases a new beta (AC-007).
