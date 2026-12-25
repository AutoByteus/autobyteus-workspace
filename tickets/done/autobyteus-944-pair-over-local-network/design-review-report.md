# Design Review Report

## Review Round Meta

- Upstream documents (this folder): `requirements-doc.md`, `investigation-notes.md`, `solution-revision-record.md`, `design-spec.md`, `solution-handoff.md`
- Supplemental task artifacts: None
- Relevant solution revisions: SR-003 (requirements and design), on SR-001 and SR-002
- Architecture review revision record: `architecture-review-revision-record.md`; current `ARCH-REV-002`
- Current review round: 2. Trigger: SR-003, the answer to ARCH-REV-001. Prior round reviewed: 1
- Latest authoritative round: 2
- Current-state evidence basis: worktree at `3060fe3960`, code read at the files cited. The cycle check and the `bonjour-service` probe are from round 1 (same base). No product build or test was run in either round.

Paths: S = `autobyteus-server-ts/src`, W = `autobyteus-web`.

## Routing Classification Review

- Task size `Medium`, architectural risk `High`: justified. The access code carries owner access and the route of peer pairing changes.
- Independent review required: `Yes`. User approval of the design: `Not required`, consistent with SR-003.

## Use Cases And Behavior Basis

- Overall basis status: `Confirmed`.
- Intended behavior understood: the network of the row or entry the owner acts on is used, both ways, with Tailscale still on.
- Scope guardrail: confirmed. SR-003 adds REQ-011 and DEC-007 and makes REQ-006 to REQ-008 more exact. All stay inside UC-001 to UC-008.
- Missing use cases: none. `NodeRow` starts one-click Pair in three places (`pairRow`, own `pairAgainRow`, `runFix`); a search for `pairDirect` and `request(` in W found no other.
- Statements about existing code, opened: F-11, F-12, F-13 hold.

| UC ID | Status | Alignment With Intent | Trigger And Evidence | Spine / Outcome Coherence | Review Status |
| --- | --- | --- | --- | --- | --- |
| UC-001 | Changed | Pass | Pass | Pass (DS-001, DS-007) | Confirmed |
| UC-002, UC-003 | Changed | Pass | Pass | Pass | Confirmed |
| UC-004 | Changed | Pass | Pass | Pass (DS-004) | Confirmed |
| UC-005, UC-006 | Changed | Pass | Pass | Pass | Confirmed |
| UC-007 | New | Pass | Pass | Pass | Confirmed |
| UC-008 | Changed | Pass | Pass | Pass; wording AR-007 | Confirmed |
| UC-009 to UC-011 | Passing through | Pass | Pass | Pass | Confirmed |

## Supplemental Artifact Coherence Verdict

None.

## Task Design Health Assessment Verdict

| Area | Result | Evidence |
| --- | --- | --- |
| Present, classified with evidence | Pass | Now also names the fact read past its owner (`reachableAddressFor`) |
| Refactor decision explicit and supported | Pass | Each list waits for the other today |

## Data Contract Verdict

| Record / Message | Fields: Meaning, Writer, Reader | Identities, Lifecycle | Flows Walked, Examples | Checked Against Real Readers | Verdict |
| --- | --- | --- | --- | --- | --- |
| Access code `abps_…` | Pass | Pass: the setup-code rule is limited to adding a node (DEC-007) | Pass | Pass (F-7) | Pass |
| `GET /rest/node-access/local-network` | Pass: each of the three answers decides one path | Pass | Pass | New | Pass |
| TXT `addresses` | Pass | Pass: a changed TXT replaces the known service (`browser.js`, `updateServiceTxt`) | Pass | Library read: a value is a plain string; 8 IPv4 addresses take at most 137 bytes of the 255 allowed | Pass |
| Socket answer `access-code` | Pass | Pass | Pass | Pass: the launcher reads only `address` | Pass |
| `foundOnPrivateNetwork`, `foundOnLocalNetwork` | Pass | Pass | Pass | Pass | Pass |

- The route needs no permission row: `routeAccessFor` gives an unlisted route to the owner only, so a phone gets 403. NAS-55 covers it.

## Persisted-Data Transition Verdict

`Not Affected`, confirmed: peer records and node entries already hold any address.

## Spine Inventory Verdict

| Spine | Readable, Narrative Clear | Governing Owner | Call Order | Attached | Verdict |
| --- | --- | --- | --- | --- | --- |
| DS-001, DS-002, DS-003, DS-006 | Pass | Pass | Pass | N/A | Pass |
| DS-004 | Pass | Pass: the connector decides the route, the dialog store holds the question | Pass: asked before the plan runs or opens, read again before the grant | N/A | Pass |
| DS-005 | Pass | Pass | Pass | Pass | Pass |
| DS-007 | Pass | Pass | Pass: the one-minute `sync` exists (`private-network-composition.ts`) | N/A | Pass |

## Boundary Encapsulation Verdict

| Boundary | Entry Point Clear | Internals Stay Internal | Bypass Controlled | Verdict |
| --- | --- | --- | --- | --- |
| `AccessCodeService`, `useAddWithAccessCode`, `PeerPairing` | Pass | Pass | Pass | Pass |
| `NetworkAdmission`, through `NodeAccess.localNetworkOf` | Pass | Pass: subnets stay inside; the page gets an answer, not prefixes | Pass | Pass |

## Existing Capability / Subsystem Reuse Verdict

All needs are met by existing owners (`ip-network.ts`, `NetworkAdmission`, `NodeNetworkService`, `LocalAllowPrompt.vue`): `Pass`. `localNetworkOf` belongs in admission: `localSubnets` keep this computer's address with the prefix (`parseIpNetwork`), and `matches` already decides for a client address.

## Ownership Overlap Verdict

| Item | Owners | Design's Verdict | Holds? |
| --- | --- | --- | --- |
| Once rule | `FoundNodes.list`, `localShown` | Removed | Pass |
| Accepts its local network | Admission | One owner; the composition and every pair prompt ask it | Pass |
| The visibility switch's rule | `NodeVisibility`, `LocalNetworkVisibility.vue` | Separate: whether the owner allowed it | Pass |
| Must a pair be allowed first | Plan and dialog store; a teammate's Pair again uses `needsLocalAllow` | One owner | Pass: that path never uses the connector, and reads the same answer |
| Local address shown, announced, in a code | `NodeNetworkService` | One owner | Pass |
| This node's local addresses | `NodeNetworkService`, candidate service | Separate | Pass |
| Route of a one-click Pair, address named by a code, pair state | As in the design | One owner each | Pass |

## Dependency Graph Verdict

- Tool: round 1's run of `scripts/module-cycles/check.mjs --base HEAD~1` on a clone at the same base: 0 new reciprocal folder pairs. It is still enough. SR-003 drops both planned web imports and keeps `server-address-candidate-service.ts -> ip-network.ts`, which was in that run. Every other new row of the Dependency Rules uses an import path between files or folders that already exists, or a constructor dependency. I compared the current imports of the files named; I did not run the tool again.
- The planned graph is explicit: `Pass`.

| Common Dependency Break | Added Or Extended? | Verdict |
| --- | --- | --- |
| Cycle, edge back against a spine, shared module depending on a feature | No | Pass |
| Boundary bypass, hidden dependency | No: the forbidden rows name the likely ones (announcer, pairing, connector) | Pass |
| Unused or missing edge | No | Pass |

## Interface Boundary Verdict

| Interface | Subject | Singular | Identity | Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `localNetworkOf(address)` | One address, seen from this node | Pass | Pass | Low | Pass |
| The two queries, `ownAddresses(toward)`, `add(code, { address })`, `foundPairKey` | Pass | Pass | Pass | Low | Pass |

Empty indirection: none added.

## Subsystem, Shared Structure, File And Placement Verdicts

| Item | Verdict | Notes |
| --- | --- | --- |
| Allocation, file responsibilities, placement | Pass | The new rows (admission, announcer, mDNS, composition, route, dialog store) match the owners |
| `accessCodeAddresses`, `foundPairKey`, `otherAddresses` | Pass | One owner each; `otherAddresses` never repeats `address` |
| Derived consumers | Pass | None missing |

## Removal And Legacy Verdict

`Pass`. The browser's `addressOf` and the synchronous prompt check are in the removal plan. The planned page classifier is gone from the design. No compatibility path is kept.

## Change Safety, Examples, Design Walk

- Change sequence, examples: `Pass`.
- Design walk, repeated for UC-004 through each of the three controls:

| Entry Address, Seen From The Window's Node | Answer | Result |
| --- | --- | --- |
| Another computer on its network, accepted or refused | `accepted` / `notAccepted` | Plain pair / asked first |
| This computer's own address (a container here) | `none` | Today's rule, no question |
| Window of a node in another home; loopback; Tailscale; a VPN range | `none` | Today's rule |
| Window of a node in a container, or in WSL without a local network | `none` | Today's rule |

- UC-008: typed first, pasted first, a second code, and a cleared field were walked. They hold by REQ-006; one sentence of the design does not (AR-007).

## Material Premise Validation

MP-001 to MP-004 of round 1 stay `Reachable`; the design now handles each. No new finding rests on an assumed scenario.

R-3 (two homes with the same network numbers, and the window of a node in the other one): the acceptance is right. It is rare, the node's identity is checked before anything is saved, and the owner has a way out.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass`

## Findings

### AR-007 — Low — Design Walk: "the address in the field" is not always the address used

- Protects: REQ-006 ("depends on the address that will be used"), UC-008. Within approved scope; approved behavior does not change.
- Problem: the Ownership Map says of `AddNodePanel` that "code read" and "join first" use the address in the field. The refusal text tells the owner to clear the field. With the field empty, the composable uses the code's default address, so the text and "join first" must use the default too. REQ-006 and the file mapping ("texts by the address used") already say it correctly.
- Required update: implementation follows REQ-006: the field's address, or the code's default when the field is empty. The sentence can be corrected in passing. Add the cleared field to the AC-009 test.
- Recipient: `/implementation_engineer`

## Review Scorecard

| # | Category | Score | Open findings |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 10 | - |
| 2 | Data Contract And Persisted Data | 10 | - |
| 3 | Data-Flow Spines | 10 | - |
| 4 | Boundary Encapsulation | 10 | - |
| 5 | Ownership Overlap And Reuse | 10 | - |
| 6 | Dependency Graph | 10 | - |
| 7 | Interface Boundaries | 10 | - |
| 8 | Shared Structures | 10 | - |
| 9 | Owner-To-File Mapping | 10 | - |
| 10 | Removal And Legacy | 10 | - |
| 11 | Design Walk | 9.5 | AR-007 |

Overall: 9.95 / 10. Pass bar: 9.5 in every category.

## Classification

N/A (Pass)

## Recommended Recipient

`/implementation_engineer`

## Residual Risks

- R-2 and R-3 of the investigation notes: accepted.
- A node on two different local networks shows one address, its best. A finder on the other network can type the second one, which the code names. Today is the same.
- Suggestion: `needsLocalAllow` becomes a request that can take 2 s for a name. Set the button busy before it, and let its failure reach the same error text as the pair itself.

## Latest Authoritative Result

- Review Decision: `Pass` (ARCH-REV-002, SR-003)
- Material-Premise Gate: `Pass`
- Score: 9.95; below 10: 11 (9.5, AR-007)
- Notes: AR-001 to AR-006 are resolved in the current documents. Nothing is built yet; the two-server tests are planned, not run.
