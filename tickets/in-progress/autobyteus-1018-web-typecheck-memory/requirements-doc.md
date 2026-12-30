# Requirements: the web typecheck has room again

## Document Status

- Status: `Approved`; solution revision `SR-003`
- Package identifier: `autobyteus-1018-web-typecheck-memory`; Task autobyteus-1018
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`); the user: "The web code check hit the memory limit. Let's work on this problem immediately."
- Requirements owner: Solution Designer; 2026-12-29
- Approved by: Solution Designer within the direction (user informed in the designer's conversation, 2026-12-29); baseline SR-001
- Behavior-defining supplements: none
- Release: **none**, as the Task says

## Problem And Desired Outcome

- Problem: `pnpm -C autobyteus-web typecheck` aborts out of memory in every checkout below `/Users/normy/autobyteus_org`, where the ticket worktrees lie, and passes in a clean checkout with almost nothing left. It stops the teams' checks and local desktop builds. When it aborts, it also lists files it never read as "fewer errors than the baseline".
- Desired outcome: the check gives the same result wherever the checkout lies, with clear headroom, and an aborted check says only what it knows.
- Clear headroom means: the Nuxt app's compiler still finishes with 75% of the heap the gate gives it.

## Use Cases

| UC | Kind | Actor and trigger | Steps -> outcome | Errors | Status | Current (evidence) | Desired | Validity |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | Operational | An agent or developer runs the typecheck in a worktree inside another pnpm workspace | Gate runs all four programs -> pass or real type errors | Type errors fail it | Changed | Aborts, SIGABRT (SD-01) | Same files and same result as a standalone checkout | Normal: every ticket worktree |
| UC-002 | Operational | The same in a standalone checkout, or on a release runner through the desktop build | As above | As above | Changed | Passes; needs 3840 to 4096 MB of 4096 (SD-01) | Passes with clear headroom | Normal: every desktop release |
| UC-003 | Operational | A compiler does not finish (memory, crash) | Gate fails and names the cause | - | Changed | Fails, names the cause, then lists unread files as improved | Fails, names the cause, says the result is incomplete, no "fewer errors" lines | Normal: happened in four tickets this week |
| UC-004 | Operational | All compilers finish and test-file errors went down | Gate fails until the baseline is shrunk | - | Passing through | `run-typecheck-gate.mjs` | Same as current | Normal |
| UC-005 | System | Nuxt dev, tests, web, phone and desktop builds read the same Nuxt config | Build or start | - | Passing through | Workspace folder is found by Nuxt | Same as current in a standalone checkout | Normal |

Rejected scenarios: none.

## Scope Guardrail

- **In scope:** UC-001 to UC-003.
- **Out of scope:** fixing the 84 baselined test-file errors; splitting or shrinking what is checked; the server typecheck's own limits; the leftover `pnpm-workspace.yaml` in the user's `/Users/normy/autobyteus_org`; `DESIGN.md`, `TESTING.md`, `RELEASE.md`.
- **Non-goals:** a lower memory need.
- **Preserved:** UC-004, UC-005; which files and rules the check covers; `typecheck-baseline.json` unchanged.
- **Prerequisites:** none.
- **Review authority:** a blocking finding cites an ID of this document; new behavior is a `Requirement Gap`.

## Requirements And Acceptance Criteria

| ID | Requirement | UC | Feasibility |
| --- | --- | --- | --- |
| REQ-001 | The place of the checkout does not change what the check reads or reports | UC-001, UC-005 | Prototype: equal config and file list (SD-01) |
| REQ-002 | The gate has clear headroom and still fits the 7 GB macOS release runners | UC-001, UC-002 | Finishes at 4608 of 6144 MB; max RSS 4.5 GB, as with today's limit (SD-01) |
| REQ-003 | When a compiler did not finish, the gate fails, names the cause, says the counts are incomplete, and reports no "fewer errors than the baseline" | UC-003 | N/A |

| ID | REQ | Precondition | Expected outcome | Proof |
| --- | --- | --- | --- | --- |
| AC-001 | REQ-001 | Worktree below `/Users/normy/autobyteus_org`, only `pnpm install --frozen-lockfile` before | `pnpm -C autobyteus-web typecheck` passes; 0 production errors, 84 test-file errors; the generated exclusions name the repository's `node_modules` | Run it |
| AC-002 | REQ-001 | The same worktree after `pnpm -C autobyteus-server-ts build` | Passes with the same counts | Run it |
| AC-003 | REQ-001, REQ-002 | Standalone clone, `pnpm install --frozen-lockfile` only | Passes with the same counts | Run it |
| AC-004 | REQ-002 | Nested worktree | The Nuxt app's compiler alone finishes with 75% of the configured heap | Run the compiler with that limit |
| AC-005 | REQ-002, UC-005 | Ticket branch pushed | The build-only release run passes on all five desktop targets before the merge (`DESIGN.md` rule 12). It publishes nothing | `pnpm release:test --ref <branch>` |
| AC-006 | REQ-003 | A compiler ends by a signal, baseline not empty | Fails; the cause and "incomplete" are printed; no "fewer errors" line; the baseline is not updated | Gate spec |
| AC-007 | UC-004 | All compilers finish with lower counts | Fails with the "fewer errors" lines, as today | Existing gate spec |

UI requirements: N/A. Persisted data: not affected.

## Decisions

| ID | Question | Reasoning and decision | Owner | Status |
| --- | --- | --- | --- | --- |
| DEC-001 | Merge the exclusion repair first, or both together? | The Task allows a first merge if the headroom takes longer. It is one number and already measured, and both need the same release-runner run. One merge is faster | Solution Designer | Decided |
| DEC-002 | Raise the limit, or compile less? | Leaving probes out saves about 10% and drops their syntax check; `allowJs: false` adds 19 errors; a split saves nothing, because tests need the app's sources. The limit goes to 6144 MB: the compiler takes no more real memory than today | Solution Designer | Decided |
| DEC-003 | Must a used worktree read exactly the same files? | 13 declaration files of the built server are read when they exist, because two browser-test helpers import the built server. Errors and memory are the same with and without them. The requirement is the same result; no exclusion is added for them | Solution Designer | Decided |
| DEC-004 | Evidence for AC-005: the agent's run has no GitHub integration, and that skill forbids the login on this Mac | AC-005 stays as it is; only the hosted 7 GB Macs and the other systems can prove it. The user has decided how work on this repository reaches GitHub: the configured git remote and `gh` on this Mac, as `RELEASE.md` describes (autobyteus-844 and 852, 2026-12-15; autobyteus-884, 2026-12-21, for test runs: "Of course, come on, we have always been using GitHub login"). API/E2E runs it that way, for this branch and this build-only run. No risk is accepted, and there is no merge without a passed run | The user (access, earlier decisions); Solution Designer (applying them here, user informed) | Decided |
| DEC-005 | Who runs AC-005? API/E2E's GitHub skill stops it, and it does not take the user's earlier decisions as an answer | Delivery runs it on the pushed ticket branch, after it has taken in `personal` and before the merge. The user's permission for direct Git and `gh` was given expressly for delivery in this repository (autobyteus-852), and delivery ran the same kind of check before the merge in autobyteus-1003. It also proves the exact commit that is merged. API/E2E reports AC-005 as not tested in its environment, by this decision, and passes or fails on the rest. Replaces DEC-004's choice of who runs it; its limits stay. No risk is accepted: no passed run, no merge | Solution Designer (user informed) | Decided |

Traceability: REQ-001 -> AC-001, 002, 003; REQ-002 -> AC-003, 004, 005; REQ-003 -> AC-006. Readiness: content complete, approved, ready for design.
