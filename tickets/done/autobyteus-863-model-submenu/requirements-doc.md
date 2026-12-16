# Requirements Document — autobyteus-863

## Document Status

- Status: `Approved`
- Current solution revision ID: `SR-003`
- Package identifier: `autobyteus-863-model-submenu`
- Request / ticket: autobyteus-863 "Fix Agent Configuration: Runs sidebar hides the model submenu" (Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`)
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`), on the founder's request
- Requirements owner: Solution Designer (software engineering team)
- Date: 2026-12-16
- Approved by and reference: SR-001: Solution Designer within the direction (user informed), reference: the Solution Designer's autobyteus-863 result message (2026-12-16). SR-002 (release, REQ-005): the user, in the Solution Designer's conversation, 2026-12-16: "please write the release for this ticket. We need to do release write the release in the requirement". This replaces the Task's "No release". DEC-004 (Beta): the user to the delivery engineer, 2026-12-16. SR-003 (DEC-005 option (b), fix forward as `v1.5.19-beta.1`, skip a 1.5.18 stable): the user to the delivery engineer, 2026-12-16, relayed verbatim: “let's do it like a 19 beta 1 ... let's go 19 beta 1 ... even though we haven't released the stable version for 18, let's do it. Because I think we can skip it for now.”
- Exact approved requirements baseline / solution revision: SR-002 (this document)
- Behavior-defining supplements and their approved versions: Product UI/UX spec of autobyteus-729, DC-08 with VIS-017 and VIS-018 (`/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/team-member-stop-729/ui-ux-spec.md`, design commit e068727a). Approved 2026-12-15 by the 729 Solution Designer in the founder's name, under the founder's rule that the Solution Designer approves UI design.

## Problem And Desired Outcome

- Problem: on desktop, with the Runs panel (left) and the Activity panel (right) open, a stopped Team member's Agent Configuration panel lets the user open the model menu and hover or click a runtime (e.g. "Codex App Server"). The runtime's models open in a side submenu that flips to the left of the menu and is clipped by the center panel, so it disappears behind the Runs panel. Model names are cut off ("ult reasoning: …") and most of the list cannot be read or clicked (founder screenshot).
- Affected actors or systems: the user editing a saved run's settings on desktop. The cause is the shared settings card, so every surface that uses it has the same problem.
- Desired outcome: in the run settings card, a runtime's models open in place inside the model menu, with a back step to the runtimes (Product DC-08). The full list is readable and selectable within the center panel at every window width, with no panel collapsed.
- Observable definition of success: in the reported layout and at narrower widths, every model of every runtime is fully visible inside the panel and can be chosen. Choosing one closes the menu and sets the model. Back returns to the runtimes. Escape or a click outside closes the menu without a change.

## Stakeholders, Actors, And Outcomes

| Actor / Stakeholder | Goal Or Responsibility | Required Outcome | Important Constraint |
| --- | --- | --- | --- |
| Founder / desktop user | Change a stopped member's (or agent's) model from Agent/Team Configuration | Sees and picks any model without collapsing panels, and gets the fix in a release | Immediate fix; released after finalization (REQ-005; was "no release" until SR-002) |
| autobyteus-729 team | Owns REQ-015 / AC-023 (the same fix, designed, not implemented) | One fix only; 729 does not duplicate the edit | 729 is in architecture re-review |

## Use Cases

| UC ID | Kind | Actor And Trigger | Steps -> Expected Outcome | Error And Refusal Outcomes | Status | Current Behavior (Evidence) | Desired Behavior | Validity And Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | User | Desktop user selects a stopped Team member in Runs; the panel shows Agent/Team Configuration; opens the Model menu | Choose a runtime row (hover, click, Enter or →) → the runtime's models replace the runtime list inside the same menu, headed "‹ <runtime>" → choose a model → menu closes, the card shows the new model and runtime, Save appears | A runtime that is unavailable stays not selectable (unchanged). A runtime whose models fail to load shows its retry state (unchanged) | Changed | The models open in a side flyout. When there is no room on the right, the flyout flips left and is clipped under the Runs panel (`ChatModelMenu.vue` `openSubmenu`; founder screenshot) | Models open in place (DC-08, VIS-017/018); fully visible and selectable | Supported Normal Scenario: founder report; Product DC-08 (finding F-4) |
| UC-002 | User | Same menu, runtime opened in place | Choose "‹ <runtime>" (or ←) → back to the runtime list. Escape or a click outside → menu closes, nothing changes | — | Changed | Flyout closes on ← | Back step returns to the list; dismissal unchanged | Supported Normal Scenario; DC-08 |
| UC-003 | User | The same settings card on its other surfaces: a stopped standalone agent's Agent Configuration (root card), the Team view of a Team run, the Org launch page, application launch profiles, the delegation launch row | Open the model menu, choose a runtime → models open in place | — | Changed | Side flyout (member rows inside a Team's member list and the failed-turn picker already open in place) | Same as UC-001 | Supported Normal Scenario; DC-08 says "in Settings"; the card is the same component |
| UC-004 | User | Model menu in a window narrower than 640px | Bottom sheet with drill-in | — | Passing through | `useAnchoredPopover` narrow → sheet + drill-in (ChatModelMenu.spec AC-005) | Same as current | Supported Normal Scenario |
| UC-005 | User | A running member's or a saved run's locked-runtime model menu (runtime fixed) | Search + that runtime's models in one list | — | Passing through | No runtime list, no flyout | Same as current | Supported Normal Scenario |
| UC-006 | User | New chat composer's and Model Routing setup's model menus | Side flyout as designed for those surfaces | — | Passing through | Unchanged by this ticket (see FU-001) | Same as current | Supported Normal Scenario |
| UC-007 | Operational | The user asks for this ticket to be released (2026-12-16); delivery engineer after finalization into `personal` | Finalize → checks before tagging (RELEASE.md) → cut the release of the kind the user chose (DEC-004) → watch the rollout → desktop installs offered the update contain the fix | A check before tagging or a release pipeline fails: no tag, or follow RELEASE.md Recovery; report it. No user answer on the kind: delivery asks at verification (RELEASE.md "Release Decision") | New | No current supported behavior for this ticket (Task said "No release") | Released per RELEASE.md | Supported Normal Scenario: the user's request; RELEASE.md Release Decision |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why It Is Not A Use Case | Evidence, Or What Would Settle It |
| --- | --- | --- | --- |
| Keep the side flyout in Settings and place it so it never clips (portal or fit check) | Technically Possible but Unsupported | Product DC-08 already decided drill-in for Settings; the task says use one fix | 729 ui-ux-spec DC-08 |

## Scope Guardrail (Mandatory)

### In Scope

UC-001, UC-002, UC-003: the run settings card's model menu opens a runtime's models in place on every surface that uses the card. This is exactly autobyteus-729 REQ-015 / AC-023, delivered here instead of in 729 (DEC-002).

UC-007: a release that carries this fix, cut after finalization per RELEASE.md (SR-002, the user's request).

### Out Of Scope

- The New chat composer's and Model Routing setup's model menus (side flyout kept; FU-001 records that the flyout's flip-left placement has no room check).
- Every other autobyteus-729 requirement, including REQ-016 (member Reset, DC-09).
- Releasing or deploying anything beyond what REQ-005 asks: no deployment to Docker nodes, no change to the release process. The release carries everything already merged on `personal` at tagging; holding back other teams' merged work is not in scope.

### Non-Goals

None.

### Preserved Behavior Boundary

UC-004, UC-005, UC-006. The menu's search, Recent/suggested rows, unavailable runtimes, keyboard navigation, the model choice's effect (runtime, model and model settings) and Save are unchanged.

### Prerequisites

None.

### Review Authority

- Every blocking `Design Impact` or implementation-correction finding must cite an approved requirement, acceptance criterion, or use-case ID that it protects.
- A finding that would introduce new product behavior, policy, threat model, migration obligation, compatibility promise, or operational contract is a `Requirement Gap`; it requires explicit user approval before becoming authoritative.
- An adjacent concern outside the approved boundary may be recorded as a non-blocking risk, recommendation, or follow-up.
- A downstream reviewer comment does not amend this requirements basis.

## Requirements

| Requirement ID | Requirement | Use-Case IDs | Priority / Criticality | Rationale | Feasibility Evidence | Source / Decision Reference |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | In the run settings card (desktop), choosing a runtime in the model menu opens that runtime's models in place inside the same menu, headed by a back step "‹ <runtime>", not as a side flyout. | UC-001, UC-003 | Must | The flyout is clipped under the Runs panel (founder report) | N/A (the drill-in already exists and is used by member rows and below 640px) | Task autobyteus-863; 729 REQ-015; Product DC-08 |
| REQ-002 | The opened menu, runtime list and model list stay inside the visible center panel at every window width where the panels are open, and every model can be scrolled to and chosen. | UC-001, UC-003 | Must | "readable and selectable … including at narrower widths" | N/A | Task autobyteus-863 |
| REQ-003 | The back step returns to the runtime list. Escape and a click outside close the menu without a change. Choosing a model closes the menu and applies it as today. | UC-002 | Must | "selection and dismissal" | N/A | Task autobyteus-863 |
| REQ-004 | The behaviors in the Preserved Behavior Boundary are unchanged. | UC-004, UC-005, UC-006 | Must | One narrow fix | N/A | DEC-001 |
| REQ-005 | After finalization into `personal`, the fix is released per RELEASE.md, as the kind the user chooses (DEC-004): a beta (`vX.Y.Z-beta.N`, generated notes) or a stable (`vX.Y.Z`, curated `release-notes.md` from this ticket). All checks before tagging pass, and the rollout is watched to its published artifacts. Recovery (SR-003, DEC-005): `v1.5.18-beta.5` stays as the recorded partial release (iOS rejected). The fix goes forward as `v1.5.19-beta.1` (`desktop-release.sh beta --base 1.5.19`), and there will be no `v1.5.18` stable. | UC-007 | Must | The user's request, 2026-12-16 | N/A | The user, SR-002; DEC-004 |

## Acceptance Criteria

| AC ID | Related REQ | UC | Preconditions / Trigger | Observable Expected Outcome | Alternate / Failure Outcome | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001 | UC-001, UC-003 | Run settings card with an editable runtime; open the model menu; hover a runtime row, then click it | Hover opens no side submenu (`chat-model-submenu` absent). Click shows `chat-model-drill-back` with the runtime's name and that runtime's model list in the same menu | — | Web unit test on RunSettingsCard (member/subject card and root card) |
| AC-002 | REQ-001, REQ-002 | UC-001 | Desktop browser, the reported layout: Runs and Activity panels open, a stopped Team member selected, Agent/Team Configuration open, window 1440×900 and a narrower width (e.g. 1024×768); open the model menu, open Codex App Server | The whole menu and every model name are inside the center panel (no part left of the center panel's left edge or under the Runs panel); the list scrolls to its last model | — | Browser probe with bounding-box assertions and screenshots in the ticket's `evidence/` |
| AC-003 | REQ-003 | UC-001, UC-002 | As AC-002; choose a model | The menu closes; the card shows the chosen model with Codex App Server; Save appears | — | Browser probe + unit test |
| AC-004 | REQ-003 | UC-002 | As AC-002; open a runtime, choose "‹ <runtime>"; then press Escape; then reopen and click outside | Back returns to the runtime list; Escape and outside click close the menu; the card's model is unchanged | — | Browser probe + unit test |
| AC-005 | REQ-004 | UC-004, UC-005, UC-006 | Existing tests for the narrow sheet, locked runtime menu, composer flyout | Pass unchanged | — | Existing web unit tests (ChatModelMenu specs, run-settings specs) |
| AC-006 | REQ-005 | UC-007 | The ticket is finalized into `personal` and the user has chosen the kind | A tag of that kind exists on a commit that contains the fix. The GitHub release and its desktop and server artifacts are published per RELEASE.md "Watching The Rollout". A stable release has this ticket's line in its curated notes. | A failed check before tagging: nothing is tagged, and the failure is reported. A failed pipeline: RELEASE.md Recovery, reported truthfully | Delivery's release/deployment report: version, tag, commit, checks before tagging, published assets. After SR-003: `v1.5.19-beta.1` contains the fix. Before tagging, the iOS marketing version 1.5.19 is above the App Store approved floor (`evidence/API-07-ios-floor.py`; confirm the current floor where possible). All four workflows succeed, including the iOS TestFlight upload. beta.5 is reported as partial; no tag is moved or deleted |

## UI, Interaction, And Experience Requirements

- Applicable: `Yes`
- Linked UI/UX or interaction supplement: Product UI/UX spec of autobyteus-729, DC-08 (`/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/team-member-stop-729/ui-ux-spec.md`)
- Linked runnable UI reference, separate design repository/root, UI/UX specification, and applicable support artifacts: design root `/Users/normy/autobyteus_org/autobyteus-web-design`, ticket `team-member-stop-729`, visual references VIS-017 (`visual-references/…/VIS-017-desktop-model-menu-runtimes.png`) and VIS-018 (`VIS-018-desktop-model-menu-drill-in.png`)
- Product ticket record and folder (externally owned): `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/team-member-stop-729/`
- Design repository revision or commit: e068727a
- UI/UX user-confirmation reference: approved 2026-12-15 by the 729 Solution Designer in the founder's name (ui-ux-spec line 11)
- Approved visual-reference baseline: VIS-017, VIS-018
- Normative visual and interaction details: menu below the model row with the runtime list (VIS-017); after choosing a runtime, a "‹ <runtime>" header with that runtime's models in the same menu (VIS-018). This is the existing drill-in look of `ChatModelMenu`.
- Explicitly illustrative fixture content or permitted implementation variation: runtime and model names, counts (ui-ux-spec "Allowed to vary")
- Required screens, states, transitions, feedback, responsive behavior, or accessibility outcomes: AC-001…AC-004; keyboard: → or Enter on a runtime opens it, ← or the back row returns (existing drill-in behavior)
- Product decisions that need the user: None

## Quality And Non-Functional Requirements

| Quality ID | Related IDs | Area | Measurable Requirement Or Constraint | Conditions / Scope | Verification Intent |
| --- | --- | --- | --- | --- | --- |
| QR-001 | REQ-003, AC-004 | Accessibility | Back step and model rows reachable by keyboard; focus stays in the menu | Run settings card | Existing ChatModelMenu drill-in keyboard tests + unit test |

## Data Continuity And Acceptable Loss

- Persisted or external data affected: `No`
- Data or state that must be preserved: N/A
- Loss, reset, rebuild, or regeneration that is acceptable: N/A
- Retention, privacy, compliance, volume, downtime, or operational constraints: N/A
- Unknowns requiring downstream investigation: None

## External Contracts And Dependencies

| Contract / Dependency | Required Behavior Or Constraint | Evidence / Authority | Uncertainty Or Risk |
| --- | --- | --- | --- |
| autobyteus-729 REQ-015 / AC-023 | Same change; one fix only | 729 requirements-doc REQ-015, design-spec file mapping | 729's branch must not re-apply it (DEC-002) |

## Supplemental Artifacts

| Artifact Path | Purpose | Related IDs | Status | Approval |
| --- | --- | --- | --- | --- |
| `/Users/normy/.autobyteus/server-data/projects/project_a1377344-25db-482a-97cc-ecfdb0fb495a/tasks/project_task_5b361175-94ec-414a-ae7e-6fd41e5b9bae/context/ctx_ac8afce92b74__ctx_783534f30eb0_image.png` | Founder's screenshot of the bug | UC-001, AC-002 | Evidence | N/A |
| 729 ui-ux-spec DC-08, VIS-017, VIS-018 | Normative look of the fix | REQ-001 | Approved (2026-12-15) | Approved in the founder's name |

## Assumptions

| ID | Assumption | Why | Validation | Status |
| --- | --- | --- | --- | --- |
| ASM-001 | The Product DC-08 decision for Settings also fits the card's other surfaces (Org launch, application profiles, delegation launch row) | The same card renders them; consistency | Visual check of one other surface in the probe | Open (validation) |

## Decisions

| Decision ID | Question | Why It Matters | Options / Evidence | Reasoning And Recommendation | Decision Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | Which fix? | Task: "use one fix only" | (a) the run settings card always opens models in place (729 REQ-015, Product DC-08). (b) Keep the flyout and add a room check, portal or flip-to-drill-in in `ChatModelMenu` | (a) is already designed and approved by Product for Settings. It reuses the drill-in that member rows and phones already use. It removes the clipping for every surface of the card and is a one-condition change. (b) would be a second, competing fix for the same surface. Recommend (a) | Solution Designer | Decided |
| DEC-002 | Who delivers it, 863 or 729? | No duplicate edits | 729 is Large/High in architecture re-review (SR-005), docs only; its designer run is not running, so it could not be asked directly | The founder wants it now and 729 is far from delivery. 863 delivers exactly REQ-015's change; 729 drops that edit after rebasing and only re-checks AC-023. PTM informed on 2026-12-16 and asked to comment on autobyteus-729 | Solution Designer (PTM informed) | Decided |
| DEC-003 | Does the composer's and Model Routing's flyout get the same treatment? | Same flyout code | It is outside the report and Product kept the flyout there | Out of scope; FU-001 | Solution Designer | Decided |
| DEC-004 | Which kind of release: beta or stable? | A release is hard to undo. A stable becomes "Latest" for every install; a beta reaches only installs with "Receive beta updates" on | The last tags are `v1.5.17` (stable) and `v1.5.18-beta.1`…`beta.4`. The next beta would be `v1.5.18-beta.5` (`scripts/release_versions.py next-beta`, 2026-12-16; delivery recomputes it at tagging) | This is a one-line UI fix in a running beta series, and the founder wants it fast. A beta ships it at once with generated notes. A stable would also ship everything else merged into 1.5.18 to every user, which is a bigger decision than this fix. Recommend **Beta**, unless the user wants it in a stable release now | User | Decided: **Beta**. The user answered "beta" to the delivery engineer on 2026-12-16 (release-deployment-report DR-002). `v1.5.18-beta.5` was published; its iOS upload was rejected (DEC-005) |
| DEC-005 | After `v1.5.18-beta.5`'s iOS upload was rejected, what completes REQ-005? | Apple closed the iOS 1.5.18 train: it had already approved 1.5.18 (errors 90186 and 90062, `evidence/DR-002-ios-upload.txt`). Every `1.5.18[-beta.N]` tag, and a `v1.5.18` stable, would be rejected again (code review CRR-001 F-001; API-07, API-08). Desktop, Android and Server of beta.5 published 30/30 assets and carry the fix | (a) Accept beta.5 as this ticket's release. The fix is desktop-only (phones already open models in place, UC-004), and it is out on desktop, Android and Server. iOS gets no TestFlight build from this ticket, which iOS testers don't need for this fix. The version-line move goes with FU-004 to the next release. (b) Fix forward now: cut `v1.5.19-beta.1` with `desktop-release.sh beta --base 1.5.19`. This moves the beta line to 1.5.19 and skips a `v1.5.18` stable (iOS could not take it anyway). All four workflows run again for a build that adds only the iOS upload | Recommend (a): the ticket's purpose (the founder gets the desktop fix) is met. (b) re-publishes everything to add only an iOS build of a fix that doesn't affect iOS. The 1.5.19 line is needed for the next release anyway; it is decided there, with FU-004. Choose (b) if iOS TestFlight testers should get the other merged changes now | User | Decided: **(b)**, `v1.5.19-beta.1`, skip a 1.5.18 stable. The user, 2026-12-16, relayed verbatim by the delivery engineer: “let's do it like a 19 beta 1 ... let's go 19 beta 1 ... even though we haven't released the stable version for 18, let's do it. Because I think we can skip it for now.” My recommendation (a) was not taken |

## Traceability

| Requirement ID | Use-Case IDs | Acceptance-Criteria IDs | Supplemental / Product Design Evidence |
| --- | --- | --- | --- |
| REQ-001 | UC-001, UC-003 | AC-001, AC-002 | DC-08, VIS-017, VIS-018; screenshot |
| REQ-002 | UC-001, UC-003 | AC-002 | screenshot |
| REQ-003 | UC-002 | AC-003, AC-004 | — |
| REQ-004 | UC-004, UC-005, UC-006 | AC-005 | — |
| REQ-005 | UC-007 | AC-006 | RELEASE.md; DEC-004 |

## Architecture Phase Input

- Approved use cases and product-level paths: UC-001…UC-003 (Agent/Team Configuration → RunSettingsCard → ChatModelMenu).
- Constraints: one fix (DEC-001/002); no change to composer and Model Routing menus.
- Decisions deferred to design: none material.
- Technical facts to verify: no existing test asserts a side flyout in the settings card; the drill-in stays inside the panel (`useMenuInBoundary`).
- Known risks: e2e probes that hover a runtime in Settings and expect a flyout (checked: they fall back to click).

## Readiness Check

### Content Ready For Approval

- Every use case listed with status and current/desired behavior: `Yes`
- Scope and non-goals clear: `Yes`
- Requirements and ACs testable and traceable: `Yes`
- Supported scenario basis with evidence; rejected scenarios recorded: `Yes`
- Product design evidence integrated consistently: `Yes`
- UI/UX approval and visual-reference basis recorded: `Yes`
- Assumptions and decisions visible with reasoning: `Yes`
- Content ready for approval: `Yes`
- Remaining content blocker: None

### Approved Basis Ready For Design

- Approval recorded: `Yes` (Solution Designer within the direction; user informed)
- Exact requirements and supplement approval basis recorded: `Yes`
- Approved requirements package ready for architecture design: `Yes`
- Remaining blocker: None
