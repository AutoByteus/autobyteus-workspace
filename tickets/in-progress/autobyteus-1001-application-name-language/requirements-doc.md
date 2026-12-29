# Requirements Document

## Document Status

- Status: `Approved`
- Current solution revision ID: `SR-003`
- Package identifier: autobyteus-1001
- Request / ticket: "Applications in the user's language, first step: an application's name shows in English or Chinese", Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`
- Requested by: Project Task Manager, run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`
- Requirements owner: Solution Designer
- Date: 2026-12-29
- Approved by and reference: `Solution Designer within the direction (user informed)`: the user's words of 2026-12-29 (below) set the direction; the contract, its validation and DEC-001 are told to him in the conversation before the handoff
- Exact approved requirements baseline: SR-001; SR-002 and SR-003 change no intended behavior; they add AC-012 and the order lists in AC-003 as checks of REQ-005 and REQ-008
- Behavior-defining supplements: none

## Problem And Desired Outcome

- User, 2026-12-29: "each application, the name of the application only supports English… if I switch to Chinese… the application name can also be Chinese"; later: "we should first work on enable the multi-language for the application name itself."
- Problem: `application.json` has one name. AutoByteus in Chinese shows it unchanged.
- Affected actors: users of AutoByteus in Chinese; application developers.
- Desired outcome: an application can provide its name in more languages, and AutoByteus shows the one of its own language wherever it names the application.
- Observable success: switch AutoByteus from English to Chinese: the application's name changes at once in the Applications page, the sidebar, its own page's header and menus, and everywhere else AutoByteus names it.

## Use Cases

| UC ID | Kind | Actor And Trigger | Steps -> Expected Outcome | Error And Refusal Outcomes | Status | Current Behavior (Evidence) | Desired Behavior | Validity And Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | Contract | Developer adds a Chinese name to `application.json`, runs `validate`, `pack`, `dev`, `release` | Accepted; the package runs; the `release` listing entry has the translations | A wrong declaration fails `validate` and `pack`, and the node refuses the package, naming what is wrong | New | `translations` is an unknown key and refused (probe) | As the steps | Supported Normal Scenario: Task outcome |
| UC-002 | User | User with AutoByteus in Chinese looks at the Applications page, an application's page, the sidebar, menus, dialogs, running rows | The Chinese name and description; lists are in the order of the shown names | A text without a translation shows the manifest's own | New | Always the manifest's name | As the steps | Supported Normal Scenario: the user's words |
| UC-003 | User | User switches the language in Settings while applications are installed, running or open | All names change at once; a running application's page stays as it is | — | New | Names do not change | As the steps | Supported Normal Scenario: "if I switch to Chinese" |
| UC-004 | User | User sees the application named by its work: a run's folder and notice, a computer's owner, the owner of agents and teams, the replace question, the Key Vault's secrets | The same shown name as in UC-002 | The application is not installed any more, or the list could not be read: the recorded name | New | Manifest name in the record | As the steps | Supported Normal Scenario: one application must not have two names on neighboring screens |
| UC-005 | User | User searches Agents or Teams by the application's name | The shown name finds them; the manifest's name still does | — | New | Only the manifest's name | As the steps | Supported Normal Scenario: follows from UC-004 |
| UC-006 | User | An installed application the node refuses | Its card and phone row show the translated name when its manifest has a valid one | Broken translations: the manifest's name | New | Manifest name (autobyteus-816) | As the steps | Supported Normal Scenario |
| UC-007 | User | A paired phone whose AutoByteus language is Chinese opens Applications | Chinese names | As UC-002 | New | Manifest name | As the steps | Supported Normal Scenario: the phone reads the same list; its other texts are autobyteus-509 |
| UC-008 | User | An application without translations; one built with an earlier SDK | Unchanged | Unchanged | Passing through | Whole path | Same as current | Task constraint |
| UC-009 | Contract | An application's page reads its own name from the start data | Unchanged: the manifest's `name` | Unchanged | Passing through | `ApplicationSurface.vue:313` | Same as current | Pages are autobyteus-1003 |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why It Is Not A Use Case | Evidence |
| --- | --- | --- | --- |
| The page receives the language or a translated name | Out of this step | autobyteus-1003 decides how a page learns the language | Task |
| Translated agent, team, slot or configuration field names of an application | Unsupported here | Nobody asked; the user names "the application name itself" | User |
| One package for AutoByteus versions before and after this change | Unsupported | The package format is a clean cut | DESIGN.md rule 9; autobyteus-72 |

## Scope Guardrail (Mandatory)

### In Scope

UC-001 to UC-007: the manifest field, its checks, the node's application list, and every place AutoByteus's screens name an application.

### Out Of Scope

- Application pages in the user's language (autobyteus-1003); the phone app's own texts (autobyteus-509).
- English sentences the server writes itself that contain an application's name (for example "… is stopped").
- The signed listing's contract: it has `translations` already. Listed entries and any one application's translations.
- Any release.

### Non-Goals

- A language per application. AutoByteus's language decides.

### Preserved Behavior Boundary

UC-008, UC-009. A language switch never reloads an open application page.

### Prerequisites

None.

### Review Authority

As the template: a blocking finding cites an approved requirement, criterion or use case; new behavior is a `Requirement Gap`.

## Requirements

| ID | Requirement | Use-Case IDs | Priority | Rationale | Feasibility Evidence | Source |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | `application.json` may give the name and description in other languages, by language tag; `name` and `description` stay the default texts | UC-001 | High | One declaration, open for more languages | Contract probe | Task |
| REQ-002 | A wrong declaration is refused by the devkit and the node alike, naming the language and field | UC-001 | High | A typo would otherwise show English with no reason | Contract probe | DEC-003 |
| REQ-003 | AutoByteus shows an application's name and description in its own language, each text falling back to the default, everywhere its screens name an application, on desktop and phone | UC-002, UC-004, UC-006, UC-007 | High | The user's request | Store probe | User |
| REQ-004 | A language switch changes the names at once, without a reload, and leaves open application pages untouched | UC-003 | High | "if I switch to Chinese" | Store probe | User |
| REQ-005 | Lists sorted by application name follow the shown name | UC-002 | Medium | A list ordered by a hidden name looks random | Sort probe | Design judgement |
| REQ-006 | Search on Agents and Teams finds an application's agents by the shown and by the manifest's name | UC-005 | Medium | What is read must be findable | — | Design judgement |
| REQ-007 | `autobyteus-app release` puts the translations into the listing entry | UC-001 | Medium | Otherwise they are written twice by hand, and can differ | Listing reader probe | Design judgement |
| REQ-008 | Without translations nothing changes | UC-008, UC-009 | High | Task constraint | Contract probe | Task |
| REQ-009 | Documented for application developers, with what older versions do | UC-001 | High | Work on applications waits for it | N/A | Task |

## Acceptance Criteria

| ID | REQ | UC | Preconditions / Trigger | Observable Expected Outcome | Alternate Or Failure Outcome | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001, REQ-008 | UC-001, UC-008 | `"translations": { "zh-CN": { "name": "花园规划", "description": "…" } }`; only a name; absent; `null` | `validate` and `pack` pass; the node lists the application with the translations, or `null` | A language AutoByteus does not offer is accepted and not shown | Contracts, devkit, server tests |
| AC-002 | REQ-002 | UC-001 | Not an object; key `zh-cn`, `zh_CN` or `""`; `{}` for a language; an unknown key; an empty or non-text value | `validate` and `pack` fail and the node refuses the package, each naming the language and field; `zh-cn` is answered with `zh-CN` | — | Contracts, devkit, server tests |
| AC-003 | REQ-003, REQ-005 | UC-002 | AutoByteus in Chinese; one application with both texts, one with only a name, one without | Applications page, application page, info, sidebar, running rows, menus and dialogs show the translated texts, each missing text in the default; lists follow the shown names, also Key Vault → Others and the Agents page's groups | In English: exactly as today | Store and component tests; rendered page in both languages |
| AC-004 | REQ-004 | UC-003 | Switch English → Chinese → English in Settings with an application running and its page open | Names change at once each time | The page's document is not loaded again | Rendered page |
| AC-005 | REQ-003 | UC-004 | The run list's application folder, the run notice, a computer's owner, an agent's and a team's owner and groups, the replace question, Key Vault → Others, each opened first after start, without visiting Applications | The shown name | Application not in the list, or the list unreadable: the recorded name, no error | Component tests; one rendered check after a fresh start |
| AC-006 | REQ-006 | UC-005 | Chinese; search Agents and Teams by `花园` and by `Garden` | Both find the application's agents and teams | — | Component tests |
| AC-007 | REQ-003 | UC-006 | A refused application with valid, and one with broken translations | Translated name; the manifest's name | — | Server test, card test |
| AC-008 | REQ-003 | UC-007 | Phone in Chinese | Applications list and header show the translated name | — | Phone component test or rendered phone page |
| AC-009 | REQ-007 | UC-001 | `release` of a package with, and one without translations | The entry has the same `translations`; no key | — | Devkit test |
| AC-010 | REQ-008 | UC-009 | Chinese; the application's page starts | Its start data has the manifest's `name` | — | Surface test |
| AC-012 | REQ-008, REQ-003 | UC-008, UC-004 | A window is open; an application is installed and entered in another window of the same node | The open window shows its running row with the right name, without a visit to Applications | An application the list never holds: one more read, no loop. An earlier read of the list failed: the row appears all the same | Component test with the real store |
| AC-011 | REQ-009 | UC-001 | — | `docs/custom-application-development.md` explains the field, the languages shown and what older versions do | — | Doc read |

## UI, Interaction, And Experience Requirements

- Applicable: `Yes`, texts only: no new element, no layout change. Initials on an icon tile come from the shown name, as today from the name (a Chinese name without spaces gives its first two characters).
- Product design package: `N/A — not applicable`. Product decisions that need the user: none.

## Quality And Non-Functional Requirements

| ID | Related | Area | Requirement | Conditions | Verification |
| --- | --- | --- | --- | --- | --- |
| QR-001 | REQ-003 | Reliability | A window that cannot read the application list shows recorded names and no new error | Offline or slow node | Component test |

## Data Continuity And Acceptable Loss

- Persisted data affected: `No`. The manifest is read at each scan; nothing is stored.

## External Contracts And Dependencies

| Contract | Constraint | Evidence | Risk |
| --- | --- | --- | --- |
| `application.json` (manifest version 5) | A new optional key, as `requiredExtensions` was. An AutoByteus or devkit without it refuses the package | Contract probe; DESIGN.md rule 9 | An application may declare it only once it requires an AutoByteus that has it |
| GraphQL `listApplications`, `listUnavailableApplications` | One more field | `application.ts` | A window showing a node of an older version cannot read its list until that node is updated, as with every earlier field (rule 9) |
| Listing `translations` | Same shape, unchanged | `application-listing-entry.ts` | None |

## Supplemental Artifacts

| Path | Purpose | Related | Status | Approval |
| --- | --- | --- | --- | --- |
| `probes/translations-contract-probe.test.ts.txt`, `evidence/translations-contract-probe.txt` | Contract validation | REQ-001, REQ-002, REQ-005, REQ-007 | Done | N/A |
| `probes/name-language-store-probe.spec.ts.txt` | Live switch | REQ-003, REQ-004 | Done | N/A |
| `probes/list-load-probe.spec.ts.txt`, `probes/list-load-rule.diff.txt` | When the list is read | REQ-003, REQ-008 | Done | N/A |

## Assumptions

None.

## Decisions

| ID | Question | Why It Matters | Options / Evidence | Reasoning And Recommendation | Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | Is the description translated in this step too? | The Task leaves it open; the user names the name | Name only, or both | Both. The card shows the name with the description below it: a Chinese name over an English sentence looks unfinished. A listed application already shows both in Chinese before it is installed; with the name only, its description would turn English on install. The description costs one more key of the same shape, and stays optional | Solution Designer | Decided |
| DEC-002 | Which languages may a package name? | "more languages should be possible later" | Only `zh-CN`, or any language tag | Any tag. AutoByteus shows those it offers; an application need not change when a language is added | Solution Designer | Decided |
| DEC-003 | How strict is the check? | `zh_CN` or `zh-cn` would silently do nothing | Accept, correct, or refuse | Refuse and name the right tag, as the manifest refuses every other mistake | Solution Designer | Decided |
| DEC-004 | What does the application's own page get as its name? | It may print it as a heading | Manifest name, or the shown name | The manifest's name, as today. A page in English with a Chinese heading helps nobody, and a switch would leave the old name on it. autobyteus-1003 decides it with the page's language | Solution Designer | Decided |

## Traceability

| REQ | UC | AC | Evidence |
| --- | --- | --- | --- |
| REQ-001 | UC-001 | AC-001 | Contract probe |
| REQ-002 | UC-001 | AC-002 | Contract probe |
| REQ-003 | UC-002, UC-004, UC-006, UC-007 | AC-003, AC-005, AC-007, AC-008 | Store probe |
| REQ-004 | UC-003 | AC-004 | Store probe |
| REQ-005 | UC-002 | AC-003 | Contract probe (sort) |
| REQ-006 | UC-005 | AC-006 | — |
| REQ-007 | UC-001 | AC-009 | Contract probe (listing reader) |
| REQ-008 | UC-008, UC-009 | AC-001, AC-010, AC-012 | Contract probe, list-load probe |
| REQ-009 | UC-001 | AC-011 | — |

## Readiness Check

- All content checks: `Yes` (Product design: `N/A`). Content ready for approval: `Yes`. Remaining blocker: none.
