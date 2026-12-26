# Design Review Report: extensions say which environment they need (autobyteus-94)

`S/` is `autobyteus-server-ts/src/`, `W/` is `autobyteus-web/`, `X/` is the repository `autobyteus-extensions`.
"Measured" means run in this review, "read" means read in the code. Probes: `evidence/architecture-review/results.md`.

## Review Round Meta
- Upstream Requirements Doc: `requirements-doc.md`; Investigation Notes: `investigation-notes.md`; Solution Revision Record: `solution-revision-record.md`
- Reviewed Design Spec: `design-spec.md` (commit `2044263ad2`)
- Supplemental Task Artifacts Reviewed: `screens/card-states.png`, `evidence/prototype-results.md`, `evidence/prototype/`
- Relevant Solution Revision IDs: SR-001, SR-002
- Architecture Review Revision Record: `architecture-review-revision-record.md`; current revision: `ARCH-REV-001`
- Current Review Round: 1. Trigger: `Architecture Design Complete`. Prior round: none. Latest authoritative round: 1
- Current-State Evidence Basis: code at `a7fef927d4` (still `origin/personal` after a fetch, 2026-12-26); `X/` `origin/main` `ae4dba9`

## Result In Short
**Fail (Requirement Gap and Design Impact), 9.1/10 overall.** The core holds: the field `requires`, its rule for what
comes later, one availability rule with one more fact, no new contract version, and the strict check in `X/`. Four
contained points need a decision first: Windows, whose node is a Linux node (AR-001); a name the project already uses for
something else (AR-002); how often the version is read (AR-003, measured: 7 programs at once instead of one); and a
release check that calls the rule and is not in the plan (AR-004).

## Routing Classification Review
- Task size `Medium`, architectural risk `High`; rationale reviewed: a field in the frozen contract, a larger GraphQL list.
- Independent Architecture Review required: `Yes`. User approval of the design: `Not required`, with the reason. No correction.

## Use Cases And Behavior Basis
- Overall Basis Status: `Contradicted` in one point (AR-001), else confirmed
- Approved intent: an extension says which desktop it needs; where the computer does not have it, it is listed without Install and says why.
- Existing behavior confirmed in code: one rule for list, Update offer and refusal (`extension-manager.ts:361, 402, 434`); the reader ignores unknown fields; `X/`'s checks compare only known fields.
- Scope guardrail: clear. Out of scope stays out.
- Every prospective blocking finding is traceable to an approved ID: `Yes`
- Remaining material ambiguity: what the owner of a Windows computer sees (AR-001).
- Use cases missing from the design: the Windows app's own node (AR-001).
- Statements opened: F-1, F-2, F-4, F-10, F-12, F-13, F-14 hold. F-3 and F-5 were run by the Solution Designer; F-5 was repeated on GNOME 50.1. The running app's node has no library path of the AppImage that could disturb `gnome-shell` (read from its environment). F-6 to F-9 were not repeated.

| UC ID | UC Status | Alignment With Intent | Trigger / Current-State Evidence | Spines And Outcome | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | Passing through | Pass | Pass | Pass (DS-001, DS-002) | Confirmed | None |
| UC-002, UC-003 | Changed | Pass | Pass | Pass (DS-001, DS-002, DS-004) | Confirmed | None |
| UC-004 | Changed | Pass for servers | **Fail** for the Windows app's node | Not traced | Needs Correction | AR-001 |
| UC-005 | Passing through | Pass | Pass | Pass, earlier in the rule | Confirmed | None |
| UC-006 | Changed (Update) | Pass | Pass | Pass: `verifiedEntry` refuses before the state is asked | Confirmed | None |
| UC-007 | Passing through | Pass | Pass (run by the Solution Designer) | Nothing to build | Confirmed | None |
| UC-008 | New | Pass | Pass (`DESIGN.md` rule 9) | Pass, all forms run | Confirmed | None |
| UC-009 | Changed | Pass | Pass | Pass (DS-003) | Confirmed | None |
| UC-010 | Passing through | Pass | Pass: also `headless-vpn-start.ts:101`, which reads only the state | Pass | Confirmed | None |
| UC-011 | Passing through | Pass | Pass | Pass, but it pays for the reads (AR-003) | Confirmed | None |

## Supplemental Artifact Coherence Verdict
| Artifact | Purpose | Linked | Complete | Consistent | Status Clear | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `screens/card-states.png` | Pass | Pass | Pass, a Windows case only if AR-001 adds a text | Pass | Pass | See AR-001 |
| `evidence/prototype-results.md`, `prototype/` | Pass | Pass | The changes to the manager are not kept | Its "version read 1x" does not hold for the real program (AR-003) | Pass | See AR-003 |

## Task Design Health Assessment Verdict
| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Present; cause explicit; refactor decision explicit and supported | Pass | One rule with a typed host already owns the decision | None |

## Data Contract Verdict
| Record / Message | Fields: Meaning, Writer, Reader | Identity, Lifecycle | Flows Walked, Examples | Checked Against Reality | Layers Follow It | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| `requires` in `extension.json` and the catalog | Pass | Pass | Pass, one example per case | Pass (15 cases repeated here) | Pass | Pass |
| The node's desktop, in memory | Pass (its name: AR-002) | Pass | Pass | Pass | Pass (its reading: AR-003) | Pass |
| GraphQL `notAvailableReason`, `requiredDesktops`, `desktop` | Pass | Pass | Pass | N/A | Pass: the card reads the reason and decides nothing | Pass |

## Persisted-Data Transition Verdict
| Stored Subject | Decision | Evidence Sufficient | Choice Proportionate | Migration Safety | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `state.json`, installed packages | Not Affected | Pass | Pass | N/A | Pass | An absent field reads as "needs nothing" |

## Spine Inventory Verdict
| Spine | Scope | Readable | Narrative | Facade Vs Owner | Naming | One Owner, Call Order | Off-Spine Off Main Line | Attached | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | Pass | Pass | Pass | AR-002 | **Fail**: "for each entry `host()`" and "the list the same desktop" are two orders (AR-003) | Pass | N/A | Fail |
| DS-002 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-003 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-004 | Bounded local | Pass | Pass | N/A | AR-002 | Pass; what two reads at the same time do is open (AR-003) | Pass | Pass | Fail, under AR-003 |

## Boundary Encapsulation Verdict
| Boundary | Entry Point | Internals Stay Internal | Bypass Controlled | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `ExtensionManager` | Pass | Pass | Pass | Pass | Pages and other modules reach it as today |
| `extension-availability.ts` | Pass | Pass | Pass | Pass | `unmetRequirement` is called only through it |

## Existing Capability / Subsystem Reuse Verdict
| Need | Checked | Decision Sound | New Piece Justified | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Which desktop the user is signed in to | Pass (own search: `XDG_CURRENT_DESKTOP`, `gnome-shell`: no holder) | Pass | Pass | Pass | `S/node-desktop/` holds another thing with this name (AR-002) |
| Joining names for the sentence | Pass | Pass | Pass | Pass | `W/utils/joinNames.ts` joins with "and" only; a second kind there would also do |

## Ownership Overlap Verdict
| Item | Owners | Design's Verdict | Holds | Problem |
| --- | --- | --- | --- | --- |
| Can it run here | `extension-availability.ts:25` | One owner | Pass | None |
| GNOME on Wayland | New rule; `X/desktop-control/server/index.mjs` `#checkReadiness` | Separate | Pass: catalog entry before Install against the session in use, with the exact portal | None |
| Form of `requires` | Node's reader; `checkDescription` | Separate | Pass, as for every field | None |
| The sentence | Refusal; card | Separate | Pass, as for the other reasons | None |
| The words "node desktop" | `GLOSSARY.md:265`, `S/node-desktop/`; the new `NodeDesktop` | Not listed | **Fail** | AR-002 |

## Dependency Graph Verdict
Module graph of `a7fef927d4` with a TypeScript parser, type-only imports included: one cyclic group of 80 modules, 61 pairs
that import each other; `extensions` is in none and imports only `declared-agent-tools` and `distribution`. With the
design's edges all of this stays the same, and no file cycle touches `extensions/`.

The planned graph is explicit: `Pass`, but for one row (AR-005, `Low`).

| Common Dependency Break | Added Or Extended? | Evidence | Cause And Move | Verdict |
| --- | --- | --- | --- | --- |
| A cycle between modules | No | Measured | | Pass |
| An edge back against a spine | No | | | Pass |
| A shared module depending on a feature | No | | | Pass |
| A boundary bypass | No | Forbidden rows in the design | | Pass |
| A hidden dependency | No | `readDesktop` is required and passed in | | Pass |
| An unused or a missing edge | One row not written down | AR-005 | | Pass (`Low`) |

Claims about imports: `Pass`.

## Interface Boundary Verdict
| Interface | Subject | Singular | Identity | Generic Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `readRequirements`, `unmetRequirement`, `desktopRequirementText` | Pass | Pass | Pass | Low | Pass |
| `nodeDesktopReader`, `readDesktop` | Pass | Pass | Pass | Low | Pass |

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

Derived consumers listed: `Pass` in the server and the web app; the release's archive check is missing (AR-004).
Domain words: `Fail` (AR-002, counted in category 5).

## File Responsibility Mapping Verdict
| File | Singular | Right Owner | Re-Tightened | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| New and modified files of the inventory | Pass | Pass | N/A | Pass | `extension-manager.ts`: see Residual Risks |

## Subsystem / Folder / File Placement Verdict
| Path | Placement Clear | Folder Matches | Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `extensions/domain/extension-requirements.ts` | Pass | Pass | Low | Pass | |
| `extensions/services/node-desktop.ts` | Pass | Pass | Low | Pass | Its name is AR-002 |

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
| Beta, package, catalog | Pass | Pass | Pass | The beta's own build can stop on AR-004 |

## Example Adequacy Verdict
| Topic | Needed | Present | Bad Shape | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| One JSON example per case | Yes | Pass | N/A | Pass | |

## Design Walk Verdict
`Fail`. My walk agrees with the design's for UC-001 to 003 and 005 to 011. It found no path for the Windows app's node
(AR-001), more reads than QR-001 allows in DS-001 (AR-003), and a caller of the rule outside the inventory (AR-004).

## Material Premise Validation
### MP-1: the Windows app's node reaches the desktop rule
- Related requirement or contract: REQ-002, AC-010. Use cases: UC-004, UC-001
- Initiating basis: `User`: the owner opens Settings → Extensions in the Windows app.
- Support evidence: `DESIGN.md:138`, `W/docs/electron_packaging.md:231`: the Windows app runs its node in its own WSL Linux and has no server for Windows.
- Forward path: `docker/wsl/check-archive.sh` asserts for that node `runsInContainer() === false` and the platform `linux-x64`. `autobyteus-wsl-start` strips every inherited variable and sets no `XDG_CURRENT_DESKTOP`. The Desktop Control entry (`linux-x64`, `every-node`) then passes the container and platform rules and reaches the desktop rule with `null`.
- Consequence: today Install is offered; after the change the card says "AutoByteus runs here without a desktop." (measured with the same facts)
- Reachability: `Reachable`. Drives AR-001.

Not used for a finding: a version read that fails for one entry and succeeds for the next in the same list. The card would
contradict itself, but nothing in normal use makes the program fail for a moment. AR-003's fix removes it anyway.

## Unresolved Approved-Behavior Or Current-State Gaps
| Item | Why It Matters | Required Action | Status |
| --- | --- | --- | --- |
| Windows (AR-001) | The approved criterion and the design's result contradict each other | Solution Designer decides, within the direction or with the user | Open |

## Review Decision
`Fail`

## Findings

### AR-001: On Windows the node is a Linux node, so "as today" is not what happens
- Type: `Requirement Gap`. Severity `High` (an open Requirement Gap), category 1. Protects: AC-010, REQ-002, REQ-003, UC-004
- Scope status: `Requirement Gap — User Approval Required`, in the form this ticket uses: the Solution Designer may decide within the user's direction. Changes approved behavior: `Yes`, AC-010
- Problem: AC-010, DEC-007 and QR-001 say that nothing changes on Windows. The Windows app has no Windows server; its node is `linux-x64` in WSL, not in a container, without desktop variables (MP-1). There the design turns Install into "Not available on this computer". That fits REQ-002, but contradicts AC-010, and a test that uses `win32-x64` for "Windows" would pass and hide it.
- The reason shown is also untrue there: "AutoByteus runs here without a desktop." That Linux runs an Xfce desktop, which the app itself opens for the user (`W/components/settings/sharedFolders/YourAutoByteusRow.vue`; `autobyteus-server-ts/docs/modules/node_desktop.md`).
- Evidence: MP-1; `results.md`.
- Required update: name the Windows app's node as a case of its own in the requirements, decide its outcome and its text, and correct AC-010, DEC-007 and QR-001, with a criterion that uses that node's real facts. Then follow it in the design's table of cases, the contract table ("On macOS and Windows it says nothing") and the walk.
- Proportionate: probably one row, one text and one test. If the general sentence can be worded so that it is true for a server and for Windows, no second text is needed.
- Recipient: Solution Designer

### AR-002: "Node desktop" already means something else
- Type: `Design Impact`. Severity `Medium`, category 5 (a word with two meanings). Protects: REQ-003, UC-005; `DESIGN.md`, Domain vocabulary
- Scope status: `Within Approved Scope`. Changes approved behavior: `No`
- Problem: `GLOSSARY.md:265` defines **node desktop** as the virtual desktop inside a Docker node and says it is "not the user's own screen"; `GLOSSARY.md:631` says that Desktop Control is not about the node desktop. It has its own module `S/node-desktop/`, the rule `resolveNodeDesktop(env)`, routes, and a document. The design calls the opposite thing, the desktop session the user is signed in to, `NodeDesktop`, `NodeDesktopGql`, `nodeDesktopReader` and `services/node-desktop.ts`. A Docker node then has a node desktop and at the same time `NodeDesktop = null`.
- Required update: give the user's desktop session a word of its own, use it in the types, the file, the GraphQL type and the design's text, and add it to `GLOSSARY.md` (a row in the inventory), with "not the node desktop". The contract's `requires.desktop` can stay.
- Proportionate: names only, before the first line is written; the GraphQL name is costly to change later.
- Recipient: Solution Designer

### AR-003: The desktop is read once for each entry, not once
- Type: `Design Impact`. Severity `Medium`, category 3. Protects: QR-001, UC-001, UC-011
- Scope status: `Within Approved Scope`. Changes approved behavior: `No`
- Problem: DS-001 asks `host()` for each entry; `list` works on all entries at the same time, and the version is remembered only after the first read has ended. QR-001 allows one short program call per node run. Measured with a call that takes 30 ms, as the real one does: the first list starts 7 programs at once on GNOME. Where a desktop calls itself GNOME and has no GNOME Shell, every list starts 8, and the open page asks for the list every 1 to 4 seconds. The ticket's prototype showed "1x" because its stand-in answered at once.
- The Ownership Map says that the manager "hands the list the same desktop"; with a read for each entry nothing guarantees that.
- Required update: `ExtensionManager` reads its host once at the start of each request (`list`, `item`, `verifiedEntry`) and passes it to `itemOf` and `updateOf`, and the list's `desktop` is that same value. The reader keeps a read that is still running, so requests at the same time share it; a failed one is dropped, as REQ-004 wants. State both in DS-001 and DS-004, and count the calls in a test whose stand-in takes time.
- Proportionate: less code than planned: `updateOf` stays synchronous.
- Recipient: Solution Designer

### AR-004: The Windows archive check calls the rule and is not in the plan
- Type: `Design Impact`. Severity `Medium`, category 11 (the inventory does not cover the area). Protects: REQ-009
- Scope status: `Within Approved Scope`. Changes approved behavior: `No`
- Problem: `autobyteus-server-ts/docker/wsl/check-archive.sh:41-46` imports the built `unavailableReason` and calls it with an entry that has only `provides`, `contractVersion` and `platforms`, and a host without `desktop`. The new rule reads `entry.requires`, which is `undefined` there, not `null`. No type check sees this script; it runs only on the release worker (`scripts/release/build-wsl-archive.sh:23`). Written as `entry.requires === null`, which the planned type suggests, the rule throws there (measured) and the beta's Windows build stops.
- Required update: add the script to the inventory as Modify: its entry and host carry the new fields (`requires: null`, no desktop). It can also check the Windows case of AR-001 with the real archive, since it already holds that node's facts.
- Proportionate: one line, against a release that fails late.
- Recipient: Solution Designer

### AR-005: One dependency is not listed
- Type: `Design Impact`. Severity `Low`, category 6. Protects: the planned graph
- Scope status: `Within Approved Scope`. Changes approved behavior: `No`
- `composeExtensions` takes `readDesktop: () => Promise<NodeDesktop | null>`, so `extensions-composition.ts` imports the type from `extension-requirements.ts`. The table lists only its edge to the reader. Add the row.

## Review Scorecard
| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 7 | AR-001 |
| 2 | Data Contract And Persisted Data | 10 | |
| 3 | Data-Flow Spines | 8 | AR-003 |
| 4 | Boundary Encapsulation | 10 | |
| 5 | Ownership Overlap And Reuse | 8 | AR-002 |
| 6 | Dependency Graph | 9.5 | AR-005 |
| 7 | Interface Boundaries | 10 | |
| 8 | Shared Structures | 10 | |
| 9 | Owner-To-File Mapping | 10 | |
| 10 | Removal And Legacy | 10 | |
| 11 | Design Walk | 8 | AR-004 |

Overall: 9.1/10.

## Classification
`Requirement Gap` (AR-001) and `Design Impact` (AR-002 to AR-005)

## Recommended Recipient
Solution Designer

## Residual Risks
- **The name shown in a session such as `Budgie:GNOME`:** where GNOME Shell is installed too, the reader answers "GNOME <version>" although the user is in the other session. For Desktop Control the refusal stays right, because those sessions run on X11 (known, not run here); only the name in the text is wrong. AC-006 covers only the case without GNOME Shell.
- **`extension-manager.ts` has 536 lines**, over the 500-line limit already. With AR-003's shape it need not grow; code review will look at it.
- **"This computer" in a window of another node** means that node's computer. The existing pill and platform text already do this; not a finding.
- **The founder's word:** `X/RELEASE.md` wants it for the package and for the catalog. The requirements take it from the Task, which I have not seen. Delivery should have it in writing before publishing.
- GNOME 48 and 49 were never run with Desktop Control (R-1); the extension's own check stays.

## Latest Authoritative Result
- Review Decision: `Fail`
- Material-Premise Gate: `Pass` (MP-1 reachable)
- Score: 9.1/10; category 1: 7 (AR-001), 3: 8 (AR-003), 5: 8 (AR-002), 6: 9.5 (AR-005), 11: 8 (AR-004)
