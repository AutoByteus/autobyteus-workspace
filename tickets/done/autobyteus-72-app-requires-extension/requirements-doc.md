# Requirements Document

## Document Status

- Status: `Approved`
- Current solution revision ID: `SR-002`
- Package identifier: autobyteus-72 (part of autobyteus-28)
- Request / ticket: "An application can require an extension", Project `project_de48ed0e-f4a2-43d7-b22a-4c162c9b1dda`
- Requested by: Project Task Manager, run `project_task_manager_cc9f793c7e8c4d0ab0f38c5097b48805`
- Requirements owner: Solution Designer
- Date: 2026-12-25
- Approved by and reference: `Solution Designer within the direction (user informed)`. The user approved the plan on 2026-12-25 ("first we need to make the application support require something … on the configuration page … the UI has to help the user, you need to go there and install the extension … I agree with your plan"). The page picture and these decisions were shown to him in the conversation with SR-001.
- Exact approved requirements baseline: SR-002 (SR-001 plus the case "needs a newer AutoByteus" and the window of another node, ARCH-REV-001 AR-001, AR-002; within the direction, user informed)
- Behavior-defining supplements: `ui/configuration-page-mock.png` (layout and texts of the notice)

## Problem And Desired Outcome

- Problem: an application whose agents need an extension of the computer (for example Computer Engine, to create computers) cannot say so. The user enters it, starts work, and the agent fails later with a tool refusal.
- Affected actors: users of any such application; application developers.
- Desired outcome: the application names the extensions it requires in `application.json`; its configuration page says what is missing and takes the user to installing it; the rest of the application stays usable.
- Observable success: with Computer Engine not installed, the page of an application that requires it says so with a link that opens Settings at Computer Engine's card; once it is installed and on, the notice is gone.

## Use Cases

| UC ID | Kind | Actor And Trigger | Steps -> Expected Outcome | Error And Refusal Outcomes | Status | Current Behavior (Evidence) | Desired Behavior | Validity And Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | Contract | Developer writes `requiredExtensions` in `application.json`, runs `validate`, `pack` or `dev` | A valid list of extension ids is accepted; the package runs | An invalid list (not an array, an entry that is not a non-empty text, a duplicate) fails `validate` and `pack` and refuses the application at import, naming the field | New | No current supported behavior: an unknown key is refused (`application-manifest.ts:209`) | As the steps | Supported Normal Scenario: the Task; same way as `configurationFields` |
| UC-002 | User | User opens the application's configuration page in the desktop app, an extension it requires is missing | The page says which extension and what is missing (not installed, off, not ready) with a link; the link opens Settings → Extensions with that extension's card in view; the user installs or turns it on there and comes back: the notice is gone | The status cannot be read: the page works as without the notice. No version for this computer: the page says so, without a link. The extension needs a newer AutoByteus: the page says so and links to updating it. In a desktop window that shows another node, the words name that node and the links work for it | New | The page knows nothing of extensions (`ApplicationLaunchSetupPanel.vue`); the link opens only an installed extension (`ExtensionsManager.vue` `watch(wantedState)`) | As the steps | Supported Normal Scenario: the user's words, 2026-12-25 |
| UC-003 | User | User presses Enter while a required extension is missing | The application opens; what does not need the extension works | The agent's own refusal (for example `create_computer`) stays as today | New | No current supported behavior | Entering is never blocked by a missing extension | Supported Normal Scenario: told to the user and agreed |
| UC-004 | User | User opens Configure inside the running application | The same notice as UC-002 | As UC-002 | New | Same panel, no notice | As the steps | Supported Normal Scenario: the panel is the same component |
| UC-005 | User | User opens the application's Configure on a paired phone | The same notice; it says to install or turn it on, on the computer; no link | As UC-002 | New | Phone Configure shows only the readiness notice | As the steps | Supported Normal Scenario: phones configure applications (autobyteus-781) |
| UC-006 | Contract | The application's own page asks which of its required extensions are ready | It gets each one's name and state and can say it at the button that needs it | An application without `requiredExtensions` gets an empty list. In the standalone host every one is `notAvailable`. A failed read rejects | New | No current supported behavior; a page sees only its computers | As the steps | Supported Normal Scenario: the open question of the Task; needed so that "the rest works" stays understandable |
| UC-007 | User | Configuration page of an application without `requiredExtensions`; the readiness notice ("can't run yet"), Enter's gate, Save | Unchanged | Unchanged | Passing through | `ApplicationShell.vue`, `applicationSetupGate.ts` | Same as current | Supported Normal Scenario |
| UC-008 | User | Existing links to Settings → Extensions with `extension=` (Computers panel, phone set-up, private network, Windows first start) | An installed extension's settings open; Computer Engine's Shared folders come into view when shown | Unchanged | Passing through | `ExtensionsManager.vue`, `ComputersPanel.vue:70` | Same as current | Supported Normal Scenario |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why It Is Not A Use Case | Evidence |
| --- | --- | --- | --- |
| Requiring a version of an extension | Technically Possible but Unsupported | Nothing would read it: an extension's actions stay compatible, the catalog offers one version | `extension-contract` rules in DESIGN.md rule 9 |
| Installing the extension from the application's page | Unsupported | Install, its progress, size and warnings belong to the extension's card; the user asked to be taken there | User, 2026-12-25 |
| Requiring other things (a program, a runtime) | Unsupported | Runtimes have the readiness notice; nothing else was asked | Task text |

## Scope Guardrail (Mandatory)

### In Scope

UC-001 to UC-006, for any extension and any application. The sample `applications/computer-desk` declares Computer Engine, since its agent creates computers.

### Out Of Scope

- The signed application listing (FU-001), the application cards and the install dialog.
- Any change to an extension, to the extension contract or to `create_computer`'s own refusals.
- Any one application's use of the feature beyond the sample.

### Non-Goals

- Following an install live on the configuration page: Settings does that; the page reads again when it is opened and on Check again.

### Preserved Behavior Boundary

UC-007, UC-008. Launches, Enter's gate and package updates never depend on extensions.

### Prerequisites

None.

### Review Authority

As the template: a blocking finding cites an approved requirement, criterion or use case; new behavior is a `Requirement Gap`.

## Requirements

| ID | Requirement | Use-Case IDs | Priority | Rationale | Feasibility Evidence | Source |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | `application.json` may name the extensions the application requires, by extension id; a wrong declaration is refused with the field's name by the devkit and by the node alike | UC-001 | High | One declaration, checked before publishing | N/A | Task |
| REQ-002 | The configuration page, the in-application Configure panel and the phone's Configure say which required extension is missing and why: not installed, turned off, not ready, needs a newer AutoByteus, or not available on this computer. It names the node instead of "this computer" when the screen shows another one. Nothing is shown when all are ready | UC-002, UC-004, UC-005 | High | The user must know what to do first | Probe: every state read from the real extension manager | User, Task |
| REQ-003 | In the desktop app the notice links to that extension in Settings → Extensions, with its card in view, also when it is not installed. One that needs a newer AutoByteus links to updating AutoByteus instead. No link for one that is not available here; none on the phone | UC-002, UC-004, UC-005, UC-008 | High | "you need to go there and install the extension" | N/A | User |
| REQ-004 | A missing extension never blocks entering, launching or updating the application | UC-003, UC-007 | High | The rest should still work | N/A | DEC-001 |
| REQ-005 | The application's own page can read its required extensions with id, name (and its translations) and state | UC-006 | Medium | The page can say it at the place that needs it | Pattern in use: `computers.list()` | DEC-002 |
| REQ-006 | A failed status read never harms the page | UC-002 | High | It is additional information | N/A | Design judgement |
| REQ-007 | Documented for application developers | UC-001, UC-006 | High | The Task's done condition | N/A | Task |

## Acceptance Criteria

| ID | REQ | UC | Preconditions / Trigger | Observable Expected Outcome | Alternate Or Failure Outcome | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001 | UC-001 | `"requiredExtensions": ["computer-engine"]` | `validate` and `pack` pass; the node lists the application | — | Devkit and server tests |
| AC-002 | REQ-001 | UC-001 | Not an array; `""` or a number; the same id twice | `validate` and `pack` fail and the node refuses the application, each naming `requiredExtensions` | Absent or `null` = none | Contract, devkit and server tests |
| AC-003 | REQ-002 | UC-002 | Required extension not installed | The notice "{app} needs {extension}", "isn't installed on this computer", as in the picture | With several: each one's line, only those not ready | Rendered page, English and Chinese |
| AC-004 | REQ-002, REQ-003 | UC-002, UC-004, UC-005 | (a) installed and off; (b) installing or failed; (c) the catalog's version needs a contract this AutoByteus does not know; (d) no build here or node in a container; (e) any of them, and AC-003, in a desktop window that shows another node | (a) "is turned off"; (b) "isn't ready yet"; (c) "needs a newer AutoByteus" with a link to updating it; (d) "isn't available on this computer", no link; (e) "on {node}" instead of "this computer", links as on this computer | (c) on the phone: "Update AutoByteus there first.", no link | Rule test on real manager states, (c) and (d) apart; rendered, (e) in a window of a second node |
| AC-005 | REQ-002 | UC-002 | Installed, on and ready | No notice | Check again after installing removes it without reloading and without touching unsaved changes | Rendered |
| AC-006 | REQ-003 | UC-002, UC-008 | Click the link, extension not installed | Settings → Extensions opens and that card is in view with its Install button | Installed: its settings open as today; Computer Engine's Shared folders as today | Rendered page with a long list |
| AC-007 | REQ-004 | UC-003 | Required extension missing, agents runnable | Enter is enabled and opens the application | — | Rendered; launch path unchanged |
| AC-008 | REQ-002, REQ-003 | UC-005 | Paired phone | The notice names the computer, has no link | — | Phone Configure rendered; phone permission test |
| AC-009 | REQ-005 | UC-006 | The page calls `requiredExtensions.list()` | `[{ id, name, nameTranslations, state }, …]` in declared order | No declaration: `[]`; standalone host: `notAvailable`; needs a newer AutoByteus is told apart; failed read rejects | SDK tests; real page of the sample |
| AC-010 | REQ-006 | UC-002 | The status route fails or is not there (older node) | The rest of the page works; no notice, no error box | A failed Check again keeps the notice and says it couldn't check | Component test |
| AC-011 | REQ-007 | UC-001, UC-006 | — | `docs/custom-application-development.md` explains the declaration, what the user sees and the page call | — | Doc read |

## UI, Interaction, And Experience Requirements

- Applicable: `Yes`. Supplement: `ui/configuration-page-mock.png` (source `.html` beside it): the notice stands first below the page's header, in the readiness notice's look. When both notices show, this one comes first and the readiness notice keeps its place.
- Product design package: `N/A — not applicable`; one notice in an existing pattern.
- Fixture content in the picture (runtime, model, icon) is illustrative.
- Texts: the design spec's table, English and Chinese.
- Product decisions that need the user: none.

## Quality And Non-Functional Requirements

| ID | Related | Area | Requirement | Conditions | Verification |
| --- | --- | --- | --- | --- | --- |
| QR-001 | REQ-006 | Performance | The page never waits for the status; the server reads the catalog from the network at most once per status request, and only when a required extension is not in the list in memory | Also offline (up to 10 s, the catalog's own limit) | Server test |
| QR-002 | REQ-005 | Security | An application's page reads only its own declared extensions and only id, name (with translations) and state; it cannot install, turn on or see others | Page token as for every page route | Route tests |

## Data Continuity And Acceptable Loss

- Persisted data affected: `No`. A package's manifest is read, not stored; existing packages have no `requiredExtensions`.

## External Contracts And Dependencies

| Contract | Constraint | Evidence | Risk |
| --- | --- | --- | --- |
| `application.json` (manifest version 5) | A new optional key, like `configurationFields`. An AutoByteus without it refuses such a package; the devkit writes the minimum version | DESIGN.md rule 9; `application-manifest.ts:209` | None for existing packages |
| Extension catalog and items | Read only | `extension-item.ts` | — |

## Supplemental Artifacts

| Path | Purpose | Related | Status | Approval |
| --- | --- | --- | --- | --- |
| `ui/configuration-page-mock.png`, `.html` | Layout and texts | REQ-002, REQ-003 | Current | Within the direction, shown to the user |
| `probes/required-extension-state-probe.test.ts.txt` | Evidence for the state rule | REQ-002 | Done | N/A |

## Assumptions

| ID | Assumption | Why | Validation | Status |
| --- | --- | --- | --- | --- |
| ASM-001 | A user comes back to the application's page after installing, which reads the status again | No live following | The page's component is created again on return; Check again exists | Verify in the rendered flow |

## Decisions

| ID | Question | Why It Matters | Options / Evidence | Reasoning And Recommendation | Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | Does a missing extension block the application? | Whether the user can use the rest | Block Enter, or say it and let him in | Say it. An application usually needs an extension for one part only; blocking would take away the rest, and on a computer without a version for it, for ever. Told to the user, who agreed | Solution Designer | Decided |
| DEC-002 | How does the application's page know? | Without it the page can only fail late | Nothing; a read for the page; a read for its backend too | The page's read, in the pattern of `computers.list()`. No backend read: nothing needs one | Solution Designer | Decided |
| DEC-003 | Which states does the user see? | Each must say what to do | The item's six states, or what to do | Six: ready, not installed, off, not ready, needs a newer AutoByteus, not available. The last two differ because the user can solve the first by updating (ARCH-REV-001 AR-001). Installing, updating, starting, set-up missing and failed are one ("isn't ready yet"): the card shows which, with its own message | Solution Designer | Decided |
| DEC-005 | Is an unknown extension id refused? | A typo should be noticed | Refuse by a pattern, by the catalog, or accept | Accept any text: a pattern finds no typo, and the devkit does not read the catalog. The developer sees a wrong id on the page ("isn't available on this computer") | Solution Designer | Decided |
| DEC-004 | The signed listing's `requires` | Frozen contract, second repository | Extend now or later | Later (FU-001): no listed application needs it, and the minimum version already protects older AutoByteus | Solution Designer | Decided |

## Traceability

| REQ | UC | AC | Evidence |
| --- | --- | --- | --- |
| REQ-001 | UC-001 | AC-001, AC-002 | — |
| REQ-002 | UC-002, UC-004, UC-005 | AC-003, AC-004, AC-005, AC-008 | Picture, probe |
| REQ-003 | UC-002, UC-004, UC-005, UC-008 | AC-006, AC-008 | Picture |
| REQ-004 | UC-003, UC-007 | AC-007 | — |
| REQ-005 | UC-006 | AC-009 | — |
| REQ-006 | UC-002 | AC-010 | — |
| REQ-007 | UC-001, UC-006 | AC-011 | — |

## Architecture Phase Input

- Preserve: launches and readiness stay free of extensions; the extension list stays the Extension Manager's; phones keep no access to GraphQL `extensions`.
- Verified in architecture: where the declaration, the status and the notice live; how the standalone host answers.

## Readiness Check

- All content checks: `Yes` (Product design: `N/A`). Content ready for approval: `Yes`. Remaining blocker: none.
