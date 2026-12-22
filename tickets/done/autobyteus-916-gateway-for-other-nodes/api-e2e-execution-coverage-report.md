# API/E2E Execution Coverage Report: autobyteus-916

**Result: Pass** (API-REV-001). AC-001 to AC-006 are proven. AC-007 (the beta release) comes after the merge and is
delivery's. Overall confidence 95%.

## Round

- Coverage investigation (the plan; it lists the upstream documents): `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md`, API-REV-001
- Test progress log (when used): `api-e2e-test-progress.md`
- Round and trigger: 1, `/code_reviewer` implementation review Pass (CRR-002, round 2)
- Prior round reviewed: None
- Base merged since the prior round: No. `origin/personal` (`47e03d9139`) is not merged; it changes no file this branch
  changes. Delivery plans the rerun after the merge.
- Deviations from the investigation's plan, and why:
  - E2E-04b added: the stand-in computer of E2E-04 only sees its connection reset, so what the calling node sent is
    proven by packet capture.
  - API-07 added: no journey restarted the calling node as its own step.
  - E2E-05, first run: my probe expected a wrong certificate part to be refused at Bulk Import. AC-006 and the design
    refuse it when it connects. The probe was corrected and rerun.
  - E2E-07, first run: failed because my two test nodes had each added the other's gateway (FU-001, out of scope). I
    measured that, removed the loop, restarted both nodes and reran (Pass).
  - E2E-06 control: one line of the packaged app was changed back to the pre-fix code, run, and restored (same sha256).
- Evidence folder (absolute path; the handoff message gives the commit that holds it):
  `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-916-gateway-for-other-nodes/tickets/in-progress/autobyteus-916-gateway-for-other-nodes/evidence/api-e2e`

## Routing Classification

- Task size: `Medium`
- Architectural risk: `High`
- Input route: `Reviewed`
- Successful-output route: `Code Review`
- Proportional test-code review decision: `Required`

## Tested Builds And Environments

Product code is `ed661ff131`; the head tested is `7810462b96` (only documents differ). The model in every agent turn is
a scripted OpenAI-compatible endpoint that calls the named tool and repeats its result. Everything else is the product.

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter (data, identity, locale, viewport) |
| --- | --- | --- | --- | --- |
| ENV-1 | `7810462b96` + the new test | macOS 26.5.2 arm64 | Node 22.23.1; server built in the worktree | `env -i`, empty `HOME`; test runtimes under `autobyteus-server-ts/tests/.tmp` |
| ENV-2 | same | Linux arm64 container | `node:22-bookworm`, builder stage of `Dockerfile.monorepo` from this worktree | Empty `HOME` |
| ENV-3 | `7810462b96` | macOS 26.5.2 arm64 ("Mac node") | Desktop app packaged from the commit (`build:electron:mac`, unsigned, Electron 42), isolated instance | Own data root and ports; English; also the calling node in E2E-05/06 |
| ENV-4 | `7810462b96` | Ubuntu 24.04.5 arm64 VM, bridged on the Mac's Wi-Fi ("Linux node") | Server package 1.5.20-beta.10 built from a fresh clone, Node 22.24.0 | Own address 192.168.2.172; launch owner credential; own data |
| ENV-5 | `7810462b96` | Docker 29.0.1 on the Mac ("Docker node") | `autobyteus/autobyteus-server:beta` with the same server package mounted over its own | Test-owned container and volumes, `127.0.0.1` port |

## Cases

`probes/` paths below are inside the evidence folder. Each probe's header says what it does.

| Case ID | Use Case And Criteria (UC / AC / Requirement IDs) | Boundary / Surface | Command Or Steps | Env | Result (`Pass`/`Fail`/`Blocked`/`Not Tested`/`Next Round`) | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-R04 | AC-001, AC-004 | Panel, texts, shell | Reused `IMP-04` | — | Pass | — | — | No web file changed since its commit `a6bf3377fe` |
| API-R07 | — | `ts-tools`, `ts-other` | Reused `IMP-07` | — | Pass | — | — | Since `60a8dff9ab` only the MCP client changed, and `IMP-13` reran it |
| API-R09 | — | `others` web and scripts | Reused `IMP-09` | — | Pass | — | — | `IMP-09` reads Fail for one red that is also on the base (`test:native-input-history`, autobyteus-827): out of scope. No web or script file changed since |
| API-R10 | AC-001, AC-004, AC-005 | Real page in headless Chrome, English and Chinese | Reused `IMP-10`, `IMP-19` | — | Pass | — | — | Both at `413846f82b`; no code changed since |
| API-R13 | AC-005, AC-006, CR-002 | `autobyteus-ts` MCP client over real TLS | Reused `IMP-13` | — | Pass | — | — | At `ed661ff131`; only a document changed since |
| API-R14 | AC-001, AC-004..006, REQ-004 | Server gateway and node access | Reused `IMP-14` | — | Pass | — | — | Same |
| API-R15 | REQ-004 | Composed server | Reused `IMP-15` | — | Pass | — | — | Same |
| API-R16 | — | Server and `autobyteus-ts` typechecks | Reused `IMP-16` | — | Pass | — | — | At `413846f82b`; no code changed since |
| API-R18 | — | `others` server and ts | Reused `IMP-18` | — | Pass | — | — | `IMP-18` reads Fail for one red that is also on the base (`NAS-86`, autobyteus-782): out of scope. No source changed since |
| API-01 | UC-001, 003; REQ-001, 006 | Composed server: each listed address against its own https port | `env -i … pnpm -C autobyteus-server-ts exec vitest run tests/e2e/mcp/mcp-gateway-addresses.e2e.test.ts --no-watch` (after `build`) | ENV-1, ENV-2 | Pass | `API-01-composed-server-addresses.log`, `API-01-composed-server-addresses-linux.log` | `Tests  1 passed \| 1 skipped (2)` in both; each platform runs the other's skipped case | New durable test |
| API-03 | — | Server package of the commit, fresh clone | `docker buildx build -f autobyteus-server-ts/docker/Dockerfile.monorepo --target server-package --platform linux/arm64 …` | ENV-1 | Pass | `API-03-server-package-build.log` | `Wrote server-package.json: 1.5.20-beta.10 linux-arm64`, `exit=0` | Fixture for ENV-4 and ENV-5. First attempt hung in Docker's credential store; rerun with a Docker config without one |
| API-05 | — | Web typecheck (compiles server source) | `pnpm -C autobyteus-web build:electron:mac` (its typecheck gate) | ENV-1 | Pass | `API-05-web-typecheck.log` | `production errors: 0; test-file errors: 85 in 35 files (baseline 85 in 35 files)` | Also builds ENV-3's app |
| API-06 | — | Gates, module cycles, server typecheck with the new test | `bash probes/gates.sh` | ENV-1 | Pass | `API-06-gates.log` | `3701 test files in 65 groups, 718 folder lines; OK`; `new reciprocal folder pairs: 0`; `baseline 773 in 265 files`; `Tests  6 passed (6)`; every `exit=0` | — |
| API-07 | UC-003; persisted data | Saved entries after a restart of both nodes | `env -i … node probes/api-07-saved-entry-restart.mjs`: two built test servers; save A's `http` and `https` addresses on B, restart both, Sync Tools and call | ENV-1 | Pass | `API-07-saved-entry-after-restart.log` | `PASS B holds both entries unchanged`; `PASS after the restart, a tool call through ab916-pinned`; `gateway tokens=0` | The listed `host.docker.internal` is swapped for loopback, as in API-01 |
| E2E-01 | UC-001, 004; AC-001, AC-004, REQ-002, 003 | Desktop app's MCP Gateway page | Fresh instance: read rows, follow the link to Phone Setup, "Turn on, allow and show QR code", reopen, pick, both Copy buttons | ENV-3 | Pass | `E2E-01-desktop-gateway-page.log`, `E2E-01-desktop-network-not-allowed.png`, `E2E-01-desktop-local-network-chosen.png`, `E2E-01-desktop-addresses.png` | `PASS no local-network row while the network is not accepted`; `PASS local-network: https, with the fingerprint of the certificate the node's port serves`; 15 `PASS`, no `FAIL`. Screenshots: no local row and the link; then the local row, token masked | Copy is caught in the page; the user's clipboard is not written |
| E2E-02 | UC-001, 003; AC-002, REQ-006 | A second machine uses the local-network address | Linux node: Bulk Import the copied JSON with the token, Sync Tools, agent calls the Mac's tool; capture on the Linux node | ENV-3 → ENV-4 | Pass | `E2E-02-lan-node-calls-desktop-tool.log` | `ran on MacBookPro (darwin): hello from the agent`; `packets: 109` with `<gateway token>: 0`, `Authorization: 0`, `tools/call: 0` | The scan of the Mac node's data finds the token in `token.json` and in one Chromium cache entry, in no log (FU-004) |
| E2E-03 | UC-003; AC-002, REQ-004 | Refusals from the second machine | Call without, with a wrong, with the right token; withdraw the local network on the Mac node; allow again | ENV-4 → ENV-3 | Pass | `E2E-03-desktop-refusals-from-linux.log` | `gateway, no token: 401`, `gateway, its token: 200`; withdrawn: `403 … NODE_NETWORK_REFUSED` for all, `refused line shown: true`; owner, vault and GraphQL routes `401` | — |
| E2E-04 | UC-003; AC-005 | Another computer, and a new certificate, at a saved address | Stop the Mac node, run a stand-in TLS server on its port; then start it without `node.pem`; then copy and import again | ENV-4 → ENV-3 | Pass | `E2E-04-another-computer-at-the-address.log` | `OtherNodeAnsweredError: Another computer answered at this address. Copy the address again from the node's MCP Gateway page.` (both times); `bytes received after a handshake=0`; `the fingerprint changed: true`; the call succeeds after (3) | — |
| E2E-04b | UC-003; AC-005 | What leaves the calling node | Capture on the Linux node: real node, then another computer | ENV-4 → ENV-3 | Pass | `E2E-04b-bytes-sent-to-another-computer.log` | To the other computer `segments 1583 = 1583 bytes` (the ClientHello only); to the real node 1583 plus more | — |
| E2E-05 | UC-001, 003; AC-001, AC-004, AC-006; CR-001 | Linux node with the tools, desktop app as the calling node | Linux node's list before and after `AUTOBYTEUS_ALLOWED_CLIENT_NETWORKS`; desktop Bulk Import and Sync Tools; agent call; three entries with a wrong or no certificate part, captured on the Linux node | ENV-3 → ENV-4 | Pass | `E2E-05-linux-node-fresh-listing.log`, `E2E-05-linux-node-listing-and-lan-calls.log`, `E2E-05-desktop-uses-linux-node.log`, `E2E-05-desktop-linux-node-tools.png`, `E2E-05-sync-ab916-http-with-part.png`, `…-short-part.png`, `…-no-part.png` | Fresh: `"addresses":[],"localNetworkRefused":true` for both window addresses; with the setting a `local-network` row and no Docker row; `ran on ubuntu (linux)`; `seen: 0 packets` for http-with-part and short part; `seen: 5 packets` without a part | The second tool in the screenshot is the Mac's, which the Linux node had imported in E2E-02 (FU-001's mechanism) |
| E2E-06 | UC-003; CR-002 | Running desktop node, the other computer silent | Drop the Linux node's packets; three times: save the entry while a connect is pending, and stop an agent while its MCP server connects. Control: the same with the pre-fix line | ENV-3, ENV-4 | Pass | `E2E-06-pending-connect-with-fix.log`, `E2E-06-pending-connect-without-fix.log`, `E2E-06-agent-shutdown-lines.log` | With the fix: `SAVE took 29 ms`, `30 ms`, `19 ms`; `STOP took 83 ms`, `62 ms`, `81 ms`. Without: `SAVE took 8976 ms`…`9020 ms`; `STOP took 9093 ms`…`9127 ms` | The pending gateway call ends with JSON-RPC `Internal error` in both |
| E2E-07 | UC-002, 003; AC-003 | Docker node on this Mac | Docker node: Bulk Import the desktop's Docker address, Sync Tools, agent calls; refusals from inside the container; token scan | ENV-5 → ENV-3 | Pass | `E2E-07-docker-node-calls-desktop-tool.log`; first run and diagnostic: `E2E-07-first-run-with-the-loop.log`, `E2E-07-diagnostic-looped-call.log`, `E2E-07-diagnostic-refusals-and-connections.log` | `ran on MacBookPro (darwin): hello from the agent`; `401` without and with a wrong token, `200` with it; `<gateway token>: 0` | The three other files are the FU-001 loop, not this case's result |
| E2E-08 | UC-002, 004; REQ-005, AC-006 | Docs steps and unchanged clients | curl over https and http; an `http` entry from the Linux node; a public https MCP server; the docs' Linux Docker step | ENV-3, ENV-4 | Pass | `E2E-08-unchanged-behaviour.log`, `E2E-08-linux-docker-step.log` | `curl exit 60` on https; `http window address, with token: HTTP 200`; `registered 3 tools`; `from a container: HTTP 403` then `HTTP 200` | — |

Also checked: every desktop instance log and the Linux node's log have 0 unhandled or uncaught errors, 0 fatal lines and
0 gateway tokens (`E2E-node-logs-scan.log`).

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical (`Yes`/`No`) | Proven By Case IDs | Result (`Proven`/`Not Proven`/`Only The User Can Check`/`Accepted Unverified Risk (DEC-*)`) | For A User-Only Or Accepted-Risk Part: What You Tried And Why It Could Not Be Proven Here |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | E2E-01, API-R10 (real page, English and Chinese; failed list request), API-R04 (component) | Proven | — |
| AC-002 | Yes | E2E-02, E2E-03, E2E-05 | Proven | — |
| AC-003 | Yes | E2E-07 | Proven | — |
| AC-004 | Yes | E2E-01, E2E-05, API-R10, API-R14 | Proven | — |
| AC-005 | Yes | E2E-04, E2E-04b, API-R13 | Proven | — |
| AC-006 | Yes | API-R13, E2E-05, E2E-08 | Proven | — |
| AC-007 | No, for this stage | None | Not Proven | A release step after the merge; delivery's release report proves it |

## Validation Confidence Scorecard (Mandatory)

| Confidence Category | Post-Repository Score (`0-100%`/`N/A`) | Final Score (`0-100%`/`N/A`) | What Supports It (Case IDs) | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 50% | 97% | E2E-01..07, API-R10, API-R13 | AC-007 is after the merge | The release |
| Changed-boundary execution directness | 75% | 95% | E2E-01..07: packaged app, Linux server package, Docker node | Windows app not run | A Windows machine |
| Cross-boundary integration realism and mock gap | 50% | 95% | E2E-02..07: two or three nodes, captures | The second machine is a VM on the Mac's Wi-Fi interface, so no router or radio is crossed; the model is scripted | A second physical computer |
| Environment, configuration, identity, and fixture fidelity | 75% | 93% | ENV-3..5, API-03 | arm64 only; unsigned package; Windows and Linux x64 not run | Those platforms |
| Failure, edge-case, lifecycle, and recovery evidence | 75% | 95% | E2E-03..06, API-07, API-R13 | A really sleeping computer is emulated by dropped packets | A second physical computer |
| User-surface, browser, and desktop-shell confidence | 75% | 95% | E2E-01, E2E-05, API-R10 | Chinese seen in headless Chrome only; Windows window not seen | A Windows machine |
| Durable regression coverage quality and relevance | 95% | 95% | API-01, API-R13..R15 | API-01's main assertion runs on macOS only; CI runs no server suite; two-node behavior cannot be a repository test | — |

- Overall post-repository confidence: 71%
- Overall final confidence: 95%
- Calculation method: simple average of the seven categories (post-repository 495/7, final 665/7)
- Every critical acceptance criterion directly proven, apart from parts only the user can check or accepted as unverified risk: `Yes`
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `Yes`
- Confidence-limiting residual risks: Windows, Intel Mac and Linux x64 not run; no second physical computer.

## Broader Validation Decision (Mandatory)

- Decision: `Required` (and done)
- Execution mode: `Project Desktop Validation`, `Worker or Distributed`, `Lifecycle`, `Live API`
- Confidence gap or residual risk it addresses, and the expected gain: after the repository cases no two real nodes had
  talked, AC-002 and AC-003 were unproven, admission used stubbed facts and the client had not run under Electron.
  Expected and reached: 71% to 95%.
- Browser validation needed, and why or why not: no more than IMP-10/19; the page was then checked in the desktop app.

## Desktop Application Validation (When Applicable)

- Approach executed, and any deviation from the investigation's plan: a packaged build of the commit as an isolated
  instance, driven over its CDP port, as gateway node and as calling node. As planned. The MCP pages are under Settings.
- Cases proving web-equivalent behavior, and cases proving shell-specific or lifecycle behavior: web-equivalent E2E-01
  and the import and Sync Tools steps of E2E-05; runtime (Electron's TLS server, certificate, MCP client, lifecycle)
  E2E-02, 04, 05, 06.
- Effect on any already-running desktop application: `None`
- Behavior not directly proven and its confidence consequence: the signed and notarized installer (the tested package is
  unsigned); low, the change touches no signing or shell code.

## Persisted-Data Transition Checks (When Applicable)

- Approved persisted-data decision: `Directly Usable — No Migration`
- Representative existing data used: entries without the certificate part (`http` to a node, public `https`), the form
  every existing entry has; the diff changes no MCP configuration storage
- Approved transition followed without an unnecessary migration: `Yes`
- Cases proving the direct-use, discard/rebuild, or migration outcome: E2E-08, API-07 (entries unchanged and working
  after a restart), E2E-04 (a missing certificate is made at start or listing)
- Version-specific runtime branch, dual read/write, or compatibility fallback observed: `No`
- Residual untested persisted-data risk: an entry written by the released app was not opened by the new one as its own
  step; the stored form is the same free-text address

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed in implementation: `No`
- Durable coverage added or retained only for compatibility-only behavior: `No`
- If compatibility-related invalid scope was observed, reroute classification used: not applicable
- Upstream recipient notified: none

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, or removed this round: `Yes`

| Path / Test | Change (`Added`/`Updated`/`Removed`) | Case IDs | For A Removal: Obsolete Assertion, Upstream Evidence, And Replacement Or No-Replacement Rationale |
| --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/mcp/mcp-gateway-addresses.e2e.test.ts` (group `mcp-and-tool-lists`) | Added | API-01 | — |

- Added or updated paths attached for proportional test-code review: `Yes`
- Diff or repository evidence supplied for removed paths: none removed

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| Model provider | Scripted OpenAI-compatible endpoint on loopback | The change does not touch model behavior | A real model choosing the tool was not exercised |
| Second physical computer | Tart VM bridged on the Mac's Wi-Fi | No second computer under test control; the user's nodes are off limits | No router, radio or second machine's firewall crossed |
| Another computer at the address (E2E-04) | Stand-in TLS server with its own certificate on the same port | That is the scenario | None material |
| Computer that does not answer (E2E-06) | Packets to the Linux node's port dropped | Controllable and repeatable | A really sleeping computer not used |
| Release image of this commit | Published `beta` image with the commit's server package mounted | `TESTING.md`'s way for Docker nodes | The image built by the release was not run |

## Temporary Methods And Cleanup

| Item | Owned By This Run (`Yes`/`No`) | Cleanup Action | Result |
| --- | --- | --- | --- |
| Isolated desktop instances (six starts), their data root and logs | Yes | `isolated-app stop`; folders and logs deleted | Gone. One stop reported `forced: true`: the server had exited 0, Electron helpers lingered |
| Packaged app's line changed for E2E-06's control | Yes | Restored before the next step | Same sha256; the app was later deleted |
| VM, Tart, fresh clone, work folders, temporary Docker config | Yes | Stopped and deleted | Gone |
| Docker node: container `ab916-e2e-docker-node`, two volumes | Yes | Removed by exact name | Gone |
| Image `ab916-builder:api01` | Yes | Removed | Gone |
| `autobyteus-web/electron-dist`, `resources/server` | Yes | Deleted | Gone |
| API-07's two test servers and their data | Yes | Stopped and removed by the probe | Gone |
| Builder container `buildx_buildkit_multi-platform-builder0` | No (existed before; my first build attempt started it) | Left running | A build client connected to it later (still connected at 19:11 UTC), so it was not stopped |
| Docker build cache; ignored build output in the worktree (`dist/`) | Yes | Left | No prune was run |

The user's running AutoByteus, his containers `autobyteus-server-*`, their volumes, his MCP servers and his clipboard
were not touched.

## Preliminary Classification (On `Fail`)

Not applicable.

## Latest Authoritative Result

- Result: `Pass`
- Criteria not proven, parts only the user can check, or accepted as unverified risk: AC-007 (the beta release after the
  merge; delivery's)
- Evidence decisions requested: `None`
- Preliminary classification and recommended owner: not applicable
- Next recipient from `get_handoff_rules`: `/code_reviewer`, proportional test-code review
- Notes:
  - Works, by platform:
    - Mac, Apple silicon: run (packaged desktop app).
    - Mac, Intel: not checked.
    - Linux ARM64: run (server on Ubuntu; no Linux desktop app).
    - Linux x64: not checked.
    - Windows: not checked. Unit tests cover its list (nothing in WSL NAT mode, no Docker row).
    - Server in Docker: run as the calling node, arm64. A Docker node as the gateway was not run.
  - To carry to delivery: a new beta after the merge (REQ-007, AC-007; replaces "No release"). Beta notes, user action:
    both nodes need the new version before one can use the other's https address.
  - `follow-ups.md`: FU-001 now carries the measured effect (one call between two nodes that added each other's gateway
    holds about 10,800 connections and the node stops recognising its own network). With this ticket that setup takes one
    copy and paste in each direction, so delivery may want the beta notes to say not to do it. FU-004 is new (the token
    reply may be cached by the desktop window). Neither is marked urgent.
