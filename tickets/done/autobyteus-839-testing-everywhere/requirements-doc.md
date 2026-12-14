# Requirements Document — autobyteus-839

## Document Status

- Status: `Approved` (SR-001, by the founder, 2026-12-14; see Approval)
- Current solution revision ID: SR-001
- Package identifier: `autobyteus-839-testing-everywhere`
- Request / ticket: Task autobyteus-839, Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`), for the founder
- Requirements owner: Solution Designer
- Date: 2026-12-14
- Behavior-defining supplement: [testing-approach-proposal.md](testing-approach-proposal.md), approved with this baseline
- Approved by and reference: the founder, 2026-12-14, in the conversation (Approval below)
- Evidence: [investigation-notes.md](investigation-notes.md) R1–R10

## Problem And Desired Outcome

- Problem: the main product tests by an impact investigation over a test catalog (autobyteus-823). Lead Radar, Proofline and the website have no catalog and no such steps, so agents test each repository differently. The founder: "I think we want to unify how testing are done."
- Desired outcome: the three repositories use the main product's approach, with the same words and steps. Each adds only what it needs: fast layers keep running whole, and slow layers are chosen by group. The role skills, which already follow a catalog where a TESTING.md has one (R1), then work the same way in all four repositories.

## Use Cases

| ID | Actor, trigger | Steps and outcome | Errors / refusals | Status | Current behavior | Desired behavior | Basis |
| --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | Implementation engineer, a ticket in Lead Radar, Proofline or the website | Investigates the impact (steps 1–4), picks catalog groups and searches for renamed or removed names, records the Test Impact Plan before changing code | — | New | Each repository's own "Choosing the layer"; the skills write `N/A — no test catalog` (R1, R10) | Same steps and record as the main product | Founder 2026-12-14; R1, R2 |
| UC-002 | API/E2E engineer, the same ticket | Picks groups independently before reading the plan, works from the union | — | New | As UC-001 | Same as the main product | R1 |
| UC-003 | Code reviewer | Compares the picked groups with the diff; checks each new or moved test sits in its group's folder | A test changed outside the picked groups: the plan or the catalog was wrong | New | No catalog to compare | Same as the main product | R1 |
| UC-004 | Any engineer adding a test or a feature | Puts the test in its group's folder; adds a group for a new feature | A test file in no group's folder, or a wrong catalog line, fails the repository's normal test command | New | Tests in layer folders or flat (R3) | The check refuses misplacement | R2 |
| UC-005 | Any engineer choosing what to run | Runs the fast layers whole; runs the slow layers' files of the picked groups; whole slow suites once per release candidate and for a stated reason | — | Changed | Lead Radar: the real-node suite for any `src/backend/` change; Proofline: node journey for `src/` changes; website: no rule among browser files (R5, R6, R9) | Picked groups bound the slow layers | R4–R9 |
| UC-006 | Existing tests | Keep running and passing after the reorganization | — | Preserved | — | Same files, tests and results, only moved | Task constraint |

## Requirements

| ID | Requirement | UC | Basis |
| --- | --- | --- | --- |
| REQ-001 | Each repository has a `TEST-CATALOG.md` at its root in the main product's format (group id, title, Proves, Needed when, Code, Folders), with an `others` group that runs on every ticket and, where links exist, a "Changes that reach other features" list | UC-001–003 | R1, R2 |
| REQ-002 | Every test file of the repository belongs to exactly one group through its folder. Folder lines never nest, and layer folders that the test runners select stay, with group folders inside them. The repository's test-file definition is stated in its catalog | UC-004 | R2, R3 |
| REQ-003 | A check fails when a test file sits in no group's folder or a catalog line is wrong (missing folder, a file instead of a folder, a repeat, a nested line, an unknown or empty group). It runs inside the repository's normal fast test command, and so in CI where CI exists | UC-004 | R2, R4, R6, R8 |
| REQ-004 | Each TESTING.md gains, in the main product's words: "Choosing the path" steps 1–4, "Using the test catalog", "Keeping the catalog true" and "Expand only for a stated reason". It also gains the repository's rule of which layers run whole on every change and which are chosen by group | UC-001–005 | R2, R10 |
| REQ-005 | Fast layers run whole on every change: Lead Radar typecheck and `npm test`, Proofline `npm test`, the website's typecheck, unit, build and built-server layers. Slow layers are chosen by the picked groups: Lead Radar's real-node, browser and phone suites; Proofline's node journey, probes and live suite; the website's browser layer. Whole slow suites run once per release candidate and for a stated reason | UC-005 | R4–R9 |
| REQ-006 | Preserved: no test is deleted or changed in what it asserts. Every test runs and passes as before, only moved. Every existing layer, gate, credential rule and release rule stays | UC-006 | Task constraint |
| REQ-007 | The public repositories (Lead Radar, Proofline) hold nothing private: no private repository path, account, key or internal ticket path | — | Task constraint |
| REQ-008 | Each repository's change merges to its `main`, with no release and no deployment | — | Task constraint |

## Acceptance Criteria

| ID | REQ | Scenario | Expected |
| --- | --- | --- | --- |
| AC-001 | REQ-001, 002 | Read each `TEST-CATALOG.md` | Groups in the main format with `others`; every test file under exactly one folder line; no nesting |
| AC-002 | REQ-003 | Add a test file outside every group's folder; break a catalog line | The normal test command fails, naming the file or the line; restoring passes |
| AC-003 | REQ-004 | Diff each TESTING.md against its base | The four sections in the main product's words, the repository's run rule, and every earlier section unchanged except moved paths |
| AC-004 | REQ-005 | Read each TESTING.md's run rule | Fast layers named as run whole; slow layers named as chosen by group, with their once-per-release-candidate rule |
| AC-005 | REQ-006 | Run each repository's fast layers before and after; list the slow suites' test names before and after | Same test count, names and results; the only file changes are moves and moved paths |
| AC-006 | REQ-007 | Search the public repositories' diffs | No private path, account, key or internal ticket path |
| AC-007 | REQ-008 | Each `main` | The change is merged; no tag, release or deployment |

## Scope Guardrail

- In scope: Lead Radar, Proofline and the website: catalog, test moves, the check, TESTING.md additions. Realizing them also takes (SR-002, evidence-only, within the approval): the moved paths in each repository's `DESIGN.md`, `RELEASE.md` and `README.md`; the runner selection the moves need (Proofline's `test` scripts, the website's unit `include`); and in the website's `RELEASE.md`, the whole browser layer once before a tag, which is where REQ-005's "once per release candidate" lands there.
- Out of scope: other projects (NFS, MCP servers, integrations), unless the founder adds them; the role skills (no change needed, R1); the main product; deleting or rewriting tests; CI changes beyond what moved test paths require; Proofline's keychain issue (autobyteus-830 FU-006).
- Preserved behavior: REQ-006.
- Review authority: the founder approves the approach (DEC-001).

## Decisions

| ID | Question | Recommendation and reasoning | Owner | Status |
| --- | --- | --- | --- | --- |
| DEC-001 | Approve the approach of [testing-approach-proposal.md](testing-approach-proposal.md) for all three repositories? | Yes. It is the main product's approach, with the same format, words and steps, cut to what each repository needs. The Task requires his approval before any TESTING.md changes | Founder | Decided: approved, 2026-12-14 |
| DEC-002 | Same file name and format as the main product, or a lighter list inside TESTING.md? | Same `TEST-CATALOG.md` format: the skills, templates and engineers then read every repository the same way, and a later repository copies one shape | Solution Designer | Decided |
| DEC-003 | Pick groups for the fast layers too? | No, the fast layers run whole: they take 4–17 s per repository and under a minute for the website with its build, so picking would save seconds. Picking still decides which tests to change, add or remove | Solution Designer | Decided |
| DEC-004 | How is the catalog kept true without the main product's tool? | A test in each repository's `others` group, run by its normal test command: no new command, and CI enforces it where CI exists. It refuses the same cases as `check:test-catalog` | Solution Designer | Decided |
| DEC-005 | Move tests into group folders in repositories this small? | Yes. "A folder holds one group's tests" is the rule that tells an engineer where a new test goes, and the check enforces it. The moves are about 86 files in all, with no behavior change. Layer folders stay where the runners select them | Solution Designer | Decided |

## Approval

- SR-001 approved by the founder in the conversation on 2026-12-14: "Yeah you know the best solution designer earlier you did the testing catalog approach now you know the best you also did investigation deep investigation now yeah yeah I trust your solution go ahead". It covers this requirements baseline and [testing-approach-proposal.md](testing-approach-proposal.md); DEC-002 to DEC-005 were shown with it.
