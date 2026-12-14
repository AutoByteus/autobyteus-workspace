# The server type gate passes on a clean tree without the frontend SDK build

## Document Status

- Status: **Approved** (SR-001, 2026-12-14). Approved by the Solution Designer within the user's direction (DEC-001); the user is informed.
- Ticket `server-typecheck-frontend-sdk`, urgent FU-001 of autobyteus-98 Rounds 2–4. Own ticket per the user (DEC-001). Base origin/personal `b8485fcf1b`.
- Evidence: investigation-notes.md E1–E12.

## Problem And Desired Outcome

On a fresh clone after `pnpm install --frozen-lockfile`, `pnpm -C autobyteus-server-ts typecheck` fails. It reports one production error, TS2307 at `applications/brief-studio/frontend-src/generated/graphql-client.ts(1,40)`, because the frontend SDK's `dist` declarations do not exist (E1). On a developer machine that happens to have that `dist`, the gate passes. A gate that is red on a clean tree hides the next real production type error, and three rounds have tripped over it.

Desired: the gate gives the same result whether or not the frontend SDK was built. It still checks the Brief Studio client against the SDK's real types, and adds no build work.

## Stakeholders, Actors And Outcomes

- Developers and agents who run the server typecheck on a clean tree or a fresh worktree (every ticket's validation, TESTING.md "Both typechecks").
- Release: not affected. No release path runs this gate (E6), and none may change.

## Use Cases

| ID | Kind · status | Actor and trigger | Current behavior (evidence) | Desired | Validity · basis |
| --- | --- | --- | --- | --- | --- |
| UC-001 | Gate · Changed | Developer or agent runs `pnpm -C autobyteus-server-ts typecheck` on a fresh clone after a frozen install | FAIL: 1 production error (TS2307, graphql-client.ts:1) (E1) | PASS: 0 production errors, test-file errors within the unchanged baseline | Supported Normal Scenario · FU-001, E1 |
| UC-002 | Gate · Unchanged result | Same, on a tree where the frontend SDK `dist` exists (possibly stale) | PASS (E9) | PASS with the same counts. The result does not depend on that `dist` | Supported Normal Scenario · E9 |
| UC-003 | Gate · Kept coverage | A change makes the Brief Studio client misuse the SDK's `ApplicationClient` | Caught only where the SDK `dist` exists | Caught on every tree as a production error | Supported Normal Scenario · E10 |

### Rejected Or Unclear Scenarios

- Building the frontend SDK on every server build or test run (option A in `prepare:shared`): rejected (DEC-002).
- Server production code importing the frontend SDK: not a scenario today (E4). Out of scope.

## Scope Guardrail (Mandatory)

### In Scope

- How the server's tests type project (`autobyteus-server-ts/tsconfig.tests.json`) resolves `@autobyteus/application-frontend-sdk`.
- The two texts that describe that project's resolution (TESTING.md:41, tsconfig.tests.json comment; E12).

### Out Of Scope

- The server build (`tsconfig.build.json`), the dev/vitest config (`tsconfig.json`), `package.json` scripts and prepare steps, the web typecheck, Docker, workflows, the application packages' own gates, the integration test's code, the typecheck baseline.

### Non-Goals

- Reducing the 848 test-file errors. Making the application frontends type-check from the server.

### Preserved Behavior Boundary

- Server build output, server test runtime and every release path stay byte-for-byte as they are.

### Prerequisites

- None.

### Review Authority

- Standing user rule (DEC-004): an independent architecture review before implementation and an independent code review before merge.

## Requirements

| ID | Use cases | Requirement | Basis |
| --- | --- | --- | --- |
| REQ-001 | UC-001, UC-002 | The server type gate resolves `@autobyteus/application-frontend-sdk` (every public entry) without the SDK's build output, so its result is the same with or without that `dist`. The gate gains no build step, and its existing prepare (`prepare:source`) is unchanged. | E1–E3, E7–E9 · DEC-002, DEC-003 |
| REQ-002 | UC-003 | The Brief Studio client stays type-checked by the gate against the SDK's real types, as a production file. No exclusion, suppression, computed import or baseline entry. | E10 · DEC-002 |
| REQ-003 | all | Only the server gate's tests project changes. Every other reader (server build, vitest, web typecheck, Docker, workflows, application gates) and the prepare scripts stay unchanged. | E5, E6 |
| REQ-004 | all | TESTING.md and the tests project's own comment state how this project resolves the frontend SDK. | E12 |

## Acceptance Criteria

| ID | Requirement · use case | Condition → expected outcome | Verification intent |
| --- | --- | --- | --- |
| AC-001 | REQ-001 · UC-001 | Fresh clone of the ticket branch, `pnpm install --frozen-lockfile` only, `pnpm -C autobyteus-server-ts typecheck` → `production errors: 0`, test-file errors equal to the committed baseline (848 in 275 today), `PASS`. The SDK `dist` does not exist before or after the run. | Fresh-start proof (DESIGN.md rule 12), log kept |
| AC-002 | REQ-001 · UC-002 | Same tree after `pnpm --filter @autobyteus/application-frontend-sdk build` → same `PASS` and the same counts. | Gate run, log kept |
| AC-003 | REQ-002 · UC-003 | On the clean tree, a temporary misuse of `ApplicationClient` in graphql-client.ts → the gate reports it as a production error at that file and fails. The probe is then reverted and not committed. | Negative probe, log kept |
| AC-004 | REQ-003, REQ-004 | The ticket's product diff touches only `autobyteus-server-ts/tsconfig.tests.json` and TESTING.md. `git grep tsconfig.tests` still shows typecheck.mjs as its only reader. | Diff and grep inspection |

## UI, Interaction, And Experience Requirements

None.

## Quality And Non-Functional Requirements

- Gate time stays in the same range as today (about 70–80 s for the tests project, E8/E9).

## Data Continuity And Acceptable Loss

None. No data.

## External Contracts And Dependencies

- The SDK's public entries (E7) are the contract the mapping follows. If the SDK adds an entry, the mapping adds it.

## Supplemental Artifacts

None.

## Assumptions

- The SDK source compiles under the server tests project's options. It already does through the test's source import (E2, E8).

## Decisions

| ID | Reasoning and decision | Owner · status |
| --- | --- | --- |
| DEC-001 | User, 2026-12-14: "for urgent you should work on the urgent first … put the urgent in the tickets … and afterwards we continue to work … always make sure that your worktree based on the latest". FU-001 becomes this ticket, worked before the next Task 98 round, on a worktree made right after fetching origin/personal (b8485fcf1b). | User · Decided |
| DEC-002 | Read the SDK from source in the tests project (option B), not build it (option A). Reasons: (1) DESIGN.md rule 5: remove the dependency on a build output instead of adding build work. (2) The test that brings the client in already compiles the SDK from source (E2), so the program ends up with one view of the SDK instead of two. (3) Option A's one-owner form (`prepare:shared`) would make every server build, test run and Docker build build a package the server does not use. (4) Option B changes a file with a single reader that no release runs (E5, E6). Both options pass (E8, E9), and B keeps full coverage (E10). | Solution Designer · Decided |
| DEC-003 | Map all three public entries (E7), not only `.`. A partial mapping would make the same package resolve from source for one entry and from an unbuilt `dist` for the others. That is exactly the pass-locally, fail-on-a-clean-tree split this ticket removes. | Solution Designer · Decided |
| DEC-004 | Standing user rule (2026-12-13): every design goes through the architecture reviewer and the code reviewer, "no matter how small". | User · Applies |
| DEC-005 | Standing user rule (2026-12-14, "Yes yes and no need to ask me it's already the pattern"). For this series, a ticket that passes its reviews and validation is finalized without asking: archive, `--no-ff` merge and push to `personal`, checkout update, cleanup. No release. | User · Applies |

## Traceability

UC-001 → REQ-001 → AC-001; UC-002 → REQ-001 → AC-002; UC-003 → REQ-002 → AC-003; all → REQ-003, REQ-004 → AC-004.

## Architecture Phase Input

- The resolution option (DEC-002, DEC-003) and DESIGN.md rule 12's obligations for a `paths` change: name what the gate reads, the fresh-start proof, and whether the build-only release run applies (E6).

## Readiness Check

### Content Ready For Approval

- Problem reproduced (E1), both options measured (E8, E9), coverage measured (E10), every reader of the changed file known (E5, E6).

### Approved Basis Ready For Design

- Yes. SR-001.
