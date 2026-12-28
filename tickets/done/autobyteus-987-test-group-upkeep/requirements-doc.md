# Requirements: keep the test groups organized in every ticket (autobyteus-987)

## Document Status

- Status: `Approved`. Current solution revision: SR-011
- Requested by: Ryan, in this Solution Designer's conversation; Task delegated by `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`)
- Approved by: `User`, 2026-12-28. The approach, the rule text shown to him and the first split: "Yeah, exactly. The engineers do themselves every time." The scope of the rule (rename, move, new folder, like tidying folders on a computer): his next message, quoted below.
- Within that direction, decided by the Solution Designer: DEC-002 to DEC-008.
- Behavior-defining supplements: none. The analysis is in `report.md` and `investigation-notes.md`.

## Problem And Desired Outcome

- **Problem:** test groups are reused and added to, never reorganized. No document asks anyone to evaluate a group. `runtime-management` took in two new features (accounts, installs) that should have had their own groups.
- **Outcome:** whoever adds, changes or moves a test evaluates the group's structure in the same ticket and reorganizes it when needed, as with code. A group holds exactly what its name says.

**Ryan's words, 2026-12-28 (lightly shortened):**

> "The engineers do themselves every time. Whenever it wants to add a test: do I need to create a new group or put it in an existing group? And if I put it in an existing group, how big is this group, do I need to refactor the structure of this group? Do I need to create two groups, or rename the group ... just like software engineering."

> "Do I need to rename or just move them around? Do I need to create a new folder? ... It's just like file structure. ... You need to make sure that you have a really perfect group and this group contains exactly what it is, because in a computer we are even constantly reorganizing our folder structures and the files in those folders."

> On all groups, the same day: "Not just the testing MD should be updated, but the test groups and maybe some reorganization should be done." Then: "That should be in your design ... No, we don't need separate tickets. Just ... increase the scope of the current ticket."

> On who finishes: "You can actually finish the ticket by yourself instead of sent to implementation engineer."

## Use Cases

| UC | Actor and trigger | Steps and outcome | Refusals | Status | Current behavior | Basis |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | Implementation engineer adds, changes or moves a test | Decides the group, looks at everything in it, answers whether it is still one feature, reorganizes in the same ticket if not, records the answer | A missing answer is sent back | Changed | Puts the test in a group; no evaluation asked (`TESTING.md` "Keeping the catalog true") | Normal scenario: 87 tickets in two weeks |
| UC-002 | API/E2E engineer validates a ticket | Judges the same groups on its own after using them; corrects what was missed | A disagreement is resolved, not dropped | Changed | Picks groups; no evaluation asked | Normal scenario: every ticket |
| UC-003 | Code reviewer reviews source or test changes | Checks the answers against the groups' real files | Missing or wrong answer: `Local Fix` | Changed | Checks placement only | Normal scenario |
| UC-004 | An engineer picks groups for a change to runtime accounts, runtime installs, availability or one runtime | Finds one group per feature | - | Changed | `runtime-management` holds all of them | Normal scenario: 24 of 87 tickets picked the group |
| UC-005 | The team works on a project without a test catalog | Same as current: `N/A — no test catalog` | - | Passing through | Same as current | Role skills serve every project |
| UC-006 | The moved tests run by their commands | Same tests, same results | - | Refactored | Same as current | `pnpm test-catalog:files` |

**Rejected scenarios:** a periodic clean-up ticket (Ryan chose every ticket); a script that decides whether a group is logical (it is a judgement).

## Scope Guardrail

- **Out of scope:** product code; what any test asserts; the check script `scripts/test-catalog/`; release workflows.
- **Non-goals:** a target run time; a fixed size limit for groups.
- **Preserved:** UC-005, UC-006; every test stays in exactly one group; the picks, the search and the "Changes that reach other features" list work as today.
- **Prerequisites:** none.
- **Review authority:** a blocking finding cites a REQ, AC or UC here. New behavior needs Ryan's approval.

## Requirements

| ID | Requirement | UC |
| --- | --- | --- |
| REQ-001 | `TESTING.md` says that for every test added, changed or moved, the engineer decides between an existing and a new group, evaluates whether the group still holds exactly one feature, and reorganizes it in the same ticket: split, merge, rename, move files, create or rename folders. | UC-001, 002 |
| REQ-002 | The rule gives the signs that a group needs work. Size is a reason to look, never a reason by itself. A description is not stretched to fit a second feature. | UC-001, 002 |
| REQ-003 | The implementation engineer and the API/E2E engineer each write one answer per such group, with a reason. The code reviewer checks the answers. A missing answer is not a pass. | UC-001 to 003 |
| REQ-004 | The rule reaches only the groups whose tests the ticket adds, changes or moves, and the groups that receive files from them. | UC-001 |
| REQ-005 | `runtime-management` is split so that accounts, installs and availability are separate groups, and the tests of one runtime are in that runtime's group. | UC-004 |
| REQ-007 | Every group of the catalog is reviewed once. A group that holds a second feature is split, and a test that proves another group's feature moves there. A second feature is one whose code usually changes without the first: in fewer than half of the merges that touch it. A folder is never named after a group that does not own it. | UC-004 |
| REQ-008 | A test that fits two groups equally well stays where it is. | UC-001, 002 |
| REQ-006 | Projects without a test catalog work as today. | UC-005 |

## Acceptance Criteria

| ID | Expected outcome | REQ | Verification |
| --- | --- | --- | --- |
| AC-001 | `TESTING.md`, `TEST-CATALOG.md`, the three role skills, their templates and `ticket-scope.md` carry the texts of the design, without contradicting each other. | 001 to 004, 006 | Read |
| AC-002 | A fresh agent with only the new texts and the catalog as it was before autobyteus-498, asked to add that ticket's account-switch tests, creates a separate accounts group. With the old texts, record what it does. | 001, 002 | Blind run |
| AC-003 | Fresh agents asked to add one more test to a group of one feature keep the group and say why: the rule does not cause needless splits. Two agents on `runtime-availability`, two on the large `antigravity-runtime`. **Not met as written; accepted risk, DEC-014.** | 002, 004 | Blind run |
| AC-004 | The catalog has the groups and files the design lists; no group is called `runtime-management`. `pnpm check:test-catalog` passes with the same number of test files as the base. | 005, 007 | Command |
| AC-005 | Every moved or relisted test gives the same result as on the base commit: same passes, same skips. No assertion changes. | 005, 007 | Run on both, and the diff |
| AC-006 | No path outside `tickets/` points to a moved file's old place. | 005, 007 | Search |

## Data Continuity

Persisted data affected: `No`.

## Decisions

| ID | Question | Decision and reason | Owner | Status |
| --- | --- | --- | --- | --- |
| DEC-001 | Leave, make it normal work, or re-cut everything | Make it normal work, and split the one bad group now | Ryan | Decided |
| DEC-002 | Must every picked group be evaluated? | Only those where the ticket adds, changes or moves tests. A ticket picks a median of 12 groups; judging untouched ones would be paperwork. | Solution Designer | Decided |
| DEC-003 | A size limit? | No. Ryan asks "how big is this group": size is a sign to look. A large group of one feature is right. | Solution Designer | Decided |
| DEC-004 | Rename `runtime-management`? | Yes, to `runtime-availability`. After the split that is what it holds, and Ryan asked that a group contain exactly what its name says. | Solution Designer | Decided |
| DEC-005 | Do Grok, DeepSeek, ACP and Antigravity follow Claude and Codex? | Yes, the same reason applies. Only one more file moves; the rest are catalog lines. | Solution Designer | Decided |
| DEC-006 | Where do usage limits go? | They stay with availability: the limits decide which models are offered. Accounts holds the account list, sign-ins and Switch. | Solution Designer | Decided |
| DEC-007 | Where does the test of `stores/capabilities/` go? | To `updates`. Its only user is the switch for update checks; it is not about runtimes. Found by the implementation engineer. | Solution Designer | Decided |
| DEC-008 | The `autobyteus-agents` commit check asks for a package analysis. Who makes it? | The Agent Package Creator Team, with its reviewer. The texts change what three roles do, so it is not a small change, and naming our design spec as the analysis would only satisfy the script. | Solution Designer | Decided |
| DEC-009 | Ryan stopped the Agent Package Creator Team. Who finishes the role texts? | Our own team, with that team's finished but unreviewed analysis. The Solution Designer checked its main claims against the files and adopted its texts. The blind runs (AC-002, AC-003) test them. | Ryan (the stop); Solution Designer (the rest) | Decided |
| DEC-010 | Who finishes the ticket? | The Solution Designer, from the engineer's commits on: review, blind runs, the wider reorganization, finalization. | Ryan | Decided |
| DEC-011 | One group fix, or all groups? | All groups, in this ticket. | Ryan | Decided |
| DEC-012 | When does a group hold a second feature? | When the code of that part changes without the rest in more than half of the merges that touch it. Descriptions alone mislead: turn failures, memory search, messages, application orchestration and the embedded browser look separate, but usually change with their group, so they stay. Shared code under the bar stays when no other group owns it; each such part has its reason in the design, "All Groups", step 6. | Solution Designer | Decided |
| DEC-013 | Are the Docker launcher and the server image a group of their own? | They pass the bar, but their Python tests are named in a release workflow and in the check script. Follow-up FU-003. | Solution Designer | Decided |
| DEC-014 | AC-003 failed in all four rounds. Repeat it, or accept? | Accept, and say so. No agent split a group needlessly since round 2. What they did was move single files, and nearly all of those really were in the wrong group: 3 Work Journal tests, the "Agent runtimes now" probe, the skill notice test. The one doubtful move (two Antigravity CLI tests, twice) led to REQ-008 and clearer descriptions, and did not come back. Remaining risk: a ticket sometimes moves a file that could have stayed. | Solution Designer | Decided; Ryan is told |

## Readiness

Use cases, scope, requirements and criteria are complete and traceable. Approved basis recorded. Ready for design: `Yes`.
