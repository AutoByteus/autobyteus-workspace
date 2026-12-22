# Implementation Handoff: autobyteus-916

Worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-916-gateway-for-other-nodes`, branch
`codex/autobyteus-916-gateway-for-other-nodes` (not pushed), target `origin/personal`. Code is at `a6bf3377fe`;
later commits on the branch add only ticket documents and evidence.

**Release: a new beta after the merge into `personal`** (REQ-007, AC-007, DEC-008; SR-006). It replaces the Task's
"No release". Beta notes, user action: **both nodes need the new version** before one can use the other's `https`
address.

## Upstream Artifact Package

All in `tickets/in-progress/autobyteus-916-gateway-for-other-nodes/`.

- Upstream review applicability and handoff-rule result: independent architecture review selected (Medium, High);
  ARCH-REV-002 Pass
- Requirements doc: `requirements-doc.md` (approved SR-004; SR-006 adds the beta)
- Investigation notes: `investigation-notes.md`
- Solution revision record: `solution-revision-record.md`
- Design spec: `design-spec.md` (SR-005)
- Supplemental task artifacts: `solution-handoff.md`, `follow-ups.md`, the designer's prototypes in `evidence/`
- Design review report: `design-review-report.md`
- Architecture review revision record: `architecture-review-revision-record.md`
- Triggering rework report: `N/A`

## Current Implementation Summary

The MCP Gateway page now lists, under this window's address, the node's `https` gateway addresses for other
AutoByteus nodes. Each ends in `#cert-sha256=<fingerprint of the node's certificate>`. Our MCP client, given such an
address, checks the certificate after the TLS handshake and before any request byte, so the token goes only to that
node. An address without the part connects as before. Admission, the token rule, the https port and Key Vault's
behaviour are unchanged.

- Implementation cycle: `Initial`
- Implementation revision record: `implementation-revision-record.md`
- Current implementation revision ID: `IR-001`
- Related solution revision IDs: SR-005 (implemented), SR-006 (release only)
- Related architecture-review revision IDs: ARCH-REV-002
- Related code-review / API/E2E / delivery revision IDs: `N/A`
- Triggering finding IDs: `N/A`

## Routing Classification (Mandatory)

- Task size: `Medium`
- Architecture risk: `High`
- Design classification section / evidence reference: design spec, "Task Size And Architectural Risk"
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale: three packages (`autobyteus-ts` client, one server route and a moved module, one web panel),
  +332 / -72 source lines; certificate checking on a connection that carries a token, and a new address form
- Selected route: `Code Review`
- Lightweight implementation self-review completed for the direct route: `Not Applicable`
- New design impact or escalation trigger: `None`. Network admission, the token rule and Key Vault's behaviour were not
  changed

## Reviewed Behavior Implementation Trace

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-001 | The owner picks the local-network address and copies it or the config | `McpGatewayPanel.vue` → `GET /rest/mcp-gateway/addresses` (`api/rest/mcp-gateway.ts`) → `mcp-gateway/mcp-gateway-addresses.ts` → node network report, `NodeCertificate.ensure()`, `node-https/node-https-addresses.ts`, `withCertificateFingerprint` | Works on the real page and, from this computer, with the built client (IMP-10). Not proven from a second machine (AC-002) |
| UC-002 | A Docker node on this computer gets its own address; Linux has a docs step | Same path; `docker-same-computer` only when the node's platform is macOS (`node-access-composition.ts`) | Row rendered; Docker Desktop reaching a loopback listener observed (IMP-11). A tool call from a Docker node was not run (AC-003) |
| UC-003 | An agent on the other node calls a tool; a wrong computer gets nothing | `HttpManagedMcpServer` → `pinnedFetchFor(url)` (`tools/mcp/server/pinned-fetch.ts`) → SDK `StreamableHTTPClientTransport` → node https port → gateway access gate | Right, other, renewed, malformed and `http` cases against real TLS (IMP-01); a real https port with the gateway routes and our client, NAS-90..93 (IMP-02) |
| UC-004 | The MCP client on this computer works as before, its address picked at first | `McpGatewayPanel.vue`: the window row is first and picked, and does not wait for the list | Same config as before; with the list request failing, only that row, no radio (IMP-10 A3, F1) |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Key Files Or Areas

Paths are under the worktree.

- Client: `autobyteus-ts/src/node-certificate/certificate-fingerprint.ts` (new),
  `autobyteus-ts/src/tools/mcp/server/pinned-fetch.ts` (new; the only `rejectUnauthorized: false`, always followed by
  the comparison), `.../http-managed-mcp-server.ts`
- Server: `autobyteus-server-ts/src/mcp-gateway/mcp-gateway-addresses.ts` (new); `src/api/rest/mcp-gateway.ts`
  (renamed from `mcp-gateway-token.ts`); `src/node-https/node-https-addresses.ts` (moved from
  `key-vault/sharing-addresses.ts`, same rules); `src/compositions/{node-access-composition,build-studio-server}.ts`
- Web: `autobyteus-web/components/tools/McpGatewayPanel.vue`, `localization/messages/{en,zh-CN}/tools.generated.ts`;
  `utils/mcp/mcpGatewayAddresses.ts` removed
- Docs: `autobyteus-server-ts/docs/modules/mcp_gateway.md`, `autobyteus-server-ts/docs/design/node_access_model.md`,
  `autobyteus-web/docs/tools_and_mcp.md`; `TEST-CATALOG.md` (`node-certificate` folder in `ts-other`)

## Important Assumptions

- The `address` parameter is the window's own node address, as Key Vault's Sharing tab sends it.
- Docker's row is offered on macOS only: Linux refuses Docker's source network, and the Windows app is unproven.

## Known Risks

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
  passes unchanged after it

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed: `Yes`
- Dead code found elsewhere, added to `follow-ups.md`: FU-003
- Shared structures remain tight: `Yes`
- Canonical shared design guidance was reapplied: `Yes`
- Deviations from a design principle: `None`
- Changed source files within size guardrails: `Yes`. Largest is `build-studio-server.ts` (473 non-empty lines, one
  line changed); the panel is 253 (+95 / -33)

## Persisted Data Transition Check

- Approved decision: `Directly Usable — No Migration`
- Design-spec decision reference: "Persisted Data / State Transition Decision"
- Implementation follows the decision without a migration or version-specific fallback: `Yes`
- Direct-use evidence: the entry's `url` is stored unchanged; entries without the part take today's path (IMP-01); an
  existing certificate is used, a missing one is created by the existing `ensure()`
- Deviation: `None`

## Environment Or Dependency Notes

- Server tests read `autobyteus-ts` from its build: run `pnpm -C autobyteus-ts build` first.
- The E2E helper `studio-runtime-test-server.ts` passes no `listen`, so the new route answers no addresses there. A
  route test built on it must pass one.
- Untracked `autobyteus-application-{backend-sdk,sdk-contracts}/dist/` in the worktree are build outputs, not part of
  the branch.
- `origin/personal` moved by one docs commit (`9e5503e2d7`, autobyteus-910) since the branch point; no file in common.
  Not merged.

## Test Impact Plan

Written before the source changes of this round (design SR-005); it replaces the plan of the paused SR-003 round. Rows
marked *added* joined it as the change grew.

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

- The node's network report, admission and phone pairing are read or left alone, not changed: `remote-access`, `phone`,
  `ios-app`, `android-app`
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

## Checks Run

Environment unless said otherwise: macOS (Darwin 25.5.0, arm64), Node 22, under `env -i` with a temporary HOME. Evidence
files are in `tickets/in-progress/autobyteus-916-gateway-for-other-nodes/evidence/`. Rows at `60a8dff9ab` ran the same
code as `a6bf3377fe`.

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | `vitest run tests/integration/tools/mcp tests/unit/tools/mcp tests/unit/node-certificate tests/unit/secrets` | `a6bf3377fe` | as above | ts MCP client, fingerprint, secrets | AC-005, AC-006 | Pass | `IMP-01-ts-mcp-and-certificate.log` | `199 passed \| 1 skipped` |
| IMP-02 | `vitest run tests/unit/mcp-gateway tests/integration/mcp-gateway tests/unit/node-access tests/unit/secret-management/node-access` | `a6bf3377fe` | as above | gateway, node access, Key Vault sharing, NAS-90..93 | AC-001, 004, 005, 006; REQ-004 | Pass | `IMP-02-server-gateway-and-node-access.log` | `238 passed (238)` |
| IMP-03 | `vitest run` of the gateway token E2E, node access model E2E and studio server HTTP contract | `a6bf3377fe` | as above | the composed server | REQ-004 | Pass | `IMP-03-server-composed.log` | `35 passed (35)` |
| IMP-04 | `pnpm test:nuxt` of the web files of `mcp-and-tool-lists` and `web-shell` | `a6bf3377fe` | as above | panel, texts, shell | AC-001, AC-004 | Pass | `IMP-04-web-tools-and-shell.log` | `78 passed (78)`, `479 passed` |
| IMP-05 | `check:test-catalog`, `check_licensing.py`, `check_repository_artifact_hygiene.py`, `check:module-cycles --ticket`, web guards and literal audit | `a6bf3377fe`; guards `60a8dff9ab` | as above | whole repository | — | Pass | `IMP-05-gates.txt` | `no new reciprocal folder pair (exit 0)`; 3 review findings, below |
| IMP-06 | `pnpm typecheck` in server and web | `a6bf3377fe` | macOS, Node 22 | both packages | — | Pass | `IMP-06-typechecks.txt` | `production errors: 0`, test errors at baseline |
| IMP-07 | `vitest run` of the `ts-tools` and `ts-other` groups | `60a8dff9ab` | as above | autobyteus-ts | AC-005, AC-006 | Pass | `IMP-07-ts-groups.log` | `162 passed \| 1 skipped`, `1045 passed \| 1 skipped` |
| IMP-08 | `tsc -p autobyteus-ts/tsconfig.json --noEmit` | `60a8dff9ab` | as above | autobyteus-ts | — | Pass | `IMP-08-ts-compile.txt` | `error TS lines: 203`, none in the branch's files (`: 0`) |
| IMP-09 | Group `others` (server, ts, web, scripts), `test:conversation-order`, `test:native-input-history` | `60a8dff9ab` | as above | whole code base | — | **Fail: two reds that are on the base**; the rest pass | `IMP-09-others-group.log` | server `162 passed`, `1 failed` (`NAS-86`); ts 4, web 18, scripts 116, conversation order 85 passed; native-input-history `Failed to resolve import` |
| IMP-10 | `node evidence/IMP-10-rendered-gateway-page.mjs <worktree> <evidence dir>` after building server and ts | `a6bf3377fe` | built node on 0.0.0.0 with test data, `nuxt dev`, headless Chrome | the real page, its route, the built client | UC-001..004; AC-001, AC-004, AC-005 | Pass | `IMP-10-rendered-gateway-page.txt`, `.png` files | 23 `PASS`, 0 `FAIL` |
| IMP-11 | A throwaway `docker run --rm` curl container asks a listener bound to `127.0.0.1` on this Mac | `60a8dff9ab` (no product code) | Docker Desktop | the Docker row's premise | UC-002, DEC-005 | Pass | `IMP-11-docker-reaches-loopback.txt` | `HTTP 200`, source `127.0.0.1` |

One mutation check during implementation, not saved: with `pinned-fetch` changed to accept any certificate, four
certificate tests fail.

**Module-cycle review findings (IMP-05), disposition: accepted.** `node-https` joins the server's existing cyclic group
at depths 1-3 because the moved address list imports `remote-access` types and `server-addressing`, the same two imports
it had inside `key-vault` (already a member). `mcp-gateway → node-https` is the design's one owner of the https address
rules. No new reciprocal folder pair.

**Reds that are on the base (IMP-09), not from this branch:**

- `node-access-boundaries` names exactly `NAS-86`: deliberate until autobyteus-782.
- `pnpm test:native-input-history` cannot load
  `~/services/agentCollaboration/agentRunCollaborationChildHydration`, removed on the base by `c17a11f2ef`
  (autobyteus-461). Already recorded as autobyteus-823 FU-001 (Task autobyteus-827), so no new row here.

- Base merged this round: `No`
- Not run, and why:
  - AC-002, a second machine: needs a test-owned virtual machine with its own address (bridged NIC). This computer is
    always admitted on its own address (NA-3), so refusal and admission cannot be shown from here
  - AC-003, a gateway tool call from a Docker node
  - Linux, WSL and container-node address lists on real systems (unit tests with fake facts only); Windows; the
    installed desktop app
  - The rest of the rule 9 groups (`server-lifecycle`, `migrations`, `projects`, `remote-collaboration`, `app-runtime`)
    beyond IMP-03 and the built node of IMP-10
  - Browser probes under `tests/e2e`, and `others`' `native-video-node.mjs` helper (phone video, not reached)

## Frontend Rendered-Result Check

- Affected surfaces / journeys: Tools → MCP Servers → MCP Gateway tab; its link to Nodes → Phone Setup
- References: design spec (panel, texts), REQ-001..003, AC-001, AC-004
- Design system and neighbours reviewed: the panel's own cards and Copy buttons; native radios;
  the `/nodes?nodeTab=phoneSetup` link used by the Nodes page's local-allow prompts
- Rendered surface: `nuxt dev` against a test-owned built node, headless Chrome (TESTING.md, browser probes)
- Inspected: local network not accepted and accepted (through Phone Setup itself); pick, Copy, Copy JSON; arrows, Tab,
  Enter; 1280px and 420px; failed list request; English and Chinese
- Found and corrected: at 420px the part from `#` had no width, so an `https` address looked like it had none
  (`a6bf3377fe`; IMP-10 E0, E1 now measure it)
- Evidence and limits: IMP-10. The screenshots show this computer's private addresses and a masked token. Not inspected:
  the installed desktop window, a screen reader

## Downstream Coverage Hints / Suggested Scenarios

- AC-002: a test-owned virtual machine with a bridged NIC as the second node: import the copied address, call a tool;
  then no token (401), local network not allowed (refused), and another certificate at the same address.
- AC-003: a test-owned container node with this branch's build against a host node, using `host.docker.internal`.
- A node opened in a container window at a Tailscale or loopback address (`addresses` has one private-network entry, or
  none).
- Work in your own detached worktree of the exact commit under test.
- IMP-10's script is reusable; it starts its node on `0.0.0.0` for about a minute with its own data and credential.

## API / E2E / Executable Coverage Investigation And Execution Still Required

Yes: AC-002, AC-003 and the group pick of its own. After the merge, delivery releases a new beta (AC-007).
