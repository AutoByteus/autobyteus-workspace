# Investigation Notes

## Investigation Meta

- Package identifier: `phone-setup-followups`
- Request / ticket: the five follow-ups of `phone-setup-lan-self-admission` (SR-001, merged `77c1ff0bc6`), bundled into one delivery. In this ticket they are called **PFU-001 … PFU-005** (prior follow-ups) so they are not confused with this ticket's own `follow-ups.md` rows.
- Workspace root: `/Users/normy/autobyteus-org/autobyteus-task-worktrees/phone-setup-followups-20261205`
- Repository mode: `Git`
- Task worktree / branch: the path above, branch `task/phone-setup-followups-20261205`
- Resolved base remote / branch / revision: `origin/personal` @ `b441ecbb5c` (fetched 2026-12-05 before the worktree was created)
- Finalization target remote / branch: `origin` / `personal`
- Bootstrap result: worktree and branch created from the fetched `origin/personal`; ticket folder `tickets/in-progress/phone-setup-followups/`
- Bootstrap blocker: None
- Current solution revision ID: `SR-001`
- Authorities read (requirements reading gate; 2026-12-05): `references/requirements-engineering.md`, `references/finding-the-cause.md`, `references/ticket-scope.md`; the prior ticket's `follow-ups.md`, `docker-node-ios-reach-findings.md`, `handoff-summary.md`, `requirements-doc.md`, `handoff.md`
- Investigation status: requirements investigation complete for PFU-002 … PFU-005; PFU-001 attempted reproduction recorded, decision open (DEC-008)

## Initial Request And Clarifications

- Original request (`/project_task_manager`, run `project_task_manager_a2d457b4837443ddbcbddeed38280f64`, 2026-12-05): bundle PFU-001 … PFU-005 into one delivery. PFU-002 (iOS ATS exceptions for private ranges; high priority), PFU-004 (Tailscale Serve port check), PFU-003 (phone-facing node name), PFU-005 (RELEASE.md branch name and path), PFU-001 (remote-node first LAN setup; reproduce first, ask before implementing a new trust model).
- Clarifications received: none yet.
- User-supplied facts and constraints: confirm PFU-002 on a physical iPad, or a simulator when the team has no physical device; keep ATS fully enforced for everything else.
- Initial ambiguity: whether every private-network way is blocked on iOS (the request says so; E-18 below shows RFC 1918 addresses already worked on an iOS 26.1 simulator); who can read `tailscale serve status`; what "the node's actual name" is for a Docker node.

## Product And Domain Understanding

- Product area: Phone Setup (desktop Settings → Phones), the iOS/Android phone apps, the node's network report, the release guide.
- Affected actors or systems: the owner at the desktop; the iOS app; Tailscale Serve on the owner's computer; the delivery engineer.
- Relevant terminology: *way* (Same Wi-Fi or LAN, Tailscale, VPN, Company address); *node kind* (`embedded`, `local_container`, `remote`); *Serve* (Tailscale Serve, `https://<name>.ts.net[:port]` → a local port); *ATS* (App Transport Security).

## Source Log

| Date | Source Type | Exact Source / Command / Query | Why Consulted | Relevant Finding | Follow-Up |
| --- | --- | --- | --- | --- | --- |
| 2026-12-05 | Code | `autobyteus-ios/AutoByteusMobile/Info.plist` l.59-73 | PFU-002 | `NSAllowsArbitraryLoads=false`, `NSAllowsArbitraryLoadsInWebContent=true`, one exception: `localhost` (insecure HTTP) | — |
| 2026-12-05 | Code | `autobyteus-ios/project.yml` | Deployment target | iOS 17.0 for every target; `AutoByteusMobileCoreTests` has no test host (runs outside the app, so the app's ATS policy does not apply to it) | Verification must run inside the app (UI test) |
| 2026-12-05 | Code | `grep -rn URLSession autobyteus-ios` | Which requests ATS governs | `ConnectionValidator.swift` (status check before pairing and on every reconnect, `AppShellCoordinator.swift` l.12-44, l.139) and `Media/NodeMediaHTTP.swift` / `AuthorizedMediaLoader.swift` (node audio/video in the native player) | Both get the exceptions; WebView loads are already covered by `NSAllowsArbitraryLoadsInWebContent` |
| 2026-12-05 | Code | `AutoByteusMobileShareExtension/` | Separate process | No networking (no `URLSession`), its own Info.plist without ATS keys | No change |
| 2026-12-05 | Code | `ConnectionDiagnostic.swift` l.118-139 | How an ATS refusal shows | Every `URLSession` error maps to `networkUnreachable` ("Can't reach <node>"); the message keeps `localizedDescription` as "Details" | — |
| 2026-12-05 | Web | Apple iOS & iPadOS 17 release notes (Networking, 101967030), via the copy at gist `applch/e1900b78…` | ATS and IP addresses | "App Transport Security now requires secure connections to external IP addresses by default." "Exceptions can be made using NSExceptionDomains, which now supports exceptions for individual IP addresses and ranges specified in classless inter-domain routing (CIDR) notation." | — |
| 2026-12-05 | Web | Apple DTS, forums thread 747421 and 731217 (answer 762221022) | CIDR keys | "The dictionary key is in standard CIDR notation, which has both IPv4 and IPv6 flavours." Known bug only for one entry covering all addresses (`0.0.0.0/0`, r.114040682); "Specifying a specific subnet or IP address works." ATS governs `URLSession` and APIs on top of it, not Network framework / sockets | — |
| 2026-12-05 | Code | `autobyteus-server-ts/src/remote-access/services/pairing-url-policy.ts` (`isTrustedPrivateHttpHost`) | Which http addresses a QR can carry | IPv4 RFC 1918, `169.254/16`, `100.64/10`; IPv6 `fc00::/7`, `fe80::/10`; `.local`, `.lan`, `.home.arpa`, single-label names | Phone Setup offers only the IPv4 classes below |
| 2026-12-05 | Code | `network-interface-classifier.ts` l.86-135; `phoneConnectionWays.ts` l.103-140 | Which addresses Phone Setup offers | Tailscale: `100.64/10`; VPN: private (RFC 1918) with no hardware address; Same Wi-Fi/LAN: private with a hardware address; link-local excluded; "IPv6 is never offered" | The "configured VPN" range is RFC 1918 |
| 2026-12-05 | Data | `tickets/done/phone-video-574/api-e2e-execution-coverage-report.md` ENV-3; `tickets/done/file-viewer-media-642/…` ENV-3 | Has the iOS app reached an http LAN IP? | iOS 26.1 simulator, Xcode 26.1.1: "the app paired with ENV-1 at the LAN address (`--listen-host`)"; the probe log shows `http://192.168.77.10:62130` | E-18 |
| 2026-12-05 | Command | `xcode-select -p`; `ls /Applications` | Local iOS build | `/Library/Developer/CommandLineTools`; no Xcode on this Mac today | DEC-003 |
| 2026-12-05 | Command | `gh api …/actions/runs/47296286442/jobs`; `gh run list --workflow release-ios.yml --event workflow_dispatch` | Where iOS builds run | GitHub-hosted runner label `xcode-27`; the team dispatches `release-ios.yml` with publish off on ticket branches for validation (574 ×2, 642, 647, 670; 24-33 min) | DEC-003 |
| 2026-12-05 | Code | `.github/workflows/release-ios.yml` | Dispatch safety | `publish_app_store_connect` defaults to `false`; the secrets and upload jobs run only when publish is requested (l.276, l.336) | — |
| 2026-12-05 | Command | `/Applications/Tailscale.app/Contents/MacOS/Tailscale serve status` and `serve status --json` (read-only) | PFU-004 | 443 → `127.0.0.1:29695` (embedded node); 8443 → `127.0.0.1:8001` (the Docker node, set by the user's workaround); 8444 → 5193, 8445 → 4851, 8446 → 5233 (other local apps). JSON: `TCP.<port>.HTTPS=true`, `Web["<dns>:<port>"].Handlers["/"].Proxy="http://127.0.0.1:<port>"` | E-20 |
| 2026-12-05 | Code | `autobyteus-web/utils/phoneAccess/tailscaleServeCommand.ts`; `stores/phoneAccessStore.ts` l.120-150, l.153-164 | PFU-004 | Port = 8443 + position among this desktop's non-embedded loopback entries; the https candidate is `https://<dns>:<that port>` (`local_container`) or `https://<dns>` (embedded); the command is `serve --bg [--https=<port>] <nodePort>`; "AutoByteus shows it and never runs it"; the renderer runs no program | — |
| 2026-12-05 | Code | `autobyteus-server-ts/src/remote-access/services/node-network-service.ts`; `computer-name.ts`; `docs/features/remote_access.md` l.95 | Who could read Serve status | The node reads interfaces, one reverse lookup, the default route, and `scutil --get ComputerName` (`execFile`, 1 s timeout); the doc says "It runs no Tailscale command and changes nothing" | Design decides the reader; the doc sentence changes with it |
| 2026-12-05 | Data | `~/Library/Application Support/autobyteus/node-registry.json` | PFU-003 | Docker node entry: `name "http://localhost:8001"`, created 2026-09-29 | — |
| 2026-12-05 | Code | `nodeListStore.ts` l.22-26 (`NAME_RULE`); `useAddWithAccessCode.ts` l.60 | Can a URL name still be created? | The add/rename form rejects `:` and `/`, so a URL name is legacy; but the access-code path still names a node by its host when no name is typed (`hostOf(code.address)`, e.g. `100.65.37.54`), and the rule accepts `192.168.2.92` | PFU-003 must handle bare IPs too |
| 2026-12-05 | Command | `docker inspect autobyteus-server-0` (labels, env; secrets omitted) | "The node's actual name" | Label `com.autobyteus.nodeName=autobyteus-server-0` (set by the Docker launcher script); the node itself does not know it (no such env); container hostname `2ca549e6d916`; `AUTOBYTEUS_SERVER_HOST=http://localhost:8001` | DEC-007 |
| 2026-12-05 | Code | `RELEASE.md` l.77-92 | PFU-005 | "Ticket branches are `codex/<ticket-name>`"; commands use `codex/<ticket-name>`; main checkout `/Users/normy/autobyteus_org/autobyteus-workspace-superrepo` (does not exist; actual `/Users/normy/autobyteus-org/autobyteus-workspace`, `git rev-parse --show-toplevel`) | — |
| 2026-12-05 | Command | `tailscale status --json`, `tailscale whois 100.87.168.124`, `tailscale ping`, `curl`, `arp -a`, `ifconfig` | PFU-001 repro | See P-3 … P-5 | — |
| 2026-12-05 | Code | `node-access-plugin.ts` l.39-75 | Can the desktop read a 403 refusal? | `@fastify/cors` is registered before the access hook, so a refusal of an allowed origin carries the CORS grant | Relevant to DEC-008 option A |

## Relevant Existing Behavior And Supported Product Paths

| Behavior ID | Kind | Supported Trigger Or Governing Contract | Current Supported Product Behavior Path / Lifecycle | Current Outcome / Invariants | Evidence | Confidence / Unknown |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001 | User | Phone scans a Phone Setup QR with a plain-`http://` Tailscale IP (`100.64/10`) | App checks `GET <url>/rest/remote-access/status` with `URLSession` before pairing | "Can't reach <node>" on iOS (user report 2026-12-05; Android works with the same QR and node) | Prior E-4…E-13 | High that ATS is the cause (iOS 17 notes + Android control); not reproduced on an iOS device |
| BEH-002 | User | Same, with a Same Wi-Fi/LAN or VPN QR (RFC 1918 http) | Same path | Worked on an iOS 26.1 simulator against `192.168.77.10` (574/642 ENV-3); no report from a device | E-18 | Medium: RFC 1918 seems not "external" for ATS; not measured on iOS 17.x |
| BEH-003 | User | Phone Setup → Tailscale → Advanced for a node on this computer | Shows `serve --bg --https=<8443+position> <port>` (other nodes) or `serve --bg <port>` (desktop's own node) | Proposed port may already serve another app; the https candidate uses the assumed port only | Prior E (8443 collision) | High |
| BEH-004 | User | Phone shows a node's name ("Can't reach <name>", saved list) | QR `serverName` = registry name for non-embedded nodes, computer name for the desktop's own node | "Can't reach http://localhost:8001" | Prior E-1…E-3 | High |
| BEH-005 | Operational | Delivery follows RELEASE.md | Branch `codex/<ticket-name>`, path `autobyteus_org/…-superrepo` | Neither exists | `RELEASE.md` l.77-92 | High |
| BEH-006 | User | Phone Setup for a node on another computer, Same Wi-Fi or LAN, network not allowed yet | Desktop checks the remote node's LAN addresses; remote admission refuses (403) a different computer on a not-allowed network; Allow appears only for a ready way | "Not reachable" with no Allow control (deadlock) | Read: `network-admission.ts`, `PhoneWayTab.vue` l.15/72, `phoneAccessStore.ts` l.153-164; unit NAS-07 | Not reproduced end-to-end (P-3…P-5) |

## Relevant Codebase And Technical Facts

| Path / Component / Contract | Current Responsibility Or Behavior | Requirement Implication | Architecture Question / Design Implication |
| --- | --- | --- | --- |
| `autobyteus-ios/AutoByteusMobile/Info.plist` | App ATS policy | REQ-001/002 | CIDR keys under `NSExceptionDomains` (DEC-001) |
| `autobyteus-ios/scripts/ios-release-contract-check.py` | Release contract of the iOS app | A guard for the ATS exception list | Does not check ATS today |
| `autobyteus-web/utils/phoneAccess/tailscaleServeCommand.ts` | Port assignment and command text | REQ-004…007 | Port choice becomes a function of the Serve configuration |
| `autobyteus-web/stores/phoneAccessStore.ts` | Composes ways, checks, `nodeName` | REQ-004…008 | Where Serve facts and the phone-facing name enter |
| `autobyteus-server-ts/src/remote-access/services/node-network-service.ts` | This computer's network facts (host process) | A reader of Serve status on this computer | Design: node service vs. Electron main |
| `RELEASE.md` | Release/finalization guide | REQ-010 | Text only |

## Structural And Payload Surface Inventory

### Payload Or Content Surfaces

- Files: `Info.plist` (ATS), `RELEASE.md`, iOS docs (`autobyteus-ios/README.md` "Private HTTP and ATS", `docs/ios_mobile_access.md` l.139), web docs (`autobyteus-web/docs/remote_access.md` l.136, `docs/android_mobile_access.md` l.55), server doc `docs/features/remote_access.md` l.95.
- QR payload field `serverName` (string; phone stores it as the node's known name). Value changes, shape does not.
- Evidence paths: as above.

### Structural Surfaces

- A read of the Tailscale Serve configuration on this computer (new external-program read; read-only).
- Possibly a new REST field or endpoint carrying Serve facts from the embedded node (design).
- Existing surfaces: `GET /remote-access/network` (embedded node, this computer's facts), the renderer's existing request to the embedded node from another node's window (`requestEmbeddedNode`).

### Potential Structural Impacts To Investigate

- API or external-contract change: possibly an additive field/endpoint (Serve facts). Design.
- Persistence schema or invariant change: none (no registry rename, no stored data).
- Security or privacy boundary change: iOS transport policy (plain HTTP to listed private ranges); a read-only external command. No admission change for PFU-002…005.
- Concurrency or lifecycle change: none.
- Deployment, migration, ownership-boundary change: none.
- Confirmed absent/present: as above.

## Runtime, Probe, Or Reproduction Findings

| Method / Command | Scenario | Observation | Established | Requirement Implication | Artifact / Evidence Path |
| --- | --- | --- | --- | --- | --- |
| P-1 `tailscale serve status --json` | PFU-004 | Shape above; the user's 8443 now forwards to the Docker node (workaround of 2026-12-05) | Measured | The reader parses `TCP` ports and `Web[…].Handlers["/"].Proxy` | this file |
| P-2 search of earlier evidence | PFU-002 | iOS 26.1 simulator reached `http://192.168.77.10:62130` through the app's own status check during pairing (574, 642) | Read (recorded run evidence) | RFC 1918 likely already allowed by ATS; `100.64/10` (shared address space, not private) is the likely "external" block | `tickets/done/phone-video-574/api-e2e-execution-coverage-report.md` ENV-3 |
| P-3 `tailscale status --json`; `tailscale whois 100.87.168.124`; `tailscale ping` | PFU-001: a second computer | `normymac-1` (100.87.168.124), another Mac of the same user, online, on the same home LAN (ping 1 ms via an IPv6 address in this Mac's own `/64`) | Measured | A second computer exists | — |
| P-4 `curl http://100.87.168.124:8000/rest/remote-access/status` and `:8000` on every LAN host in `arp -a` | PFU-001 | Over Tailscale: 200, `nodeId srv_7z7MydNDnksyONXcsM-K_Uw1MaEr9zfv`. Over the LAN: no TCP connection on any address (`000`), so the node is published on its Tailscale address only, like a Docker node from the launcher (which admits every arrival, NA-4) | Measured | This node cannot show the deadlock (no LAN listener, container admission); we cannot operate that Mac (no SSH: port 22 closed) or add its node (needs an access code from its owner UI) | — |
| P-5 `lsof -iTCP:29695 -sTCP:ESTABLISHED` after P-4 | Is P-4 our own node through a proxy? | No connection from outside loopback: `normymac-1` runs its own node, yet reports **the same node ID** as this Mac's embedded node | Measured | Duplicate node IDs across computers; outside this ticket: this ticket's FU-001 | — |
| P-6 `gh run view 47503431123 --log --job 145622775742`; `ios-transport-check.sh` at `1a7559c46c` (2026-12-06) | Why the red-first transport step failed (implementation `Unclear`) | (1) `sudo -n ifconfig lo0 alias 100.64.0.10/32` succeeded: the script runs under `set -e` and passed that line. (2) The fake node started (`--host 0.0.0.0`; killed by the trap afterwards). (3) The host's `curl` to `100.64.0.10:29877` failed with `(28) Connection timed out after 5009 ms`. A timeout means the connection attempt got no answer at all; a port nobody listens on would be refused at once. (4) The loop stopped at the first alias, so the other four were never tried. (5) The earlier `192.168.77.10` evidence (574/642) was a real LAN address of a developer Mac, not a CI alias, so it says nothing about aliases on the runner | Measured (log); cause not established | Two causes fit and the log separates neither. H1: the runner's macOS firewall silently drops incoming connections to a non-loopback local address; then every alias fails, not only 100.64. H2: the runner's network claims `100.64/10`, so that address is not delivered locally; then only 100.64.0.10 fails. The implementation's CGNAT explanation is H2 and is not shown. A diagnostic run decides (design D-2, SR-004) | — |
| P-7 `curl` `http://127.0.0.1:29695`, `http://192.168.2.92:29695`, `http://100.65.37.54:29695` `/rest/remote-access/status`; `defaults read …/AutoByteus.app … CFBundleShortVersionString`; `git tag --contains 77c1ff0bc6` (2026-12-06) | The user's screenshot: Same Wi-Fi "This computer isn't on a Wi-Fi or LAN network" with "Allow and show QR code" greyed out, on NormyMac (en0 `192.168.2.92`) | The node answers 200 at loopback and Tailscale, and **403 `NODE_NETWORK_REFUSED`** at its own LAN address. The installed app is `1.5.15-beta.10` (2026-12-04); no tag contains the self-admission merge. Code: `PhoneWayTab.vue` l.7 shows `status.local_network.notReady` ("isn't on a Wi-Fi or LAN network") whenever the way is not ready, l.72 disables the button unless ready, l.14 shows the Allow question only `v-if … ready`. `phoneAccessStore.checkAddresses` uses `fetchRemoteAccessStatusFromBaseUrl`, which turns every non-200 into a thrown error, so a network refusal looks like "no address" | Measured + Read | The refused-network dead end and its misleading text are observed on screen. The remote case (SCN-007) runs through the same code path; only the self case is fixed by the unreleased merge. `probeNodeIdentity` (`utils/nodeIdentityProbe.ts` l.73-101) already distinguishes `network_refused` in the desktop window | — |
| P-8 Read `network-admission.ts` l.81-99; `phoneConnectionWays.ts` l.150-180; `phoneAccessStore.writeLocalNetworkAllowed` l.291-301 | What the allow does on a remote node, and who is affected | Admission accepts a client in the node's own local subnets once its local network is allowed (l.96). A node in a container admits every arrival (l.98), so the dead end needs a non-container node. The Same Wi-Fi candidates of a remote node are its own local addresses (l.153-155). The allow answer's keeper is `target` for a remote node, and the store already writes it to the window's node over the desktop's authenticated connection (owner action prefix) | Read | No server change is needed; the web decides when to offer the allow | — |
| P-9 CI run `47618063469` with D-2's diagnostics (`evidence/host-precheck-47618063469.txt`); Apple Developer Forums on macOS 15 local network privacy (threads 770473, 763753, 778457) | Why every alias times out | All five aliases time out from the host's `curl`. The application firewall is disabled; pf is disabled with only the Apple anchors; every alias routes to `lo0` (`UH`, `LOCAL`); the runner's own network is `192.168.64.0/24`. The fake node logged nothing (it may also have buffered its output). Apple: since macOS 15, a process whose responsible code is a launch agent is subject to local network privacy, while a root daemon and Terminal are exempt; the runner's runner process is a launch agent. Non-loopback local addresses count as local network | Measured (log) + Read (Apple). The cause is not established: local network privacy is plausible, not shown. Unknown whether the simulator's app traffic is subject to the same gate | Making any non-loopback address answer on the runner is unreliable. ATS can be proven without reachability: it refuses with -1022 before connecting. D-2 is replaced (SR-006) | — |

- Temporary diagnostics: None.
- Reproduction for implementation to start from: PFU-002 — a UI test that fails on the base (ATS refuses `http://100.64.x.x`) is part of the design (DEC-003); PFU-004 — the measured Serve JSON (P-1) as a unit fixture; PFU-001 — none (not reproduced).

## Stakeholder And User Evidence

| Source / Actor | Need, Problem, Or Constraint | Evidence Strength | Requirement Implication | Open Question |
| --- | --- | --- | --- | --- |
| User via `/project_task_manager` (2026-12-05) | iPad "Can't reach http://localhost:8001" with the Docker node's Tailscale QR | Direct report | PFU-002, PFU-003 | — |
| Same | Port 8443 already served a preview app | Direct | PFU-004 | — |
| Same | Ask before a new trust model for PFU-001 | Direct | DEC-008 `Needs user` | Option A vs B |

## External Contracts, Standards, And Dependencies

| Contract / Dependency | Version / Authority | Relevant Behavior Or Constraint | Evidence | Unknown / Risk |
| --- | --- | --- | --- | --- |
| Apple ATS | iOS 17 + (release notes 101967030) | `URLSession` to external IP needs HTTPS or an `NSExceptionDomains` entry; CIDR keys supported | Web sources above | Not measured on iOS 17.0-17.x early releases (deployment target 17.0); RSK-001 |
| Tailscale CLI `serve status --json` | Tailscale 1.x on macOS (`/Applications/Tailscale.app/Contents/MacOS/Tailscale`), `tailscale` elsewhere | JSON keys `TCP`, `Web`, `Handlers`, `Proxy` | P-1 | JSON shape is not a documented stable API; on Linux it may need operator permission. RSK-002 |
| GitHub `release-ios.yml` dispatch | `xcode-27` runner | Simulator build, core tests, UI smoke; no upload with publish off | Workflow l.276/l.336 | — |

## Persisted Data And State Facts

- Affected stored or external subject: none written. The registry name stays as the user set it; the QR carries a derived name; the phone stores the name it receives at pairing (an already-paired phone keeps its old name until re-paired).
- Tailscale Serve configuration: read only, never written.

## Product Design Request Context

- Product Design request in the current input: `Not stated`.

## Product Design Findings

- N/A.

## Supplemental Artifact Inventory

| Artifact Path | Owner | Purpose | Scope | Related Requirement / AC IDs | Status | Approval Applicability / State |
| --- | --- | --- | --- | --- | --- | --- |
| `/Users/normy/autobyteus-org/autobyteus-workspace/tickets/done/phone-setup-lan-self-admission/docker-node-ios-reach-findings.md` | Solution Designer (prior ticket) | Evidence for PFU-002/003/004 | Read-only input | REQ-001…008 | Final | Evidence only |
| same folder `follow-ups.md` | Solution Designer (prior ticket) | The PFU rows | Read-only input | all | Final | Evidence only |

## Assumptions, Unknowns, And Risks

| ID | Type | Description | Why It Matters | Resolution / Owner | Status |
| --- | --- | --- | --- | --- | --- |
| UNK-001 | Unknown | Whether ATS on a physical iPad refuses `http://100.x` exactly as on the simulator | PFU-002 proof | Simulator red-first run (DEC-003); user's iPad check after the next beta (optional) | Open |
| RSK-001 | Risk | CIDR keys on early iOS 17.x | Older devices might still refuse | DTS: works for specific subnets since the 17 betas; deployment target 17.0 | Accepted, low |
| RSK-002 | Risk | `serve status --json` shape changes, or the CLI is missing / needs permission | Port choice | Fallback (REQ-006); readiness always confirms by node ID | Accepted, low |
| RSK-003 | Risk | `100.64/10` is also carrier-grade NAT space; plain HTTP to such an address over cellular without Tailscale goes to the carrier network | ATS relaxed for that range | The app only contacts addresses from a QR or typed by the user; the node already treats `100.64/10` as trusted private HTTP; Android allows cleartext everywhere | Accepted, recorded |

## Architecture Investigation Findings

Authorities read (design gate, 2026-12-05): `references/architecture-design.md`, `references/design-principles.md`, `DESIGN.md`, `references/project-documents.md`, `references/handoff.md`.

| Date | Source / Command | Observation | Design implication |
| --- | --- | --- | --- |
| 2026-12-05 | `node -e 'execFile("/Applications/Tailscale.app/Contents/MacOS/Tailscale", ["serve","status","--json"], {timeout: 2000}, …)'` (read-only) | Works from a Node process in 50 ms; parsed `ports [443,8443,8444,8445,8446]`, web proxies `http://127.0.0.1:<n>`; `execFile("tailscale", …)` → `ENOENT` on macOS | The node can read Serve; on macOS use the app binary first |
| 2026-12-05 | `/Applications/Tailscale.app/Contents/MacOS/Tailscale version` | 1.104.7 | Fixture provenance |
| 2026-12-05 | `autobyteus-server-ts/src/api/security/node-route-permissions.ts` l.71-72 | `/rest/remote-access/network/*` is an owner action | New route needs no permission change |
| 2026-12-05 | `autobyteus-server-ts/src/api/rest/remote-access.ts` l.42-60 | Network routes use `getNodeNetworkService()` | Route placement |
| 2026-12-05 | `autobyteus-ios/AutoByteusMobileCore/CantReachReason.swift`; `Connect/CantReachViewController.swift` l.30-96 | The Can't reach screen shows no error text | A UI test discriminates by "opens" vs. "Can't reach", so the node must be reachable at each test address (lo0 aliases) |
| 2026-12-05 | `autobyteus-ios/scripts/fake-mobile-server.py` l.111-124 | `--host`, `--port` | Bind `0.0.0.0` for alias addresses |
| 2026-12-05 | `autobyteus-ios/AutoByteusMobileUITests/Info.plist` l.21-24; `AutoByteusMobileUITests.swift` l.41-66 | Settings come through UI-test Info.plist build settings (`configuredValue`); `AUTOBYTEUS_RESET_SAVED_NODES` launch env | Pattern for the new test |
| 2026-12-05 | `.github/workflows/release-ios.yml` l.170-216 | One step runs contract check, build, core tests, smoke | Transport check joins that step |
| 2026-12-05 | `autobyteus-ios/scripts/ios-release-contract-check.py` l.281-292, l.352-360, l.423 | Wiring checks and plist read exist; Python only | Add transport policy and wiring checks; runnable without Xcode |
| 2026-12-05 | `autobyteus-web/components/settings/phone/PhoneWayTab.vue` l.120-150, l.204-208; `localization/messages/en/settings.ts` l.323-328 | Advanced UI and strings | Caution line placement |
| 2026-12-05 | `autobyteus-web/stores/__tests__/phoneAccessStore.spec.ts` l.117, l.248 | Tests expect computer name / "Docker node 1" | Name rule keeps these |
| 2026-12-05 | `autobyteus-server-ts/docs/features/remote_access.md` l.82-104; `autobyteus-web/docs/remote_access.md` l.136-137; `GLOSSARY.md` l.147-157 | Docs to update | Doc list in the design |

## Requirement Implications

- PFU-002: the request's premise "every private path is blocked" is partly contradicted (P-2): RFC 1918 already worked on a 26.1 simulator; `100.64/10` is the confirmed-by-documentation gap. Listing all four ranges explicitly is still right: it states the intent, does not depend on Apple's unstated meaning of "external", and costs nothing in security (the ranges are private). Verification must show `100.64/10` refused on the base and allowed after.
- PFU-004: needs a reader of Serve status on this computer; the renderer cannot run programs.
- PFU-003: the Docker container name is not known to the node or the desktop; the phone-facing name has to come from facts the desktop has (computer name, port).
- PFU-001: not reproducible with the available environment; the fix needs a trust-model answer (DEC-008).

## Notes For Architecture Design

- Scenario IDs: SCN-001 … SCN-007 (requirements doc).
- Reader of Serve status: the embedded node already runs on the host and owns "this computer's network facts"; Electron main is the alternative. Either way read-only, short timeout, no shell.
- Docs that state "never runs Tailscale" must change in the same change if the node reads Serve status.
