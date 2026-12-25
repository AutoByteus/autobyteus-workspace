# API/E2E Coverage Investigation

The plan: what must be proven, how, the decisions about existing tests, and the planned cases. Results, confidence scores and the broader-validation decision are in `api-e2e-execution-coverage-report.md`.

## Investigation Meta

All paths are in `tickets/in-progress/autobyteus-944-pair-over-local-network/` unless they say otherwise.

- Requirements Doc: `requirements-doc.md` (SR-003)
- Investigation Notes: `investigation-notes.md`
- Solution Revision Record: `solution-revision-record.md`
- Design Spec (required on every route): `design-spec.md`
- Supplemental Task Artifacts: `solution-handoff.md`; `docs/design-cases.md` Case 64
- Design Review Report: `design-review-report.md`
- Architecture Review Revision Record: `architecture-review-revision-record.md` (ARCH-REV-002, pass)
- Implementation Handoff: `implementation-handoff.md`
- Implementation Revision Record: `implementation-revision-record.md` (IR-001)
- Code Review Report: `code-review-report.md`
- Code Review Revision Record: `code-review-revision-record.md` (CRR-001, pass with CR-001 Low)
- Delivery Revision Record (delivery re-entry only): N/A
- Relevant Delivery Revision IDs: N/A
- API/E2E Revision Record: `api-e2e-revision-record.md` (written with the first result)
- Current API/E2E Revision ID: `API-REV-001`
- Current Investigation Round: 1
- Trigger: Code Reviewer pass, CRR-001, source under test `fb94197a58` (HEAD `5998a3e0bd` adds only ticket documents; base `3060fe3960`)
- Prior Investigation Reviewed: none
- Latest Authoritative Investigation: this document

## Current Requirement And Design Basis

A node that another computer can reach over both a private network and the local network is listed in both Found lists, each row with that network's address (REQ-001). Pair and Control act on the clicked row's address (REQ-003, REQ-004), the access code also names the node's accepted local addresses (REQ-005), Add node accepts any address the code names and keeps a typed one (REQ-006), one-click Pair follows the entry's address and asks to allow this node's local network first when needed (REQ-007, REQ-008), one request per node waits (REQ-009), the local list is asked for about 5 s (REQ-010) and shows the node's current address (REQ-011). Task size Medium, architectural risk High.

## Supported Scenarios And Real Usage

- Designer use cases covered (`UC-*`): UC-001 to UC-011.
- Real-use scenarios added from investigating the implemented behavior (case IDs in Planned Cases): a laptop that was paired at home presses Pair on the same entry from another network (J-08, under UC-004); a computer without any private network adds a node by its typed local address (J-09, under UC-008); a code made before the node's local address changed is used on the local row (J-10, under UC-003).
- Scenarios that fit no listed use case: `None`.
- Scenarios the designer rejected (not tested): switching an already paired node's network from the Found lists; an app and a node of different versions; falling back to the other network when the chosen one fails.

## Changed Behavior Summary

| UC ID / Boundary | Status | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| UC-001 | Changed | REQ-001, REQ-002, REQ-011 | Prove both rows, the addresses, the texts, and the address after it changes |
| UC-002 | Changed | REQ-003 | Prove both peer records hold local addresses, over real interfaces in both directions |
| UC-003 | Changed | REQ-004 | Prove Control connects at the row's address; refused when the code does not name it |
| UC-004 | Changed | REQ-007, REQ-008 | Prove one-click Pair picks the network by the address, and asks first |
| UC-005 | Changed | REQ-010 | Prove the repeated looks, and that the private list does not wait |
| UC-006 | Changed | REQ-005 | Prove what a real node's code names |
| UC-007 | New | REQ-009 | Prove one waiting request, in the row clicked last |
| UC-008 | Changed | REQ-006 | Prove typed and default addresses, and "join first" |
| UC-009, UC-010 | Passing through | Preserved Behavior Boundary | Prove private-network pairing and one-network nodes unchanged |
| UC-011 | Passing through | Scope: launcher and kept-computer codes unchanged | Prove one address, as before |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | Yes | Found lists, announcer/browser, access code, admission's answer, offered-address order | Server unit (IMP-11), gated mDNS (IMP-19) | Real interface facts of a computer with both networks; a node on another computer | Two computers |
| API / transport / contract | Yes | Two queries, new owner route, access code `otherAddresses`, TXT `addresses` | Server e2e (IMP-12), one-click integration (IMP-16) | Signed peer requests arriving from another computer over the local network; admission refusing and accepting a real remote | Two computers |
| Frontend component / state | Yes | Cards, rows, prompt, stores, Add form | Web specs (IMP-07), browser probes (IMP-17, IMP-18, IMP-22) | Journey on the real app against real nodes | Packaged app |
| Browser integration / user journey | Yes | Nodes page | IMP-17 (one computer) | Two computers | Packaged app |
| Authentication / session / permissions | Yes | Setup code goes only to a named address; local-network permission prompt | Composable and component tests | The permission asked and applied on a fresh install, and its effect on the other computer's requests | Two computers |
| Desktop renderer / web-equivalent UI | Yes | Same as frontend | Same | Same | Packaged app |
| Desktop shell / Electron-specific integration | Yes (unchanged code, on the changed path) | The main process attaches the owner credential to Add node and Control requests | None (no Electron file changed) | A typed or row local address in the packaged app | Packaged app |
| Process / lifecycle | Yes | Announcer re-publishes after an address change | Unit tests with fake mDNS | A real address change and a crash on a real link | Two computers |
| Persisted-data transition | No | No stored shape changes (design spec) | - | - | - |
| Worker / queue / distributed coordination | Yes | Pairing between two nodes | IMP-12/14 (one computer) | Two computers, each with its own interfaces | Two computers |
| External integration | Yes | Multicast DNS on a real link; the private-network provider | IMP-19 (one computer) | Lost answers; a real provider program | Two computers with packet loss; stand-in provider (no tailnet account for tests) |

## Project Execution Discovery

- Assigned task worktree / workspace: `<worktree>`
- Project type and runtime stack: TypeScript monorepo; Node server (`autobyteus-server-ts`), Nuxt web app and Electron desktop (`autobyteus-web`); Node 22, pnpm 10.28.2.
- Project testing guideline path(s): `TESTING.md`; test catalog `TEST-CATALOG.md`.
- Conflicting, missing, or unclear project instructions: `TESTING.md` has no recipe for behavior that needs two computers on one network. This round uses one throwaway VM with network namespaces (Live Environment below).
- Changed build-input paths: `autobyteus-web/generated/graphql.ts`; fresh-start proof is implementation check IMP-21 (C-08).
- Required environment variables or secrets available: N/A (no provider key or account is needed).

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `AGENTS.md`, `DESIGN.md` | Project rules | Rule 9: one release; no mixed-version support |
| `TESTING.md` | Layers, safety | `env -i`; never the user's app, data or nodes; never start his Docker Desktop; a full product journey needs the real desktop build |
| `TEST-CATALOG.md` | Groups | `scripts/tests/` belongs to `build-release`; `others` always |
| `docs/isolated-app-instances.md` § Linux | Desktop on headless Linux | Unprivileged user, Xvfb alive for the whole session, keep the sandbox |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| Lab VM (Ubuntu 24.04 arm64) | own `mktemp` folder | Lima from its release tarball, checksum verified | No mounts, no port forwards | `limactl shell` | `limactl delete`, remove the folder |
| Desktop app build | VM checkout of HEAD | `pnpm install --frozen-lockfile`; `pnpm -C autobyteus-web build:electron:linux:arm64` | Native arm64 | unpacked binary present | with the VM |
| Server build | same | `pnpm -C autobyteus-server-ts build` | for the headless computers | `dist/app.js` | with the VM |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| Private network without a tailnet account | Stand-in extension, signed throwaway catalog and fake relay of `tests/e2e/helpers/private-network-test-network.ts` | Invented addresses and accounts | with the VM |
| Several computers on one network | Linux network namespaces on a bridge; `tailscale0` interface per computer on the private network | Multicast never leaves the VM | with the VM |
| Owner identities, access codes | Made by the product in the lab | Codes and keys are never written into evidence | with the VM |

## Independent Group Pick

**Deviation:** I had read the implementation handoff whole, its Test Impact Plan included, before writing this pick. The pick below comes from the diff, the catalog and my own name search, but it is not blind.

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `remote-collaboration` | Found lists, mDNS, pairing, Nodes page | — |
| `node-access` | Access code, reachable addresses, admission, new route | — |
| `computers` | Kept computers format access codes | 3 |
| `phone` | A phone-list e2e names the Found query | 3 |
| `build-release` | GraphQL operations in the mobile build checks; the Docker launcher reads the control socket's answer (`scripts/tests/`) | 3, 5 |
| `web-shell` | Changed texts | — |
| `others` | Always | — |

Union, after reading the Test Impact Plan:

| Group | In Which Pick | What API/E2E Does With It |
| --- | --- | --- |
| `remote-collaboration`, `node-access`, `computers`, `phone`, `web-shell`, `others` | Both | Reuse IMP-05g to IMP-20 (same source commit) |
| `build-release` | Both, but the implementation left out the launcher tests (launcher unchanged) | Reuse IMP-07 for the mobile build checks; run the launcher tests (C-09), because they are the offline proof of UC-011 |

## Existing Durable Coverage Inventory

Tests the source change touched or should have touched. No test names the removed `foundNodes`, `FoundNodesGql` or the once-only rule (search over the worktree; the remaining `alreadyListed` hits belong to agent-runtime accounts).

| Path / Test | Current Assertion Or Intent | Related Requirement / Criteria | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| server `unit/private-network/{found-nodes,local-network,private-network-resolver}.test.ts` | Two lists, TXT addresses, announcer follows addresses | AC-001, 002, 013, 014 | Still Valid (updated in IR-001) | IMP-11 | Reuse |
| server `unit/node-access/{access-code,network-admission,local-control-socket}.test.ts` and reachable-addresses | Code fields, `localNetworkOf` | AC-008, 010, 011 | Still Valid | IMP-11 | Reuse |
| server `unit/server-addressing/…`, `unit/remote-collaboration/…/peer-pairing.test.ts` | Order toward the asked address | AC-005 | Still Valid | IMP-11 | Reuse |
| server `integration/private-network/local-network-mdns.integration.test.ts` | Real multicast, gated | AC-014 | Still Valid | IMP-19 | Reuse |
| server `e2e/private-network/private-network-two-server.e2e.test.ts` and helper | Pair at a local address, two built servers | AC-004 | Still Valid | IMP-12 | Reuse |
| server `e2e/node-access/phone-list-surface.e2e.test.ts`, `node-access-model.e2e.test.ts` | Route surface and permissions | - | Still Valid | IMP-12 | Reuse |
| web specs listed in the handoff's Test Impact Plan | Store, card, dialog, connector, composable, util behavior | AC-001, 003, 006, 007, 009 to 013 | Still Valid | IMP-07 | Reuse |
| web `tests/integration/remote-collaboration/private-network-one-click-pair.integration.test.ts` | Route by the entry's address, two built servers | AC-010 | Still Valid; "accepted" is supplied, which J-06 replaces with the real answer | IMP-16 | Reuse |
| web `tests/e2e/remote-collaboration/{remote-nodes-page,nodes-sections-layout}-probe.mjs` | Nodes page in a real browser | AC-001, 003 | Still Valid | IMP-17, IMP-18 | Reuse |
| `scripts/tests/test_public_docker_launcher_*.py` | Launcher against fake Docker and a fake socket | UC-011 | Still Valid | launcher reads only fields it knew | Run (C-09) |
| Docker and computer live suites that read a code | `address` and `setupCode` | AC-008 | Out Of Scope | gated; the fields they read are unchanged | None |

## Planned Cases

| Case ID | Use Case And Criteria | Reality Check | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- | --- |
| C-01 | UC-001 to UC-007; AC-001, 002, 005, 008, 010, 011, 013, 014 | No user sequence | Server unit | Reused | IMP-11 | Same source commit |
| C-02 | AC-001, 003, 006, 007, 009 to 013 | No user sequence | Web specs | Reused | IMP-07 | Same source commit |
| C-03 | AC-004; preserved pairing and routes | No user sequence | Built-server e2e | Reused | IMP-12, IMP-13, IMP-14 | Same source commit |
| C-04 | AC-010 | No user sequence | Web against two built servers | Reused | IMP-16 | Same source commit |
| C-05 | AC-014 | No user sequence | Real multicast on one computer | Reused | IMP-19 | Same source commit |
| C-06 | Gates | No user sequence | Catalog, guards, typecheck, codegen, build, cycles, licensing | Reused | IMP-05g, 06, 08, 09, 10, 20 | Same source commit |
| C-07 | Preserved page behavior; AC-001, 003 | No user sequence | Conversation order; browser probes | Reused | IMP-15, 17, 18 | Same source commit |
| C-08 | Build-input change | No user sequence | Fresh-start desktop release build | Reused | IMP-21 | Same source commit and clean clone |
| C-09 | UC-011 | No user sequence | Docker launcher, offline | Existing Test | `python3 -m unittest discover -s scripts/tests -p 'test_public_docker_launcher_*.py'` | - |
| S-00 | All journeys | No user sequence | Native Linux arm64 desktop and server build | Journey | build in the VM | - |
| S-01 | All journeys | No user sequence | Lab check: interfaces, multicast between computers, nothing leaving the VM | Temporary Probe | namespaces, `tcpdump` | Environment proof, not product coverage |
| J-01 | UC-001, UC-005, UC-010; AC-001, 002, 003, 013 | UC-001, as written | Packaged app, Nodes page; four computers | Journey | A opens Manage Nodes; B (both networks), C (private only), D (local only); en and zh-CN | Needs several computers; not a repository test |
| J-02 | UC-002, UC-006; AC-004, 005; REQ-008 | UC-002, as written | Two packaged apps | Journey | Fresh A: Pair on B's local row; Cancel the prompt; again, Allow; B accepts; read both records; relays; both directions | Same |
| J-03 | UC-002; AC-004 alternate | UC-002, as written | Two packaged apps | Journey | Pair, B declines; Pair, A cancels; nothing stored | Same |
| J-04 | UC-007; AC-012 | UC-007, as written | Two packaged apps | Journey | Pair on private row then on local row, and the reverse | Same |
| J-05 | UC-009 | UC-009, as written | Two packaged apps | Journey | Pair on the private row; records keep machine and private address | Same |
| J-06 | UC-003, UC-004, UC-006; AC-006, 008, 010, 011; QR-002 | UC-004, as written | Two packaged apps | Journey | Fresh A: Control on B's local row with B's code; then Pair on the node: prompt, Cancel, Pair, Allow; records and relays | The real "accepted" answer needs two computers |
| J-07 | UC-004; AC-010, 011 | UC-004, as written | Two packaged apps | Journey | B's owner unpairs A; A presses Pair again on the same entry | Same |
| J-08 | UC-004; AC-010 alternate | UC-004, as written | Two packaged apps | Journey | A moves to another network, then presses Pair on the entry with B's local address | Same |
| J-09 | UC-008; AC-009 | UC-008, as written | Packaged app, its main-process request route | Journey | A computer without the private network: code plus typed local address; typed first; unnamed address; nothing typed | Same |
| J-10 | UC-003; AC-007; QR-002 | Passed | Two packaged apps | Journey | B makes a code; B's local address changes; A presses Control on the local row with that code | Same |
| J-11 | UC-001; AC-014; REQ-011 | UC-001, as written | Real mDNS between computers | Journey | B's address changes while it runs; and across a crash, so no goodbye is sent | Same |
| J-12 | UC-005; AC-013; QR-001 | UC-005, as written | Lossy link | Temporary Probe | Packet loss on the link; count looks that list B | A measurement under emulated loss |
| J-13 | UC-006, UC-011; AC-008 | UC-011, as written | Node in a real container; launcher's in-container client | Temporary Probe | Container runs the built server; make a code; run the launcher's client script in it | The container check reads `/.dockerenv`, which only a container has |
| J-14 | Supports AC-005, AC-008 (macOS); added during execution | No user sequence | The product's interface classifier on this Mac, read-only | Temporary Probe | Classify `os.networkInterfaces()`; print names and classes only | The lab is Linux; reads nothing of the user's nodes and announces nothing |
| J-15 | UC-006; AC-008 alternate; added during execution | UC-006, as written | Packaged app with its real admission state | Journey | Create a code with the local network not accepted, then accepted | The alternate had only unit proof |

- Test progress log needed: Yes

### Reality Checks

| Case ID | The Whole Sequence | Who Does It, And Why | Coincidences It Needs | What The Test Holds, Delays Or Scripts | Result | For `Drop` |
| --- | --- | --- | --- | --- | --- | --- |
| J-10 | The owner creates an access code on B; B gets another local address (new DHCP lease, or it moved to another Wi-Fi) within the code's 30 minutes; on A he presses Control on B's local row, which shows the new address, and pastes the code | The owner, taking a laptop with the node from one place to another between making the code and using it | 1: the address changes inside the 30 minutes | The address change is scripted; the rest is the product at its own pace | Passed | - |

## Durable Coverage To Add

None planned. The gaps left are behaviors between computers, which need root on a Linux host to set up; the existing suites cover the parts.

## Durable Coverage To Update

None planned.

## Durable Coverage To Remove

None.

## Desktop Application Validation Plan

- Desktop framework / shell: Electron, packaged Linux arm64 build of HEAD.
- Testing guideline used: `TESTING.md` § Environment-specific setup; `docs/isolated-app-instances.md` § Linux.
- Web-equivalent behavior: lists, rows, prompt, forms.
- Shell-specific or lifecycle behavior: the main process's credential on Add node and Control requests; the embedded node listening for the local network.
- Chosen approach: each desktop computer is the unpacked app in its own network namespace, unprivileged, on an owned Xvfb display, driven over Chromium remote debugging.
- Avoiding the user's running app: it all runs inside the throwaway VM.

## Live Environment And Fixture Plan

- Startup order: VM; packages and toolchain; checkout of HEAD; install and build; namespaces and bridges; stand-in network per computer; Xvfb; apps.
- Environment choices that materially affect the run: two bridges (`home`, `office`) with invented private subnets; on each computer of the private network a `tailscale0` interface with a `100.64.0.x` address, created before the LAN interface so it is listed first (AC-005's order); the private network itself is the repository's stand-in provider and relay, and a relay log shows every use.
- Changed during execution: (1) the `tailscale0` interfaces at first carried no traffic, which made the offered order meaningless and one-click Pair slow; they are now WireGuard peers (`evidence/lab/wg.sh`) and every pairing journey was rerun. (2) The reused test relay only tunnels `CONNECT`; `autobyteus-network`'s relay also forwards plain HTTP, which the desktop's proxy uses, so `evidence/lab/netlab.ts` adds that forwarding. (3) J-09 uses a fifth computer with no private network. (4) In J-08 computer a reaches the home subnet from the other one through a subnet router with source NAT, so that B's address stays reachable.
- Health / readiness: each app's window on the Nodes page; `/rest/health`.
- Identities: each computer a fresh HOME; A is recreated fresh where a first use matters.
- Evidence: screenshots, peer records and node entries read through each app, relay request counts, the mDNS capture; no codes, keys or grants.
- Owned processes to clean up: everything is inside the VM; the VM and its folder are deleted at the end.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| The user's own two computers: his operating systems, the real Tailscale program and account, his Wi-Fi (QR-001's condition) | His machines and accounts are not to be changed or used; no second Mac or tailnet account for tests. Tried instead: two packaged apps on separate network stacks, a stand-in private network with real tunnels, packet loss (J-12), this Mac's interface classification (J-14), the implementation's real multicast check on macOS (C-05) | A behavior that differs on his systems is found only in use | Yes | Delivery takes it to the user |
| Windows and WSL nodes | No Windows machine | Interface naming differs; this ticket changes none of the classification; a node inside WSL NAT is not reachable by multicast, before and after | No | None; report as residual |

## Ambiguities Or Reroute Triggers

None.

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: `No`
- Reroute Required Before Validation Execution: `No`
- Recommended Owner If Reroute Required: -
- Notes: temporary lab scripts and their logs are kept under the ticket's `evidence/`.
