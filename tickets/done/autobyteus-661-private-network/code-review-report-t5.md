# Code Review Report — autobyteus-661 build slice T-5 (the Private Network extension)

Slice T-5's canonical report; the other slices keep their own. All share `code-review-revision-record.md`.

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements: `requirements-doc.md` (REQ-002, REQ-003, REQ-005, REQ-010, REQ-017 …)
- Design: DS-1, DS-9; role actions
- Contracts: `pairing-contract.md`, `private-network-types.md`; Stage 1 extension contract §4/§5 (`openUrl` added)
- Product: `private-network-661/ui-ux-spec.md` (VIS-P1-*, UXJ-101/102)
- Solution Designer's decisions 2026-11-30: (a) pin by URL + SHA-256 with refusing placeholders, plus a developer override; (b) program 0.1.0, package 1.0.0; `openUrl` written into the contract first
- Implementation handoff: `implementation-handoff-t5.md` (IR-009); plan `t5-plan.md`
- Current Code Review Revision ID: `CRR-020`. Round 1, `Full Review`.
- Code reviewed:
  - workspace 68232a7c55, 44df7016c3, 66dee9c35d;
  - `AutoByteus/autobyteus-extensions` 56b006b (`private-network/`, tests, README);
  - `AutoByteus/autobyteus-network` 12b3351 (README).

## Routing Classification Review

- `Large` / `High`. Confirmed: downloading and running a network program, a frozen-contract addition (`openUrl`), and secret handling (sign-in links, auth keys, the relay credential).

## Upstream Behavior And Production-Path Basis Confirmation

- Behavior-basis status: `Confirmed`, except REQ-017 (CR-T5-001).

| Behavior | Status | Evidence |
| --- | --- | --- |
| Contract §5 `openUrl` | Confirmed | Optional message (no id, no reply), only from the extension's own frame (`event.source`), `https:` only, one link per extension per 3 s, the link never logged. Checked again in Electron main (`extension-page:open-url`); `window.open(…, 'noopener')` in a browser window. The app's `open-external-link` moved over unchanged. Written into the contract doc and `extensions.md`. |
| Install (DS-1) | Confirmed | The pinned 0.1.0 archive by SHA-256. Placeholders refuse before any download ("not released yet … Nothing was downloaded"). Developer override: a folder with SHA256SUMS. Only the binary is unpacked (tar.gz or zip, stored or deflated). A mismatch installs nothing. The same pinned version is kept. Progress is reported. |
| `start`/`stop` (DS-9, FU-661-05 rule) | Confirmed | `start` runs the program on `ctx.privateNetwork` (state dir, sanitized hostname, caller socket, :8000) and waits for `ready` (20 s). A stop during start wins: a stop before launch is caught by the post-check (`token !== startToken \|\| stopping` → `stopProgram`); a stop during the launch is caught by `program` being assigned before the wait. The close handler returns early for a stopped program, so there is no restart. Crash restarts back off from 1 to 30 s, with a redacted log line. Without `ctx.privateNetwork`: "Update AutoByteus". |
| Role actions | Confirmed | `status` (approved text per state; `lastMachine` out of the network), `machines`, `relay`; the role reads them strictly and ignores `lastMachine` |
| Page actions and secrets | Confirmed | `signIn` returns the link (logged only as "made"); `useAuthKey` (never logged; a refusal gives the approved text); `leave`. The program's stderr lines are redacted (`<link>`, `<auth key>`). |
| Page (VIS-P1-*) | Confirmed, except VIS-P1-09 | Every machine and account field is escaped (`esc`) before `innerHTML`, so tailnet-controlled names cannot inject into the page. The link is opened only on the owner's click, through `openUrl`. |
| This node while starting | Confirmed | "Starting the network program…" while the extension starts (66dee9c35d) |
| REQ-017 (access rules block nodes → the card says so) | **Not implemented** (CR-T5-001) | The program reports no blocked machines, and VIS-P1-09 is not built (handoff decision 3). No owner decision records a deferral. |

## Supported Product Scenario And Reachability Gate

| ID | Scenario | Validity | Use |
| --- | --- | --- | --- |
| S-1 | The owner installs and turns on Private Network, then signs in or uses an auth key | Supported Normal (UC-001/002) | Use |
| S-2 | Off, Remove or node shutdown while the program starts | Explicit Edge (FU-661-05 rule) | Use: handled |
| S-3 | A tailnet machine whose name contains HTML is shown in the page | Explicit Edge (names are set by other tailnet users) | Use: escaped |
| S-4 | The owner's tailnet access rules block AutoByteus nodes from each other | Supported (REQ-017, approved; detection provisional) | Use (CR-T5-001) |
| S-5 | A first program start slower than 20 s | Contrived (the program emits `ready` right after its own start, before any network work) | Reject |

### Candidate Finding And Mechanism Gate

| ID | Observation | Disposition | Reason |
| --- | --- | --- | --- |
| C-01 | REQ-017 / VIS-P1-09: nothing detects or shows blocking by tailnet access rules. The handoff's decision 3: "not built: the program reports no blocked machines; PoC check 10 is optional". | **Promote → CR-T5-001 (Requirement Gap → Solution Designer)** | An approved requirement is left unmet by implementation's own decision. Deferring it, or building detection (it crosses T-2: the program would need a signal), is the Solution Designer's call, with the founder where needed. |
| C-02 | A ready timeout (20 s) leaves `startFailure` set even if the program becomes ready later (the early-return branch of `ensureProgram` does not clear it); with a stop during such a start, the launched child is not killed | Reject (S-5 contrived) | `ready` is the program's first event (T-2 `program.Run`), emitted before any network work |
| C-03 | Role actions call `ensureProgram`, which can launch the program when it is not running | Reject | Only while the extension is On (the Manager refuses actions while Off or busy). A crashed program is relaunched by the first action, which is desirable. The program ends on stdin EOF, so nothing outlives the node. |
| C-04 | Decisions 1, 2, 4, 5 | Reject (accepted) | 1: `lastMachine` is an extra field the role ignores. 2: the sanitized hostname (Tailscale makes names unique). 4: Cancel only returns to Join (the program has no cancel). 5: the same pinned version is kept; the override always reinstalls. |
| C-05 | `openUrl` rate limit only in the renderer | Reject | Main is reached only by the app's own renderer (trusted). The https check is repeated in main. |

## Structural / Design Checks

| Check | Result | Evidence |
| --- | --- | --- |
| Ownership | Pass | The server part owns the program's lifecycle and its role and page actions; the core reaches it only through the Manager's actions (no import) |
| Contract discipline | Pass | `openUrl` is optional and additive, written into the contract first; `provides` and `ctx.privateNetwork` as in T-4 |
| Security | Pass | SHA-256 pin, refusing placeholders, binary-only unpack, https-only links, escaped page, redacted logs, no key or link in logs (integration check) |
| Size | Pass | `server/index.mjs` 380, `ui/index.html` 246 (one self-contained package, contract §2) |
| Tests | Pass | `tests/private-network.test.mjs` (10) against a scripted program on the real protocol (placeholder refusal, override folder, checksum mismatch, start flags and card text, redaction, crash restart, stop during start, Windows zip, packing, the page's `openUrl` only); web bridge, Electron `externalLinkIpc` and preload specs; `PrivateNetworkCard` starting state |
| Requirement coverage | **Fail** | CR-T5-001 |

## Docs-Impact Verdict

- `extensions.md` (§5 `openUrl`, the program override, a Private Network section) and both READMEs (pin, override, release order: program v0.1.0 → fill `PROGRAM_SHA256` → package → catalog → app) are consistent with the code.

## Review Scorecard

- Overall: 9.38 / 10 (average; not the decision rule)

| # | Category | Score | Weak |
| --- | --- | --- | --- |
| 1 | Data-Flow Spine | 9.4 | — |
| 2 | Ownership & Boundaries | 9.5 | — |
| 3 | API / Interface | 9.4 | — |
| 4 | SoC & Placement | 9.3 | — |
| 5 | Structure Tightness | 9.3 | — |
| 6 | Naming | 9.4 | — |
| 7 | API/E2E Readiness | 9.3 | A real sign-in is PoC phase C |
| 8 | Runtime Correctness | 9.4 | — |
| 9 | No Legacy | 9.5 | — |
| 10 | Cleanup | 9.3 | — |

## Findings

### CR-T5-001: REQ-017 (tailnet access rules blocking nodes) is not implemented, with no owner decision (Requirement Gap → Solution Designer)

- Basis: REQ-017 (approved): "When those rules block AutoByteus nodes from reaching each other, the card says so instead of failing silently, for the nodes this node controls or is paired with … detection provisional, PoC". VIS-P1-09 is the approved page block. PoC check 10 is "if the founder agrees".
- Evidence:
  - the handoff's decision 3: the block is not built, because the program reports no blocked machines;
  - the T-2 program (`machines`, `status`) has no blocked signal;
  - the page has no "Blocked" state;
  - no entry in the solution revision record defers REQ-017.
- Problem: an approved requirement is silently unmet in the slices meant to deliver it. When the owner's ACLs block nodes, pairing and peer requests fail as unreachable, with no card text saying why.
- Decision needed (Solution Designer, with the founder where needed): either record REQ-017 as deferred (to after PoC check 10, as a follow-up with its detection design), or specify the detection (e.g. the program or the node marking a listed, online machine whose `:8000` does not answer while a paired or controlled node is known there) and route it to T-2/T-5.

## Follow-ups

- None added by this review. FU-661-05's rule ("the Private Network server part follows the same rule") is satisfied by this package.

## Classification

- CR-T5-001: `Requirement Gap` (Solution Designer). No implementation-owned Local Fix found.

## Recommended Recipient

- `/solution_designer`. After the decision, either API/E2E proceeds (deferred), or implementation adds the detection and round 2 reviews it.

## Residual Risks

- A real Tailscale sign-in, joining, machines and the relay through the extension, and the Electron proxy end to end are PoC phase C.
- Release order: a package with placeholders is never released (READMEs); the founder's word gates every step.
- C-02 (a slow first start) is unlikely by the program's design; the PoC can watch for it.

## Latest Authoritative Result

- **Superseded by Round 4 (CRR-026) below:** `Pass`; CR-T5-001…004 resolved → `/api_e2e_engineer`.
- Round 1: Review Decision: `Fail` (Requirement Gap; no Local Fix)
- Review Entry Point: `Implementation Review` (T-5 round 1, Full Review)
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score Summary: 9.38 average; every category 9.3–9.5.
- Recommended Recipient: `/solution_designer`
- Notes: the code is sound and not to be reworked:
  - `openUrl` end to end;
  - the pinned install with refusing placeholders;
  - start and stop with stop-during-start;
  - crash restarts;
  - secret hygiene;
  - the escaped page;
  - the starting state on This node.

## Upstream decision on CR-T5-001 (Solution Designer, after CRR-020)

- Decided **(b): REQ-017 is built in this ticket**, as a heuristic that says what it knows.
- **Detection:** node side; no new program signal (tsnet gives none: an ACL drop looks like a dial timeout). A node this node controls or is paired with over the private network, whose machine the program lists as **online**, but whose `:8000` does not answer through the relay within the timeout, is marked `possiblyBlocked`.
- **Shown:** the VIS-P1-09 block and its Nodes row, softened because detection is not proof: "<name> is online on your private network but doesn't answer AutoByteus. Your tailnet's access rules may block it." The Solution Designer records the wording change against the Product spec.
- **Unchanged:** an offline machine stays "offline"; a machine not in the list stays as today.
- **Proof:** unit tests with a scripted program. PoC check 10 stays optional (the founder's call), and REQ-017 is recorded as provisional.
- **Round 2 checks:**
  - the condition is exactly online + listed + no answer within the bound, and it never fires for offline or unlisted machines;
  - only controlled or paired nodes over the private network;
  - the wording matches the Solution Designer's text (en and zh-CN);
  - tests use a scripted program;
  - REQ-017 and the Product-spec change are recorded by the Solution Designer.

## Round 2 (CRR-023): Targeted Delta Review of 1a392fa159 (REQ-017 `possiblyBlocked`)

- Scope: 1a392fa159 only (server `private-network-reachability.ts`, `peer-client.ts`, composition and GraphQL; web notice, row text, store, locales). Round 1's other checks carry forward.
- Reran: server `private-network-reachability.test.ts` 3/3; web `PrivateNetworkBlockedNotice.spec.ts` + `NodeRow.spec.ts` 22/22.

### Round-2 checks

| Check | Result | Evidence |
| --- | --- | --- |
| Condition: online + listed + no answer within the bound; never for offline or unlisted | Pass | `classify`: no `peer.machine`, no network, or `not_found` → the transport's reason; `machineOnline` true → `possiblyBlocked`; false → `offline`; undefined (not listed, or a lookup error) → the transport's reason. Reached only from a transport failure in `PeerClient` (20 s bound; a relay 502 on a failed dial becomes a connect error in `PeerConnector`, so it is classified too). An answer clears the peer (`reached`). |
| Only controlled or paired nodes over the private network | **Partial** (CR-T5-002) | Paired peers over the private network: yes. Controlled nodes: no. REQ-017's 2026-11-30 detail names "a controlled or paired node" |
| Wording (en, zh-CN) | Pass | en matches the Solution Designer's text exactly (typographic apostrophes). zh-CN is faithful. The advice line is VIS-P1-09's approved sentence. `cause.offline` is new and plain. |
| Tests with a scripted program | Pass | A scripted machine list (online, offline, not listed) and a relay-configured `PeerConnector` with a scripted fetch: possiblyBlocked, offline, timeout, answering, a non-network peer never asked, no network |
| REQ-017 and the Product-spec change recorded | Pass | `requirements-doc.md` REQ-017 detail (2026-11-30); `solution-revision-record.md` 2026-11-30 entry |
| No new program signal; no secret or contract change | Pass | The role's `machine()` (`online` was already in the type) |

### Findings

#### CR-T5-002: a controlled node that is not paired is never classified (Local Fix, implementation)

- REQ-017 detail: "a controlled or paired node whose machine is online but whose AutoByteus port does not answer through the relay".
- Controlled rows are probed by the window (`nodeListStore.ts:136/161/199` → `probeNodeIdentity`, through the desktop's PAC). Nothing classifies those failures, so a controlled, unpaired node at a listed online private address reads "No answer within 20 seconds." and never appears in the notice.
- This is Supported Normal: adding never pairs (T-6 decision 6), and a node can be unpaired while still controlled.
- Required:
  - One rule for both requesters: online + listed + no answer, the same machine list, and never for offline or unlisted machines.
  - The window can apply it to a failed probe of a controlled entry whose address host is a listed machine's IP (the store already has `overview.machines` with `ip` and `online`). Or the node can classify it if implementation prefers. Either way, keep a single helper for the rule, not two copies.
  - The row shows the same text, and the notice includes such nodes.
- A spec covers: online + listed + probe timeout → possiblyBlocked; offline → offline; unlisted → unchanged.

#### CR-T5-003: the blocked list is never reconciled with the current peers (Local Fix, implementation)

- `PrivateNetworkReachability.blocked` is cleared only by a new answer, `offline` or not listed for that peer.
- A blocked peer that the owner then removes or unpairs is never asked again, so the notice keeps naming it until the node restarts. A rename keeps the old name.
- Required: `possiblyBlocked()` is read against the current peer directory: still paired over the private network, with the current name. Alternatively, entries are dropped on remove and unpair. One owner of the fact (P11).
- A test: blocked → removed (or unpaired) → no longer listed.

### Notes (not findings)

- The notice reflects "when last asked": it fills when the Nodes page (or a peer request) has asked. It is documented in the class comment. API/E2E should open Nodes first.
- The Product spec's VIS-P1-09 also shows a card status line and a "Blocked by access rules" state in My machines. The decision named the notice and the Nodes row. The Solution Designer's deviation record should say the other two are not built.

### Round-2 Result

- Review Decision: `Fail`: Local Fix (implementation), CR-T5-002 and CR-T5-003. CR-T5-001 is resolved for paired peers. The design of the heuristic is sound and stays.
- Recommended Recipient: `/implementation_engineer`; then a targeted round 3.

## Round 3 (CRR-025): Targeted Delta Review of 44764f2ce3 (CR-T5-002, CR-T5-003)

- Scope: 44764f2ce3 only. Reran: server `private-network-reachability.test.ts` 4/4; web `privateNetworkReachability.spec.ts`, `nodeListStore.spec.ts`, `PrivateNetworkBlockedNotice.spec.ts` 18/18.

| Check | Result | Evidence |
| --- | --- | --- |
| CR-T5-003: the list follows the peers | Pass, resolved | `possiblyBlocked(current)`: only paired peers with a machine, under the current name; others are dropped for good; the GraphQL overview passes `peers.list()`; a test covers rename, unpair, remove and off-network |
| CR-T5-002: one window helper, same rule | Pass for the embedded node's window | `classifyOnPrivateNetwork`: `timeout`/`unreachable` at a listed IP → online `possiblyBlocked`, offline `offline`; anything else unchanged; applied once in `nodeListStore.ask`; the notice deduplicates |
| The window's rule uses the network its probe actually took | **Fail** (CR-T5-004) | see below |

### CR-T5-004: in a window bound to another node, the window's probes are classified against that node's machine list, not the network they went through (Local Fix, implementation)

- The window's probe goes from the renderer through the desktop's PAC. That PAC lists the **embedded** node's machines (AR-004); any other address goes DIRECT.
- `nodeListStore.ask` classifies against `usePrivateNetworkNodesStore().overview.machines`, which is the **bound** node's network. In a window bound to a remote node, the two differ. The store already knows this: `thisComputerReady` reads `embeddedState` for a non-embedded window.
- The rows are the desktop's controlled nodes in every window (`nodeListStore.rows` from `nodeStore.nodes`).
- Scenario (Supported Normal: a node window opened from the desktop): the owner's server node is joined to the tailnet, the desktop's own node is not (or is on another network), and the owner opens Manage Nodes in the server node's window. A controlled node at a 100.x address that the server node lists as online gets probed DIRECT from this computer and times out. It is then shown as "online on your private network but doesn't answer AutoByteus. Your tailnet's access rules may block it", with advice to change ACLs, when the real cause is that this computer isn't on that network (REQ-010's join-first case).
- Required: classify a window probe only against the network the probe took, which means the embedded node's machine list while the embedded node is joined. Either:
  - read the embedded node's machines for a non-embedded window (as `embeddedState` already does for the state); or
  - classify only in the embedded node's window, or when the bound node's network is the one this computer's PAC uses, and otherwise keep the transport's reason.
- The notice's window-probed rows follow the same condition. The node's own peers (server side) are unaffected: the node classifies its own requests against its own network.
- A spec: a window bound to a remote node, the embedded node not joined (or with a different list), a timeout at an address the bound node lists online → unchanged (`timeout`).

### Round-3 Result

- Review Decision: `Fail`. CR-T5-003 is resolved. CR-T5-002 is resolved for the embedded node's window; the remaining case is CR-T5-004, a Local Fix (implementation).
- Recommended Recipient: `/implementation_engineer`; then a targeted round 4.

## Round 4 (CRR-026): Targeted Delta Review of 5b4d6fda4a (CR-T5-004)

- Scope: 5b4d6fda4a only. Reran: `privateNetworkNodesStore`, `nodeListStore`, `PrivateNetworkBlockedNotice` and `privateNetworkReachability` specs, 27/27.

| Check | Result | Evidence |
| --- | --- | --- |
| A window probe is classified only against the network it took | Pass, resolved | `thisComputerMachines`: the embedded node's `{ip, online}` while it is joined, else `[]`. The embedded window uses its overview; another node's window reads the embedded node (`{ privateNetwork { state machines { ip online } } }`, the request already used for `thisComputerReady`). Unknown state or no answer → `[]`. `nodeListStore.ask` uses only this list. |
| The notice follows the same condition | Pass | window-probed rows count only while `thisComputerReady`; the node's own `possiblyBlocked` list is unchanged. Both `load` callers (`PrivateNetworkCard`, the notice) pass `embeddedBaseUrl`. |
| Specs | Pass | embedded window; remote window with the embedded node not joined, on another network, or not answering; the remote-bound timeout stays `timeout`; the notice hides window rows while not joined |

- Note: a probe that runs before `load` finishes sees `[]` and keeps the transport's reason. That is conservative (no false "may block"), and the next check classifies it.

### Round-4 Result

- Review Decision: `Pass`. CR-T5-001…004 are all resolved. T-5 (rounds 1–4) is ready for API/E2E.
- Recommended Recipient: `/api_e2e_engineer`; `/implementation_engineer` gets an informational notice.
