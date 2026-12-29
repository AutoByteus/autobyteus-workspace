# Requirements Document

## Document Status

- Status: `Approved`
- Current solution revision ID: `SR-003`
- Package identifier: autobyteus-1003
- Request / ticket: "Applications in the user's language, second step: an application's page can learn which language to use", Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`
- Requested by: Project Task Manager (`/project_task_manager`, run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`)
- Requirements owner: Solution Designer
- Date: 2026-12-29
- Approved by and reference: `Solution Designer within the direction (user informed)`: the user's words below set the direction; contract, validation and decisions told in the conversation of 2026-12-29
- The user, in the conversation of 2026-12-29, after asking whether the language belongs to the application alone: "Maybe I think your design is better. Basically, this is the first step, right? And later the application will need to prepare their own internationalization."
- Exact approved requirements baseline: SR-003 (SR-001 with DEC-007 and its addition to AC-008)
- Behavior-defining supplements: none
- Release: **not part of this ticket** ("No release without the user's word")

## Problem And Desired Outcome

- User, 2026-12-29: "the second thing is I want to support multi-language for different applications." Languages, his word: "English and Chinese".
- Problem: an application's page is not told which language AutoByteus is shown in, so it cannot follow it.
- Affected actors: users of applications; application developers.
- Desired outcome: a page knows the user's language when it draws its first screen, and hears when the user switches it.
- Observable success: AutoByteus in Chinese: an application that has Chinese texts opens in Chinese. Switch to English in Settings: the open page changes too, and what the user typed in it is still there.

## Use Cases

| UC ID | Kind | Actor And Trigger | Steps -> Expected Outcome | Error And Refusal Outcomes | Status | Current Behavior (Evidence) | Desired Behavior | Validity And Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | User | The user opens an application whose page has English and Chinese texts, on the computer or the phone | The page's first own screen is in AutoByteus's language | The page has no texts for that language: its own default | New | No language in the start data or the SDK | As the steps | Supported Normal Scenario: the user's words |
| UC-002 | User | The user switches the language in Settings while the page is open or kept out of sight | The page hears it and changes its texts; it is not loaded again | A page that does not listen stays as it is | New | The page hears nothing | As the steps | Supported Normal Scenario: 1001 UC-003 is the same switch |
| UC-003 | Contract | A developer reads the language in the page's code | One place in the SDK's start context, for now and for changes | — | New | None | As the steps | Supported Normal Scenario: Task outcome |
| UC-004 | User | The same page runs standalone (`autobyteus-app dev`, `start`) | The browser's language | — | New | None | As the steps | Supported Normal Scenario: the default `dev` host |
| UC-005 | User | An application built with an earlier SDK, already installed | Unchanged | Unchanged | Passing through | Whole start path | Same as current | Task constraint |
| UC-006 | Contract | A page reads its application's name from the start data | Unchanged: the manifest's `name` | Unchanged | Passing through | `ApplicationSurface.vue` `handleReady` | Same as current | DEC-003 |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why It Is Not A Use Case | Evidence |
| --- | --- | --- | --- |
| The user changes the browser's language while a standalone page is open | Technically possible | Nobody does it in the middle of work; a reload shows it | — |
| A language per application, chosen by the user | Not asked | AutoByteus's language decides | 1001, Non-Goals |

## Scope Guardrail (Mandatory)

### In Scope

UC-001 to UC-004: the message from AutoByteus to the page, the SDK's place to read it, and its documents.

### Out Of Scope

- The texts of the SDK's ready-made parts (agent chat, computer viewer, startup screen): FU-001.
- Translating any one application, the samples and the starter template included.
- Telling the application's backend or its agents the language (DEC-005).
- Any release; SDK version numbers and the version table (written at the SDK release).

### Non-Goals

- A translation library in the SDK. The page picks its texts.

### Preserved Behavior Boundary

UC-005, UC-006. A language switch never loads an open page again (1001 AC-004).

### Prerequisites

None.

### Review Authority

As the template: a blocking finding cites an approved requirement, criterion or use case; new behavior is a `Requirement Gap`.

## Requirements

| ID | Requirement | Use-Case IDs | Priority | Rationale | Feasibility Evidence | Source |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | A page started by AutoByteus knows the language AutoByteus is shown in before it draws its first own screen, on desktop and phone | UC-001, UC-003 | High | Otherwise it flashes in the wrong language | Browser probe P3 | Task |
| REQ-002 | An open page, also one kept out of sight, is told each switch at once, without being loaded again | UC-002, UC-003 | High | The names around it change at once too (1001) | P3, host probe | User |
| REQ-003 | The language is a language tag. Any tag is possible; AutoByteus sends those it offers, `en` and `zh-CN` today | UC-003 | High | "more possible later" | N/A | Task |
| REQ-004 | A page that AutoByteus has told nothing, a standalone one above all, gets the browser's language | UC-004 | Medium | The page needs a value everywhere | P4, P5 | DEC-002 |
| REQ-005 | An application built with an earlier SDK starts and works as before | UC-005 | High | Task constraint | P2 | Task |
| REQ-006 | Documented for application developers, with an example | UC-003 | High | Work on applications waits for it | N/A | Task |

## Acceptance Criteria

| ID | REQ | UC | Preconditions / Trigger | Observable Expected Outcome | Alternate Or Failure Outcome | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001, REQ-003 | UC-001, UC-003 | AutoByteus in Chinese; enter an application whose page has both texts | Its first own screen is Chinese and no English one was drawn before it; it reads `zh-CN` | AutoByteus in English: `en` | Rendered page on a built node |
| AC-002 | REQ-002 | UC-002 | Page open, a text typed in it; switch English → Chinese → English in Settings and come back | The page's texts follow each switch; the typed text is still there; no request for the page's files | — | Rendered page; component test for order and for no message before the start |
| AC-003 | REQ-001, REQ-002 | UC-001, UC-002 | A paired phone in Chinese | The page is Chinese | — | Phone page: the start is enough, the switch uses the same component |
| AC-004 | REQ-004 | UC-004 | The page standalone in a Chinese browser | It reads the browser's tag | — | SDK test; browser probe |
| AC-005 | REQ-005 | UC-005 | A page bundled with the published SDK 0.9.1, AutoByteus in Chinese, then a switch | Starts and works as before | — | Rendered page or the browser probe on the final build |
| AC-006 | REQ-002 | UC-002 | `onChange`'s stop function; `dispose()` of the startup | No more calls | A message for another launch or from another window is ignored | SDK test |
| AC-007 | REQ-005 | UC-006 | Chinese; the page starts | The start data has the manifest's `name` | — | Existing NL-10, surface test |
| AC-008 | REQ-006 | UC-003 | — | `docs/custom-application-development.md` says how to read the language, what the values are, what standalone and older versions give, and what is not translated; and that the application owns its language: what AutoByteus sends is a suggestion it may follow or not (DEC-007) | — | Doc read |

## UI, Interaction, And Experience Requirements

- Applicable: `No`: AutoByteus's own screens do not change. Product design: `N/A — not applicable`. Decisions that need the user: none.

## Quality And Non-Functional Requirements

None beyond the criteria.

## Data Continuity And Acceptable Loss

- Persisted data affected: `No`.

## External Contracts And Dependencies

| Contract | Constraint | Evidence | Risk |
| --- | --- | --- | --- |
| Page start message (iframe contract 4) | Its keys are checked exactly by every built page: a new key stops the page from starting | P1 with the published SDK 0.9.1 | The language must travel separately |
| Application SDK on npm | Grows by addition; frontend contract version stays | 749, 39 and 986 added messages the same way | None |

## Supplemental Artifacts

| Path | Purpose | Related | Status | Approval |
| --- | --- | --- | --- | --- |
| `probes/page-language-probe.mjs`, `evidence/page-language-probe-{chromium,webkit}.txt` | Contract validation in real browsers | REQ-001 to REQ-005 | Done | N/A |
| `probes/page-language-host-probe.spec.ts.txt` | The host's order and switches, real component and language runtime | REQ-001, REQ-002 | Done | N/A |
| `probes/page-language-prototype.diff.txt` | What the probes ran | — | Done | N/A |

## Assumptions

None.

## Decisions

| ID | Question | Why It Matters | Options / Evidence | Reasoning And Recommendation | Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | Is an open page told about a switch, or only at its next start? | The Task says "learn the language" | Start only, or also changes | Also changes. A page stays kept while the user is in Settings, so it would be the one thing left in the old language, beside its own translated name | Solution Designer | Decided |
| DEC-002 | What does a page get when AutoByteus says nothing? | Standalone has no AutoByteus setting | Always `en`, or the browser's language | The browser's: right for a standalone page, and most likely right on an AutoByteus without this feature, whose own default follows the system | Solution Designer | Decided |
| DEC-003 | Does the start data's application name become the translated one? (left open by 1001 DEC-004) | A page may print it | Manifest name, or shown name | Unchanged. A page that has Chinese texts writes its Chinese title itself; one that has none would get a Chinese heading over English texts | Solution Designer | Decided |
| DEC-004 | Are the SDK's ready-made parts translated here? | A Chinese page with the chat panel has English words in it | Here, or a follow-up | A follow-up (FU-001). It is about sixty texts with their own wording work, and nothing of it is needed for a page to learn the language. It builds on this ticket | Solution Designer | Decided |
| DEC-005 | Is the application's backend told? | An agent could answer in the user's language | Yes, or the page passes it | The page passes it with the call that needs it. The backend serves several windows and phones, each with its own language | Solution Designer | Decided |
| DEC-006 | API/E2E has no GitHub access. Where does the SDK workflow's `verify` run on the ticket branch come from? (evidence decision, API-01) | TESTING.md and RELEASE.md want it before the merge | Arrange access for API/E2E; let delivery get it; go without it | Delivery gets it, before the merge. RELEASE.md ("Application SDK packages (npm)", Dry run) already asks for the branch push after the Secret Gate and a passed `verify` before merging, and the push belongs to delivery. API/E2E runs the job's steps from a fresh clone and records the GitHub runner itself as not tested. No risk is accepted: without a passed run on the final branch commit there is no merge. AC-005 and AC-008 are proven locally and do not wait for it | Solution Designer | Decided |
| DEC-007 | Does an application depend on AutoByteus's language? | Applications are independent products; the user asked whether the language belongs to them alone | Keep the message as a suggestion, or drop it | Keep it. The application owns its texts, its languages and which one it shows, and may have its own setting. What AutoByteus sends is only a starting point, useful when AutoByteus's language differs from the computer's. The behavior is the one built; the guide says it plainly | User | Decided |
| DEC-008 | Should the language be in the start message, now that already built applications need no protection? | The user: "nobody is using our applications currently", "consider that we're still in the development phase" | A key in the start message and a message for switches, or the one message | The one message stays, for simplicity: the start message is sent once, so a switch needs its own message anyway, and the language would then travel in two places. A new key would also make every built application need a rebuild, for no gain to its developer | Solution Designer | Decided |
| DEC-009 | The Mac's load is above TESTING.md's 20. Where do the desktop, phone and full-stack checks run? (evidence decision; AC-001, AC-002, AC-003, AC-005, AC-007) | A simulated host does not prove them | Wait for a quieter time, another machine, or run here now | Run here now, one heavy run at a time with capped workers, the load recorded beside each result. The user's standing word (2026-12-12, 2026-12-15): work does not pause for the load. No criterion is dropped and no risk accepted | Solution Designer, on the user's standing word | Decided |

## Traceability

| REQ | UC | AC | Evidence |
| --- | --- | --- | --- |
| REQ-001 | UC-001, UC-003 | AC-001, AC-003 | P3, host probe |
| REQ-002 | UC-002, UC-003 | AC-002, AC-003, AC-006 | P3, host probe |
| REQ-003 | UC-003 | AC-001 | P3 |
| REQ-004 | UC-004 | AC-004 | P4, P5 |
| REQ-005 | UC-005, UC-006 | AC-005, AC-007 | P1, P2 |
| REQ-006 | UC-003 | AC-008 | — |

## Readiness Check

- All content checks: `Yes` (Product design: `N/A`). Approval recorded: `Yes`. Remaining blocker: none.
