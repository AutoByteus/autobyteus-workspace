# Design Review Report — autobyteus-737 SR-003: one private network, one extension per provider

## Review Round Meta

- Upstream Requirements Doc: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-737-extension-names/tickets/in-progress/autobyteus-737-extension-names/requirements-doc.md` (SR-003 section; SR-001 in force except where superseded)
- Upstream Investigation Notes: `…/investigation-notes.md`
- Upstream Solution Revision Record: `…/solution-revision-record.md` (SR-001…SR-003)
- Reviewed Design Spec: `…/design-spec.md` (SR-003 sections `:19-203`; SR-001 body)
- Supplemental Task Artifacts Reviewed:
  - `probes/poc-737-contract.mjs`, `evidence/solution-design/poc-737-contract-result.txt`;
  - `follow-ups.md` (FU-737-01, taken in);
  - the extensions repository's ticket worktree `autobyteus-737-extensions` (`origin/main` `private-network/server/index.mjs`).
- Relevant Solution Revision IDs: SR-003, SR-004
- Architecture Review Revision Record: `…/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-002`
- Current Review Round: 2
- Trigger: Solution Designer handoff 2026-12-06, Architecture Design Complete (Large / High). Round 1 (SR-001) was routed directly; this is the ticket's first architecture review.
- Prior Review Round Reviewed: 1 (ARCH-REV-001, Fail)
- Latest Authoritative Round: 2
- Current-State Evidence Basis: worktree at `7ae69a2495` (round 1 built, on hold in API/E2E). `origin/personal` is 57 commits ahead; implementation rebases.

## Routing Classification Review

- `Large` / `High`: three repositories, two persisted-data migrations, a stored contract (`peers.json`), the admission rule NAS-47, and the release order. Review required: `Yes`.

## Upstream Behavior And Production-Path Basis Confirmation

- Overall Basis Status: `Confirmed`, with one transition path not traced (AR-001).
- Approved intent:
  - the founder's direction: one private network in the app, one extension per provider `private-network-<provider>`, `provider` on peer rows, installed-only providers on the card, a "Network providers" group, and the program renamed;
  - his delegated condition: a consistent and reasonable data contract;
  - REQ-010…016, AC-011…017, DEC-737-09…12;
  - preserved: on/off, the membership, the program, nothing installed breaks, NAS-47's machine binding.
- Statements about existing code, opened:
  - **The released 1.0.0 server part** (extensions repository `origin/main` `private-network/server/index.mjs:59-77, 178-181, 306-313`) derives `program/`, `state/` and `installation.json` from `ctx.dir` at runtime. `installation.json` stores only `{ programVersion, binary }`, the binary's **name**, and `--state-dir` is passed fresh on each launch. The folder rename therefore leaves the install usable. The probe loaded the part from the new folder and called `status()`; `start()` relies on the same `ctx.dir` paths.
  - **The manager** (`extension-manager.ts:141-149, 192-210, 384-388`): one provider per role is on. Enabling a second gives `EXTENSION_ROLE_TAKEN`; an install while another provides the role is left off.
  - **Earlier migrations:** `peers-to-node-keys` writes rows without a `machine`, as the design classifies.

| Behavior | Design Alignment | Trigger / Evidence | Target Path / Spine | Status | Required Action |
| --- | --- | --- | --- | --- | --- |
| BEH-009 id migration | Pass | Pass | Fail (the cross-version catalog window, AR-001) | Needs Correction | AR-001 |
| BEH-010 peer `provider` | Pass | Pass | Pass | Confirmed | — |
| BEH-011 admission by provider + machine | Pass | Pass | Pass | Confirmed | — |
| BEH-012/013 UI | Pass | Pass | Pass | Confirmed | — |
| BEH-014 program rename | Pass | Pass | Pass | Confirmed | — |
| BEH-015 paired label / unavailable reason | Pass | Pass | Pass | Confirmed | — |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose/Scope | Linked | Complete | Consistent | Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| contract probe + result | Pass | Pass | Pass (`status()` only; `start()` is covered by the code read above) | Pass | Pass | — |
| design-spec SR-001 body | Pass | Pass | Pass | Fail (stale statements, AR-002) | Pass | AR-002 |

## Task Design Health Assessment Verdict

`Pass`: the SR-001 assessment stands, and SR-003 is a founder-directed scope change with its own classification.

## Data Contract Verdict

| Record / Message | Fields | Identities / Lifecycle | Walked + Examples | Real Data / Deps | Layers Follow | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| Extension id `private-network-tailscale` (catalog = package = folder = `state.json` key) | Pass | Pass | Pass | Pass (the probe on the released 1.0.0 package) | Pass | Pass |
| Peer row `provider` (required with `machine`) | Pass | Pass | Pass | Pass | Pass | Pass |
| Caller `provider` (stamped by the node) | Pass | Pass | Pass | N/A | Pass | Pass |
| Program names | Pass | Pass | Pass | Pass (`--state-dir` flag, not the name) | Pass | Pass |

## Persisted-Data Transition Verdict

| Subject | Decision | Evidence | Proportionate | Migration Safety | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `<data>/extensions/private-network/` → `private-network-tailscale/` | Migration Required (rule 10: a stored name with a second meaning) | Pass | Pass | Pass | Pass | Not required on startup: a failure leaves a working `private-network`, retried later. Order rename → id → key, with a retry from each partial state. "Both present" means both left, with a warning. No backup, since the rename keeps the bytes. Sealed folder, frozen readers, appended to the registry |
| `peers.json` `provider` | Migration Required (a required fact only old data supplies) | Pass | Pass | Pass | Pass | One atomic write. Per-row exclusion while unmigrated (rule 7) is reasonable: the row is unusable either way, and exclusion keeps the reader current-only |

Earlier migrations are classified correctly ("none"). Order: appended after the last released entry.

## Spine Inventory Verdict

`Pass`: DS-003…DS-006, each with one owner.

## Boundary Encapsulation / Dependency Direction / Interfaces

`Pass`:

- The listener stamps the caller's provider from a narrowed `providerId()` question passed in from the composition, so the program never claims a provider.
- `PeerPairing` writes it, the verifier compares it, and `PeerConnector` gives the reason.
- The web groups by `provides`; nothing reads the id prefix.

## Reuse / Allocation / Shared Structures / Vocabulary / Files / Placement

`Pass`: the role stays `provides`; "network provider" and the Tailscale extension's id go into GLOSSARY; the file mapping covers the three repositories.

## Removal / Legacy

`Pass`: no alias for the old id; the old catalog entry is removed; the dead `setup.action`/`actionNone` texts are removed; the old repository name must never be reused (REQ-015).

## Change / Refactor Safety, Example Adequacy

`Pass` for the build sequence. Delivery order: program → package → catalog → app, each on the founder's word. The cross-version window is AR-001.

## Material Premise Validation

### MP-001 — a node on an older AutoByteus fetches the catalog after it lists only `private-network-tailscale`

- Basis: Operational / Contract.
  - The catalog is fetched by every app version, because extensions are released separately from the app (the extension contract is frozen across versions, DEC-012 of 516).
  - Delivery releases the catalog (step 4.5) before the app (step 4.6).
  - Docker nodes and other servers update one by one, so the founder's nodes run older versions for a while.
- Forward path:
  - The older app still has its installed `private-network`. It lists that, with no catalog entry, plus the catalog entry `private-network-tailscale`, every-node, as **not installed, with Install**, under the name Tailscale.
  - An install downloads a second copy of the same program into a new folder and is left off (`EXTENSION_ROLE_TAKEN`, `extension-manager.ts:384-388`).
  - If the owner then turns the old one off and the new one on, the node joins as a **new machine** with a fresh state, so peers bound to the old machine id are refused and must be paired again.
- Reachability: `Reachable`. A user who updates neither app nor nodes on the same day sees the duplicate offer.
- Consequence: AR-001.

## Unresolved Approved-Behavior Or Current-State Gaps

None beyond the findings.

## Round 2 (ARCH-REV-002, 2026-12-06): SR-004

- **AR-001 is resolved.** design-spec "SR-004 Release Order Across Versions" traces both windows on the manager's code (`extension-manager.ts:148, 254-310, 384-388`):
  - **A, an older app with the new catalog:** the installed "Private Network" and a not-installed "Tailscale". Only user action leads to a re-join as a new machine; updating recovers it ("both present").
  - **B, a new app with the old catalog:** the same in reverse.

  DEC-737-13 is sound:
  - app first, catalog in the same session, so B lasts minutes and only for early updaters, while A exists for lagging nodes whatever the order;
  - the founder's nodes are updated promptly;
  - the release-note line goes in the app notes and in the catalog release's description;
  - delivery step 4 is reordered to match.

  The rejected options are reasoned: the old catalog entry closes neither window. `contractVersion: 2` would close A but bends the frozen contract's version meaning for a rename. It is named as the founder's alternative.
- **AR-002 is resolved.** "Superseded (in part) by SR-003" notes now sit on SR-001's Legacy Removal Policy (`:354`), Data Contract (`:364`) and Backward-Compatibility Rejection Log (`:621`), beside the earlier Task Size and Persisted Data notes.

## Review Decision

`Pass`.

## Findings

None open. AR-001 and AR-002 are resolved.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Behavior Basis And Product Reality | 10 | — |
| 2 | Data Contract And Persisted-Data Transition | 10 (carried from ARCH-REV-001) | — |
| 3 | Data-Flow Spine Inventory and Clarity | 10 (carried) | — |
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

- Window A remains for nodes that lag. It is mitigated by the release-note line and prompt updates, and the harm needs two deliberate user actions. The founder may prefer `contractVersion: 2` instead (named in the design).
- A real tailnet across the update is proven only on the founder's nodes, on his word.
- DEC-737-12 (the RELEASE.md wording) is pending the founder.
- `PROGRAM_SHA256` placeholders stay until the program release.

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 10/10.
- Notes: Large / High confirmed.
