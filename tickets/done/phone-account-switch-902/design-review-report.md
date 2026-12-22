# Design Review Report

`T/` is this ticket's folder, `W/` is `autobyteus-web/`, `S/` is `autobyteus-server-ts/src/`.

## Review Round Meta

- Upstream Requirements Doc: `T/requirements-doc.md` (SR-009)
- Upstream Investigation Notes: `T/investigation-notes.md`
- Upstream Solution Revision Record: `T/solution-revision-record.md`
- Reviewed Design Spec: `T/design-spec.md` (SR-010)
- Supplemental Task Artifacts Reviewed: final `ui-ux-spec.md` @ `e4da8253` with its three reference components; `T/ui-direction.md`; `T/evidence/design/*`; `T/follow-ups.md`
- Relevant Solution Revision IDs: `SR-007` to `SR-010`
- Architecture Review Revision Record: `T/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-002`
- Current Review Round: 2
- Trigger: SR-010, which answers AR-001 and AR-002. Only the difference was reviewed; the rest is carried from ARCH-REV-001 (same base, same requirements and UI)
- Prior Review Round Reviewed: 1 (ARCH-REV-001, Fail)
- Latest Authoritative Round: 2
- Current-State Evidence Basis: code at `e19bc82c07`; own checks in `T/evidence/architecture-review-001/results.txt` and `T/evidence/architecture-review-002/results.txt`

## Routing Classification Review

- Task size: `Medium`
- Architectural risk: `High`
- Classification rationale reviewed: the node's API changes, a switch stops every agent of a runtime, and the phone must state a result truthfully after a lost answer. All three hold.
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: None. The user's approval of the design is `Not required` by his standing rule.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`
- Approved requirements understood: see and switch the paired node's accounts by hand; nothing claimed that the node didn't say; #498's rules unchanged.
- Existing behavior confirmed: `useAccount` checks, writes, stops, then answers, with `changingAccount` up from before the first wait until just before the answer (`S/runtime-management/agent-runtimes/runtime-account-actions.ts`, `change`). A busy refusal comes only from that flag, so the approved "busy with another account change" is true whenever it is shown.
- Scope guardrail confirmed: Yes. Phone rights on the node are FU-902-01, not a finding.
- Every blocking `Design Impact` finding is traceable: `Yes`
- Remaining material ambiguity: None
- Use cases missing from the design: None
- Statements about existing code, opened: E-02, E-03, E-05, E-08 to E-11, E-14 and K-3's list hold.

| UC ID | UC Status | Alignment | Trigger And Evidence | Spines And Path | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | New | Pass | Pass | Pass | Confirmed | None |
| UC-002 | New | Pass | Pass | Pass | Confirmed | None |
| UC-003 | Passing through | Pass | Pass | Pass, unchanged | Confirmed | None |
| UC-004 | Changed | Pass | Pass | Pass | Confirmed | None |
| UC-005 | New | Pass | Pass | Pass; the note table covers every ending now | Confirmed | None |
| UC-006, UC-007 | New | Pass | Pass | Pass | Confirmed | None |
| UC-008 | New | Pass | Pass | Pass | Confirmed | None |

## Supplemental Artifact Coherence Verdict

| Artifact | Clear | Linked | Complete | Consistent | Status Clear | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `ui-ux-spec.md` | Pass | Pass | Pass | Pass | Pass | None |
| `ui-direction.md` | Pass | Pass | Pass | Pass, superseded | Pass | None |
| `evidence/design/*` | Pass | Pass | Pass: 16 cases, and the placement check | Pass | Pass | None |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Present for the posture | Pass | Feature, with one missing fact in the contract | None |
| Root cause explicit | Pass | `list()` hides `changingAccount` | None |
| Refactor decision explicit | Pass | DD-2, DD-6 and DD-9 | None |
| Decision supported | Pass | DD-2 and DD-6 have a second user now; DD-9 removes the cause of a cycle | None |

## Data Contract Verdict

| Record / Message | Fields | Identities, Lifecycle | Flows Walked | Checked Against Reality | Layers Follow | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| `AgentRuntime.accountChangeInProgress` | Pass | Pass | Pass | Pass: set and cleared around the whole change, a removal included | Pass | Pass |
| `AgentRuntime.key` on request | Pass | Pass | Pass | Pass: one caller of `toAgentRuntime`, prototype run | Pass | Pass |
| Query `AgentRuntimeAccounts` | Pass | Pass | Pass: just started, unreadable, relayed and Codex without sign-in can all be told apart | Pass (`RuntimeAccountReadings.list`, `mode`) | Pass | Pass |

The new field is needed: without it the control case ends with a wrong note. It says what the node does and leaves the decision to the reader.

## Persisted-Data Transition Verdict (When Applicable)

`N/A`: nothing is stored.

## Spine Inventory Verdict

| Spine ID | Scope | Readable | Narrative | Facade Vs Owner | Naming | One Owner Per Node | Off-Spine | Attached | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-002 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-003 | Return-Event | Pass | Pass | N/A | Pass | Pass | Pass | Pass | Pass |
| DS-004 | Bounded Local | Pass | Pass | N/A | Pass | Pass | Pass | Pass | Pass |
| DS-005 | Primary | Pass | Pass | N/A | Pass | Pass | Pass | N/A | Pass |

## Boundary Encapsulation Verdict

| Boundary / Owner | Entry Point | Internals Stay | Bypass Controlled | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `useMobileAccounts` | Pass | Pass | Pass | Pass | Components give it a runtime and an account, nothing else |
| `AgentRuntimeStatusService` | Pass | Pass | Pass | Pass | The resolver reads only `list()` and `readKey()` |

## Existing Capability / Subsystem Reuse Verdict

| Need | Checked | Decision Sound | New Piece Justified | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Account data on the client | Pass | Pass | Pass | Pass | `useAgentRuntimes` takes a lost answer for a failure and reads far more |
| Line meaning, names | Pass | Pass | N/A | Pass | — |
| Question sheet | Pass | Pass | Pass | Pass | See suggestion S-1 |

## Ownership Overlap Verdict

| Item | Owners | Design's Verdict | Holds | Problem |
| --- | --- | --- | --- | --- |
| Is the node reachable | `W/stores/mobileNodeSessionStore.ts` (credential check), `useMobileAccounts.link` | Separate owners | Pass | None: only the shell writes the store's outcome, and `checkStatus()` never changes `link`, so there is no loop |
| Result of a switch in words | `AgentRuntimeAccounts.vue` `noteLines`, phone note | Separate owners | Pass | None: two different sets of notes over shared text keys |
| A switch runs | `row.changingAccount`, the phone's pending switch | Separate owners | Pass | None |
| Line meaning and names | `AgentRuntimeAccounts.vue` `lookOf`, `tellsApart`, `nameOf` | One owner | Pass | None; the mapping follows it |
| Forgotten readings | `W/services/runContinuation/nodeRuntimeReading.ts` | One owner | Pass | None: a finished reading does not raise the version, so a card can't start itself again |

## Dependency Graph Verdict

Module graph: `scripts/module-cycles/check.mjs` at `e19bc82c07`, once as it is and once with the planned files and imports as stubs (`T/evidence/architecture-review-001/planned-imports.sh`). Pairs already in the area: `components/mobile` with its `applications`, `connection`, `newRun`, `runList` and `views`; `composables` with `composables/mobile`; `services/runContinuation` with `stores`; `components/conversation` with `segments`; on the server the parent folders with `graphql/types` and `agent-runtimes`.

The planned graph is explicit: `Pass`. The bar's edge, its 10 present users and the forbidden way back to the shell's folder are listed.

| Common Dependency Break | Added Or Extended | Evidence | Ownership Cause And Move | Verdict |
| --- | --- | --- | --- | --- |
| A cycle between modules | No; older pairs kept: FU-902-03 | With the bar in `common/`: 0 new pairs, exit 0 (run again by me) | The bar belongs to several screens and now has a folder of its own | Pass |
| An edge back against a spine | No | — | — | Pass |
| A shared module depending on a feature | No | `MobileScreenBar.vue` imports only `@iconify/vue` | — | Pass |
| A boundary bypass | No | — | — | Pass |
| A hidden dependency | No | `nodeRuntimeReadingVersion` replaces a module variable | — | Pass |
| An unused or missing edge | No | — | — | Pass |

At file level none of the planned edges closes a cycle. `components/mobile` → `components/settings`, and `composables/mobile` → `services/runContinuation`, are new edges inside folder groups that are cyclic already; I accept both, because `agentRuntimesPresentation.ts` imports only types and `nodeRuntimeReading.ts` nothing of the phone.

Claims about imports: `Pass`.

## Interface Boundary Verdict

| Interface | Subject | Singular | Identity | Generic Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `useMobileAccounts({ open, pageVisible })` | Pass | Pass | Pass | Low | Pass |
| `accountChangeInProgress` | Pass | Pass | Pass | Low | Pass |
| `accountLook`, `sharedEmailOrganization`, `accountName` | Pass | Pass | Pass | Low | Pass |
| `openAccounts()` | Pass | Pass | Pass | Low | Pass |
| `nodeRuntimeReadingVersion` | Pass | Pass | Pass | Low | Pass |

Empty indirection check: `Pass`

## Subsystem / Capability-Area Allocation Verdict

| Area | Ownership | Decision | Right Owners | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Server runtimes and GraphQL | Pass | Pass | Pass | Pass | — |
| `composables/mobile` | Pass | Pass | Pass | Pass | Keeping the settle rule in this one file is right: it needs the loop's state |
| `components/mobile/accounts` | Pass | Pass | Pass | Pass | — |
| Agent-runtime presentation, card | Pass | Pass | Pass | Pass | — |

## Reusable Owned Structures Verdict

| Structure | Evaluated | File Sound | Ownership | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Look and name of an account | Pass | Pass | Pass | Pass | — |
| Row type of the phone's query | Pass | Pass | Pass | Pass | A `Pick`, not a second row |

## Shared Structure Tightness Verdict

| Structure | One Meaning | No Redundancy | Overlap Controlled | Core Vs Variant | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `RuntimeAccountsStatus` | Pass | Pass | Pass | Pass | Pass | — |
| `accountLook` | Pass | Pass | Pass | Pass | Pass | Unknown result and first check are states of the phone's line, not of the account |

Derived consumers: `Pass`. One meaning per word: `Pass`.

## File Responsibility Mapping Verdict

| File | Singular | Right Owner | Re-Tightened | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| All rows of the Target mapping | Pass | Pass | Pass | Pass | — |

## Subsystem / Folder / File Placement Verdict

| Path | Clear | Matches Owner | Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `W/components/mobile/accounts/` | Pass | Pass | Low | Pass | — |
| `W/components/mobile/common/` | Pass | Pass | Low | Pass | Really shared, by eleven screens; "Must not contain: anything of one screen" keeps it so |
| Others | Pass | Pass | Low | Pass | — |

## Removal / Decommission Completeness Verdict

| Item | Named | Replacement | Scope | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| The plan's six rows | Pass | Pass | Pass | Pass | A search for the old names finds only the files K-3, the plan and the mapping name |

## Legacy / Backward-Compatibility Verdict

| Area | Exists | Clean Cut | Verdict | Notes |
| --- | --- | --- | --- | --- |
| Older nodes | No | Pass | Pass | The node serves the page |

## Change / Refactor Safety Verdict

| Area | Sequence | Seams | Cleanup | Verdict |
| --- | --- | --- | --- | --- |
| Six steps, the bar's move first | Pass | Pass | Pass | Pass |

## Example Adequacy Verdict

| Topic | Needed | Clear | Avoided Shape | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Lost answer; busy | Yes | Pass | Pass | Pass | — |

## Design Walk Verdict

`Pass`. Every use case walks through. The note table was played on 7 answers and 4 readings: each combination has a row, and a switch the node called done never reads as failed (`T/evidence/architecture-review-002/note-table.mjs`). Carried from round 1: every refusal; lost before and after the node acted; a hanging request; a long stop; the page hidden with a switch pending; leaving and coming back; two runtimes at once; a removal running; Phone access off; a rejected credential; Accounts opened from a card, from Applications and from an open application; reload.

## Material Premise Validation (Only When Needed)

### `MP-1` — a known, successful switch is settled by a reading that shows another account in use

- Related approved requirement: REQ-004, REQ-006
- Relevant use case(s): UC-002, UC-005, UC-008
- Initiating basis kind: `User`
- Independent trigger: UC-008, "after a switch made on either device"
- Support evidence: Switch on the phone's Accounts, then Switch on the desktop's Agent Runtimes page
- Forward path: he switches to B on the phone and puts it away while agents are being stopped. The node's answer arrives, but a hidden page reads nothing. At the desktop he switches to C. He opens the phone: the first reading settles the switch and shows C.
- Consequence: rule 3 settles; rule 4 now has its row, no note
- Reachability: `Reachable`
- Review consequence: AR-002, resolved in SR-010

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass`. The design is ready for implementation.

## Findings

AR-001 and AR-002 are resolved (see the revision record).

### AR-003 — Two lines of the design are behind its own change

- Type: `Design Impact`, wording only; severity `Low`; category 11
- Protects: UC-005
- Scope status: `Within Approved Scope`; changes approved behavior: `No`
- Problem: Terminology says "**Settled**: a note can be shown", but a settled switch can now have no note. The Supplemental Artifacts row for `evidence/design/*` doesn't name DD-9. The table and the evidence section are right, so what gets built doesn't change.
- Evidence: `T/design-spec.md`, lines 70 and 91
- Required update, in passing: "Settled: the phone knows the result; a note or none", and DD-9 in that row.
- Recipient: Implementation Engineer

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Use Cases And Behavior Basis` | 10, carried from ARCH-REV-001 | — |
| 2 | `Data Contract And Persisted Data` | 10, carried from ARCH-REV-001 | — |
| 3 | `Data-Flow Spines` | 10, carried from ARCH-REV-001 | — |
| 4 | `Boundary Encapsulation` | 10, carried from ARCH-REV-001 | — |
| 5 | `Ownership Overlap And Reuse` | 10, carried from ARCH-REV-001 | — |
| 6 | `Dependency Graph` | 10 | — |
| 7 | `Interface Boundaries` | 10, carried from ARCH-REV-001 | — |
| 8 | `Shared Structures` | 10, carried from ARCH-REV-001 | — |
| 9 | `Owner-To-File Mapping` | 10 | — |
| 10 | `Removal And Legacy` | 10, carried from ARCH-REV-001 | — |
| 11 | `Design Walk` | 9.5 | AR-003 |

- Overall: `9.95/10`

## Classification

`N/A` (Pass)

## Recommended Recipient

`/implementation_engineer`

## Residual Risks

None of these blocks; no answer is needed.

- FU-902-02: a Switch pressed in the first 50 to 500 ms of a check is refused with "Couldn't check" although the account is signed in. It was so before, on the desktop too. Nothing is switched or stopped.
- FU-902-03: the two-way folder pairs that exist already; three shared parts remain in the shell's folder.
- The three easy-to-miss points of round 1 are in the design's Guidance For Implementation.
- Suggestion S-1 (a shared frame for the confirmation sheets) is left out; the reason holds.
- Real accounts of all four providers are checked only with the user (R-2, K-5).

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall `9.95/10`; category 11: 9.5 (AR-003)
- Notes: implementation runs `pnpm check:module-cycles --ticket` on its own commits; the design's stubs show that 0 new pairs is reachable, not that the code has none.
