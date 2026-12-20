# autobyteus-142 · The node-access end-to-end suite runs a computer's node on any host

## Document Status

- Status: **Approved** (SR-001, 2026-12-20) by the Solution Designer within Task autobyteus-142's direction (pasted by /project_task_manager). No decision needs the user (no rule file changes; the fallback that would need one is not used).
- Base origin/personal `1b4121f8d3`. Evidence: investigation-notes.md E1–E10.

## Problem And Desired Outcome

- **The problem:** the node access model's end-to-end suite fails NAS-07, NAS-11 and NAS-29 on every container host, because its node reads the host's container fact and, by NA-4, then admits every network (E1, E2). Every check this team runs is on a container host, so a real refusal regression would look like this known failure.
- **Desired:** the suite's node is a computer's node on any host, so the three scenarios pass and detect a regression (E7); NA-4 stays covered by its own tests (E5); the container fact's doc comment says what it decides.

## Use Cases

| ID | Kind · status | Actor and trigger | Current behavior (evidence) | Desired | Validity · basis |
| --- | --- | --- | --- | --- | --- |
| UC-001 | Test · Changed | A maintainer runs `node-access-model.e2e` on a container host | NAS-07/NAS-11, NAS-29 fail (E1) | 23/23 pass; a refusal regression fails them (E6, E7) | Task text |
| UC-002 | Test · Passing through | The same suite on a computer | Passes (E8) | Unchanged | Task text |
| UC-003 | Behaviour · Passing through | A node in a container admits every arrival (NA-4) | Covered by E5's tests | Unchanged, still covered | Task text |
| UC-004 | Documentation · Changed | A reader of `runs-in-container.ts` | Says the flag never decides a request (E9) | Names what it decides | Task text (FU-002) |

## Scope Guardrail (Mandatory)

### In Scope

- `S/tests/e2e/node-access/node-access-model.e2e.test.ts`: pin the container fact to `false` for the suite (one `vi.mock` of `S/src/server-addressing/runs-in-container.js`, as E4), with a comment that says why and where NA-4 is covered.
- `S/src/server-addressing/runs-in-container.ts`: the doc comment only.

### Out Of Scope

- The admission rule, NA-4, `network-admission.ts`, any production code path; other suites' container handling (`studio-server-http-contract`, `phone-access-running-routes` already branch on the fact); TESTING.md and every rule file (the fallback is not needed); NAS-80 (Mac 827 B) and the seven app-data-migration tests (Mac 827 C): recorded if seen.

### Preserved Behavior Boundary

- Production emitted JavaScript identical (comment only). The suite's assertions unchanged.

### Review Authority

- Standing user rule: architecture review, then an independent code review.

## Requirements

| ID | Use cases | Requirement | Basis |
| --- | --- | --- | --- |
| REQ-001 | UC-001, UC-002 | The suite's node takes `runsInContainer() === false` on every host, by test setup only; no assertion of the suite changes. | E2, E4, E8 |
| REQ-002 | UC-001 | On a container host the suite passes, and fails NAS-07/NAS-11 and NAS-29 when admission admits every network. | E6, E7 |
| REQ-003 | UC-003 | NA-4 remains covered by `network-admission.test.ts` "NA-4 …" and the container branch of `studio-server-http-contract.integration.test.ts`, both passing. | E5 |
| REQ-004 | UC-004 | The doc comment of `runsInContainer` says it decides requests (NA-4 admission) and names its other effects; the code does not change. | E3, E9 |

## Acceptance Criteria

| ID | Requirement · use case | Condition → expected outcome | Verification intent |
| --- | --- | --- | --- |
| AC-001 | REQ-001, REQ-002 · UC-001 | On a container host, `node-access-model.e2e.test.ts` passes 23/23 in the clean environment its header prescribes and with the inherited environment. `git diff` of the suite adds only the `vi.mock` line and its comment. | Run, diff |
| AC-002 | REQ-002 · UC-001 | Mutation: with `network-admission.ts:111` temporarily `return true;`, the suite fails NAS-07/NAS-11 and NAS-29; restored afterwards (`git diff` of that file empty). | Run |
| AC-003 | REQ-003 · UC-003 | `tests/unit/node-access/network-admission.test.ts` and `tests/integration/api/server-lifecycle/studio-server-http-contract.integration.test.ts` pass; `tests/unit/private-network/private-network-resolver.test.ts` passes. | Run |
| AC-004 | REQ-004 · UC-004 | Emitted JavaScript of `runs-in-container.ts` identical to the base; the comment names NA-4 admission. Typecheck at its baseline (production 0; tests 845 in 274). | Emitted JS, typecheck |
| AC-005 | REQ-001 · UC-002 | On a computer host the suite passes; when none is available, the record states E8's reason (the pinned value equals the value a computer reads). | Run or recorded reason |

## Decisions

| ID | Reasoning and decision | Owner · status |
| --- | --- | --- |
| DEC-001 | Pin the fact with `vi.mock` of the module the readers import (E3, E4): every reader in the suite's node (admission facts, access-code address, extensions, private-network role, peer hint) sees a computer's node, one consistent fact, as on a computer (E8). Considered: injecting admission facts into the composition (production change for a test, against the Task's constraint and rule 11); writing a fake `/.dockerenv` (it cannot be removed on a container host); branching the suite's expectations on the fact (as `studio-server-http-contract` does: keeps the suite blind to refusal regressions on this team's hosts, the reason for the Task). | Solution Designer · Decided |
| DEC-002 | NA-4 coverage stays where it is (E5); no new test. | Solution Designer · Decided |
| DEC-003 | Standing user rules: architecture review, code review, finalization without asking, no release or tag; tell the Project Task Manager the merge commit and send the follow-ups file. | User · Applies |

## Traceability

- UC-001 → REQ-001, REQ-002 → AC-001, AC-002 · UC-002 → REQ-001 → AC-005 · UC-003 → REQ-003 → AC-003 · UC-004 → REQ-004 → AC-004
