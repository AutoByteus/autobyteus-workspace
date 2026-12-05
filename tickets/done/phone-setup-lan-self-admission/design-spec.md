# Design Spec

## Solution And Approval Basis

- Current solution revision ID: `SR-001`
- Approved requirements baseline: `requirements-doc.md` at SR-001, approved by the Solution Designer within the direction (user informed), 2026-12-05
- Behavior-defining supplements: None
- User approval of the design, when the direction requires it: `Not required`
- Design status: `Ready`
- Canonical investigation-notes path: `/Users/normy/autobyteus-org/autobyteus-task-worktrees/phone-setup-lan-self-admission-20261205/tickets/in-progress/phone-setup-lan-self-admission/investigation-notes.md`
- Authorities read (2026-12-05): `references/architecture-design.md`, `references/design-principles.md`, `DESIGN.md` (root; rules 1, 4, 5, 11 and "Node access and security"), `autobyteus-server-ts/docs/design/node_access_model.md`, `docs/design-cases.md`
- Conflicts or discrepancies: None

## Current-State Read

Phone Setup decides that a way is ready only by a real request from this computer to the node at that way's address (`phoneAccessStore.ts` l.142-153). Every request first meets network admission (`node-access-gate.ts` l.46-51 → `network-admission.ts` l.74-94). Admission's "this computer" rule is loopback only (l.86). A request this computer makes to its own Wi-Fi address arrives with client address = local address = `192.168.2.92` (probe P-1), so it falls to the allowed-local-network rule (l.91) and is refused while the network is not allowed (R-1: 403). The Allow control appears only for a ready way (`PhoneWayTab.vue` l.15, l.72), so the network can never be allowed: deadlock on first setup. The server runs as a host process (not a container) and classifies en0 correctly; the container hypothesis is disproved (investigation R-3).

## Task Size And Architectural Risk (Mandatory)

- Task size: `Small`
- Size rationale: one condition in one owner (`network-admission.ts`), its unit tests, and the Node Access Model text (NA-3 + one scenario row). No frontend, API, payload or persistence change.
- Architectural risk: `High`
- Risk rationale: it changes a security control (which connections network admission treats as this computer). The change is narrow and the spoofing argument is the same as autobyteus-437 M-6, but the surface is security, so it is not `Low` by the standard.
- Escalation trigger: if a platform is found where a connection from another device can arrive with client address = local address, or where `localAddress` is missing on a gated path, stop and return a `Design Impact`.

## Architecture Investigation Evidence

| Source / Command / Probe | Exact Path / Reference | Observation | Design Decision Supported | Remaining Uncertainty |
| --- | --- | --- | --- | --- |
| R-1 live check | `curl http://192.168.2.92:29695/rest/remote-access/status` | 403 `NODE_NETWORK_REFUSED`; loopback and Tailscale addresses 200 | Admission is the cause, not interface detection | — |
| P-1 probe | `/tmp/sd-probe/self-conn.mjs` (source in investigation notes) | Self-connections: remote = local for loopback, Wi-Fi and Tailscale addresses | Rule: client = local ⇒ this computer | RSK-001 (macOS measured) |
| Code | `network-admission.ts` l.81-94 | Loopback-only "this computer" | Owner of the fix | — |
| Code | `node-access-gate.ts` l.49; `mcp-gateway-access.ts` l.29 | Both callers pass `socket.localAddress` | No caller change | — |
| Code | `client-address.ts` l.23-43 | `normalizeClientAddress` unwraps `::ffff:` and zones | Compare normalized forms | — |

## Intended Change

Network admission treats a connection whose client address equals its own local address (both normalized) as this computer, beside loopback. The Node Access Model's NA-3 says so.

## Change Scope (Mandatory)

- In scope: UC-001. `autobyteus-server-ts/src/node-access/services/network-admission.ts` (the "this computer" rule), `autobyteus-server-ts/tests/unit/node-access/network-admission.test.ts`, `autobyteus-server-ts/docs/design/node_access_model.md` (NA-3 text, one scenario row), `docs/design-cases.md` (one case).
- Derived consumers: N/A (no stored or shared structure changes).
- Deliberately left alone: `node-network-service.ts` and the interface classifier (correct on this Mac); the Phone Setup frontend (works once admitted); Tailscale, configured-networks and container rules; refusal codes; the installed app and the user's Tailscale session.
- Follow-ups: FU-001 (remote-node variant).

## Relevant Behavior And Production-Path Map (Mandatory)

| Behavior ID | Kind | Approved Requirement / AC IDs | Approved Trigger | Existing Behavior And Evidence | Approved Change Or Preserved Outcome | Target Production Path / Spine |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001 | User | REQ-001, REQ-003; AC-001–AC-003, AC-006 | Owner opens Settings → Phones | 403 on the Wi-Fi check (R-1) | Check admitted; Wi-Fi way ready; Allow offered | DS-001 |
| BEH-002 | User | REQ-002; AC-005 | Same panel, Tailscale | Ready (R-1) | Preserved | DS-001 (Tailscale rule unchanged) |
| BEH-003 | System | REQ-002; AC-004, AC-005 | Another device connects | NAS-06/07 | Preserved: client ≠ local, so the new rule never matches | DS-001 |

## Relevant Supplemental Task Artifacts

| Artifact Path | Purpose | Related IDs | Relationship To This Design | Status |
| --- | --- | --- | --- | --- |
| `/Users/normy/normy-projects/Anna_Lernt_Deutsch/network-investigation/task-result.md` | Host network facts | REQ-001 | Rules out host network problems | Evidence |

## Task Design Health Assessment (Mandatory)

- Change posture: `Bug Fix`
- Current design issue found: `Yes`
- Structural triggers that fire: **Several kinds or forms** (Principle 1): admission serves this computer arriving over loopback, over its Tailscale address and over its LAN address; autobyteus-437 traced only loopback (and Tailscale, through a separate rule). Response: one "this computer" rule that covers every self-connection. Triggers ruled out: Data contract / Persisted-data (no shape changes); Hidden dependency (no new collaborator; the rule needs no facts snapshot); Empty indirection (no new interface); Vocabulary drift ("this computer" keeps its meaning, now complete).
- Deliberate deviations: None
- Root cause classification: `Missing Invariant` — the right owner (network admission) does not enforce "this computer is admitted" for all of this computer's connections.
- Refactor needed now: `No`
- Evidence: `network-admission.ts` l.81-94 is 14 lines with one rule per concern; the fix is one condition.
- Design response: extend the existing "this computer" condition; normalize `localAddress` once and reuse it for the Tailscale rule (l.88 already normalizes it).
- Refactor rationale: the owner and boundary are healthy.
- Intentional deferrals: FU-001.

## Terminology

- *This computer* (Node Access Model NA-3): after this change, a connection whose client address is loopback **or equals the connection's local address**. No new word; GLOSSARY unchanged.

## Legacy Removal Policy (Mandatory)

- Obsolete legacy paths: None.
- Compatibility wrappers kept: None.

## Data Contract (Mandatory When The Change Stores Or Exchanges Data)

`Not Affected`: no stored record or exchanged shape changes; `ConnectionAddresses` already carries both addresses.

## Persisted Data / State Transition Decision

`Not Affected`: `allowed-local-networks.json` is read and written as today.

## Data-Flow Spine Inventory

| Spine ID | Scope | Related Behavior ID(s) | Start | End | Governing Owner | Why It Matters |
| --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary End-to-End | BEH-001–003 | Phone Setup readiness check (renderer) | Readiness shown on the tab | `NetworkAdmission` decides; `phoneAccessStore` shows | The check's admission is the bug |

## Primary Execution Spine(s)

`PhoneWayTab → phoneAccessStore.checkAddresses (fetch status at each candidate) → Fastify onRequest (origin rule) → NodeAccessGate.decide → NetworkAdmission.admits → matches ["this computer": loopback or client = local] → exempt route → /remote-access/status handler → nodeId → readinessFromChecks → tab shows ready + Allow`

## Spine Narratives (Mandatory)

| Spine ID | Short Narrative | Main Domain Subject Nodes | Governing Owner | Key Off-Spine Concerns |
| --- | --- | --- | --- | --- |
| DS-001 | The panel asks the node at this computer's Wi-Fi address for its status. Admission now recognises the request as this computer (it came from the same address it arrived at) and lets it through; the exempt status route answers with the node ID; the Wi-Fi way is ready and the owner can allow the network. A phone on that Wi-Fi is still refused until then. | readiness check, admission, status | `NetworkAdmission` | address normalization (`client-address.ts`) |

## Spine Actors / Main-Line Nodes

`phoneAccessStore` (unchanged), `NodeAccessGate` (unchanged), `NetworkAdmission` (changed), status route (unchanged).

## Ownership Map

- `NetworkAdmission`: owns the admission rules and their order (unchanged ownership; one rule extended).
- `NodeAccessGate`: thin caller; passes both socket addresses (unchanged).

## Thin Entry Facades / Public Wrappers

N/A — none added.

## Removal / Decommission Plan (Mandatory)

| Item | Why It Becomes Unnecessary | Replaced By | Notes |
| --- | --- | --- | --- |
| The second `normalizeClientAddress(connection.localAddress)` inside the Tailscale branch (l.88) | The local address is normalized once for the new rule | The same normalized value | Not dead code; a duplicate computation folded into one |

## Return Or Event Spine(s)

N/A.

## Bounded Local / Internal Spines

`NetworkAdmission.matches` rule order (first match admits): private-network caller → **this computer (loopback, or client = local)** → Tailscale on a Tailscale address → allowed local network → configured networks → container. Order matters only for readability; rules are disjoint in effect.

## Off-Spine Concerns Around The Spine

| Off-Spine Concern | Related Spine ID(s) | Serves Which Owner | Responsibility | Why It Exists | Risk If Misplaced |
| --- | --- | --- | --- | --- | --- |
| `normalizeClientAddress` | DS-001 | `NetworkAdmission` | Canonical address form | `::ffff:` mapped forms on dual-stack listeners | Raw comparison would miss mapped forms |

## Ownership Boundaries

Admission stays the only place that decides network acceptance (gate l.46-51). No caller or frontend adds its own exception.

## Boundary Encapsulation Map

| Authoritative Boundary | Internal Mechanism | Upstream Callers | Forbidden Bypass | Fix If Too Thin |
| --- | --- | --- | --- | --- |
| `NetworkAdmissionCheck.admits` | rules in `matches` | `NodeAccessGate`, `McpGatewayAccess` | A route-level exemption of `/remote-access/status` from admission, or a frontend that treats 403 as reachable (DEC-001 B/C) | — |

## Dependency Rules

Unchanged. No new collaborator, binding or singleton: `None` (Principle 16).

## Interface Boundary Mapping

| Interface | Subject Owned | Responsibility | Accepted Identity Shape(s) | Notes |
| --- | --- | --- | --- | --- |
| `admits(connection: ConnectionAddresses)` | one connection | admit or refuse | `{clientAddress, localAddress, privateNetwork?}` | Unchanged signature |

## Interface Boundary Check

| Interface | Singular? | Identity Explicit? | Ambiguous Selector Risk | Corrective Action |
| --- | --- | --- | --- | --- |
| `admits` | Yes | Yes | Low | None |

## Main Domain Subject Naming Check

| Node / Subject | Name | Natural? | Same Meaning Everywhere? | Drift Risk | Action |
| --- | --- | --- | --- | --- | --- |
| this computer | "This computer" rule | Yes | Yes (NA-3 updated with it) | Low | Update NA-3 and the `matches` comment |

## Existing Capability / Subsystem Reuse Check

| Need | Existing Area | Decision | Why | — |
| --- | --- | --- | --- | --- |
| Address normalization | `node-access/domain/client-address.ts` | Reuse | Already used by `matches` | — |

## Subsystem / Capability-Area Allocation

| Subsystem | Owns | Spine | Owner Served | Decision | Notes |
| --- | --- | --- | --- | --- | --- |
| `node-access` | admission rules | DS-001 | `NetworkAdmission` | Extend | — |

## Draft File Responsibility Mapping

Same as the final mapping (one file changes).

## Reusable Owned Structures Check

N/A — no repeated structure.

## Shared Structure Tightness Check

N/A — no shared structure changes.

## Final File Responsibility Mapping

| File | Subsystem | Owner | Concern | Why One File | Reuses |
| --- | --- | --- | --- | --- | --- |
| `autobyteus-server-ts/src/node-access/services/network-admission.ts` | node-access | `NetworkAdmission` | admission rules | existing | `normalizeClientAddress` |

## Applied Patterns

None.

## Target Subsystem / Folder / File Mapping

| Path | Kind | Owner | Responsibility | Why Here | Must Not Contain |
| --- | --- | --- | --- | --- | --- |
| `autobyteus-server-ts/src/node-access/services/network-admission.ts` | File | `NetworkAdmission` | "This computer" = loopback or client = local | The rule's owner | Route- or frontend-specific exceptions |
| `autobyteus-server-ts/tests/unit/node-access/network-admission.test.ts` | File | tests | New cases (below) | Existing NAS test file | — |
| `autobyteus-server-ts/docs/design/node_access_model.md` | File | contract | NA-3 wording; new scenario row (next free NAS number) for the first Wi-Fi setup from this computer | Canonical contract (DESIGN.md) | — |
| `docs/design-cases.md` | File | design cases | One case (draft below) | DESIGN.md: designer adds cases | — |

## Folder Boundary Check

N/A — no folder changes.

## Concrete Examples / Shape Guidance

| Topic | Good Example | Bad / Avoided Shape | Why |
| --- | --- | --- | --- |
| The rule | see code below | `if (route === "/remote-access/status") return true;` or a frontend `if (status === 403) ready = true` | Keeps one owner of admission and keeps the check honest |

```ts
// network-admission.ts, matches(): target shape
if (connection.privateNetwork) return true;
const client = normalizeClientAddress(connection.clientAddress);
if (!client) return false;
const local = normalizeClientAddress(connection.localAddress)?.normalized;
// This computer: loopback, or a connection it made to one of its own addresses (it arrives from the address it
// reached, e.g. Phone Setup checking this computer's Wi-Fi address before the network is allowed).
if (isLoopback(client) || client.normalized === local) return true;
if (tailscaleNetworks.contains(client.normalized, client.family) && local && snapshot.tailscaleAddresses.has(local)) return true;
...
```

Unit cases to add (`network-admission.test.ts`), with the network **not** allowed (`localNetwork: { subnets: ["192.168.2.10/24"], allowed: false }`):
- `from("192.168.2.10", "192.168.2.10")` → `true` (this computer over its Wi-Fi address)
- `from("::ffff:192.168.2.10", "::ffff:192.168.2.10")` and `from("::ffff:192.168.2.10", "192.168.2.10")` → `true`
- `from("192.168.2.40", "192.168.2.10")` → `false` (another device on the same Wi-Fi)
- `{ clientAddress: undefined, localAddress: undefined }` → `false` (unchanged)
- also with the facts read failing (fail-closed test): `from("192.168.2.10", "192.168.2.10")` → `true` (the rule needs no facts)

Design case draft for `docs/design-cases.md` (next free number at merge):

> **Case N: "This Computer" Defined By One Of Its Addresses (autobyteus-437 → phone-setup-lan-self-admission)** — Principle 1 (trace each kind and form). *The design said:* admission admits this computer by its client address `127.0.0.0/8`/`::1`; a local network only after the owner allows it from Phone Setup. *What it missed:* Phone Setup decides that the Wi-Fi way is ready by requesting this computer's own Wi-Fi address; that request arrives from `192.168.2.92`, not loopback, so it was refused, and the owner could never reach the Allow button: first setup over Wi-Fi was impossible. The panel's tests mocked `fetch`, so no test passed through admission. *The fix:* a connection whose client address equals its local address is this computer. *Notice it by:* a rule that identifies a principal by an address; list every address that principal can arrive from, and run each client flow that the new gate sits in front of against a real server.

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Why Considered | Decision | Replacement |
| --- | --- | --- | --- |
| None | — | N/A | — |

## Derived Layering

N/A.

## Change / Refactor Sequence

1. Add the failing unit cases above (they fail on the base: client `192.168.2.10` is refused while not allowed).
2. Change `matches` as shown; update its doc comment and the class comment's rule list.
3. Update NA-3 and add the scenario row in `node_access_model.md`; add the design case.
4. Run the server unit tests for `tests/unit/node-access/` and the type check per TESTING.md.

## Key Tradeoffs

- `client = local` vs "client is any of this computer's interface addresses (from the facts snapshot)": the first needs no facts (works when they cannot be read, no 30 s staleness after a Wi-Fi change) and is exactly "a connection to itself" (P-1). Chosen.

## Risks

- RSK-001 (investigation notes): measured on macOS only. Where an OS chose a different own address as source, the new rule would simply not match: behavior stays as today, no new exposure.
- Spoofing: a device that sends packets with this computer's address as source never receives the replies (they are delivered to this computer itself), so it cannot complete a TCP connection; the same argument as autobyteus-437 M-6. NA-1 still requires a credential on every non-exempt endpoint.

## Guidance For Implementation

- Reproduction to start from: the first unit case above (fails on the base). Runtime reproduction: `curl -s http://<Wi-Fi address>:<embedded node port>/rest/remote-access/status` from the same machine with no allowed network → 403 before, 200 with the node ID after (on a node built from the branch, never the installed app).
- Do not change the installed `/Applications/AutoByteus.app` or the user's Tailscale session.
