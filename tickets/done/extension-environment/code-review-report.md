# Code Review Report

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md` (approved, SR-003)
- Investigation Notes Reviewed As Context: `investigation-notes.md`
- Solution Revision Record Reviewed As Context: `solution-revision-record.md`
- Design Spec Reviewed As Context: `design-spec.md`
- Supplemental Task Artifacts Reviewed As Context: `screens/card-states.png`
- Relevant Solution Revision IDs: SR-001, SR-002, SR-003
- Design Review Report Reviewed As Context: `design-review-report.md`
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: ARCH-REV-002 (Pass, 9.95)
- Implementation Handoff Reviewed As Context: `implementation-handoff.md`
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: IR-001
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-001`
- Current Review Round: 1
- Review Scope: `Full Review`
- Review Scope Evidence: first round
- Trigger: review request of the implementation engineer
- Prior Review Round Reviewed: none
- Latest Authoritative Round: 1
- Failure-origin and delivery fields: `N/A`

## Routing Classification Review

- Task size: `Medium`. Architectural risk: `High`. Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: right. The change extends the extension contract, which other repositories and released apps read.

## Review Scope

- Changed implementation and behavior reviewed: `requires.desktop` from the catalog entry to the refusal and the card, with Desktop Control's declaration.
- Files / areas reviewed: AutoByteus `a7fef927d4..c9f247fc65` (code `d1ac2769b7`, `576623eb15`), every changed server, web, test and document file; extensions `ae4dba9..c22e863`, all files.
- Explicit exclusions: none. The packaged app and a Windows archive cannot be reviewed from source (Residual Risks).

## Use Cases And Behavior Basis

- Approved requirements basis understood: where the user's desktop cannot run an extension, he sees it with the reason and without Install, instead of installing something that then says it does not work.
- Design spec's use cases and production paths verified against the implementation: yes, all twelve.
- Design review report and round confirmed: round 2, `Pass`.
- Behavior-basis status: `Confirmed`
- Changed or newly discovered behavior, if any: none
- Remaining material ambiguity, if any: none

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Or Newly Discovered Evidence |
| --- | --- | --- | --- |
| UC-001 | Confirmed | `list` → `host()` (`extension-manager.ts:133`, `:403`) → `userDesktopReader` → `itemOf` → `unavailableReason` → `unmetRequirement`: one named desktop fits → no reason → Install. With exactly the packaged app's variables the built reader answers GNOME 50.1 on Wayland (probe, part 1) | — |
| UC-002, UC-003 | Confirmed | `fits` compares name, session and version (`isAtLeast`, number by number) → `desktop`. Install and Update: `verifiedEntry` (`:425`) throws `EXTENSION_NOT_AVAILABLE` with `desktopRequirementText`. Card: `ExtensionCard.vue` → `extensionDesktopText` | — |
| UC-004 | Confirmed | no `XDG_CURRENT_DESKTOP` → `null` → `desktop`, "does not see a desktop" | — |
| UC-005 | Confirmed | `container` is decided before the requirements | — |
| UC-006 | Confirmed | an installed item keeps its state; `updateOf` (`:398`) offers no update; `update` refuses through `verifiedEntry`. Off and Remove do not ask the rule | — |
| UC-007 | Confirmed | no code; the released reader ignores the key (IMP-09) | — |
| UC-008 | Confirmed | `readRequirements`: another key or type → `unknown`; an unknown desktop form → `unknownDesktop`, used only when no known one fits → `newerAutoByteus` | — |
| UC-009 | Confirmed | extensions `extension-package.mjs`: `requires` in `DESCRIPTION_FIELDS`, strict `isRequires` | — |
| UC-010 | Confirmed | `application-required-extension-service.ts:18` and `extensionKit.ts`: every reason except `newerAutoByteus` is "not available" | — |
| UC-011 | Confirmed | no `requires` → `null` → no reason; not `linux-*` → no reason, after an unknown form | — |
| UC-012 | Confirmed | no desktop variables → as UC-004; `onWindows` (own window of the Windows app) names Windows | — |

## Supported Product Scenario And Reachability Gate

| Scenario ID | Related IDs | Kind | Actor / Initiator | Coherent Goal | Supported Entry Surface | Shape | Forward Production Path | Expected Outcome | Independent Evidence | Class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SC-1 | UC-001 to 006, 012 | User | Owner of a node | See and install what works on his computer | Settings → Extensions | Normal | as traced above | Install, or the reason | requirements, real GNOME runs (IMP-08) | Supported Normal |
| SC-2 | UC-008, UC-009 | Contract | Author of an extension | Declare what the extension needs, by the contract document | `extension.json`, `docs/modules/extensions.md` | Normal | document → pack check → catalog → node | The node refuses exactly where the extension does not work | DESIGN.md of the extensions repository: the contract is this document | Supported Normal |
| SC-3 | QR-001 | Contract | Engineering contract: a comment and a module document are true | A later change relies on them | `extension-manager.ts`, `extensions.md` | Normal | — | — | design principle 9; scorecard, category 8 | Supported Normal |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation | Scenario | Reality Check | Path / Consequence | Evidence | Disposition | Scope | Reason / Finding |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-1 | "One request never reads the desktop twice" is not so | SC-3 | Every Install does it | Install asks three times: `verifiedEntry`, then `item` twice. Harmless where the version is read, since it is kept | `evidence/code-review/CRR-001-reads-probe.txt`: "install: desktop asked 3x" | Promote | This ticket | CR-001 |
| C-2 | The contract document does not tell authors that only GNOME's version is read | SC-2 | An author of a KDE extension reads that `name` may be `KDE` and `minVersion` a number | The entry passes the pack check and is refused on every KDE | same file, part 3 | Promote | This ticket | CR-002 |
| C-3 | A `gnome-shell` that hangs slows Install by up to three times 5 s | SC-1 | GNOME runs, but its own program does not answer; nobody has shown this | — | — | Reject | — | Contrived |
| C-4 | `requires: null` reads as unknown | UC-011 | A catalog written by the pack tool never holds it; no production code reads a parsed entry again (searched) | — | callers of `readExtensionCatalogEntry` and `readDescription` | Reject | — | Not reachable; as designed |
| C-5 | A desktop that calls itself GNOME, with GNOME Shell also installed | UC-002 | Needs an old Budgie with GNOME beside it | Offered as before this ticket | DEC-004, known to the architecture review | Reject | — | Accepted there |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness | 1 | Pass | use-case table; IMP-03, IMP-08, IMP-09, IMP-12 | None |
| Matches approved supplemental artifacts | 1 | Pass | card texts in both languages equal `screens/card-states.png` and the requirements (IMP-10 pictures looked at) | None |
| Data contract followed | 2 | Pass | `requires` read once into one shape; `requiredDesktops` and `userDesktop` are the facts, the card makes the sentence | None |
| Persisted-data decision followed | 2 | Pass | optional field, no migration, one reader | None |
| Reusable owned structures | 2 | Pass | `ExtensionDesktop`, `UserDesktop` in one server file and one web types file | None |
| Shared-structure tightness | 2 | Pass | no field without a reader | None |
| Data-flow spine preserved | 3 | Pass | order contract → container → platform → requirements, as designed | None |
| Off-spine concern clarity | 3 | Pass | reading the desktop is passed in as a function | None |
| Task design health assessment preserved | 4 | Pass | no refactor needed, and none done | None |
| Ownership boundaries | 4 | Pass | one rule (`unavailableReason`), one reader (`user-desktop.ts`); Desktop Control keeps its own exact check | None |
| Existing capability reuse | 4 | Pass | none existed for the desktop | None |
| Repeated coordination ownership | 4 | Pass | list, update offer, Install and Update ask the same rule | None |
| No unjustified duplication | 4 | Pass — deviation recorded, reason holds | the refusal (server, English) and the card (web, translated) word the same facts, as for the other reasons | None |
| Empty indirection | 4 | Pass | — | None |
| Authoritative Boundary Rule | 4 | Pass | only the manager calls the reader; API and web use the list | None |
| Dependency graph | 5 | Pass | `evidence/code-review/CRR-001-module-graph.txt`: 7 new file edges, all inside the plan; no new module pair, two-way pairs 62/62, cycles unchanged | None |
| Visible dependencies | 5 | Pass | `readUserDesktop` and `runsInContainer` are required inputs; `process.env` is read in the composition only | None |
| Interface clarity | 6 | Pass | `notAvailableText(reason, entry, host)`; GraphQL fields added with clear nulls | None |
| Separation of concerns | 7 | Pass | domain file holds the reader of the field, the rule and its words; the program call is a service | None |
| File placement | 7 | Pass | — | None |
| Flat vs over-split | 7 | Pass | three new files, one job each | None |
| Naming and local readability | 8 | Fail (`Low`) | "User's desktop" is in the glossary and used throughout; CR-001, CR-002 | See findings |
| Patch-on-patch | 9 | Pass | — | None |
| Test scenarios and assertions clear | 11 | Pass | each acceptance criterion has a case that reaches its guard | None |
| Fixtures and helpers | 11 | Pass | one shared `test-extension-manager.ts` | None |
| No stale or duplicated tests | 11 | Pass | — | None |
| Tests changed outside the picked groups | 11 | Pass | `computer-engine-role.test.ts` (`computers`), `AgentExtensionsField.spec.ts` (`agent-definitions`), the interrupt probe (`conversation-view`): found by the plan's search, decided there and run (IMP-04, IMP-13) | None |
| Added tests in their folder, names right | 11 | Pass | four new files, all in `extensions` | None |
| Catalog entries and check | 11 | Pass | one folder line; check run on the branch: "3801 test files in 66 groups, 723 folder lines; OK" | None |
| API/E2E readiness | 11 | Pass | — | None |

## Source File Size And Structure Audit

| Source File | Before | After | `>500` | `>220` Delta | SoC / Ownership | Placement | Classification | Required Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `extensions/services/extension-manager.ts` | 495 | 494 | Pass | Pass | Pass | Pass | — | None |
| `extensions/domain/extension-requirements.ts` | 0 | 75 | Pass | Pass | Pass | Pass | — | None |
| `extensions/services/user-desktop.ts` | 0 | 38 | Pass | Pass | Pass | Pass | — | None |
| `extensions/domain/extension-{availability,description,item}.ts` | 36, 177, 110 | 43, 181, 119 | Pass | Pass | Pass | Pass | — | None |
| `compositions/extensions-composition.ts`, `api/graphql/types/extensions.ts` | 66, 141 | 73, 163 | Pass | Pass | Pass | Pass | — | None |
| web: `ExtensionCard.vue`, `ExtensionsManager.vue`, `utils/extensionDesktopText.ts` | 246, 184, 0 | 260, 184, 27 | Pass | Pass | Pass | Pass | — | None |
| web: types, query, `en` and `zh-CN` texts | 77, 50, 122, 122 | 88, 52, 130, 130 | Pass | Pass | Pass | Pass | — | None |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | Pass | no contract version, no second reader |
| No legacy old-behavior retention in changed scope | Pass | — |
| Dead code removed in the touched files and modules | Pass | — |

## Dead / Obsolete / Legacy Items Requiring Removal

None.

## Docs-Impact Verdict

- Docs impact: `Yes`, done in the change: `extensions.md`, web `settings.md`, `GLOSSARY.md`, `TEST-CATALOG.md`, the extensions `README.md`. Two sentences to correct: CR-001, CR-002.

## Additional Material Premise Validation

- MP-1 (the Windows app's node reaches the desktop rule): `Confirmed`. New or reclassified premises: `None`.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Runtime Correctness And Behavioral Fidelity` | 10 | |
| 2 | `Data Contract And Data-Model Tightness` | 10 | |
| 3 | `Data-Flow Spine Clarity And Preservation` | 10 | |
| 4 | `Ownership Clarity And Boundary Encapsulation` | 10 | |
| 5 | `Dependency Graph And Direction` | 10 | |
| 6 | `API / Interface / Query / Command Clarity` | 10 | |
| 7 | `Separation Of Concerns And File Placement` | 10 | |
| 8 | `Naming Quality And Local Readability` | 9.2 | CR-001, CR-002 |
| 9 | `No Backward-Compatibility / No Legacy Retention` | 10 | |
| 10 | `Cleanup Completeness` | 10 | |
| 11 | `Tests And API/E2E Readiness` | 10 | |

Overall: 9.9

## Findings

### CR-001 — A comment and a document sentence say one request reads the desktop once; Install reads it three times

- Severity `Low`, category 8. Protects: a true comment (SC-3, QR-001). Candidate C-1.
- Problem: `extension-manager.ts:402` says "Read once for one request and passed on, so one request never reads the desktop twice", and `extensions.md` ("The user's desktop") says "The list, Install and Update each read it once". `install` calls `verifiedEntry` (`:147`), `item` (`:148`) and `item` (`:156`), and each calls `host()`. `update` does the same. Behavior is right and QR-001 holds: GNOME's version is read once and kept. Only a reader of the code is misled.
- Required action: say what is true. For example the comment: "The facts the rule needs, read once for a whole list"; and in the document drop the last sentence, since the kept version is already described there. Do not pass the host through Install and Update for this.
- Classification and owner: `Local Fix`, implementation or documentation sync; does not block.

### CR-002 — The contract document does not say that a lowest version works for GNOME only

- Severity `Low`, category 8. Protects: UC-009, the author's contract (SC-2). Candidate C-2.
- Problem: "What the computer must have" in `extensions.md` names `KDE` as a possible `name` and `minVersion` as "left out for any", but the node reads no version except GNOME's (as designed). `{ "name": "KDE", "minVersion": "6" }` passes the pack check and is refused on every KDE: "works on KDE 6 or newer with Wayland. This computer runs KDE with Wayland." No listed extension does this.
- Required action: one sentence at `minVersion`: the node reads GNOME's version only, so another desktop with a `minVersion` never fits. No code change; the design's decision stays.
- Classification and owner: as CR-001.

## Follow-ups

- Follow-ups this review added: None. The three checks that are red on the base are already filed (implementation handoff, Known Risks).

## Classification

`Pass`; no classification applies. CR-001 and CR-002 are wording only and can be corrected with the next change or in the documentation sync.

## Recommended Recipient

- `/api_e2e_engineer`, then the informational notice to `/implementation_engineer`.

## Residual Risks

- Not run by anyone yet: `check-archive.sh` in a real release build (Windows archive), and the packaged new build. For the packaged app on Linux the risk is small: the running app's node has `XDG_CURRENT_DESKTOP`, `XDG_SESSION_TYPE` and a `PATH` with `gnome-shell`, and no library variables that would disturb it.
- KDE and X11 were given by variables, not by a real session. The two variables are the whole input there.
- Release order (delivery): AutoByteus beta, then the package tag `desktop-control-v2.0.1`, then `catalog.json`; then AC-012. Fetch `origin/personal` right before merging, because the Mac work changes the same contract. At this review it had nothing newer.

## Latest Authoritative Result

- Review Decision: `Pass`
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 9.9/10; category 8: 9.2 (CR-001, CR-002)
- Failure Origin: `N/A`
- Recommended Recipient: `/api_e2e_engineer`
- Notes: checks this review ran itself: the module graph, the reads probe on the built server, the test catalog check. Recorded checks were read, not repeated.
