# Design Review Report — autobyteus-736: the "Your VPN" network provider, and switching providers

## Review Round Meta

- Upstream Requirements Doc: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-736-own-vpn/tickets/in-progress/autobyteus-736-own-vpn/requirements-doc.md` (Approved, SR-001)
- Upstream Investigation Notes: `…/investigation-notes.md` (evidence 01–09)
- Upstream Solution Revision Record: `…/solution-revision-record.md`
- Reviewed Design Spec: `…/design-spec.md` (SR-001)
- Supplemental Task Artifacts Reviewed: the approved UI/UX spec `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/own-vpn-736/ui-ux-spec.md` (normative); `product-design-request.md`; probes and evidence
- Relevant Solution Revision IDs: SR-001, SR-002
- Architecture Review Revision Record: `…/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-002`
- Current Review Round: 2
- Trigger: Solution Designer handoff 2026-12-07, Architecture Design Complete (Large / High)
- Prior Review Round Reviewed: 1 (ARCH-REV-001, Fail)
- Latest Authoritative Round: 2
- Current-State Evidence Basis: worktree at `origin/personal` @ `4bc91e634e`, 0 commits behind.

## Routing Classification Review

- `Large` / `High`: admission, a stored contract field, extension contract v2, a remote-safe switch. Review required: `Yes`.

## Upstream Behavior And Production-Path Basis Confirmation

- Overall Basis Status: `Confirmed`, with two contract and path gaps (AR-001, AR-002).
- Approved intent:
  - REQ-001…008 and DEC-736-01…03;
  - the approved UI spec. Normative: the states and copy of UIS-002 (including "different VPN": "The VPN this node used ({previous}) is not connected…", and "VPN app off"), UIS-005 (the switch dialog), and the observable success: "switching between Tailscale and Your VPN says what changes and **keeps a remote node reachable**" (spec `:46`; `:32`, "so a remote node is never left without a network"; `:8`, DEC-737-11 "a remote node keeps a way in").
- Preserved: the node access model's admission and credential rules, 737's role, names and migrations, Tailscale's behavior.

| Behavior | Design Alignment | Trigger / Evidence | Target Path / Spine | Status | Required Action |
| --- | --- | --- | --- | --- | --- |
| BEH-001 admission by the VPN's ranges | Pass | Pass (W, O, macOS evidence) | Pass | Confirmed | — |
| BEH-002 access code with the VPN address | Pass | Pass | Pass | Confirmed | — |
| BEH-003 visible / found | Pass | Pass | Pass | Confirmed | — |
| BEH-004 pair / control | Pass | Pass | Pass | Confirmed | — |
| BEH-005 the switch | Fail | Pass | Fail | Needs Correction | AR-002 |
| BEH-006 peer provider without a machine | Pass | Pass | Pass | Confirmed | — |
| UIS-002 states vpnOff / vpnChanged | Fail (the contract cannot source them) | Pass | Fail | Needs Correction | AR-001 |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose/Scope | Linked | Complete | Consistent | Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UI/UX spec (approved) | Pass | Pass | Pass | Fail (UIS-002 `previous` versus C-2; "keeps a remote node reachable" versus C-6) | Pass | AR-001, AR-002 |
| evidence 01–09 | Pass | Pass | Pass | Pass | Pass | — |

## Task Design Health Assessment Verdict

`Pass`: a feature. Core gains a second provider kind, implemented once, so that providers stay small extensions.

## Data Contract Verdict

| Record / Message | Fields | Identities / Lifecycle | Walked + Examples | Real Data / Deps | Layers Follow | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| C-1 contract v2 (`networkKind`, `needsHostNetwork`, `ctx.hostNetwork`) | Pass | Pass | Pass | Pass | Pass | Pass |
| C-2 routed role actions + `choice.json` | Fail (`status` does not expose the stored choice) | Pass | Fail (UIS-002 different VPN / VPN off) | Pass | Fail | Fail (AR-001) |
| C-3 admission `vpnNetwork.acceptedRanges` | Pass | Pass | Pass | Pass (macOS /32, Linux) | Pass | Pass |
| C-4 peer row `provider` without `machine` | Pass | Pass | Pass | N/A (no released row) | Pass | Pass |
| C-5 GraphQL `vpn` / provider-switch REST | Fail (`vpn.state` `vpnOff`/`vpnChanged` and `previous` have no source field) | Pass | Fail | — | Fail | Fail (AR-001) |
| C-6 the switch | Pass | Fail (no readiness or rollback for an overlay target) | Fail | — | — | Fail (AR-002) |

The requested points:

- **Contract v2:** accepted. Unlike 737's rename (DEC-737-13, the same package format, no new capability), a routed provider truly cannot work on an older core: it cannot admit, discover or address. So "a change an older AutoByteus cannot handle" applies, and "Needs a newer AutoByteus" is the frozen contract's own mechanism. The two decisions are consistent.
- **Accepted ranges:** accepted. They are private only and never `0.0.0.0/0`. A /32 takes its range from the routes through the interface; a full tunnel takes the private ranges minus every subnet routed through another interface. This matches DEC-736-03 ("route back through that interface; never public, never the home LAN"). Admission checks the source address, but a spoofed VPN-range source from the LAN cannot complete TCP, because the reply routes into the VPN. A credential is still required.
- **Ownership split:** accepted (core owns the VPN facts, admission, discovery, the code and peers; the extension owns the choice and its status). AR-001 asks only that the status contract expose the choice, because core's API needs it.
- **Rollback:** see AR-002.

## Persisted-Data Transition Verdict

`Directly Usable — No Migration`: accepted. No released row has a provider without a machine; `choice.json` is new; the setting is reused.

## Spine Inventory Verdict

| Spine | Verdict | Notes |
| --- | --- | --- |
| DS-1 Use, DS-2 Inbound, DS-3 Discover, DS-4 Pair, DS-6 Access code | Pass | — |
| DS-5 Switch | Fail | AR-002: an overlay target that is not ready is not handled |

## Boundary Encapsulation / Dependency Direction / Interfaces

`Pass`:

- the extension reads `ctx.hostNetwork` and never classifies interfaces;
- `changed()` is a notification;
- admission reads facts and never calls the extension per request;
- `ProviderSwitch` is the one owner of the two-provider step.

## Reuse / Allocation / Shared Structures / Vocabulary / Files / Placement

`Pass`:

- `vpn-facts.ts` reuses the classifier's rule and the per-OS route readers;
- GLOSSARY gains "routed provider" and "Your VPN";
- the file allocation is clear.

## Removal / Legacy

`Pass`: nothing removed; `AUTOBYTEUS_ALLOWED_CLIENT_NETWORKS` stays for operators.

## Change / Refactor Safety, Example Adequacy

`Pass`, apart from AR-002.

## Material Premise Validation

### MP-001 — a remote owner switches a node from Your VPN back to Tailscale while Tailscale is not signed in

- Basis: User.
  - UXJ-005 ("Switch to Your VPN (and back)"); UIS-005 state "back to Tailscale".
  - Alex abroad reaches his home node only over his VPN (UXJ-003).
  - Tailscale has the states not joined, signed out and expired (661 REQ-015; the 180-day key expiry).
  - Turning Tailscale on is the only way to sign it in, because one provider per role is on.
- Forward path:
  - The switch turns Your VPN off. Admission of the VPN's ranges ends when the facts refresh after the change.
  - It turns Tailscale on. That succeeds (the program starts), but its status is `notJoined`, `signedOut` or `expired`.
  - Step 3 has not failed, so there is no rollback.
  - The remote window had reached the node over the VPN and cannot reach it over Tailscale, which is not joined.
- Consequence: the node is unreachable for its remote owner until someone at the computer acts. That contradicts the approved "keeps a remote node reachable".
- Reachability: `Reachable`.

## Unresolved Approved-Behavior Or Current-State Gaps

None beyond the findings.

## Round 2 (ARCH-REV-002, 2026-12-07): SR-002

Base unchanged (0 commits behind).

- **AR-001 is resolved.** C-2's `status` adds `chosen: {range} | {address} | null`, the stored choice whether or not it is connected; `network` is the connected match, and `joined` ⇔ `network ≠ null`. C-2a gives one owner, `PrivateNetworkRole.vpnOverview()`, with an ordered rule list (container → not routed → in use → changed → off → offer → none). It walks every UIS-002 state with a JSON example from C-2 to C-5, `previous` included, and the extension never classifies.
- **AR-002 is resolved.** C-6 is rewritten around the rule "never unreachable through the network it was reachable on, until the new provider is ready":
  - **hold:** an old routed provider's `acceptedRanges` stay in the admission facts during the transition;
  - **bounded wait:** up to 60 s for the target's `joined`; a routed target is ready at once;
  - **rollback:** when it is not ready or anything errors, the target goes off and the old provider comes back on (a routed one keeps its `choice.json`, so it is in use again at once), then the hold is released;
  - **`lastSwitch`** is in the GET preview, and the preview reports `targetReady: yes | unknown`;
  - **tests:** a never-joining overlay (a VPN-range client admitted throughout), a joining overlay, and a routed target with no VPN refused before any change.

  The overlay → routed direction cannot hold the old overlay (one program per node). The approved dialog's remote-window warning covers that window's loss, and the node stays reachable over the new VPN or is restored.
- **The notes are taken:** C-4 provider-alone rows only for a routed provider (the writer only while one is in use; the connector treats others as unavailable); the refresh note; Windows as an evidence decision.

## Review Decision

`Pass`.

## Findings

None open. AR-001 and AR-002 are resolved.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Behavior Basis And Product Reality | 10 | — |
| 2 | Data Contract And Persisted-Data Transition | 10 | — |
| 3 | Data-Flow Spine Inventory and Clarity | 10 (carried from ARCH-REV-001) | — |
| 4 | Ownership Clarity and Boundary Encapsulation | 10 (carried) | — |
| 5 | API / Interface / Query / Command Clarity | 10 (carried) | — |
| 6 | Shared-Structure / Data-Model Tightness and Reusable Owned Structures | 10 (carried) | — |
| 7 | Separation of Concerns and File Placement | 10 (carried) | — |
| 8 | No Backward-Compatibility / No Legacy Retention | 10 (carried) | — |
| 9 | Cleanup Completeness | 10 (carried) | — |
| 10 | Design Actionability | 10 | — |

- Overall: 10 / 10.

## Classification

N/A (Pass).

## Recommended Recipient

`/implementation_engineer` (primary). `/solution_designer` gets the informational notice.

## Residual Risks

- **A restart during the switch's 60-second wait** loses the in-memory hold and `lastSwitch`. If the overlay target never joins, the node could come back with it on and not joined. This is an interrupted execution (Principle 6: outside the supported scenarios without a contract), so it is a note only. Writing the planned outcome before step 3 would cover it if a later need appears.
- Windows route reading is unproven (an evidence decision for API/E2E).
- The discovery scan is bounded and runs on a click (about 1.6 s per /24).

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 10/10.
- Notes: Large / High confirmed.
