# Requirements: five tests that fail on every run (autobyteus-1005)

## Document Status

- Status: `Approved`
- Current solution revision ID: `SR-003` (design only; requirements unchanged since SR-001)
- Package identifier: `autobyteus-1005-five-red-tests`
- Request / ticket: autobyteus-1005 in Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a` (read in full again on 2026-12-29 before approval; no comments)
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`)
- Requirements owner: Solution Designer
- Date: 2026-12-29
- Approved by and reference: Solution Designer within the direction (user informed); reference: SR-001, message in the Solution Designer's conversation of 2026-12-29
- Exact approved requirements baseline: SR-001
- Behavior-defining supplements: None

## Problem And Desired Outcome

- Problem: five named checks were red on every run, so each one hides the next regression in what it tests. On current `personal` (`a76b79f826`) part of the list is already fixed; the rest is still red.
- Affected: everyone who runs the web, server, library and live suites. Item 2 also reaches users: a Chinese user reads two server settings in English.
- Desired outcome: each of the five passes, or is shown to be fixed already, without a weaker check.
- Success: the commands in the acceptance criteria are green on the merged result.

State of the five on `a76b79f826`:

| Item | State found | Cause |
| --- | --- | --- |
| 1 Team page navigation spec | Red, 3 tests | The spec's expected section list is older than the Tools section (965, `7a59f1ac58`) |
| 2 Settings descriptions | Red, 1 test | Two registered settings have no entry in the web's en and zh-CN catalogs |
| 3 Model discovery test | Red, 1 test | The fake response has no body, which the source reads since `deafd36340` |
| 4a `context-file-storage-runtime.e2e` | **Already fixed**, 4 of 4 pass | 204 (`2d7d8a4293`) reads the member's own stream |
| 4b `agy-context-files-live` LIVE-CF-003 | Red, times out | Waits on the Team's stream, which has not carried members' replies since 688 |
| 5 Live preflight | 15 of 16 pass; `serper.search` red with `SECRET_VAULT_UNAVAILABLE` | The named error (`TEST_GRAPHQL_REQUEST_FAILED`, all 16) was fixed by 779. What is left: the harness never binds its database since 623 |

## Stakeholders, Actors, And Outcomes

| Actor | Goal | Required Outcome | Important Constraint |
| --- | --- | --- | --- |
| Whoever runs the tests (roles, the user) | Trust a red result | The five are green for the right reason | No check is weakened |
| User of the Settings page | Read what a setting does in their language | en and zh-CN text for both settings | English equals the server's text |

## Use Cases

| UC ID | Kind | Actor And Trigger | Steps -> Expected Outcome | Error And Refusal Outcomes | Status | Current Behavior (Evidence) | Desired Behavior | Validity And Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | Operational | A tester runs the web suite; `org-definition-navigation.spec.ts` opens a team from an org and goes back | The spec checks the team page's sections, in order, for each team | A missing, extra or reordered section fails the spec | Changed | Fails on the unexpected `Tools` heading (INV-01) | The spec expects Description, Members, Tools, Instructions, Handoffs in that order | Normal; Task item 1 |
| UC-002 | User | A user opens Settings → Server Settings and reads a setting's description | Each registered setting shows its text in the user's language | A setting without a translation falls back to the server's English | Changed | Two settings have no entry; the zh-CN page shows English, and the catalog test fails (INV-01) | Both settings have en and zh-CN text | Normal; Task item 2 |
| UC-003 | Operational | A tester runs the model discovery unit test | A failed discovery answer (503) is reported by its status only | The endpoint's body text never appears in the error | Changed | The fake response has no body, so the test sees another error (INV-02) | The test drives the real path with a response that has a body | Normal; Task item 3 |
| UC-004 | Operational | A tester runs `agy-context-files-live` with the real `agy` login | A file sent to a Team member is opened and described; the test reads the reply | No finished turn in time, a wrong colour or marker fails the test | Changed | LIVE-CF-003 times out: it reads the Team's stream (INV-05) | It reads the member's own stream, as the app does | Normal; Task item 4 |
| UC-005 | Operational | A tester runs `pnpm test:e2e:real:preflight` with no test vault selected | All 16 scenarios report vault health and which keys are configured or missing | A key that is not there is reported as missing, not as an error | Changed | `serper.search` ends with `SECRET_VAULT_UNAVAILABLE` (INV-04) | All 16 pass | Normal; Task item 5 |
| UC-006 | Operational | The same with `AUTOBYTEUS_TEST_VAULT` set | Keys held by the selected sharing node are reported as configured | As UC-005 | Passing through | 16 of 16 pass (INV-10) | Same as current | Normal; `TESTING.md` test vault |
| UC-007 | Operational | A tester runs `context-file-storage-runtime.e2e` with `RUN_CONTEXT_FILE_PROCESS_E2E=1` | The four cases pass | — | Passing through | 4 of 4 pass (INV-03) | Same as current | Normal; Task item 4 |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why It Is Not A Use Case | Evidence |
| --- | --- | --- | --- |
| The Team's stream carries members' replies again | Technically possible but unsupported | 688 moved them to each member's own stream on purpose; the test must follow the product | Task item 4 |

## Scope Guardrail (Mandatory)

### In Scope

UC-001 to UC-005: exactly the five items of the Task. "Exactly these five; nothing is added."

### Out Of Scope

- Any other red or flaky test met on the way.
- The team page itself, model discovery, the Team stream and the vault's production code.
- What the preflight says when the selected sharing node does not answer (FU-001), and the test sharing node on this computer (FU-002).
- Live calls to providers (`pnpm test:e2e:real`).

### Non-Goals

- Live preflight against real keys (DEC-003).

### Preserved Behavior Boundary

UC-006, UC-007. No check is weakened: each changed test keeps every assertion it has today.

### Prerequisites

None.

### Review Authority

- Every blocking finding cites an approved requirement, acceptance criterion or use case above.
- A finding that would add product behavior, policy or an operational contract is a `Requirement Gap` and needs approval first.
- An adjacent concern is a follow-up row, not a correction here.

## Requirements

| Requirement ID | Requirement | Use-Case IDs | Priority | Rationale | Feasibility Evidence | Source |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | The navigation spec expects the team page's current sections in exact order, Tools included | UC-001 | Must | Tools is the approved page since 965 | N/A | Task 1 |
| REQ-002 | Both settings have an en and a zh-CN description; en equals the server's text exactly | UC-002 | Must | The catalog's own rule | N/A | Task 2 |
| REQ-003 | The discovery test reports only the HTTP status for a failed response that has a body, and proves the body text is not in the error | UC-003 | Must | "Only" is what the test's name promises | N/A | Task 3 |
| REQ-004 | LIVE-CF-003 reads the member's reply where the product publishes it and passes with its present assertions | UC-004 | Must | Task 4 | INV-06 | Task 4 |
| REQ-005 | The preflight passes all 16 scenarios without a test vault, and keeps passing with one | UC-005, UC-006 | Must | Task 5 | INV-11, INV-12 | Task 5 |
| REQ-006 | `context-file-storage-runtime.e2e` stays green | UC-007 | Must | Already fixed by 204 | INV-03 | Task 4 |

## Acceptance Criteria

| AC ID | REQ | UC | Preconditions / Trigger | Expected Outcome | Alternate Or Failure Outcome | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001 | UC-001 | Run `org-definition-navigation.spec.ts` | All its tests pass | A missing or reordered section fails it | Web component test |
| AC-002 | REQ-002 | UC-002 | Run `server-setting-descriptions-catalog.integration.test.ts` | Passes, test file unchanged | — | Web integration test |
| AC-003 | REQ-003 | UC-003 | Run `openai-compatible-endpoint-discovery.test.ts` | 6 of 6 pass; the error is `Model discovery failed with status 503.` and lacks the body text | — | Unit test |
| AC-004 | REQ-004 | UC-004 | Run `agy-context-files-live.e2e.test.ts` with the real `agy` login | LIVE-CF-001, 002 and 003 pass | — | Live e2e |
| AC-005 | REQ-005 | UC-005 | Run the preflight in a clean environment without `AUTOBYTEUS_TEST_VAULT` | 16 of 16 pass | A missing key is reported as missing | Live harness |
| AC-006 | REQ-005 | UC-006 | Run the preflight against a test-owned sharing node with invented keys | 16 of 16 pass; the served keys are `configured` | — | Ticket probe |
| AC-007 | REQ-006 | UC-007 | Run `context-file-storage-runtime.e2e.test.ts` with its gate | 4 of 4 pass | — | E2E |

## UI, Interaction, And Experience Requirements

- Applicable: `No`. Item 2 adds two texts to an existing list; Product design fields: `N/A — not applicable`.

## Quality And Non-Functional Requirements

| Quality ID | Related IDs | Area | Constraint | Scope | Verification Intent |
| --- | --- | --- | --- | --- | --- |
| QR-001 | REQ-005 | Security | No real key is read, printed, logged or committed; invented keys only | Evidence and probes | Secret scan of the committed folder |

## Data Continuity And Acceptable Loss

- Persisted or external data affected: `No`.

## External Contracts And Dependencies

| Contract | Required Behavior | Evidence | Risk |
| --- | --- | --- | --- |
| The `agy` CLI and its login on this computer | A real turn that opens a file | INV-06 | Uses a little quota; adds conversations to the user's `agy` history, as `TESTING.md` documents |

## Supplemental Artifacts

None that define behavior; evidence is listed in the investigation notes.

## Assumptions

None.

## Decisions

| Decision ID | Question | Why It Matters | Options / Evidence | Reasoning And Recommendation | Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | The named failure of item 5 is gone. Is the one scenario that still fails in this ticket? | The Task says exactly five | Leave it, or repair it | The Task's item is that the preflight fails, and "done" is that it passes. It is the same command and it is still red, so it belongs to item 5 | Solution Designer | Decided |
| DEC-002 | May the navigation spec change while 992 works on those pages? | A clash would undo it | 992 has only draft requirements, no code; they keep the team page readable, with Tools | Fix now | Solution Designer | Decided |
| DEC-003 | Must AC-006 use the real test vault? | The test sharing node on this computer does not answer (FU-002) | Real node, or a test-owned node with invented keys | Use the test-owned node. The preflight reads only whether a key exists, never its value, over the same address and access-key path. Unproven: that the real node holds the real keys, which is not one of the five | Solution Designer | Decided |

## Traceability

| REQ | UC | AC |
| --- | --- | --- |
| REQ-001 | UC-001 | AC-001 |
| REQ-002 | UC-002 | AC-002 |
| REQ-003 | UC-003 | AC-003 |
| REQ-004 | UC-004 | AC-004 |
| REQ-005 | UC-005, UC-006 | AC-005, AC-006 |
| REQ-006 | UC-007 | AC-007 |

## Architecture Phase Input

- Use cases to map: UC-001 to UC-007.
- Constraints: assertions stay; no production logic changes.
- Technical facts to verify: what the harness needs so that its own vault opens.

## Readiness Check

- Use cases, scope, non-goals, requirements, criteria, scenario basis, decisions: `Yes`; Product design: `N/A`
- Content ready for approval: `Yes`; remaining content blocker: None
- Approval and its exact basis recorded: `Yes`; ready for architecture design: `Yes`; remaining blocker: None
