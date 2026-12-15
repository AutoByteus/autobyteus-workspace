# Design Review Report — autobyteus-27 / Mac -800 · Linux x64

**ARCH-REV-010 · SR-037 (revision of SR-036 DI-27-pair for CRR-007) · Pass · 10.0/10.**

- `receivePair` now makes one explicit decision by entry form. A grant holder that this node's owner authorized gets per-address reasons. The open request-ID form gets exactly the answer it got before SR-036.
- The asking side checks each received entry `code` against a complete known-code record instead of casting it.
- The computer retry is unaffected: it reads only `refusedCode`, which both forms carry, and computer pairing always uses the grant form.
- ARCH-REV-008/009 missed the open entry form. That miss is recorded under Review Round Meta.

## Review Round Meta

- Round 10, 2026-12-14. Trigger: Solution Designer [handoff](handoff-architecture-sr037.md), W `b1ce433456`. The cause was CRR-007 ([code-review-report.md](code-review-report.md)), Fail Design Impact: CR27-003 High and C2.
- Basis:
  - [R](requirements-doc.md): SR-012 intent unchanged (AC-002), header SR-037.
  - [D](design-spec.md) §SR-036 including "SR-037 revision" at D:29–60, D:91, D:105–132.
  - [N](investigation-notes.md) L52.
  - [follow-ups](follow-ups.md) FU-27-07.
  - Design case 54 in W docs/design-cases.md:735–742.
- Prior authoritative result: [ARCH-REV-009](architecture-review-revision-record.md), Pass on SR-036 with AR27-012 Low.
- Abbreviations: A = W/autobyteus-server-ts; PP = A/src/remote-collaboration/pairing/peer-pairing.ts, at the implemented source `ba5ed1d174`; CP = A/src/computers/computer-pairing.ts; NRP = A/src/api/security/node-route-permissions.ts.
- Static review only. I read the current code at the cited lines and the pre-SR-036 text in de78c96233 PP:248–251. I did not run, build or test anything. The import graph is unchanged: SR-037 adds no edge.
- **Reviewer's own miss.** ARCH-REV-008 and ARCH-REV-009 judged the 409 detail by its readers and its compatibility. Neither asked who may call each entry form of the exempt route (NRP:61–65). CRR-007 caught it. From now on, when a design adds detail to an answer, error or log, this review lists every entry form that reaches it and how each is authenticated (Principle 1, several entry forms; design case 54).

## Routing Classification Review

**Justified.** Small: one source file and its tests this round, inside the four-file SR-036 change. Risk is High: it decides what an exempt, unauthenticated route discloses. The approved intent is unchanged. Per-address reasons were a design choice, not a requirement, so narrowing them needs no renewed approval.

## Use Cases And Behavior Basis

**Confirmed.** These entry forms are now traced separately (D:33–37):

- **Grant form, PP:290–296.** The grant is an owner-issued secret, one use, 10 minutes. It is bound to `forNodeId` and to `forMachine` where set, and checked before any probe. Computer pairing (CP:156–166) and one-click own-node pairing use it.
- **Request-ID form, PP:297–298.** Anyone who reaches the node can use it (NRP:63). Only syntax is checked.

Every use case served by SR-036 still holds: AC-002, and the UC-003/008 retry with diagnostics. Pairing with a node this app does not control goes back to its pre-SR-036 answer (D:111).

## Supplemental Artifact Coherence Verdict

**Coherent.**

- L52, SR-037, the handoff, D:29–60, the updated Change 1 sentence (D:91), the walk (D:105–113) and the tests (D:121–124) agree.
- FU-27-07 correctly records the pre-existing blind probe and its timing channel (PP:297–302; de78c96233:248–250) as outside this ticket. SR-037 neither causes nor widens it.

## Task Design Health Assessment Verdict

**Sound.** This is a narrowing fix at the one decision point, PP:302. No refactor is needed.

## Data Contract Verdict

**Pass.**

- **Grant-form 409:** `{code, message, addresses}`, as reviewed in ARCH-REV-009.
- **Request-ID-form 409:** `{code, message}`, identical to de78c96233 PP:250 (verified).
- **C2:** each received entry `code` must be a key of a complete `Readonly<Record<RemoteCollaborationSettingsErrorCode, true>>`. The compiler then rejects a missing or extra key, so the code list cannot drift from the union. An unknown code drops the whole `addresses` field, matching the all-or-nothing rule already applied to count and field types (PP:133). `refusedCode` and `message` are kept, so the retry and the user's message are unaffected.
- **All codes an answering node puts in entries are in the union:** `PEER_UNREACHABLE`, `PEER_NOT_AUTOBYTEUS`, `PEER_HOST_REFUSED`, `NODE_IDENTITY_NOT_MIGRATED` and `PEER_IDENTITY_MISMATCH`.

## Persisted-Data Transition Verdict (When Applicable)

**N/A.** No stored shape changes.

## Spine Inventory Verdict

**Pass.**

- `receivePair` is the owner, and PP:302 is its decision point: grant form → `noAddressAnswered(failures)`, request-ID form → the fixed `refused(409, …)`.
- The bounded retry spine at `ComputerPairing.pair` is unchanged from ARCH-REV-009.

## Boundary Encapsulation Verdict

**Pass, unchanged.**

## Existing Capability / Subsystem Reuse Verdict

**Pass.** The fix reuses the existing `refused` helper (PP:96) and the `FAILURE_REASONS` pattern (PP:38).

## Ownership Overlap Verdict

**Pass.**

- The disclosure decision has one owner: `receivePair`. It is the only place that has checked the grant.
- The known-code record sits beside `FAILURE_REASONS` in PP. Its keys are type-checked against the union owned by `remote-collaboration-settings-error.ts`, so the code list keeps one owner.

## Dependency Graph Verdict

**Pass.** No new edges. The planned graph (D:126) is as reviewed in ARCH-REV-009.

## Interface Boundary Verdict

**Pass.** The HTTP answer of `POST /rest/remote/pair` now depends on the entry form, which is an explicit field of the request. `ComputerPairing.pair(session, peerName, signal?)` is unchanged.

## Subsystem / Capability-Area Allocation Verdict

**Pass, unchanged.**

## Reusable Owned Structures Verdict

**Pass, unchanged.**

## Shared Structure Tightness Verdict

**Pass.** `addresses` exists only where a reader is entitled to it.

## File Responsibility Mapping Verdict

**Pass.** Only PP and its tests change this round (D:117).

## Subsystem / Folder / File Placement Verdict

**Pass.** No new files.

## Removal / Decommission Completeness Verdict

**Pass.** The unchecked cast at PP:134 is removed. The request-ID branch's use of `noAddressAnswered` is removed.

## Legacy / Backward-Compatibility Verdict

**Pass.**

- An asking node of any version gets the pre-SR-036 body on the request-ID form.
- An older asking node ignores `addresses` on the grant form.
- An answering node that sends an unknown code loses only `addresses`.
- No dual path is added.

## Change / Refactor Safety Verdict

**Pass.** The change is confined to one branch at PP:302 and one validation at PP:134. The retry, the cancellation and the grant consumption (PP:303–306) are unchanged.

## Example Adequacy Verdict

**Pass.** D:49–60 gives both forms' bodies side by side.

## Design Walk Verdict

**Pass.** I repeated the walk at D:105–113 against the code:

| Walk | Reviewer result |
| --- | --- |
| Computer (grant) attempt 1 misses, attempt 2 answers | ✓ Grant valid (PP:291–296), 409 with `addresses`, retry on `refusedCode`, grant deleted once (PP:303–306). |
| Three misses | ✓ `COMPUTER_START_FAILED` with reasons. |
| Kept cancel / temporary removal | ✓ Unchanged from ARCH-REV-009. |
| One-click own-node pairing (grant) | ✓ Reasons are given. The owner issued the grant. |
| Request-ID pairing, or any party posting one | ✓ The exact fixed body, with no `addresses`, no reasons and no per-address log. The probe and its timing are pre-existing (FU-27-07). |
| Invalid, expired or other-node/machine grant | ✓ 403 at PP:294–295 before any probe. |
| Malformed or unknown-code entries | ✓ `addresses` is dropped; `refusedCode` and `message` are kept. |

## Material Premise Validation (Only When Needed)

### MP-27-16 — an unauthenticated party uses the request-ID form to learn about the node's internal addresses

- Basis: Contract. NRP:61–65 exempts `/rest/remote/pair` because "a grant or an outstanding request decides". The node's security posture does not grant open callers knowledge of the node's network.
- Path: any reachable caller → `POST /rest/remote/pair` with a well-formed identity and request ID → PP:297 → probe of up to 8 caller-chosen addresses → 409. At `ba5ed1d174` that 409 carries per-address reasons.
- Reachability: **Reachable** (CRR-007, by reading).
- Response: SR-037 removes the new disclosure. The pre-existing probe and its timing stay out of scope (FU-27-07).

MP-27-14 and MP-27-15 are carried from ARCH-REV-009.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

**Pass.**

## Findings

None open.

- AR27-012 is resolved: D:132 now reads "four source files".
- AR27-008…011 remain resolved.

## Review Scorecard

The categories the revision touches were re-scored (1, 2, 3, 7, 10, 11). The others are carried from ARCH-REV-009 at 10.

| # | Category | Score | Open finding IDs |
| --- | --- | ---: | --- |
| 1 | Use Cases And Behavior Basis | 10 | — |
| 2 | Data Contract And Persisted Data | 10 | — |
| 3 | Data-Flow Spines | 10 | — |
| 4 | Boundary Encapsulation | 10 (carried) | — |
| 5 | Ownership Overlap And Reuse | 10 | — |
| 6 | Dependency Graph | 10 (carried) | — |
| 7 | Interface Boundaries | 10 | — |
| 8 | Shared Structures | 10 (carried) | — |
| 9 | Owner-To-File Mapping | 10 | — |
| 10 | Removal And Legacy | 10 | — |
| 11 | Design Walk | 10 | — |

**110/11 = 10.0/10.**

## Classification

Pass; no failure classification. This round is Small and High risk, inside the Medium / High package.

## Recommended Recipient

The Implementation Engineer, through the pass route. Scope: PP and its tests only. Then a targeted code review of CR27-003 and C2, then the API/E2E retest. The Solution Designer gets an informational notice.

## Residual Risks

- FU-27-07 is pre-existing and recorded by the Solution Designer. An unauthenticated request-ID pair still makes the node probe up to 8 chosen addresses, and the answer's timing separates filtered from closed. It is sent at ticket exit.
- A 409 does not consume the grant (PP:303–306). The grant holder, which is owner-authorized, can therefore repeat probes for up to 10 minutes. This is accepted: the reasons go only to a party the owner trusted.
- The cause of RLY-02 is still unknown. The API/E2E plan is unchanged: rebuilt node images, RLY-02 at least five times with attempts and reasons recorded, then RLY-03…07.
- Delivery's doc sync should describe the form difference in remote_collaboration.md and computers.md.
- No live execution, merge or release is authorized here. The Mac parity check before merge stays in force. QR-001, the partial ACs and FU-27-01…07 stay open, as the handoff says.

Unproven on real Linux: writable folder under /mnt or /media.
Unproven on real Linux: folder under /opt.
Unproven on real Linux: folder under /tmp.
Unproven on real Linux: final-source linux-x64 release-pipeline server package and published Docker image.
Unproven on real Linux: packaged Linux desktop app (Electron).
Unproven on real Linux: SDK 0.4.1 metadata and unused mobile UI changes.

## Latest Authoritative Result

- Review Decision: Linux **ARCH-REV-010 / SR-037 · Pass**. This round is Small and High risk, inside the Medium / High package.
- Material-Premise Gate: **Pass**. MP-27-16 is Reachable and addressed; MP-27-14 and MP-27-15 are carried.
- Score: **10.0/10**, all categories 10. No open findings. AR27-012 is resolved.
