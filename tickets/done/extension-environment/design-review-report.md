# Design Review Report: extensions say which environment they need (autobyteus-94)

`S/` is `autobyteus-server-ts/src/`, `W/` is `autobyteus-web/`, `X/` is the repository `autobyteus-extensions`.
"Measured" means run in this review (rounds 1 and 2), "read" means read in the code. Probes: `evidence/architecture-review/results.md`.

## Review Round Meta
- Upstream Requirements Doc: `requirements-doc.md`; Investigation Notes: `investigation-notes.md`; Solution Revision Record: `solution-revision-record.md`
- Reviewed Design Spec: `design-spec.md` (commit `86397f2d73`)
- Supplemental Task Artifacts Reviewed: `screens/card-states.png`, `evidence/prototype-results.md`, `evidence/prototype/`
- Relevant Solution Revision IDs: SR-001, SR-002, SR-003
- Architecture Review Revision Record: `architecture-review-revision-record.md`; current revision: `ARCH-REV-002`
- Current Review Round: 2. Trigger: SR-003, after ARCH-REV-001. Prior round: 1 (`Fail`). Latest authoritative round: 2
- Current-State Evidence Basis: code at `a7fef927d4` (still `origin/personal` after a fetch in round 2, 2026-12-26); `X/` `origin/main` `ae4dba9`

## Result In Short
**Pass, 9.95/10 overall.** All five findings of round 1 are resolved in the current documents. The Windows app's node is a
case of its own with a true text (AR-001). The user's desktop has its own word (AR-002). The host is read once per
request: three lists at the same time start one program, where one list started seven (AR-003, measured). The Windows archive check
and the missing dependency are in the plan (AR-004, AR-005). One `Low` finding on wording stays (AR-006).

## Routing Classification Review
- Task size `Medium`, architectural risk `High`; rationale reviewed: a field in the frozen contract, a larger GraphQL list.
- Independent Architecture Review required: `Yes`. User approval of the design: `Not required`, with the reason. No correction.

## Use Cases And Behavior Basis
- Overall Basis Status: `Confirmed`
- Approved intent: an extension says which desktop it needs; where the computer does not have it, it is listed without Install and says why.
- Existing behavior confirmed in code: one rule for list, Update offer and refusal (`extension-manager.ts:361, 402, 434`); the reader ignores unknown fields; `X/`'s checks compare only known fields.
- Scope guardrail: clear. Out of scope stays out.
- Every prospective blocking finding is traceable to an approved ID: `Yes`
- Remaining material ambiguity: none.
- Use cases missing from the design: none. UC-012 (the Windows app's node) was added.
- Statements opened: F-1, F-2, F-4, F-10, F-12, F-13, F-14 hold. F-3 and F-5 were run by the Solution Designer; F-5 was repeated on GNOME 50.1. The running app's node has no library path of the AppImage that could disturb `gnome-shell` (read from its environment). F-6 to F-9 were not repeated. F-15 to F-17 hold: `isWindowsOwnWindow` is true only in the Windows app's own window (`electronApplication.ts:179`, `windowNodeContextStore.ts:58`).

| UC ID | UC Status | Alignment With Intent | Trigger / Current-State Evidence | Spines And Outcome | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | Passing through | Pass | Pass | Pass (DS-001, DS-002) | Confirmed | None |
| UC-002, UC-003 | Changed | Pass | Pass | Pass (DS-001, DS-002, DS-004) | Confirmed | None |
| UC-004 | Changed | Pass | Pass | Pass (DS-001, DS-002) | Confirmed | None |
| UC-005 | Passing through | Pass | Pass | Pass, earlier in the rule | Confirmed | None |
| UC-006 | Changed (Update) | Pass | Pass | Pass: `verifiedEntry` refuses before the state is asked | Confirmed | None |
| UC-007 | Passing through | Pass | Pass (run by the Solution Designer) | Nothing to build | Confirmed | None |
| UC-008 | New | Pass | Pass (`DESIGN.md` rule 9) | Pass, all forms run | Confirmed | None |
| UC-009 | Changed | Pass | Pass | Pass (DS-003) | Confirmed | None |
| UC-010 | Passing through | Pass | Pass: also `headless-vpn-start.ts:101`, which reads only the state | Pass | Confirmed | None |
| UC-011 | Passing through | Pass | Pass | Pass, one read per request | Confirmed | None |
| UC-012 | Changed | Pass: no Install, as everywhere it does not fit | Pass (MP-1) | Pass (DS-001, DS-002), measured | Confirmed | None |

## Supplemental Artifact Coherence Verdict
| Artifact | Purpose | Linked | Complete | Consistent | Status Clear | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `screens/card-states.png` | Pass | Pass | Pass, with the Windows card | Pass: every text equals the requirements | Its status line still says SR-001 | AR-006 |
| `evidence/prototype-results.md`, `prototype/` | Pass | Pass | A sketch from before the review, and marked as one | Pass: the limit of its count is written there | Pass | None |

## Task Design Health Assessment Verdict
| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Present; cause explicit; refactor decision explicit and supported | Pass | One rule with a typed host already owns the decision | None |

## Data Contract Verdict
| Record / Message | Fields: Meaning, Writer, Reader | Identity, Lifecycle | Flows Walked, Examples | Checked Against Reality | Layers Follow It | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| `requires` in `extension.json` and the catalog | Pass | Pass | Pass, one example per case | Pass (15 cases repeated here) | Pass | Pass |
| The user's desktop (`UserDesktop`), in memory | Pass | Pass: the version kept once read, a failed read dropped | Pass | Pass | Pass | Pass |
| GraphQL `notAvailableReason`, `requiredDesktops`, `userDesktop` | Pass | Pass | Pass | N/A | Pass: the card reads the reason; `onWindows` only chooses the words | Pass |

## Persisted-Data Transition Verdict
| Stored Subject | Decision | Evidence Sufficient | Choice Proportionate | Migration Safety | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `state.json`, installed packages | Not Affected | Pass | Pass | N/A | Pass | An absent field reads as "needs nothing" |

## Spine Inventory Verdict
| Spine | Scope | Readable | Narrative | Facade Vs Owner | Naming | One Owner, Call Order | Off-Spine Off Main Line | Attached | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | Pass | Pass | Pass | Pass | Pass: `list` → `host()` once → each entry with that host | Pass | N/A | Pass |
| DS-002 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-003 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-004 | Bounded local | Pass | Pass | N/A | Pass | Pass: a running read is shared, a failed one dropped | Pass | Pass | Pass |

## Boundary Encapsulation Verdict
| Boundary | Entry Point | Internals Stay Internal | Bypass Controlled | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `ExtensionManager` | Pass | Pass | Pass | Pass | Pages and other modules reach it as today |
| `extension-availability.ts` | Pass | Pass | Pass | Pass | `unmetRequirement` is called only through it |

## Existing Capability / Subsystem Reuse Verdict
| Need | Checked | Decision Sound | New Piece Justified | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Which desktop the user is signed in to | Pass (own search: `XDG_CURRENT_DESKTOP`, `gnome-shell`: no holder) | Pass | Pass | Pass | `S/node-desktop/` holds another thing, and the names now differ |
| Whether this is the Windows app's own window | Pass | Pass | N/A | Pass | `windowNode.isWindowsOwnWindow`, used by the same page already |
| Joining names for the sentence | Pass | Pass | Pass | Pass | `W/utils/joinNames.ts` joins with "and" only; a second kind there would also do |

## Ownership Overlap Verdict
| Item | Owners | Design's Verdict | Holds | Problem |
| --- | --- | --- | --- | --- |
| Can it run here | `extension-availability.ts:25` | One owner | Pass | None |
| GNOME on Wayland | New rule; `X/desktop-control/server/index.mjs` `#checkReadiness` | Separate | Pass: catalog entry before Install against the session in use, with the exact portal | None |
| Form of `requires` | Node's reader; `checkDescription` | Separate | Pass, as for every field | None |
| The sentence | Refusal; card | Separate | Pass, as for the other reasons | None |
| The words | `GLOSSARY.md:265` node desktop, `:635` desktop session; the new "user's desktop" | One word each | Pass: "user's desktop" is used nowhere else in the sources | None |
| "This computer runs Windows." | `windowNodeContextStore` (the fact); `extensionDesktopText.ts` (the words) | In the text's inputs | Pass: it is used only when the reason is `desktop` and no desktop is seen; what fits stays with the node | None |

## Dependency Graph Verdict
Module graph of `a7fef927d4` with a TypeScript parser, type-only imports included: one cyclic group of 80 modules, 61 pairs
that import each other; `extensions` is in none and imports only `declared-agent-tools` and `distribution`. With the
design's edges all of this stays the same, and no file cycle touches `extensions/`.

The planned graph is explicit: `Pass`. Measured again with SR-003's files and edges: the same.

| Common Dependency Break | Added Or Extended? | Evidence | Cause And Move | Verdict |
| --- | --- | --- | --- | --- |
| A cycle between modules | No | Measured | | Pass |
| An edge back against a spine | No | | | Pass |
| A shared module depending on a feature | No | | | Pass |
| A boundary bypass | No | Forbidden rows in the design | | Pass |
| A hidden dependency | No | `readUserDesktop` is required and passed in | | Pass |
| An unused or a missing edge | No | The composition's type import has its row now | | Pass |

Claims about imports: `Pass`.

## Interface Boundary Verdict
| Interface | Subject | Singular | Identity | Generic Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `readRequirements`, `unmetRequirement`, `desktopRequirementText` | Pass | Pass | Pass | Low | Pass |
| `userDesktopReader`, `readUserDesktop` | Pass | Pass | Pass | Low | Pass |

Empty indirection check: `Pass`. The passed-in reader is a real boundary: a program and the environment.

## Subsystem / Capability-Area Allocation Verdict
| Area | Ownership Clear | Decision Sound | Right Spine Owners | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `S/extensions`, `W/`, `X/scripts` | Pass | Pass | Pass | Pass | |

## Reusable Owned Structures Verdict
| Structure | Evaluated | File Choice | Ownership | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Requirement and desktop types | Pass | Pass | Pass | Pass | One file, imports nothing |

## Shared Structure Tightness Verdict
| Structure | One Meaning | No Redundancy | Overlap Controlled | Core Vs Variant | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `ExtensionRequirements` | Pass | Pass | Pass | N/A | Pass | `unknown` and `unknownDesktop` lead to different answers |

Derived consumers listed: `Pass`, now with `docker/wsl/check-archive.sh`. Domain words: `Pass`, with a glossary entry.

## File Responsibility Mapping Verdict
| File | Singular | Right Owner | Re-Tightened | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| New and modified files of the inventory | Pass | Pass | N/A | Pass | `extension-manager.ts`: see Residual Risks |

## Subsystem / Folder / File Placement Verdict
| Path | Placement Clear | Folder Matches | Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `extensions/domain/extension-requirements.ts` | Pass | Pass | Low | Pass | |
| `extensions/services/user-desktop.ts` | Pass | Pass | Low | Pass | |

## Removal / Decommission Completeness Verdict
| Item | Named | Replacement | Scope Explicit | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Nothing is replaced | Pass | N/A | Pass | Pass | |

## Legacy / Backward-Compatibility Verdict
| Area | Compatibility Path | Clean-Cut | Verdict | Notes |
| --- | --- | --- | --- | --- |
| Older AutoByteus, newer catalog | No | N/A | Pass | The contract grows by an optional field, as rule 9 allows |

## Change / Refactor Safety Verdict
| Area | Sequence | Seams | Cleanup | Verdict |
| --- | --- | --- | --- | --- |
| Beta, package, catalog | Pass | Pass | Pass | `check-archive.sh` changes together with the rule |

## Example Adequacy Verdict
| Topic | Needed | Present | Bad Shape | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| One JSON example per case | Yes | Pass | N/A | Pass | |

## Design Walk Verdict
`Pass`. I walked every use case again through SR-003, and ran the list, Install and Update paths in a scratch copy:
- UC-012: the node answers `desktop` and `userDesktop: null` without starting a program. Its own window says "This computer runs Windows."; another computer's window shows the general sentence. Install is refused.
- QR-001: three lists at the same time start one program. A failed read is tried again by the next request.
- UC-006: the Update that needs another desktop is not offered and is refused with the reason.
- The archive check as planned gives no reason for the engine and `desktop` for an entry that needs GNOME.

## Material Premise Validation
### MP-1: the Windows app's node reaches the desktop rule
- Related requirement or contract: REQ-002, AC-013. Use cases: UC-012
- Initiating basis: `User`: the owner opens Settings → Extensions in the Windows app.
- Support evidence: `DESIGN.md:138`, `W/docs/electron_packaging.md:231`: the Windows app runs its node in its own WSL Linux and has no server for Windows.
- Forward path: `docker/wsl/check-archive.sh` asserts for that node `runsInContainer() === false` and the platform `linux-x64`. `autobyteus-wsl-start` strips every inherited variable and sets no `XDG_CURRENT_DESKTOP`. The Desktop Control entry (`linux-x64`, `every-node`) then passes the container and platform rules and reaches the desktop rule with `null`.
- Consequence: today Install is offered; after the change it is not (measured with the same facts)
- Reachability: `Reachable`. It drove AR-001; the requirements now cover it.

## Unresolved Approved-Behavior Or Current-State Gaps
| Item | Why It Matters | Required Action | Status |
| --- | --- | --- | --- |
| None | | | |

## Review Decision
`Pass`

## Findings

### AR-006: Three lines were left behind by the revision
- Type: `Design Impact`. Severity `Low` (how it is written), category 1. Protects: the package's consistency
- Scope status: `Within Approved Scope`. Changes approved behavior: `No`
- `investigation-notes.md:65` says that the picture is "Approved with SR-001"; the requirements approve the one of SR-003. `design-spec.md:9` names the findings "F-1 to F-14"; there are 17. In the design's Overlap Check, an empty line cuts the row "The words" off its table, so it is shown as plain text.
- Required update: correct the three lines when the documents are next touched. Nothing is built differently.
- Recipient: implementation, in passing

Resolved in this round: AR-001 to AR-005; how each was checked is in `architecture-review-revision-record.md`, ARCH-REV-002.

## Review Scorecard
| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 9.5 | AR-006 |
| 2 | Data Contract And Persisted Data | 10 (carried from ARCH-REV-001; the renamed record checked) | |
| 3 | Data-Flow Spines | 10 | |
| 4 | Boundary Encapsulation | 10 (carried from ARCH-REV-001) | |
| 5 | Ownership Overlap And Reuse | 10 | |
| 6 | Dependency Graph | 10 | |
| 7 | Interface Boundaries | 10 (carried from ARCH-REV-001) | |
| 8 | Shared Structures | 10 (carried from ARCH-REV-001) | |
| 9 | Owner-To-File Mapping | 10 (carried from ARCH-REV-001) | |
| 10 | Removal And Legacy | 10 (carried from ARCH-REV-001) | |
| 11 | Design Walk | 10 | |

Overall: 9.95/10.

## Classification
N/A (`Pass`)

## Recommended Recipient
Implementation Engineer

## Residual Risks
- **The name shown in a session such as `Budgie:GNOME`:** where GNOME Shell is installed too, the reader answers "GNOME <version>" although the user is in the other session. For Desktop Control the refusal stays right, because those sessions run on X11 (known, not run here); only the name in the text is wrong. AC-006 covers only the case without GNOME Shell.
- **`extension-manager.ts` has 536 lines**, over the 500-line limit already, and the design says it must not grow. My direct way of writing SR-003's shape added 4 lines, so the implementation has to win them back elsewhere in the file; code review will look at it.
- **"This computer" in a window of another node** means that node's computer. The existing pill and platform text already do this; not a finding.
- **The founder's word** for the package and the catalog (`X/RELEASE.md`): DEC-009 takes it from the user's standing word of 2026-12-24, which I found in the shared memory, and from the Task, which I have not seen.
- **`check-archive.sh` runs only in the release build.** I ran its planned calls, not the script in a real Windows archive. Its JavaScript part should be run once against the built server before the merge.
- GNOME 48 and 49 were never run with Desktop Control (R-1); the extension's own check stays.

## Latest Authoritative Result
- Review Decision: `Pass`
- Material-Premise Gate: `Pass` (MP-1 reachable)
- Score: 9.95/10; category 1: 9.5 (AR-006), all others 10
