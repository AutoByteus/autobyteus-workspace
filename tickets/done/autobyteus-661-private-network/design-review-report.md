# Design Review Report — autobyteus-661, Stage 2: Private Network (Tailscale first) and local-network discovery

## Review Round Meta

- Upstream Requirements Doc: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-661-private-network/tickets/in-progress/autobyteus-661-private-network/requirements-doc.md`
- Upstream Investigation Notes: `…/investigation-notes.md`
- Upstream Solution Revision Record: `…/solution-revision-record.md`
- Reviewed Design Spec: `…/design-spec.md` (SR-001)
- Supplemental Task Artifacts Reviewed:
  - `pairing-contract.md` (data contract);
  - `use-case-spines.md` (the walk);
  - `private-network-types.md` and `staged-plan.md` (context);
  - Stage 1 `extension-contract.md` (autobyteus-516);
  - `autobyteus-server-ts/docs/design/node_access_model.md`.
- Relevant Solution Revision IDs: SR-001
- Architecture Review Revision Record: `…/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-004`
- Current Review Round: 4
- Trigger: Solution Designer round-4 handoff 2026-11-27 (the three contract lines of AR-007). Target `origin/personal` @ `32edb7532d`: two release commits past `80420a8bf6`, with no code change
- Prior Review Round Reviewed: 3 (ARCH-REV-003, Fail)
- Latest Authoritative Round: 4
- Current-State Evidence Basis:
  - The design's base is `41f6894d9d`. The finalization target `origin/personal` is **30 commits ahead**. Those commits include the merge of **autobyteus-581** (`72cdfd1d70`, provider relay through a paired node, and sandbox nodes). It changes `peer-store.ts`, `peer-node.ts`, `peer-pairing-service.ts`, `peer-directory.ts` and `peer-relay-client.ts`, and adds `src/sandboxes/`.
  - Every cited file was read at `origin/personal`.

## Routing Classification Review

- Task size: `Large`. Architectural risk: `High`.
- Rationale reviewed: a new program and extension; a new identity source and a new peer verifier in node access; the pairing model and its migration; desktop networking.
- Independent review required: `Yes`.
- Correction required: None.

## Upstream Behavior And Production-Path Basis Confirmation

- Overall Basis Status: `Contradicted`. The design does not account for the current state on the target (autobyteus-581), and it contradicts the preserved node access rule NA-9.
- Approved requirements understood: UC-001…012, REQ-001…019, D-1…D-6. Approved under the founder's rule.
- Preserved behavior boundary:
  - the node access model NA-1…NA-12;
  - access codes and Controlled by;
  - today's phone access;
  - the Docker launcher defaults;
  - agents' collaboration features between paired nodes work as today, only over the new pairing.
- Every prospective blocking `Design Impact` finding is traceable to an approved ID: `Yes`.
- Statements about existing code, opened at their cited lines:
  - Hold:
    - `network-admission.ts:81-92` (loopback is admitted);
    - `credential-verification.ts` `PeerRequestVerifier` slot;
    - `nodeCredentialAttacher.ts` (no proxy);
    - `peer-store.ts`, `peer-pairing-service.ts` (invite);
    - `remote-collaboration-capability.ts` and its callers.
  - Incomplete:
    - "every peer request is HMAC-signed (`peer-request-signature.ts:17-40`)". There are **three** signers today: `channel/peer-client.ts:476`, `channel/peer-relay-client.ts:70` and `channel/peer-run-observation-client.ts:70` (AR-003). The design traces only one.
    - The HMAC verifier also enforces receiver, nonce and not-before-start (AR-002).
  - Out of date: the design predates `src/sandboxes/sandbox-pairing.ts:112` (`createInvite({ role: "sandbox" })` + `acceptPeerInvite`) and the stored `role: "sandbox"` (`peer-store.ts`, `peer-node.ts:16`) (AR-001).

| Behavior / UC | Design Alignment | Trigger / Evidence | Target Path / Spine | Status | Required Action |
| --- | --- | --- | --- | --- | --- |
| UC-001/002 join, own pair | Pass | Pass (PoC provisional) | Pass | Confirmed | — |
| UC-003 control over the private network | Pass | Pass | Fail | Needs Correction | AR-004 |
| UC-004/012 visible, local discovery | Pass | Pass | Pass | Confirmed | (AR-006 route table) |
| UC-005/006 pair with others / by address | Pass | Pass | Pass | Confirmed | — |
| UC-007 collaborate | Fail | Fail | Fail | Needs Correction | AR-002, AR-003 |
| UC-008 end it | Pass | Pass | Pass | Confirmed | — |
| UC-009 phone | Pass | Pass | Pass | Confirmed | — |
| UC-010 after the update | Fail | Fail | Fail | Needs Correction | AR-001 (sandbox rows and sandbox pairing) |
| UC-011 restarts | Pass | Pass | Pass | Confirmed | — |
| REQ-001 every node / no interference | Pass | Pass | Fail | Needs Correction | AR-004, AR-005 |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose/Scope | Linked | Complete | Consistent | Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| pairing-contract.md | Pass | Pass | Fail | Fail | Pass | §5 drops NA-9's receiver/nonce/start rules (AR-002). §1 `role` collides with the stored `role: "sandbox"` (AR-001). §1 has no `addedAt`, which the design's `peers.json` keeps (AR-006). |
| use-case-spines.md | Pass | Pass | Fail | Pass | Pass | No walk for sandbox creation, the provider relay or run observation (AR-001, AR-003) |
| Stage 1 extension contract | Pass | Pass | Pass | Pass (optional `provides`, ctx `privateNetwork`) | Pass | — |

## Task Design Health Assessment Verdict

| Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Present | Pass | Implicit in Current-State Read / Removal | — |
| Root cause evidence-backed | Fail | Evidence taken at `41f6894d9d`, before 581 | AR-001 |
| Refactor decision explicit | Pass | Replace the HMAC verifier, invite and switch | — |
| Reflected in concrete sections | Fail | No change inventory (Add / Modify / Remove per file). `PeerClient`, `PeerDirectory` and `PeerStore` already exist but are listed as owners without "modify" | AR-006 |

## Data Contract Verdict

| Record / Message | Fields | Identities / Lifecycle | Walked + Examples | Real Data / Deps | Layers Follow | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| Peer record (§1) / `peers.json` | Fail (`role` already means `sandbox` on the target; `addedAt` not in §1) | Pass | Fail (sandbox rows not walked) | Fail (fixtures miss the 581 shape) | — | Fail (AR-001) |
| Signed request (§5) | Fail (no receiver, no nonce) | Pass | Pass (PP, APP) | Pass | Fail (three senders) | Fail (AR-002, AR-003) |
| `/pair` family, grant, pending, outstanding | Pass | Pass | Pass (PP, AP, APP) | Pass | Pass | Pass |
| Caller preamble on `caller.sock` | Pass | Pass | Pass | Pass on Unix (Node 22 check); Windows not traced | Pass | Fail (AR-005) |
| Stage-1 optional `provides`, ctx `privateNetwork`, role actions | Pass | Pass | Pass | PoC | Pass | Pass |
| DNS-SD `_autobyteus._tcp` (§4b) | Pass | Pass | Pass | Pass (`dns-sd`; two computers PoC) | Pass | Pass |
| Settings `.env` | Pass | Pass | Pass | Pass | Pass | Pass |

## Spine Inventory Verdict

| Spine | Scope | Readable | Narrative | Facade vs Owner | Naming | One Owner, Call Order | Off-Spine Off | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-1 join | Primary | Pass | Pass | N/A | Pass | Pass | Pass | Pass |
| DS-2 caller socket → gate | Primary | Pass | Pass | Pass | Pass | Pass | Pass | Pass (Windows: AR-005) |
| DS-3 Found (private) | Primary | Pass | Pass | Pass | Fail (`PeerDiscovery` vs the existing `PeerNodeDiscovery` / `PeerDiscoveryChannel`) | Pass | Pass | Pass (naming: AR-006) |
| DS-4/5 pairing | Primary | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-6 peer request | Primary | Pass | Pass | Pass | Pass | Fail (one sender drawn; three exist) | Pass | Fail (AR-002, AR-003) |
| DS-7 desktop relay | Primary | Pass | Pass | Pass | Pass | Fail (the address-range rule covers more than the private network) | Pass | Fail (AR-004) |
| DS-8 local discovery | Primary | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-9 start/migration | Bounded | Pass | Pass | N/A | Pass | Pass | Pass | Pass |
| (missing) sandbox creation → pairing | Primary | — | — | — | — | — | — | Fail (AR-001) |

## Boundary Encapsulation Verdict

| Boundary | Entry Clear | Internals Internal | Bypass Controlled | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `NodeAccessGate` + verifier slot | Pass | Pass | Pass | Pass | — |
| Extension Manager → role actions | Pass | Pass | Pass | Pass | The core never imports the extension |
| Peer signing | Fail | Fail | Fail | Fail | AR-003: no single signing owner across the three senders |

## Dependency Direction / Forbidden Shortcut Verdict

| Owner | Allowed | Forbidden | Coherent | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| core ↔ extension ↔ program | Pass | Pass | Pass | Pass | Action calls, `caller.sock`, the relay |
| `src/sandboxes/` → pairing | Fail | Fail | Fail | Fail | AR-001: depends on `createInvite`, which is removed |

Principle 16: `Pass` for what is drawn. The role is resolved per call, with an explicit "not set up" result.

## Interface Boundary Verdict

| Interface | Subject | Singular | Identity | Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `/pair`, `/pair-accepted`, `/pair-confirm`, `/pair-rejected`, `/unpaired`, `/autobyteus/info` | Pass | Pass | Pass | Low | Pass (route classes: AR-006) |
| role actions | Pass | Pass | Pass | Low | Pass |
| `GET /rest/private-network/relay` | Pass | Pass | Pass | Medium | Fail: not in the route table; a new `/rest` route defaults to owner+phone (`node-route-permissions.ts` `routeAccessFor`) (AR-006) |

Empty indirection check: `Pass`.

## Existing Capability / Subsystem Reuse Verdict

| Need | Checked | Sound | New Piece Justified | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| peer client / directory / store | Fail | — | — | Fail | They exist; the design must say how each is modified (AR-006) |
| local proxy in Electron | Pass | Pass | Pass | Pass | No proxy exists today |
| mDNS | Pass | Pass | Pass | Pass | Pure-JS library |

## Subsystem / Capability-Area Allocation Verdict

| Area | Allocation | Decision | Supports Spine | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `src/private-network/` (new) | Pass | Pass | Pass | Pass | — |
| `src/remote-collaboration/` (changed) | Fail | Pass | Fail | Fail | AR-001, AR-003, AR-006 |
| Electron `PrivateNetworkProxy` | Pass | Pass | Fail | Fail | AR-004 |

## Reusable Owned Structures Verdict

| Structure | Evaluated | Shared File | Ownership | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| node-key signing / verification | Fail | — | — | Fail | AR-003: one signer for the three senders |

## Shared Structure Tightness Verdict

| Structure | One Meaning | No Redundancy | Overlap | Core vs Variant | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Peer record `role` | Fail | Pass | Fail | Fail | Fail | AR-001: `own`/`teammate` (relationship) versus the stored `sandbox` (lifecycle mark) |

Derived consumers listed: `Fail`. The sandbox manager, the sandbox records and the Nodes page sandbox label all read `role`, and the provider relay reads the peer secret (AR-001, AR-003).

Vocabulary (Principle 15): `Fail` (AR-006):

- GLOSSARY "Peer" is defined by a shared peer secret, and "Peer invite code" exists. Both become false.
- "Relay" now means two things: GLOSSARY's "Provider relay" and the network program's local CONNECT relay.
- `PeerDiscovery` (finding nodes) sits beside `PeerNodeDiscovery` (peers' agents).

## File Responsibility Mapping Verdict

`Fail`: there is no file mapping or change inventory for T-3 and T-4 (AR-006).

## Subsystem / Folder / File Placement Verdict

| Path | Clear | Matches Boundary | Risk | Verdict |
| --- | --- | --- | --- | --- |
| `src/private-network/` | Pass | Pass | Low | Pass |
| `src/remote-collaboration/*` changes | Fail | — | Medium | Fail (AR-006) |

## Removal / Decommission Completeness Verdict

| Item | Named | Replacement | Scope | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| invite, exchange route, HMAC, switch, web switch store | Pass | Pass | Pass | Pass | — |
| GraphQL `createPeerInvite` / `acceptPeerInvite` (`remote-collaboration-settings.ts:133…`), `peer-address-resolver.ts` (invite address candidates), the five switch call sites, `PeerRelayClient` / run-observation secret use, sandbox invite pairing | Fail | Fail | Fail | Fail | AR-001, AR-003, AR-006 |

## Legacy / Backward-Compatibility Verdict

| Area | Retained | Clean Cut | Verdict | Notes |
| --- | --- | --- | --- | --- |
| HMAC / invite / switch | No | Pass | Pass | — |
| Rows without `publicKey` | No (refused, "Pair again") | Pass | Pass | — |

## Persisted-Data Transition Verdict

| Subject | Decision | Evidence | Proportionate | Safety | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `peers.json` | Migration Required (rename `baseUrl`→`address`, drop `peerSecret`) | Fail | Pass | Pass (sealed, idempotent, atomic) | Fail | The released shapes now include `role: "sandbox"` (581). The fixtures and outcome for sandbox rows are missing (AR-001) |
| `.env` switch | Delete the line | Pass | Pass | Pass | Pass | — |

## Change / Refactor Safety Verdict

| Area | Sequence | Seams | Cleanup | Verdict |
| --- | --- | --- | --- | --- |
| T-1…T-6 | Pass (PoC first; escalation trigger) | Pass | Fail (AR-001, AR-006) | Fail |

## Example Adequacy Verdict

| Topic | Needed | Present | Verdict |
| --- | --- | --- | --- |
| peer record, preamble, `/pair`, access code | Yes | Pass | Pass |
| sandbox pairing under node keys | Yes | Fail | Fail (AR-001) |

## Material Premise Validation

### MP-001 — a captured signed peer request is replayed, or presented to another of the sender's peers

- Basis: Contract. NA-9 says "A captured request reveals no secret and cannot be replayed" (`node_access_model.md:79`), and NAS-36 refuses a request A→B presented elsewhere (`:129`). The requirements preserve NA-1…NA-12.
- Forward path, two variants:
  - Pairing by plain address over a LAN (D-5, UC-006, UC-012 office use) carries peer requests over plain HTTP. A request A→B signed under §5 has no receiver and no nonce. A party on that network can replay it to B within 60 s.
  - B, a teammate paired with A, can present it to C, another node paired with A, when C's record for A has `machine: null`.
- Consequence: a delegation or message runs twice, or runs on a node it was not sent to, under A's identity.
- Reachability: `Reachable`. Today's verifier refuses both (`peer-request-signature.ts`: `toNodeId`, `seenNonces`, `startedAtSeconds`).
- Consequence for the review: AR-002.

### MP-002 — the desktop reaches a node by a Tailscale address through the system Tailscale

- Basis: User. Today the founder's Nodes list holds `ryan-ai-linux`, paired over Tailscale (investigation-notes). Docker nodes are published on the host's Tailscale address (NA-4, preserved).
- Forward path: the embedded node's Private Network is Off, signed out, expired or stopping (UC-008, REQ-015), or on a tailnet whose access rules differ (REQ-017). Under DS-7 the PAC sends every `100.64.0.0/10` request to `127.0.0.1:relayPort`, so the window's request to `100.x` no longer uses the system route.
- Consequence: nodes that work today become unreachable from the desktop, which contradicts REQ-001 "no interference with a Tailscale app on the same computer".
- Reachability: `Reachable`.
- Consequence for the review: AR-004.

### MP-003 — Private Network on a Windows desktop's node

- Basis: User. REQ-001 says "installable on any node". The Windows desktop is built (`autobyteus-web/package.json:50` `build:electron:windows`).
- Forward path: the extension `start` passes `callerSocketPath = <data>/private-network/caller.sock`, and the node listens on it. On Windows, Node's `net` listens only on named pipes (`\\.\pipe\…`), and file mode 0600 has no meaning there.
- Reachability: `Reachable`, unless the extension's `platforms` excludes win32, which the design does not state.
- Consequence for the review: AR-005.

## Unresolved Approved-Behavior Or Current-State Gaps

| Item | Why It Matters | Required Action | Status |
| --- | --- | --- | --- |
| Existing sandbox peers after the update | 581 sandboxes are paired by the host node, and the app has no owner credential for them (the host keeps the setup credential in memory during creation only, `sandbox-pairing.ts` V-4). So D-3's "Pair again (one click for nodes this app controls)" does not apply to them | Solution Designer: decide the outcome (for example re-pair by the host, or recreate the sandbox). If it changes what the user sees beyond D-3, obtain the founder's decision | Open (part of AR-001) |

## Round 2 (ARCH-REV-002, 2026-11-27)

- Trigger: Solution Designer round-2 handoff; design-spec.md "Revisions after ARCH-REV-001"; pairing-contract.md §1 and §5.
- Base: worktree at `origin/personal` @ `80420a8bf6`, 0 commits behind; the 581 code is present (`src/sandboxes/sandbox-pairing.ts`, `peer-store.ts` `role`).
- The round-1 verdict tables above are superseded by this section wherever a finding is resolved.

| Finding | Round-2 status | Verification |
| --- | --- | --- |
| AR-001 | Resolved | See below |
| AR-002 | Resolved | See below |
| AR-003 | Resolved | `PeerRequestSigner` (holds `NodeKey`) produces every peer header. `PeerConnector` owns the route: direct, or a CONNECT tunnel when the record has a `machine`; it provides an HTTP `Agent`. `peer-client.ts`, `peer-relay-client.ts` and `peer-run-observation-client.ts` (`/ws/peer-run`) all use both. |
| AR-004 | Resolved | See below |
| AR-005 | Resolved | See below |
| AR-006 | Resolved in the revision section | See below |

AR-001 (sandboxes):

- `role` becomes `relation` (`own` / `teammate`), and the sandbox mark becomes `sandbox: true`. The rename happens in the migration (rule 10).
- The sandbox spine is driven entirely by the host, in order:
  1. setup code over `docker exec` → owner credential, kept in memory;
  2. `createPairingGrant` on the sandbox;
  3. `POST /rest/remote/pair` with the grant;
  4. the sandbox stores the host;
  5. the host stores the sandbox with `sandbox: true`.
- Existing sandbox rows are re-paired by the host the next time it uses them. The founder's data is not affected: no release contains `72cdfd1d70` (checked), and his rows have `role: null`.
- The fixtures include every 581 row shape.

AR-002 (signed requests):

- §5 signs from, to, timestamp, nonce, METHOD, path and body hash with the node key.
- It refuses: wrong receiver, a reused nonce within twice the window, before this node's start, more than 300 s off, a machine mismatch, and a record without `publicKey`.
- The APP probe was re-run with replay, wrong-receiver and before-start cases.

AR-004 (desktop routing):

- The PAC exists only while the embedded node is `joined`.
- It proxies exactly the addresses in its machine list; everything else goes DIRECT, including the system Tailscale's nodes. It is removed on Off, expired, signed out or removal.
- A same-IP conflict is noted as a risk. PoC 2a covers both networks running together.

AR-005 (platforms and Windows):

- The platforms are stated.
- On Windows the hand-over uses a named pipe `\\.\pipe\autobyteus-private-network-<random per start>` with the default security, so another user cannot open it for writing. Go uses `go-winio`. It is tested on a GitHub Actions Windows runner.
- REQ-001 keeps "any node".

AR-006 (inventory, routes, vocabulary):

- The change inventory is complete for T-3 and T-4: Add, Modify (the existing peer modules) and Remove (invite, address resolver, switch and its five call sites, HMAC, GraphQL invite mutations, web stores).
- Route table: the relay route is OWNER; `pair`, `pair-accepted`, `pair-rejected` and `info` are EXEMPT before the PEER rule, with their conditions; everything else is PEER.
- GLOSSARY changes are listed. `FoundNodes` replaces `PeerDiscovery`. "Network relay" is distinguished from "Provider relay". §1 has `addedAt`.

### AR-007 — Design Impact — Medium — the fixes live in an overlay; the body, the contract and REQ-007 still contradict them

- Protects:
  - every in-scope UC built from this package across six separately run Tasks (T-1…T-6);
  - the authoritative data contract (pairing-contract.md, rule 13);
  - REQ-007 / AC-006.
- Scope: Within Approved Scope. Changes approved behavior: No.
- Problem: the revision section is declared "authoritative where they differ from the sections above". An implementer of a T-Task reads the body first. Contradictions found:
  - In design-spec.md:
    - `:49`: peer record with `role`, not `relation` / `sandbox`;
    - `:59`: migration fixtures "with and without `peerSecret`" only;
    - `:74` and `:95`: `PeerDiscovery`, not `FoundNodes`;
    - `:85`: DS-6 has only `PeerClient`, a 60 s window, and no receiver or nonce;
    - `:86`: DS-7 still has PAC `isInNet(host, 100.64.0.0/10)`;
    - `:110`: route permissions use `/autobyteus/info` and `/pair*` at root paths;
    - `:122`: "`PeerClient` is the only sender of peer requests";
    - `:142`: T-4 lists `PeerDiscovery` and `/autobyteus/info`.
  - In pairing-contract.md, the authoritative data contract: §2 (`:64-69`), §3, §4 (`:86`), §4b (`:102`) and the walks (`:200`) still name `POST /autobyteus/info`, `/pair`, `/pair-accepted`, `/pair-confirm`, `/pair-rejected` and `/unpaired` at root paths. The design's route table uses `/rest/remote/pair` … `/rest/remote/info`.
  - requirements-doc.md REQ-007 says refused when "older than 60 s"; contract §5 now says 300 s (NA-9).
- Required update:
  - Fold the revisions into the body sections they change (Data Contract table, Persisted Data, spine inventory, DS-6, DS-7, Ownership Map, Dependency Rules, build split), and drop the "authoritative where they differ" overlay.
  - Make contract §2–§4b and the walks use the same paths as the route table.
  - Align REQ-007's window with §5. This aligns it with the preserved NA-9 value, so no behavior decision is needed.
- Proportionate: documentation edits only; no design change.
- Recipient: Solution Designer.

## Round 3 (ARCH-REV-003, 2026-11-27)

The design body, use-case-spines.md and REQ-007 are now consistent:

- design-spec.md:
  - the Data Contract rows have `relation` / `sandbox` and the Windows pipe;
  - the migration fixtures include the 581 shapes;
  - DS-2, DS-6 and DS-7 match round 2;
  - the ownership map names `FoundNodes` and `NodeInfoResponder`;
  - the dependency rules have the signer and connector for the three senders;
  - the T-3 and T-4 rows match;
  - no overlay wording is left.
- Every message path is `/rest/remote/...` in the design, the spines and the contract.
- REQ-007 states NA-9's rules.

AR-007 is still open for three stale spots in pairing-contract.md, the authoritative data contract the T-3 implementer builds from:

1. `:29`, the **Pairing grant** record is still `{ grant, forMachine, role, expiresAt, used }`. The design's sandbox spine needs `{ forMachine?, relation, nameForAsker?, expiresAt, used }`; `nameForAsker` is how the sandbox names its host. The grant record in §1 must match that shape.
2. `:36-37`, the peer record examples still read `"role": "own"` / `"role": "teammate"`, without `sandbox` and `addedAt`. They should show `relation`, plus one sandbox example (`"sandbox": true`).
3. `:78`, §3 case 1 says "paired (role from the grant)". It should say "relation from the grant".

These are documentation edits only; the substance of the design is accepted.

## Round 4 (ARCH-REV-004, 2026-11-27)

AR-007 is resolved. pairing-contract.md:

- `:29`: the grant is `{ grant, forMachine?, relation, nameForAsker?, expiresAt, used }`, which matches the sandbox spine;
- `:36-38`: the examples use `relation` and `addedAt`, and there is a sandbox example with `"sandbox": true`;
- `:78`: "relation from the grant".

The remaining uses of "role" mean the extension role (`provides: private-network`, the role actions), which is a single meaning.

New fact, no finding: release **v1.5.15-beta.3** (`32edb7532d`, cut 2026-11-27) contains the autobyteus-581 merge (`git tag --contains 72cdfd1d70` → `v1.5.15-beta.3`). The AR-001 fact line "no release tag contains the 581 merge" is now out of date. The design already handles released sandbox rows:

- the migration renames `role: "sandbox"` to `sandbox: true`, with fixtures for that shape;
- the host re-pairs those sandboxes by itself on next use, with no owner action.

So the outcome does not change. The Solution Designer may refresh the fact line.

## Review Decision

`Pass`.

## Findings

None open. AR-001…AR-007 are resolved (ARCH-REV-002, ARCH-REV-004).

## Classification

N/A (Pass).

## Recommended Recipient

`/implementation_engineer` (primary). `/solution_designer` gets the informational notice.

Founder's direction, 2026-11-27: the complete work, design and build, is done in this ticket. T-1…T-6 are therefore build slices of autobyteus-661, not separate PM Tasks, kept in the design's order (T-1 PoC 2a and T-3 first, then T-2 → T-4 → T-5/T-6).

## Residual Risks

- The PoC-provisional items remain until PoC 2a (T-1):
  - Tailscale sign-in, expiry, shared machines, ACLs;
  - the Electron relay and both networks at once;
  - the phone on mobile data;
  - mDNS across computers.
  The escalation trigger before the dependent build Tasks stands.
- The same IP on two tailnets resolves to the embedded network.
- Same-user processes on the caller socket or named pipe are trusted. They can already read the node key.
- `/rest/remote/pair` pending requests have no stated limit. This is a suggestion only.
- The fact line on 581's release status should be refreshed (see above).

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass`
- Notes: Large / High confirmed. The package is ready for implementation in this ticket, slices T-1…T-6.
