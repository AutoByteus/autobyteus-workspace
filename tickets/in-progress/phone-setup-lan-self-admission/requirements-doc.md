# Requirements Document

## Document Status

- Status: `Approved`
- Current solution revision ID: `SR-001`
- Package identifier: `phone-setup-lan-self-admission`
- Request / ticket: Phone Setup "Same Wi-Fi or LAN" falsely says "This computer isn't on a Wi-Fi or LAN network"
- Requested by: `/project_task_manager` (run `project_task_manager_a2d457b4837443ddbcbddeed38280f64`)
- Requirements owner: Solution Designer
- Date: 2026-12-05
- Approved by and reference: `Solution Designer within the direction (user informed)`; reference: the Solution Designer's result message to `/project_task_manager` and the user, 2026-12-05 (the Task asks to fix the bug at the source when a code fix is appropriate and safe)
- Exact approved requirements baseline / solution revision: this document at SR-001
- Behavior-defining supplements and their approved versions: None

## Problem And Desired Outcome

- Problem: on a computer whose Wi-Fi network the owner has not yet allowed, Phone Setup's "Same Wi-Fi or LAN" tab always says "This computer isn't on a Wi-Fi or LAN network" and offers no way to allow the network. The panel's own check of this computer's Wi-Fi address is refused by the node's network admission (403 `NODE_NETWORK_REFUSED`), because admission counts only loopback addresses as "this computer". The owner can allow a network only after that check succeeds, so the first phone setup over Wi-Fi is impossible.
- Affected actors: the owner at the desktop app; phones on the home Wi-Fi.
- Desired outcome: the owner sees the Wi-Fi way as ready when this computer is on a Wi-Fi or LAN network, can press "Allow and show QR code", and the phone connects. Devices on networks the owner did not allow stay refused.
- Observable definition of success: with no allowed network, `GET http://<this computer's Wi-Fi address>:<node port>/rest/remote-access/status` from this computer answers 200 with the node's ID, and the same request from another device on that Wi-Fi still answers 403.

## Relevant Current And Desired Behavior

| Behavior ID | Kind | Related Scenario IDs | Evidence-Backed Current Behavior | Desired Behavior | Intentionally Preserved Behavior | Investigation Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001 | User | SCN-001 | Not-allowed Wi-Fi: the panel's check of this computer's Wi-Fi address gets 403; the tab says "isn't on a Wi-Fi or LAN network"; no Allow control | The check is admitted as this computer; the tab says "This computer is on a Wi-Fi or LAN network" and offers "Allow and show QR code" | The check still counts an address only when it answers with this node's ID | Investigation R-1, P-1 |
| BEH-002 | User | SCN-003 | Tailscale way ready (self-connection over the Tailscale address is admitted) | Unchanged | Yes | R-1 |
| BEH-003 | System | SCN-002 | Other devices on a not-allowed network are refused (NAS-07); on an allowed one admitted (NAS-06) | Unchanged | Yes | `network-admission.ts` l.91; tests NAS-06/07 |

## Stakeholders, Actors, And Outcomes

| Actor / Stakeholder | Goal Or Responsibility | Required Outcome | Important Constraint |
| --- | --- | --- | --- |
| Owner | Connect a phone over home Wi-Fi | The Wi-Fi way can be chosen and allowed on first setup | The decision to allow a network stays the owner's (DEC-011 of autobyteus-437) |
| Other devices on the network | — | Refused until the owner allowed the network | DEC-002 of autobyteus-437 |

## Scope Guardrail (Mandatory)

### In-Scope Use Cases

| Use-Case ID | Use Case | Related Scenario IDs |
| --- | --- | --- |
| UC-001 | The owner sets up a phone over the Wi-Fi or LAN this computer is on, for the first time on that network | SCN-001 |

### Out Of Scope

- Which interfaces the node classifies as local network (the classifier is correct on this Mac).
- The remote-node variant (the desktop checking a node on another computer over that computer's LAN): FU-001.
- Docker nodes' publishing (NA-4), Tailscale admission, `AUTOBYTEUS_ALLOWED_CLIENT_NETWORKS`.
- Any change to the installed app or to the user's Tailscale/VPN session.

### Non-Goals

- No new UI text or controls; the existing panel works once the check is admitted.

### Preserved Behavior Boundary

- BEH-002, BEH-003; NA-1 (a credential is still required on every non-exempt endpoint); NAS-06, NAS-07, NAS-14 of the Node Access Model.

### Prerequisites

None.

### Review Authority

- Every blocking `Design Impact` or implementation-correction finding must cite an approved requirement, acceptance criterion, or preserved-behavior ID that it protects.
- A finding that would introduce new product behavior, policy, threat model, migration obligation, compatibility promise, or operational contract is a `Requirement Gap`; it requires explicit user approval before becoming authoritative.
- An adjacent concern outside the approved boundary may be recorded as a non-blocking risk, recommendation, or follow-up.
- A downstream reviewer comment does not amend this requirements basis.

## Requirements

| Requirement ID | Requirement | Related Behavior IDs | Priority / Criticality | Rationale | Feasibility Evidence | Source / Decision Reference |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | A connection that this computer makes to one of its own addresses (its Wi-Fi/LAN address included) is admitted as this computer, whether or not the owner allowed that network. | BEH-001 | Must | It is the same computer that loopback admission already trusts; the Phone Setup check depends on it | P-1: such a connection arrives with client address = local address | Task direction; DEC-001 |
| REQ-002 | A connection from any other device keeps today's admission: refused on a local network the owner did not allow, admitted on an allowed one, Tailscale and configured networks unchanged. | BEH-003 | Must | DEC-002/DEC-011 of autobyteus-437 | N/A | autobyteus-437 |
| REQ-003 | The Node Access Model states the widened "this computer" rule and has a scenario for the first Wi-Fi setup. | BEH-001 | Must | DESIGN.md: node access changes update the model in the same change | N/A | DESIGN.md "Node access and security" |

## Acceptance Criteria

| Acceptance-Criteria ID | Related Requirement IDs | Related Behavior / Scenario IDs | Preconditions / Trigger | Observable Expected Outcome | Important Alternate Or Failure Outcome | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001 | BEH-001 / SCN-001 | Node not in a container; local network not allowed; connection with client address = local address = this computer's Wi-Fi address (IPv4, and IPv4-mapped IPv6 form) | Admitted | — | Unit test in `network-admission.test.ts` |
| AC-002 | REQ-001 | BEH-001 / SCN-001 | Built node running on a machine with Wi-Fi, no allowed network | `GET http://<Wi-Fi address>:<port>/rest/remote-access/status` from that machine → 200 with the node ID | Before the fix: 403 `NODE_NETWORK_REFUSED` | Executable check against a node built from the branch (not the installed app) |
| AC-003 | REQ-001 | BEH-001 / SCN-001 | Desktop built from the branch, Settings → Phones, network not allowed | "Same Wi-Fi or LAN" shows "This computer is on a Wi-Fi or LAN network" and "Allow and show QR code" | — | API/E2E on the built desktop where available; otherwise AC-002 plus the existing panel tests |
| AC-004 | REQ-002 | BEH-003 / SCN-002 | Local network not allowed; client `192.168.2.40`, local `192.168.2.10` | Refused | Allowed network → admitted (NAS-06) | Existing NAS-06/07 tests stay green; new case for a different client on the same subnet |
| AC-005 | REQ-002 | BEH-002, BEH-003 / SCN-003 | Existing admission tests | All pass unchanged | — | `network-admission.test.ts` |
| AC-006 | REQ-003 | — | Node Access Model | NA-3 names the rule; a scenario row covers the first Wi-Fi setup | — | Review |

## Relevant Scenarios And Journeys

| Scenario ID | Kind | Actor / Initiator / Governing Contract | Coherent Goal Or Governing Event | Supported Trigger / Entry Surface | Starting Condition | Product-Level Steps Or Event Sequence | Expected Outcome | Supported Alternate / Error Behavior | Scenario Validity | Independent Evidence / Decision Reference | Related Requirement / AC IDs |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SCN-001 | User | Owner | Connect a phone over home Wi-Fi for the first time | Settings → Phones, "Same Wi-Fi or LAN" tab | Computer on Wi-Fi; network never allowed | Open panel → checks run → Wi-Fi way ready → "Allow and show QR code" → phone scans | Phone paired over Wi-Fi | — | Supported Normal Scenario | Phone Setup ticket REQ-004 ("the first press is the decision"); the user's report | REQ-001, REQ-003; AC-001–AC-003, AC-006 |
| SCN-002 | System | Another device on a not-allowed network | Reach the node | Direct connection | Network not allowed | Connect | 403 `NODE_NETWORK_REFUSED` | — | Supported Explicit Edge Scenario | autobyteus-437 DEC-002, NAS-07 | REQ-002; AC-004, AC-005 |
| SCN-003 | User | Owner | Tailscale way | Same panel | Tailscale running | Checks run | Tailscale ready, as today | — | Supported Normal Scenario | NAS-05 | REQ-002; AC-005 |

## UI, Interaction, And Experience Requirements

- Applicable: `No` — no UI change; the existing panel behaves as designed once the check is admitted. Product design fields: `N/A — not applicable`.

## Quality And Non-Functional Requirements

| Quality ID | Related Requirement / AC IDs | Area | Measurable Requirement Or Constraint | Conditions / Scope | Verification Intent |
| --- | --- | --- | --- | --- | --- |
| QR-001 | REQ-001, REQ-002; AC-001, AC-004 | Security | Only a connection whose client and local addresses are the same address of this computer is newly admitted; no other client gains admission; a credential is still required on every non-exempt endpoint (NA-1) | All platforms | Unit tests; review of the spoofing argument |

## Data Continuity And Acceptable Loss

- Persisted or external data affected: `No`.

## External Contracts And Dependencies

| Contract / Dependency | Required Behavior Or Constraint | Evidence / Authority | Uncertainty Or Risk |
| --- | --- | --- | --- |
| OS source-address selection | A connection to one of the host's own addresses uses that address as source | P-1 (macOS) | RSK-001: not measured on Linux/Windows; no regression where it differs |
| Node Access Model | NA-3 updated in the same change | DESIGN.md | — |

## Supplemental Artifacts

| Artifact Path | Purpose | Related Requirement / AC IDs | Status | Approval Applicability / State |
| --- | --- | --- | --- | --- |
| None behavior-defining | — | — | — | — |

## Assumptions

| Assumption ID | Assumption | Why It Is Necessary | Validation Plan / Owner | Status |
| --- | --- | --- | --- | --- |
| ASM-001 | The desktop's readiness check from this computer reaches the node over the LAN address as a self-connection (no proxy in between) | REQ-001 relies on client = local | P-1 measured it with Node's `fetch`; Chromium's network service in the desktop app makes a direct TCP connection the same way; AC-003 confirms on the built app | Open (AC-003) |

## Decisions

| Decision ID | Question | Why It Matters | Options / Evidence | Reasoning And Recommendation | Decision Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | How to make the first Wi-Fi setup possible without weakening admission? | Security (DEC-002) and UX | (A) Admission treats a connection whose client address equals its local address as this computer. (B) Exempt `/rest/remote-access/status` from admission. (C) Frontend counts a 403 as reachable. (D) Show the Allow question while not ready. | B lets strangers on any network probe the node's ID, which DEC-002 forbids. C and D cannot confirm the address reaches this node (Phone Setup REQ-003) and would show "ready" on networks where nothing works. A admits only this computer, which loopback admission already trusts; a remote device cannot complete a TCP connection with this computer's own address as its source (replies go to this computer). **A.** It applies the existing "this computer" rule correctly; it is not a new trust decision, so it stays within the Task's direction. | Solution Designer | Decided |
| DEC-002 | Fix the remote-node variant (FU-001) here? | Scope | Admitting another computer is a new trust decision (which computer? the desktop's?) | Not part of the user's reported scenario and needs its own requirements. **Follow-up.** | Solution Designer | Decided |

## Traceability

| Requirement ID | Use-Case IDs | Behavior IDs | Acceptance-Criteria IDs | Scenario IDs | Supplemental / Product Design Evidence |
| --- | --- | --- | --- | --- | --- |
| REQ-001 | UC-001 | BEH-001 | AC-001, AC-002, AC-003 | SCN-001 | P-1, R-1 |
| REQ-002 | UC-001 | BEH-002, BEH-003 | AC-004, AC-005 | SCN-002, SCN-003 | — |
| REQ-003 | UC-001 | BEH-001 | AC-006 | SCN-001 | — |

## Architecture Phase Input

- Approved scenario IDs: SCN-001, SCN-002, SCN-003.
- Constraints: NA-1, DEC-002/DEC-011 of autobyteus-437; no frontend change; no persisted-data change.
- Technical facts to verify: `localAddress` reaches admission on every gated path (verified: gate l.49, MCP gateway l.29); address normalization.
- Known risks: RSK-001.

## Readiness Check

### Content Ready For Approval

- Relevant current behavior is evidence-backed: `Yes`
- Desired and preserved behavior are explicit: `Yes`
- Scope and non-goals are clear: `Yes`
- Requirements and acceptance criteria are testable and traceable: `Yes`
- Applicable scenarios are covered with validity and evidence: `Yes`
- Product design and supplemental evidence is integrated consistently: `N/A`
- Applicable UI/UX approval and final visual-reference basis are recorded: `N/A`
- Material assumptions and decisions are visible, each decision with reasoning and recommendation: `Yes`
- Content ready for approval: `Yes`
- Remaining content blocker: None

### Approved Basis Ready For Design

- Approval recorded: `Yes` (Solution Designer within the direction; user informed in the result message)
- Exact requirements and supplement approval basis recorded: `Yes`
- Approved requirements package ready for architecture design: `Yes`
- Remaining blocker: None
