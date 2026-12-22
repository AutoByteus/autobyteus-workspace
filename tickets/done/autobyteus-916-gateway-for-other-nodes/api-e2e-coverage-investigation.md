# API/E2E Coverage Investigation: autobyteus-916

## Investigation Meta

All documents are in this folder.

- Requirements Doc: `requirements-doc.md` (Approved; SR-004, with SR-005, SR-006, SR-007)
- Investigation Notes: `investigation-notes.md`
- Solution Revision Record: `solution-revision-record.md`
- Design Spec: `design-spec.md` (SR-007)
- Supplemental Task Artifacts: `solution-handoff.md`, `follow-ups.md`, designer prototypes in `evidence/`
- Design Review Report: `design-review-report.md`
- Architecture Review Revision Record: `architecture-review-revision-record.md` (ARCH-REV-003 Pass)
- Implementation Handoff: `implementation-handoff.md`
- Implementation Revision Record: `implementation-revision-record.md` (IR-002)
- Code Review Report: `code-review-report.md` (CRR-002 Pass, round 2)
- Code Review Revision Record: `code-review-revision-record.md`
- Delivery Revision Record / Relevant Delivery Revision IDs: N/A
- API/E2E Revision Record: `api-e2e-revision-record.md`
- Current API/E2E Revision ID: API-REV-001
- Current Investigation Round: 1
- Trigger: `/code_reviewer`, CRR-002 implementation review Pass
- Prior Investigation Reviewed: None
- Latest Authoritative Investigation: this file

## Current Requirement And Design Basis

The MCP Gateway page lists, under this window's `http` address, the node's `https` gateway addresses for other
AutoByteus nodes (Docker on this computer on macOS only, the local network while the node accepts it, Tailscale). Each
ends in `#cert-sha256=<fingerprint>`. Our MCP client, given such an address, checks the certificate after the TLS
handshake and before any request byte. Admission, the gateway token and Key Vault are unchanged. Closing a pinned
connection does not wait for a silent computer (CR-002). The list asks admission which local addresses are accepted
(CR-001).

## Supported Scenarios And Real Usage

- Designer use cases covered: UC-001, UC-002, UC-003, UC-004.
- Added from investigating the implemented behavior, each with its real trigger:
  - UC-001, server node on another computer: its owner lists his network in `AUTOBYTEUS_ALLOWED_CLIENT_NETWORKS` and
    opens that node's page from a window on his computer (code review S-1).
  - UC-002, Linux: a Docker node on the same Linux computer as the node with the tools, set up by the docs' step 4.
  - UC-003, the other computer asleep: the owner stops an agent, or saves the MCP server entry, while a connect is
    pending (code review S-2; CR-002).
  - UC-003, the node's certificate changes (its data folder or certificate was lost): the old address is refused with
    the message; the newly copied one works (design "Key Tradeoffs").
  - UC-004 and docs step 5: an MCP program that is not AutoByteus on another computer uses `http`.
- Scenarios that fit no listed use case: None.
- Rejected by the designer (not tested): a sharing switch; a Docker node's page listing its computer's addresses.

## Changed Behavior Summary

| UC ID / Boundary | Status | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| UC-001 page lists addresses | Changed | REQ-001..003, AC-001, AC-004 | Page behavior is proven (IMP-10, IMP-19); prove it in the real desktop app and on a real Linux node |
| UC-002 Docker node | Changed | AC-003 | A real container set up from the page calls a tool |
| UC-003 other node calls a tool | Changed | AC-002, AC-005, AC-006, CR-002 | A real second machine; refusals; asleep computer through a running node |
| UC-004 this computer | Passing through | REQ-002 | Same address and config first; loopback client unchanged |
| Node certificate created when the list is asked (port then answers TLS) | Changed | Design "Risks" | Shared-vault reads over TLS stay refused without a key |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | Yes | Address list, `acceptsNetworkOf` | Unit tests with fake network facts | Real Linux facts; real admission of another computer | Second machine |
| API / transport / contract | Yes | New owner route; address form; pinned TLS client | Integration tests over loopback TLS | A real network path; the composed node's own certificate behind the listed address | Second machine; composed E2E |
| Frontend component / state | Yes | `McpGatewayPanel.vue` | Spec; IMP-10/19 in headless Chrome | The desktop window | Isolated desktop instance |
| Browser integration / user journey | Yes | Copy, Bulk Import, Discover, message | IMP-10 (copy and list calls) | Setting up the other node from what the page copies | Both nodes' UI |
| Authentication / session / permissions | Yes (unchanged rules, new path) | Token and admission over node TLS | NAS-90..93 with stubbed admission | Real admission from another machine; 401/403 there | Second machine |
| Desktop renderer / web-equivalent UI | Yes | Same panel | Spec, browser probes | — | Isolated desktop instance |
| Desktop shell / Electron-specific integration | Yes (runtime, not shell code) | The embedded server runs TLS and the MCP client on Electron's Node (BoringSSL), not Node 22 (OpenSSL) | EV-3 prototype only | The pin check and the node certificate under the app's runtime, with product code | Isolated desktop instance as gateway and as client |
| Process / lifecycle | Yes | Close of a pinned session; agent stop; save | `close()` integration test | A running node (CR-002) | Running desktop node with a silent peer |
| Persisted-data transition | No migration | `url` stored unchanged | Integration tests | — | Covered by restart in the journeys |
| Worker / queue / distributed coordination | Yes (two nodes) | Node to node tool call | None with two nodes | All of it | Two machines |
| External integration | No | — | — | — | — |

## Project Execution Discovery

- Assigned task worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-916-gateway-for-other-nodes`,
  branch `codex/autobyteus-916-gateway-for-other-nodes`, commit under test `7810462b96` (product code `ed661ff131`).
- Stack: pnpm monorepo; Node 22; Fastify server; Nuxt web; Electron 42 desktop.
- Testing guideline: `TESTING.md` (repository root), `TEST-CATALOG.md`; also `docs/isolated-app-instances.md`,
  `AGENTS.md`.
- Conflicting or unclear instructions: None.
- Changed build-input paths: None (`git diff --name-only 08e2a74b86...HEAD` matches no listed pattern; the new
  `autobyteus-ts/node-certificate` import is a new module of an already imported package). A fresh clone is still used
  to build the Linux server package (API-03).
- Secrets: N/A. No provider key and no test vault are needed (a scripted model answers the agents).

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `TESTING.md` | Global testing strategy | `env -i`; own data roots and ports; Docker nodes test-owned on `127.0.0.1`; worktree server package mounted over the published image; never print tokens; one heavy run at a time |
| `docs/isolated-app-instances.md` | Real desktop app | `pnpm --silent isolated-app start --build`, `stop <id>`; CDP control port; own data root |
| `autobyteus-server-ts/docs/modules/mcp_gateway.md` | Product steps under test | "Use It From Another Node": Copy JSON, Bulk Import, replace the token, Sync Tools; Linux Docker step |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| Desktop node "M" (gateway, and client) | worktree | `pnpm --silent isolated-app start --build` | Own data root, free ports; embedded server on `0.0.0.0` | `start` waits for health | `isolated-app stop <id>` |
| Linux VM "L" (second machine) | temp folder | Tart 2.43.0 (checksum and notarization verified, run from the temp folder), `ghcr.io/cirruslabs/ubuntu:24.04`, bridged on `en0` | Own address on the local network; nothing installed on the Mac | `tart exec`, `tart ip --resolver=arp` | `tart stop`, `tart delete`, remove the folder |
| Linux node on "L" | VM | Server package built from a fresh clone (`Dockerfile.monorepo --target server-package`, linux/arm64), Node 22 | `--host 0.0.0.0`, own data dir, launch owner credential | `/rest/health` | Removed with the VM |
| Docker node "D" on the Mac | — | Published `autobyteus/autobyteus-server:beta` with the same server package mounted read-only | Name `ab916-e2e-docker-node`, fresh volumes, `127.0.0.1` port | `/rest/health` | `docker rm -f -v` by exact name |
| Scripted model | probe scripts | Loopback OpenAI-compatible endpoint beside each client node | Calls the named tool, then repeats the tool result | `/v1/models` | Stopped with the probe |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| One tool on the gateway node | A small stdio MCP server imported and discovered through GraphQL | Test-only | Removed with the data roots |
| Agents | `createCustomProvider`, `createAgentDefinition`, `createAgentRun` (native runtime), `/ws/agent/<id>` | Test data roots only | Same |
| Owner credential | Desktop: read from the window's own requests; others: launch owner credential | Never written to evidence | Dies with the node |
| Gateway token | Owner route | Never written to evidence; evidence is scanned for it | Dies with the node |

Ryan's running AutoByteus, his containers `autobyteus-server-*`, their volumes and his MCP servers are not touched.

## Persisted Data Transition Coverage Basis

- Approved decision: `Directly Usable — No Migration` (design spec, "Persisted Data / State Transition Decision";
  handoff "Persisted Data Transition Check").
- Required behavior: entries without the part behave as today (IMP-13); an entry with the part is stored unchanged and
  still works after a node restart (E2E-04, E2E-05); a missing certificate is created, an existing one is used (E2E-04).

## Independent Group Pick

Caveat: I read the implementation handoff, its Test Impact Plan included, before writing this pick, so it is not blind.
I made it from `git diff --name-only 08e2a74b86...HEAD`, the catalog and searches.

| Group | Reason | Cross-cutting kind |
| --- | --- | --- |
| `mcp-and-tool-lists` | Gateway address list, route, panel, MCP client | — |
| `node-access` | A new route; admission gains a question; node certificate and https address list move | — |
| `ts-tools` | `autobyteus-ts/src/tools/mcp` | — |
| `ts-other` | `node-certificate/`, `secrets/shared-vault-https.ts` | — |
| `web-shell` | Texts in English and Chinese | — |
| `server-lifecycle`, `migrations`, `projects`, `remote-collaboration`, `app-runtime` | Server composition passes new inputs to node access and the REST routes | 9 |
| `others` | Every ticket | — |

Union with the Test Impact Plan:

| Group | In Which Pick | What API/E2E Does With It |
| --- | --- | --- |
| `mcp-and-tool-lists` | Both | Reuse IMP-04, IMP-13..15; add API-01; journeys |
| `node-access` | Both | Reuse IMP-14, IMP-15; journeys |
| `ts-tools`, `ts-other` | Both | Reuse IMP-07, IMP-13 |
| `web-shell` | Both | Reuse IMP-04 |
| Rule 9 groups | Both | Not rerun as whole groups: the composition change is one added argument in `build-studio-server.ts`, the only caller of `startNodeAccess` and `registerRestRoutes` (searched), it is type-checked (IMP-16, API-05), IMP-15 ran the composed-server tests that reach it, and every journey starts the composed server on macOS (Electron), Linux and Docker |
| `others` | Both | Reuse IMP-09, IMP-18; rerun the gates (API-06) and the e2e credential-path guard after API-01 |

The code is unchanged since the reused checks except as their own notes say. `origin/personal` moved (no file in
common) and is not merged; delivery plans its own rerun after the merge.

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `autobyteus-ts/tests/integration/tools/mcp/{http-managed-mcp-server,pinned-fetch}.test.ts`, `tls-front.ts` | Pin, refusals, message, close | AC-005, AC-006, CR-002 | Still Valid | Real TLS servers | Reuse (IMP-13) |
| `autobyteus-ts/tests/unit/node-certificate/certificate-fingerprint.test.ts` | Address form | AC-006 | Still Valid | — | Reuse (IMP-13) |
| `autobyteus-server-ts/tests/unit/mcp-gateway/mcp-gateway-addresses.test.ts` | Which rows | AC-001, AC-004 | Still Valid | Fake facts | Reuse (IMP-14) |
| `.../unit/node-access/{network-admission,node-route-permissions}.test.ts`, `.../secret-management/node-access/key-vault-sharing-addresses.test.ts` | Admission question; owner route; Key Vault list unchanged | AC-004, REQ-004 | Still Valid | — | Reuse (IMP-14) |
| `.../integration/mcp-gateway/{mcp-gateway-node-tls,mcp-gateway-owner-routes}.integration.test.ts` | NAS-90..93; the route | UC-003 | Still Valid | Admission stubbed; own certificate | Reuse (IMP-14) |
| `.../e2e/mcp/mcp-gateway-token.e2e.test.ts`, `.../e2e/node-access/node-access-model.e2e.test.ts` | Token and admission on the composed server | REQ-004 | Still Valid | — | Reuse (IMP-15) |
| `autobyteus-web/.../McpGatewayPanel.spec.ts` | Rows, pick, copy, lines | AC-001, AC-004 | Still Valid | — | Reuse (IMP-04) |

Gap found: every test of the listed addresses uses a stub certificate or its own one. Nothing fails if the composed
node lists a fingerprint other than the one its https port answers with, or passes the wrong port or path.
Decision: `Add Durable Coverage` (API-01). Everything that needs a second machine, a container or the desktop app is
`Use Temporary Executable Probe Only`: it cannot run in the repository suites.

## Planned Cases

| Case ID | Use Case And Criteria | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- |
| API-R04 | AC-001, AC-004 | Panel, texts, shell | Reused | IMP-04 | Web unchanged since `a6bf3377fe` |
| API-R07 | — | `ts-tools`, `ts-other` | Reused | IMP-07 | Unchanged since; MCP files redone by IMP-13 |
| API-R09 | — | `others` web and scripts, conversation order | Reused | IMP-09 | Web and scripts unchanged; its one red is on the base (autobyteus-827) |
| API-R10 | AC-001, AC-004, UC-001..004 | Real page in headless Chrome | Reused | IMP-10, IMP-19 | Web unchanged; list logic of round 2 covered by IMP-19 |
| API-R13 | AC-005, AC-006, CR-002 | `autobyteus-ts` | Reused | IMP-13 | Same code commit `ed661ff131` |
| API-R14 | AC-001, AC-004..006, REQ-004 | Server gateway and node access | Reused | IMP-14 | Same code commit |
| API-R15 | REQ-004 | Composed server | Reused | IMP-15 | Same code commit |
| API-R16 | — | Server and `autobyteus-ts` typechecks | Reused | IMP-16 | No source change since |
| API-R18 | — | `others` server and ts | Reused | IMP-18 | No source change since; its one red `NAS-86` is on the base (autobyteus-782) |
| API-01 | UC-001, 003; REQ-001, 006 | Composed server: listed address against its own https port | Durable | `autobyteus-server-ts/tests/e2e/mcp/mcp-gateway-addresses.e2e.test.ts` | Gap above |
| API-03 | — | Server package of the commit under test, fresh clone | Temporary Probe | `docker buildx build ... --target server-package` | Fixture for the Linux and Docker nodes |
| API-05 | — | Web typecheck (compiles server source) | Existing Test | `pnpm -C autobyteus-web typecheck` | Server source changed after IMP-06 |
| API-06 | — | Cheap gates and module cycles | Existing Test | `check:test-catalog`, `check_licensing.py`, artifact hygiene, `check:module-cycles --ticket`, server typecheck with API-01 | Cycles are required at API/E2E; files added |
| E2E-01 | UC-001, 004; AC-001, AC-004 | Desktop app page | Journey | Isolated instance: not allowed (line), allow, rows, pick, Copy JSON | Desktop window |
| E2E-02 | UC-001, 003; AC-002 | Second machine uses the local-network address | Journey | L: paste M's copied config in Bulk Import, Sync Tools, agent calls the tool; packet capture on L | Cannot be a repository test |
| E2E-03 | UC-003; AC-002, REQ-004 | Refusals from the second machine | Journey | No token, wrong token (401); local network not allowed (403), allowed again | Same |
| E2E-04 | UC-003; AC-005 | Certificate changes on M | Journey | Remove M's test certificate, restart; L is told it is another computer, M gets no request; copy again works | Same |
| E2E-05 | UC-001, 003; AC-001, AC-004 | Linux node with the tools, desktop app as client | Journey | L's page from a window on the Mac: no Docker row; accepted by the setting alone; M imports and an agent in the desktop app calls | Real Linux facts; Electron client |
| E2E-06 | UC-003; CR-002 | Silent computer: save and agent stop | Lifecycle | Drop L's packets; save M's entry while a connect is pending; stop a desktop agent while its call connects; control without the fix | Needs a running node and a silent peer |
| E2E-07 | UC-002, 003; AC-003 | Docker node on this Mac | Journey | D: paste M's Docker config, Sync Tools, agent calls; no token 401 | Needs Docker |
| E2E-08 | UC-002, 004; REQ-005 | Docs steps and unchanged clients | Journey | Linux Docker step (403, then 200); program that is not AutoByteus (`https` refused, `http` works); loopback client; shared-vault reads over TLS from L refused | Docs check |
| E2E-04b | AC-005 | What the other node sends to another computer | Probe (added during execution) | Packet capture on L, real node against another computer | E2E-04's stand-in reports 0 bytes after a handshake; only a capture shows what left L |
| API-07 | Persisted data; UC-003 | Saved entries after a restart of both nodes | Temporary Probe (added during execution) | Two built test servers: save A's addresses on B, restart both, Sync Tools and call | No journey ran the restart of the calling node as its own step |

- Test progress log needed: Yes.

## Durable Coverage To Add

| Case ID | Planned Test Path | Why Durable Coverage Is Needed |
| --- | --- | --- |
| API-01 | `autobyteus-server-ts/tests/e2e/mcp/mcp-gateway-addresses.e2e.test.ts` | Guards the composition: certificate, port and path of a listed address are the node's own |

## Durable Coverage To Update

None.

## Durable Coverage To Remove

None.

## Desktop Application Validation Plan

- Desktop: Electron 42, embedded server on Electron's Node.
- Instructions used: `TESTING.md`, `docs/isolated-app-instances.md`.
- Web-equivalent behavior: the panel, copy, Bulk Import (browser probes already cover the panel).
- Shell-specific: the runtime of the embedded server (TLS server, certificate, MCP client).
- Chosen approach: an isolated instance of a worktree build, driven over its CDP port. It is both the gateway node
  and a client node, which is Ryan's Mac.
- Running desktop app: not stopped, restarted or changed; the instance has its own ports and data root. The window's
  clipboard write is captured in the page, so Ryan's clipboard is not overwritten.

## Live Environment And Fixture Plan

- Order: package build from a fresh clone; desktop build and instance; VM and Linux node; journeys; Docker node.
- Health: `/rest/health`; tool discovery result; `TURN_COMPLETED`.
- Evidence: page screenshots, result text holding the tool server's host name, status codes, packet capture summary,
  node logs excerpts, timings.
- Owned and cleaned up: the VM and its folder, the instance and its data root, the container, its volumes and any
  image it builds, probe processes, the fresh clone.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| Windows app (WSL) as gateway or client | No Windows build of this branch here; no criterion names it; the change adds no Windows code and offers no Docker row there | Low: the list in WSL rests on unit tests | No | Report as not checked |
| Intel Mac, Linux x64 | Same JavaScript; only arm64 run | Low | No | Report |
| A second machine over Tailscale | Joining the test VM to Ryan's tailnet needs his account; no criterion names it | Low: the same pinned client and admission rule, unchanged for Tailscale | No | Report |

## Ambiguities Or Reroute Triggers

None.

## Updates During Execution

- MCP pages in the current desktop app are under Settings → MCP Servers (tab MCP Gateway); the button on a server is Sync Tools.
- E2E-04b added: the stand-in computer of E2E-04 sees its connection reset, so what L sent is proven by capture.
- E2E-05 first run expected a refusal at Bulk Import. AC-006 and the design refuse at connect; the probe was corrected and rerun.
- E2E-07 first run failed because my two test nodes had each added the other's gateway (FU-001, out of scope). A diagnostic
  run measured the effect; the loop was removed, both nodes restarted and E2E-07 rerun.
- API-07 added: the Persisted Data basis above named E2E-04 and E2E-05 for "still works after a node restart", but
  neither restarted the calling node as its own step.

## Investigation Decision

- Proceed To API/E2E Execution: Yes
- Repository-Resident Durable Coverage Will Be Added: Yes (API-01)
- Reroute Required Before Validation Execution: No
