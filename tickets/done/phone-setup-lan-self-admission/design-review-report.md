# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `…/tickets/in-progress/phone-setup-lan-self-admission/requirements-doc.md` (SR-001, Approved)
- Upstream Investigation Notes: `…/investigation-notes.md`
- Upstream Solution Revision Record: `…/solution-revision-record.md`
- Reviewed Design Spec: `…/design-spec.md` (SR-001, Ready)
- Supplemental Task Artifacts Reviewed: `/Users/normy/normy-projects/Anna_Lernt_Deutsch/network-investigation/task-result.md` (evidence); `follow-ups.md` (FU-001)
- Relevant Solution Revision IDs: `SR-001`
- Architecture Review Revision Record: `…/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-001`
- Current Review Round: 1
- Trigger: Architecture Design Complete from `/solution_designer`, 2026-12-05
- Prior Review Round Reviewed: N/A
- Latest Authoritative Round: 1
- Current-State Evidence Basis: worktree `/Users/normy/autobyteus-org/autobyteus-task-worktrees/phone-setup-lan-self-admission-20261205` at `e46b225c78`. Opened: `network-admission.ts` (l.74-94), `client-address.ts` (l.23-43), `node-access-gate.ts` (l.44-51), `mcp-gateway-access.ts` (l.27-31), `node-access-plugin.ts` (onRequest hook), `build-studio-server.ts` l.450-456 (Host gate registered before the access plugin), `agent-tools-mcp-local-access.ts`, `app.ts` l.21 (default listen `0.0.0.0`), `phoneAccessStore.ts` l.145-156, `phoneAccessRemoteNode.ts` l.14-26, `network-admission.test.ts` (all cases), `node_access_model.md` NA-1, NA-3, NAS-14, `docs/design-cases.md` (last case 39). Live: `lsof` shows the embedded node listening IPv4 `*:29695` only.

`…` = `/Users/normy/autobyteus-org/autobyteus-task-worktrees/phone-setup-lan-self-admission-20261205/tickets/in-progress/phone-setup-lan-self-admission`

## Routing Classification Review

- Task size: `Small`
- Architectural risk: `High`
- Classification rationale reviewed: one condition in one owner, its tests and the contract doc (Small holds); it changes which connections a security control admits (High holds by the `security` criterion).
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: None.

## Upstream Behavior And Production-Path Basis Confirmation

- Overall Basis Status: `Confirmed`
- Approved requirements / intended behavior understood: this computer's own connection to its Wi-Fi/LAN address is admitted whether or not the network is allowed (REQ-001); every other device keeps today's admission (REQ-002); NA-3 states it (REQ-003).
- Relevant existing behavior and evidence confirmed: `matches` admits "this computer" only by loopback (l.86); the Tailscale rule already compares `localAddress` (l.87-90); a LAN client is admitted only via `allowedLocalNetwork` (l.91). The readiness check is a renderer `fetch` of `/rest/remote-access/status` at each candidate (`phoneAccessRemoteNode.ts` l.18) that counts only a matching node ID (`phoneAccessStore.ts` l.153). The Host gate runs before the access plugin (`build-studio-server.ts` l.451 vs l.456), so R-1's `NODE_NETWORK_REFUSED` proves Host and Origin passed and admission is the only refusal.
- Scope guardrail confirmed: in scope UC-001; out of scope classifier, FU-001, NA-4, Tailscale admission, configured networks, the installed app; preserved BEH-002, BEH-003, NA-1, NAS-06/07/14.
- Approved change, preserved behavior, and outside scope understood: Yes.
- Every prospective blocking `Design Impact` finding is traceable: `Yes` (none raised).
- Remaining material ambiguity: None. ASM-001 (Chromium reaches the node directly) stays open by design and is closed by AC-003; a local proxy would connect from this computer too, so it would still match.
- Statements about existing code the design relies on: all cited lines opened and correct (gate l.49 and MCP gateway l.29 pass `socket.localAddress`; `normalizeClientAddress` unwraps `::ffff:` and strips zones; `matches` l.81-94). One inaccurate sentence, non-blocking: "rules are disjoint in effect" (design spec, Bounded Local Spines). A Tailscale self-connection now matches both the new rule and the Tailscale rule. Harmless because the rules are an OR of admissions (see Residual Risks R-2).

| Behavior ID | Kind | Design Alignment With Approved Intent | Approved Trigger / Contract And Current-State Evidence | Target Outcome / Path / Spine Coherence | Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001 | User | Pass | Pass (R-1 reproduced; P-1 measured client = local; code l.86/l.91) | Pass (DS-001: admission admits → exempt status route → node ID → ready → Allow) | Confirmed | None |
| BEH-002 | User | Pass | Pass (R-1; l.87-90) | Pass (Tailscale rule unchanged; a self-connection now also matches the new rule, same result) | Confirmed | None |
| BEH-003 | System | Pass | Pass (l.91; NAS-06/07 tests) | Pass (another device has client ≠ local; new rule cannot match; AC-004 adds the same-subnet case) | Confirmed | None |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose And Scope Are Clear? | Linked To Relevant Core Artifacts? | Internally Complete? | Consistent With Related Core Artifacts? | Status And Approval Applicability Are Clear? | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `network-investigation/task-result.md` | Pass | Pass (investigation inventory, design spec) | Pass | Pass (its hypotheses are disproved by R-3 and recorded so) | Pass (evidence only) | None |
| `/tmp/sd-probe/self-conn.mjs` | Pass | Pass (source quoted in investigation notes) | Pass | Pass | Pass (disposable) | None |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment is present for the current task posture | Pass | Design spec: `Bug Fix`, issue found | None |
| Root-cause classification is explicit and evidence-backed | Pass | `Missing Invariant` in the right owner; l.86 loopback-only, P-1, R-1 | None |
| Refactor decision is explicit | Pass | `No`: 14-line owner, one rule per concern | None |
| Refactor decision is supported | Pass | The fix is one condition in the existing owner; folding the duplicate `localAddress` normalization is the only restructuring | None |

## Data Contract Verdict

N/A: no stored record or exchanged shape changes. `ConnectionAddresses` already carries both addresses.

## Spine Inventory Verdict

| Spine ID | Scope | Spine Is Readable? | Narrative Is Clear? | Facade Vs Governing Owner Is Clear? | Main Domain Subject Naming Is Clear? | One Owner Per Node, In Call Order? | Off-Spine Concerns Stay Off Main Line? | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary end-to-end | Pass | Pass | Pass (gate thin, `NetworkAdmission` decides) | Pass | Pass (call order matches plugin → gate → admission → route; Host gate precedes, unchanged) | Pass (normalization) | Pass |

## Boundary Encapsulation Verdict

| Boundary / Owner | Authoritative Public Entry Point Is Clear? | Internal Owned Mechanisms Stay Internal? | Caller Bypass Risk Is Controlled? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `NetworkAdmissionCheck.admits` | Pass | Pass | Pass (route exemption and frontend 403-as-reachable named as forbidden) | Pass | Both callers (gate, MCP gateway) get the rule with no change |

## Dependency Direction / Forbidden Shortcut Verdict

| Owner / Boundary | Allowed Dependencies Are Clear? | Forbidden Shortcuts Are Explicit? | Direction Is Coherent With Ownership? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `NetworkAdmission` | Pass | Pass | Pass | Pass | Only `client-address.ts` reused; no new collaborator |

Principle 16: `Pass`: no binding, singleton or late-connected collaborator; the new rule needs no facts (works under fail-closed `EMPTY_SNAPSHOT`).

## Interface Boundary Verdict

| Interface | Subject Is Clear? | Responsibility Is Singular? | Identity Shape Is Explicit? | Generic Boundary Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `admits(connection: ConnectionAddresses)` | Pass | Pass | Pass | Low | Pass |

Empty indirection check: `N/A` (nothing added).

## Existing Capability / Subsystem Reuse Verdict

| Need / Concern | Existing Capability Area Was Checked? | Reuse / Extension Decision Is Sound? | New Support Piece Is Justified? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Address normalization | Pass | Pass | N/A | Pass | `normalizeClientAddress`, already used in `matches` |
| "This computer" identification | Pass | Pass | N/A | Pass | Facts-snapshot alternative considered and rejected for a stated reason (staleness, fail-closed) |

## Subsystem / Capability-Area Allocation Verdict

| Subsystem | Ownership Allocation Is Clear? | Reuse / Extend / Create-New Decision Is Sound? | Supports The Right Spine Owners? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `node-access` | Pass | Pass (Extend) | Pass | Pass | — |

## Reusable Owned Structures Verdict

N/A: no repeated structure.

## Shared Structure Tightness Verdict

N/A: no shared structure changes. Derived consumers: `N/A`.

Vocabulary (Principle 15): `Pass`. "This computer" in NA-3 widens from loopback to every self-connection. That is the meaning NA-1 and NAS-14 already use ("any program on the computer", "anything forwarded by Tailscale Serve, which arrives from this computer"). The loopback-only tool listener gate (`agent-tools-mcp-local-access.ts`) uses the word "loopback", not "this computer", so no drift. NA-5's "never loopback" is about advertised addresses and is unaffected.

## File Responsibility Mapping Verdict

| File | Responsibility Is Singular And Clear? | Responsibility Matches The Intended Owner/Boundary? | Re-Tightened After Extraction? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `network-admission.ts` | Pass | Pass | N/A | Pass | Update the class comment ("by its client address") with the rule |
| `network-admission.test.ts` | Pass | Pass | N/A | Pass | New cases do not collide with existing ones (checked: no existing case has client = default local `192.168.2.10`) |
| `node_access_model.md` | Pass | Pass | N/A | Pass | See R-1 for wording |
| `docs/design-cases.md` | Pass | Pass | N/A | Pass | Next free number is 40 at review time |

## Subsystem / Folder / File Placement Verdict

| Path / Item | Target Placement Is Clear? | Folder Matches Owning Boundary? | Mixed-Layer Or Over-Split Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| All four files | Pass | Pass | Low | Pass | Existing files only |

## Removal / Decommission Completeness Verdict

| Item / Area | Redundant Piece Named? | Replacement Clear? | Scope Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Duplicate `localAddress` normalization (l.88) | Pass | Pass | Pass | Pass | No dead code in the touched file |

## Legacy / Backward-Compatibility Verdict

| Area | Compatibility Wrapper / Dual-Path Exists? | Clean-Cut Removal Is Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- |
| Admission rules | No | Pass | Pass | — |

## Persisted-Data Transition Verdict (When Applicable)

N/A: `allowed-local-networks.json` is read and written as today; no stored subject changes.

## Change / Refactor Safety Verdict

| Area | Sequence Is Realistic? | Temporary Seams Are Explicit? | Cleanup / Removal Is Explicit? | Verdict |
| --- | --- | --- | --- | --- |
| Test first → rule → contract doc → tests/type check | Pass | N/A | Pass | Pass |

## Example Adequacy Verdict

| Topic / Area | Example Was Needed? | Example Is Present And Clear? | Bad / Avoided Shape Is Explained? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| The rule and its tests | Yes | Pass (target code and five unit cases) | Pass (route exemption, frontend 403) | Pass | — |

## Material Premise Validation (Only When Needed)

### MP-001 — A device on another link could share this computer's IPv6 link-local address and pass client = local, because `normalizeClientAddress` strips zones

- Related approved requirement or established contract: REQ-002, QR-001 (only this computer is newly admitted)
- Relevant behavior ID(s): BEH-003
- Initiating basis kind: `Operational`
- Independent product-supported initiating trigger or applicable governing contract: none found. The premise needs the node to accept IPv6 connections.
- Support evidence: `app.ts` l.21 defaults to `0.0.0.0`; the desktop's embedded node listens IPv4 only (`lsof`: `IPv4 … TCP *:29695`); no launcher or script in the repository passes an IPv6 `--host` (searched: only `127.0.0.1` in tests). Docker nodes use the container rule (NA-4).
- Forward path: none reaches an IPv6 link-local connection to the gated port in a supported configuration.
- Lifecycle preconditions and material consequence: would need an IPv6 listener plus an attacker using this computer's link-local address on a different link. Even then, only the exempt endpoints would answer without a credential (NA-1).
- Reachability: `Not Reachable`
- Review consequence: no finding, no machinery. Recorded as Residual Risk R-3 for any future IPv6 listener.

Spoofing of an IPv4/IPv6 source equal to the destination was also considered. It needs no premise record: a remote sender never receives the SYN-ACK (delivered locally), the same argument as autobyteus-437 M-6 that the design cites.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass`

## Findings

None.

## Classification

N/A (Pass).

## Recommended Recipient

Implementation (per handoff rules); Solution Designer informed.

## Residual Risks

- **R-1 (suggestion, NA-3 wording):** NA-3 keeps "The destination address alone never admits". Phrase the new rule so it still holds: the client address admits when it is this computer's own address, which is also where the connection arrived. Add to the "Why" column that the set of trusted parties does not grow. A program on this computer, or anything it forwards (NAS-14), already reaches the node as this computer over loopback. A remote device cannot complete a TCP connection with this computer's address as its source. This is the core security argument and belongs in the contract, not only in the ticket.
- **R-2 (suggestion, accuracy):** "rules are disjoint in effect" (design spec, Bounded Local Spines) is not accurate. A Tailscale self-connection matches both the new rule and the Tailscale rule. The result is the same (the rules are OR-ed), so keep any code comment accurate rather than repeating that sentence.
- **R-3 (residual):** the comparison uses zone-stripped addresses. It is safe on the IPv4-only listener (MP-001 Not Reachable). If the node ever listens on IPv6, link-local client/local equality should also require the same zone.
- **RSK-001 (designer's):** self-connection source = destination measured on macOS only. Where it differs, behavior stays as today; no new exposure. Agreed.
- **ASM-001 (designer's):** closed by AC-003 on a built desktop. Even with a local proxy in between, the proxy's connection would come from this computer.

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass` (MP-001 Not Reachable; drives nothing)
- Notes: task_size `Small`, architectural_risk `High`; SR-001; ARCH-REV-001. Ready for implementation per the design's Change / Refactor Sequence; R-1/R-2 are wording suggestions for implementation.
