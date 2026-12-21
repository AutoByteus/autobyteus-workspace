# Requirements — autobyteus-888: a run keeps the account it started with

## Document Status

- Status: `Approved`
- Current solution revision ID: `SR-001`
- Package identifier: `autobyteus-888-codex-provider-resume`
- Request / ticket: Task autobyteus-888, Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`), for the founder
- Requirements owner: Solution Designer. Date: 2026-12-21
- Approved by and reference: Solution Designer within the direction (user informed, conversation of 2026-12-21). Direction: the Task ("no silent billing changes or lost history", "existing threads across sign-in/API key modes") and the founder's review of the page, whose confirmation said "Existing runs keep what they started with." (now: "Conversations you already started don't change.")
- Exact approved baseline: SR-001
- Behavior-defining supplements: the UI/UX specification below, `150d759c1ed7f609947eb73ac738a7a1c94a0bbc`, approved by the Solution Designer for the founder after his three corrections

## Problem And Desired Outcome

- **Problem.** Settings → Agent Runtimes chooses per runtime between its own sign-in and an API key. One click saved the choice at once, and it reached existing runs when they continued: Claude moved to the paid key without a word (about 70 USD estimated), Codex refused and repeated the same error at every message (E-3 to E-11).
- **Affected:** everyone who uses Codex, Claude Agent SDK, Antigravity or Grok Build on a node that is not relayed.
- **Desired outcome:** changing the choice asks first and only affects new runs. A run stays on its account for its life, and no run is stuck on Codex's refusal.
- **Success:** after any change of the choice, an existing run of each of the four runtimes continues on the account it started with, with its history; new runs use the new choice.

## Words

- **Account:** what a runtime calls its provider with: its own `sign-in`, or the `api-key` in use in the Key Vault.
- **Existing run:** a run whose agent has started on that runtime at least once.

## Use Cases

| UC ID | Kind | Actor And Trigger | Steps -> Expected Outcome | Error And Refusal Outcomes | Status | Current Behavior (Evidence) | Desired Behavior | Validity And Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | User | The user changes a runtime's account on Settings → Agent Runtimes | Row says what is used; the action opens a question; confirm saves; the row shows the new choice | No key or a vault problem: the reason and "Open Key Vault", nothing saved. Save fails: the question stays with the error | Changed | One click saves at once (`AgentRuntimeRow.vue:264`) | As the UI/UX spec | Normal; the founder's incident |
| UC-002 | User | The user sends the first message to a new run (or a teammate, Org member or delegated agent starts) | The run uses the account chosen now, and keeps it | No key in use: refused with the reason, as today; no fall back to the sign-in | Changed (it is remembered) | Uses the current choice, remembers nothing (E-6) | Same start, account remembered | Normal |
| UC-003 | User | The user continues a run after the choice changed: a stopped run, a closed process, a restarted app | The same conversation continues on the run's own account | The run's account cannot be used (no key now; not signed in): the reason of that account, never the other account | Changed | Claude, Antigravity and Grok change silently; Codex refuses (E-6, E-7, E-10) | As described | Normal; the incident |
| UC-004 | System | The Codex conversation cannot be continued with the run's provider: the key in use of a run on an API key changed, or an earlier run (UC-005) belongs to another account | The run goes on in a fresh Codex session, with the hand-over notice and its whole history in AutoByteus | Any other Codex failure stays the error it is | Changed | Key to key works (P-1); the refusal between `openai` and a key is not recognized and repeats (E-8) | Every such refusal renews the session | Normal: DEC-039 of autobyteus-779 |
| UC-005 | User | The user continues a run that was started before this version | It uses the account that was chosen when AutoByteus was updated to this version, and keeps it from then on | As UC-003 | New | No record exists | As described | Normal: every user's history at the update |
| UC-006 | User | The user moves a run to another agent runtime | The new runtime starts as a new session: it uses the account chosen now for it. Going back to a runtime the run used before: that one's account | As UC-002 | Changed (it is remembered) | Uses the current choice | As described | Normal (autobyteus-316, 348) |
| UC-007 | User | After a change back to sign-in the user looks at the row | "Checking…", then the sign-in's real state | Unknown state as today | Changed | Shows the key's state until Check again (E-13) | TR-06 of the spec | Normal |
| UC-008 | System | A relayed node, DeepSeek Harness, AutoByteus's own runtime | – | – | Passing through | Their account does not come from this choice | Same as current | Normal |
| UC-009 | User | The key in use changes while runs are on a key | A live run keeps its key until it stops; a continued one takes the key in use | A refused key: as today | Passing through | autobyteus-779 REQ-003, DEC-039, DEC-040 | Same as current | Normal |
| UC-010 | System | A saved session is lost | A fresh session of the same run (autobyteus-599), on the run's own account | As today | Passing through | Fresh session on the current choice | Same steps; the account is the run's | Normal |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why It Is Not A Use Case | Evidence |
| --- | --- | --- | --- |
| Moving an existing run to the other account | Unsupported | The approved page says it keeps its account. A new run uses the other one | UI/UX spec |
| Two versions of AutoByteus on the same data | Unsupported | DESIGN.md rule 9 | DESIGN.md |
| A hand-edited or damaged record of a run's account | Unsupported | Written atomically by AutoByteus only | – |

## Scope Guardrail (Mandatory)

### In Scope

UC-001 to UC-007, for Codex, Claude Agent SDK, Antigravity and Grok Build, for standalone runs and for members of Teams, Orgs and delegated runs.

### Out Of Scope

- Several sign-in accounts per runtime (autobyteus-498). Its rule that a chosen sign-in account reaches open conversations at the next message is about accounts of one sign-in and stays its own.
- Refunding, stopping or repairing the live runs of 2026-12-21.
- The model list of the model picker (FU-001).

### Non-Goals

- Showing a run's account in the conversation.
- Keeping the exact key of a stopped run: a continued run takes the key in use (autobyteus-779).

### Preserved Behavior Boundary

UC-008 to UC-010. History, workspace, files and Tasks of a run are never changed by this ticket.

### Prerequisites

None.

### Review Authority

- Every blocking finding cites a requirement, acceptance criterion or use case above.
- New behavior, policy or compatibility promises are a `Requirement Gap` and need the founder's approval.
- Concerns outside this boundary are follow-ups.

## Requirements

| Requirement ID | Requirement | Use-Case IDs | Priority | Rationale | Feasibility Evidence | Source |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | A run keeps, for each runtime it uses, the account it started with there: across stops, restarts, closed processes, renewed sessions and app updates, in both directions | UC-002, 003, 006, 010 | Must | No silent billing change | Codex resumes on the same provider (P-1) | Task; approved page text |
| REQ-002 | A new run, and a runtime a run uses for the first time, takes the account chosen in Settings at that moment | UC-002, 006 | Must | The choice must work | – | Approved page text |
| REQ-003 | A run whose account cannot be used is refused with that account's reason. It never uses the other account | UC-002, 003 | Must | No silent billing change | – | Task |
| REQ-004 | A run started before this version uses the account chosen at the update, whatever is chosen later | UC-005 | Must | The promise must hold for existing history | – | DEC-003 |
| REQ-005 | When Codex says a conversation belongs to another provider, the run continues in a fresh session with the hand-over; the error does not repeat | UC-004 | Must | A stuck run | P-1: exact answers of Codex 0.179.0 | Task; 779 DEC-039 |
| REQ-006 | The Account cell and its question follow the approved UI/UX spec, English and Chinese, wide and narrow | UC-001 | Must | The cause of the incident | Runnable reference | Founder |
| REQ-007 | After a change of the choice the row reads that runtime's account state once, and says "Checking…" until then | UC-007 | Must | "Signed in" could be false | – | Spec TR-06 |
| REQ-008 | A run that keeps its own account is not refused because the other account's model list lacks its model | UC-003 | Must | Otherwise a change of the choice would still stop runs | – | DEC-006 |

## Acceptance Criteria

| AC ID | Requirement IDs | UC IDs | Preconditions / Trigger | Observable Expected Outcome | Alternate Or Failure Outcome | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001 | UC-003 | For each of the four runtimes: a run started on sign-in, stopped; choice to API key; continue | Same conversation, no relay access asked, no key used | – | Automated, with fakes at the runtime's process; Codex also with the real CLI against a local recorder |
| AC-002 | REQ-001 | UC-003 | The other direction: started on a key; choice to sign-in; continue | Same conversation through the relay, on the key in use | No key in use: refused with the key's reason, nothing starts | As AC-001 |
| AC-003 | REQ-001 | UC-003 | AC-001 and AC-002 after a server restart, and for Claude after only its process closed | The same | – | Automated, new server process on the same data |
| AC-004 | REQ-001 | UC-002, 003 | AC-001 for a Team member, an Org member and a delegated run | The same | – | Automated, at least one runtime each |
| AC-005 | REQ-002 | UC-002 | A new run after each change | Uses the new choice, for each runtime | – | Automated |
| AC-006 | REQ-002, 003 | UC-002 | A new run's first start is refused (no key); the user changes the choice and sends again | Starts on the new choice: the refused start fixed nothing | – | Automated |
| AC-007 | REQ-001, 002 | UC-006 | Runtime A on sign-in; choices of A and B changed to API key; the run moves to B, then back to A | B on the key; A on its sign-in | – | Automated |
| AC-008 | REQ-004 | UC-005 | Data of the previous version, with Claude on API key and Codex on sign-in; update; both choices changed; both runs continue | Claude on the key, Codex on its sign-in, also after a second restart | The update step fails: the app starts, the next start tries again | Automated, real start on a copy of the old shape |
| AC-009 | REQ-005 | UC-004 | Codex's exact answers of P-1: `openai` to a key, key to key, key to `openai` | One renewal each; the next message works; the history is complete | An auth or network error stays that error | Automated with the recorded texts; once with the real CLI |
| AC-010 | REQ-001 | UC-010 | A run on sign-in whose session is lost, choice now API key | The fresh session is on sign-in | – | Automated |
| AC-011 | REQ-006 | UC-001 | Each state of the UI/UX spec | As VIS-001 to VIS-022 | Cancel, Esc and a failed save change nothing | Component tests and browser |
| AC-012 | REQ-007 | UC-007 | Change from key to sign-in on a runtime that is not signed in | "Checking…", then "Not signed in"; the other rows do not check | – | Automated |
| AC-013 | REQ-008 | UC-003 | The run's model is missing from the other account's list | The run continues | On its own account's list the refusal stays | Automated |
| AC-014 | REQ-001 | UC-008, 009 | Relayed node, DeepSeek Harness, native runtime; a changed key on a live and a stopped run | As before | – | Existing tests stay green |

## UI, Interaction, And Experience Requirements

- Applicable: `Yes`
- Specification: `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/runtime-account-choice-888/ui-ux-spec.md`, commit `150d759c1ed7f609947eb73ac738a7a1c94a0bbc` on `personal`
- Reference: `components/settings/agent-runtimes/{AgentRuntimeRow,AgentRuntimeAccountChange,AgentRuntimesManager}.vue` and `localization/messages/{en,zh-CN}/agentRuntimesSettings.ts` of that repository. Take only what the 888 spec describes: these files also hold unshipped parts of autobyteus-498.
- Normative screenshots: `visual-references/` VIS-001 to VIS-022 (key names and versions in them are examples)
- User confirmation: founder's review 2026-12-21 ("This is nice, much better now", then three wording and layout corrections, all applied; "Now the UI, I will [ap]prove the UI. Now you can work on it.", 2026-12-21)

## Quality And Non-Functional Requirements

| Quality ID | Related | Area | Requirement | Conditions | Verification |
| --- | --- | --- | --- | --- | --- |
| QR-001 | REQ-001, 003 | Security | The record of a run's account holds no key, key ID, label or pass | Always | Test of the written file |

## Data Continuity And Acceptable Loss

- Persisted data affected: `Yes`, additions only. No existing file changes.
- Must be preserved: every run, its history and its provider conversation.
- Acceptable loss: none.

## External Contracts And Dependencies

| Contract / Dependency | Required Behavior | Evidence | Risk |
| --- | --- | --- | --- |
| Codex app-server `thread/resume` | Keeps the provider's name with a conversation and refuses another | P-1, Codex 0.179.0 | The text can change in a new version; the answer's provider is checked too |

## Assumptions

None open.

## Decisions

| DEC ID | Question | Why It Matters | Reasoning And Recommendation | Owner | Status |
| --- | --- | --- | --- | --- | --- |
| DEC-001 | Is the account kept per run or per provider session? | A renewed session could change the billing | Per run and runtime: the page promises "existing runs", and a renewal is not the user's act | Solution Designer | Decided |
| DEC-002 | When is it fixed? | A refused first start must not lock the user in | When the run's agent has started. A refused start fixes nothing | Solution Designer | Decided |
| DEC-003 | Runs from before this version | They have no record, and Claude's API-key mode existed before autobyteus-779, so "sign-in" is not true for everyone | The choice at the update, noted once. It is what these runs would have used at that moment | Solution Designer | Decided |
| DEC-004 | A run on a key when no key is in use | It could fall back to the sign-in | Refuse with the key's reason, as new runs | Solution Designer | Decided |
| DEC-005 | Runs that started on a key on 2026-12-21 (founder, beta.5) | No record; the choice is sign-in again | DEC-003 puts them on the sign-in, which is what he wants. A Codex one renews its session | Solution Designer | Decided |
| DEC-006 | The check "its saved model is no longer offered" reads the list of the chosen account | It could refuse a run on the other account | Only used when the run's account is the chosen one; otherwise the runtime answers itself | Solution Designer | Decided |

## Traceability

| Requirement | Use Cases | Acceptance Criteria |
| --- | --- | --- |
| REQ-001 | UC-002, 003, 006, 010 | AC-001 to 004, 007, 010, 014 |
| REQ-002 | UC-002, 006 | AC-005, 006, 007 |
| REQ-003 | UC-002, 003 | AC-002, 006 |
| REQ-004 | UC-005 | AC-008 |
| REQ-005 | UC-004 | AC-009 |
| REQ-006 | UC-001 | AC-011 |
| REQ-007 | UC-007 | AC-012 |
| REQ-008 | UC-003 | AC-013 |

## Readiness Check

- Use cases, scope, requirements, criteria, decisions and product design complete and consistent: `Yes`
- Approval recorded; exact basis SR-001; ready for design: `Yes`
- Release: not part of this approval. The Task needs the founder's explicit word for a release.
